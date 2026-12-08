// Lantern Cup — the match itself: players, the ball, the clock, goals,
// throw-ins, corners, and the AI that plays both teams. Simulation only:
// nothing here touches the canvas. A fixed 1/60 step drives it, and every
// decision comes from the state's seeded RNG, so the same seed replays
// the same match.

// --- small helpers -------------------------------------------------------

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist(ax, ay, bx, by) {
  var dx = bx - ax;
  var dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}

function goalMouth() {
  return { top: CENTER.y - GOAL.mouth / 2, bottom: CENTER.y + GOAL.mouth / 2 };
}

// The goal a team attacks: the far line for Foxes (right), the near line
// for Wolves (left).
function attackedGoalX(team) {
  return TEAMS[team].attacksRight ? PITCH.x + PITCH.w : PITCH.x;
}

// Where a role lines up, from its own goal line toward the other end.
function formationSpot(team, index) {
  var f = FORMATION[index];
  var fromLeft = TEAMS[team].attacksRight ? f.x : 1 - f.x;
  return {
    x: PITCH.x + fromLeft * PITCH.w,
    y: PITCH.y + f.y * PITCH.h,
  };
}

// --- building a fresh match ----------------------------------------------

function makePlayer(team, index) {
  var spot = formationSpot(team, index);
  return {
    team: team,
    role: ROLES[index],
    num: TEAMS[team].numbers[index],
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    face: TEAMS[team].attacksRight ? 0 : Math.PI,
    stamina: 100,
    controlled: team === 0 && ROLES[index] === 'ST',
    tackleCd: 0,
    decideT: 0,
  };
}

function freshState(seed) {
  var players = [];
  for (var t = 0; t < 2; t++) {
    for (var i = 0; i < 5; i++) players.push(makePlayer(t, i));
  }
  var state = {
    seed: seed,
    rng: mulberry32(seed + 7),
    phase: 'title', // title | kickoff | playing | goal | fulltime
    time: MATCH_SECONDS,
    score: [0, 0],
    shots: [0, 0],
    passes: [0, 0],
    players: players,
    ball: {
      x: CENTER.x, y: CENTER.y, vx: 0, vy: 0,
      owner: null, lastTouch: 0, looseT: 0, passTarget: null, trail: [],
    },
    kickoffTeam: 0,
    kickoffTimer: 0,
    goalTimer: 0,
    scorer: -1,
    result: '',
    crowdExcite: 0,
    particles: [],
    sounds: [], // names main.js plays, then clears
  };
  return state;
}

// --- particles -----------------------------------------------------------

function spawnDust(state, x, y, n) {
  for (var i = 0; i < n; i++) {
    var a = state.rng() * Math.PI * 2;
    var sp = 30 + state.rng() * 70;
    state.particles.push({
      x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
      life: 0.4 + state.rng() * 0.3, maxLife: 0.7,
      color: '#d8e8c8', size: 2 + state.rng() * 2, grav: 60,
    });
  }
}

function spawnConfetti(state, x, y) {
  var colors = [COLORS.fox, COLORS.wolf, COLORS.gold, '#ffffff', '#ffd9a8'];
  for (var i = 0; i < 150; i++) {
    var a = state.rng() * Math.PI * 2;
    var sp = 60 + state.rng() * 260;
    state.particles.push({
      x: x + (state.rng() - 0.5) * 60, y: y + (state.rng() - 0.5) * 40,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160,
      life: 1.2 + state.rng() * 1.2, maxLife: 2.4,
      color: colors[Math.floor(state.rng() * colors.length)],
      size: 3 + state.rng() * 3, grav: 320,
    });
  }
}

function updateParticles(state, dt) {
  var kept = [];
  for (var i = 0; i < state.particles.length; i++) {
    var p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) continue;
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.99;
    kept.push(p);
  }
  state.particles = kept;
}

// --- ball actions ---------------------------------------------------------

function shootBall(state, p, tx, ty, power) {
  var ball = state.ball;
  var dx = tx - ball.x;
  var dy = ty - ball.y;
  var d = Math.sqrt(dx * dx + dy * dy) || 1;
  var spread = (state.rng() - 0.5) * 0.09;
  var ang = Math.atan2(dy, dx) + spread;
  ball.vx = Math.cos(ang) * power;
  ball.vy = Math.sin(ang) * power;
  ball.owner = null;
  ball.lastTouch = p.team;
  ball.looseT = 0.12;
  ball.passTarget = null;
  state.shots[p.team]++;
  p.face = ang;
  state.sounds.push('kick');
  spawnDust(state, ball.x, ball.y, 6);
}

// A pass goes to the teammate furthest forward with the most space.
function passBall(state, p) {
  var best = null;
  var bestScore = -1e9;
  var goalX = attackedGoalX(p.team);
  for (var i = 0; i < state.players.length; i++) {
    var mate = state.players[i];
    if (mate.team !== p.team || mate === p) continue;
    var forward = TEAMS[p.team].attacksRight ? mate.x - p.x : p.x - mate.x;
    var nearestOpp = 1e9;
    for (var j = 0; j < state.players.length; j++) {
      var opp = state.players[j];
      if (opp.team === p.team) continue;
      nearestOpp = Math.min(nearestOpp, dist(mate.x, mate.y, opp.x, opp.y));
    }
    var score = forward * 1.4 + Math.min(nearestOpp, 160) - dist(p.x, p.y, mate.x, mate.y) * 0.35;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  if (!best) return;
  var tx = best.x + best.vx * 0.25;
  var ty = best.y + best.vy * 0.25;
  var dx = tx - state.ball.x;
  var dy = ty - state.ball.y;
  var d = Math.sqrt(dx * dx + dy * dy) || 1;
  var power = clamp(d * 1.9, 300, TUNING.passPower);
  state.ball.vx = (dx / d) * power;
  state.ball.vy = (dy / d) * power;
  state.ball.owner = null;
  state.ball.lastTouch = p.team;
  state.ball.looseT = 0.1;
  state.ball.passTarget = best;
  state.passes[p.team]++;
  state.sounds.push('kick');
  spawnDust(state, state.ball.x, state.ball.y, 4);
}

// --- restarts -------------------------------------------------------------

function resetKickoff(state, team) {
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    // Players line up by role position within their own team (0-4).
    var roleIndex = p.team === 0 ? i : i - 5;
    var spot = formationSpot(p.team, roleIndex);
    p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0;
    p.face = TEAMS[p.team].attacksRight ? 0 : Math.PI;
    p.tackleCd = 0; p.decideT = 0;
  }
  var ball = state.ball;
  ball.x = CENTER.x; ball.y = CENTER.y; ball.vx = 0; ball.vy = 0;
  ball.looseT = 0; ball.passTarget = null; ball.trail = [];
  var striker = state.players[team === 0 ? 4 : 9];
  ball.owner = striker;
  ball.lastTouch = team;
  state.kickoffTeam = team;
}

// The nearest player of a team to a point.
function nearestOf(state, team, x, y) {
  var best = null;
  var bestD = 1e9;
  for (var i = 0; i < state.players.length; i++) {
    var p = state.players[i];
    if (p.team !== team) continue;
    var d = dist(p.x, p.y, x, y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// A throw-in, corner or goal kick: the ball goes to the taker's feet.
function awardRestart(state, team, x, y) {
  var taker = nearestOf(state, team, x, y);
  if (!taker) return;
  taker.x = clamp(x, PITCH.x + 10, PITCH.x + PITCH.w - 10);
  taker.y = clamp(y, PITCH.y + 10, PITCH.y + PITCH.h - 10);
  taker.vx = 0; taker.vy = 0;
  var ball = state.ball;
  ball.x = taker.x; ball.y = taker.y; ball.vx = 0; ball.vy = 0;
  ball.owner = taker; ball.lastTouch = team; ball.looseT = 0; ball.passTarget = null;
  ball.trail = [];
}

// --- goals ----------------------------------------------------------------

function goalScored(state, team) {
  state.score[team]++;
  state.scorer = team;
  state.phase = 'goal';
  state.goalTimer = GOAL_CELEBRATION;
  state.crowdExcite = 1;
  var gx = attackedGoalX(team);
  spawnConfetti(state, gx, CENTER.y);
  state.sounds.push('goal');
  state.sounds.push('cheer');
}

// --- movement -------------------------------------------------------------

function moveToward(p, tx, ty, speed, dt) {
  var dx = tx - p.x;
  var dy = ty - p.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  var tvx = 0;
  var tvy = 0;
  if (d > 4) {
    tvx = (dx / d) * speed;
    tvy = (dy / d) * speed;
    p.face = Math.atan2(dy, dx);
  }
  var k = Math.min(1, TUNING.accel * dt);
  p.vx += (tvx - p.vx) * k;
  p.vy += (tvy - p.vy) * k;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = clamp(p.x, PITCH.x - 8, PITCH.x + PITCH.w + 8);
  p.y = clamp(p.y, PITCH.y - 8, PITCH.y + PITCH.h + 8);
}

// --- AI -------------------------------------------------------------------

function aiTarget(state, p) {
  var ball = state.ball;
  var ownGoalX = TEAMS[p.team].attacksRight ? PITCH.x : PITCH.x + PITCH.w;
  var spot = formationSpot(p.team, p.team === 0 ? state.players.indexOf(p) : state.players.indexOf(p) - 5);
  var ballX = ball.owner ? ball.owner.x : ball.x;
  var ballY = ball.owner ? ball.owner.y : ball.y;

  if (p.role === 'GK') {
    // Hold the line, shading toward the ball; rush out when it comes close.
    var gx = ownGoalX + (TEAMS[p.team].attacksRight ? 16 : -16);
    var gy = clamp(CENTER.y + (ballY - CENTER.y) * 0.45, CENTER.y - 90, CENTER.y + 90);
    var ballDist = dist(ball.x, ball.y, gx, gy);
    if (ball.owner && ball.owner.team !== p.team && ballDist < 150) {
      return { x: gx + (ball.x - gx) * 0.35, y: gy + (ball.y - gy) * 0.35, speed: TUNING.gkSpeed };
    }
    return { x: gx, y: gy, speed: TUNING.gkSpeed };
  }

  var hasBall = ball.owner && ball.owner.team === p.team;
  var loose = !ball.owner;
  if (hasBall && ball.owner !== p) {
    // Support the carrier: hold a lane ahead of the ball.
    var shift = (ballX - CENTER.x) * 0.25;
    return {
      x: clamp(spot.x + shift, PITCH.x + 20, PITCH.x + PITCH.w - 20),
      y: clamp(spot.y + (ballY - CENTER.y) * 0.2, PITCH.y + 20, PITCH.y + PITCH.h - 20),
      speed: TUNING.aiSpeed * 0.8,
    };
  }
  if (!hasBall) {
    // Press or chase: the closest outfielder hunts the ball, the rest
    // drop between the ball and their own goal.
    var nearest = null;
    var nearestD = 1e9;
    for (var i = 0; i < state.players.length; i++) {
      var mate = state.players[i];
      if (mate.team !== p.team || mate.role === 'GK' || mate.controlled) continue;
      var d = dist(mate.x, mate.y, ballX, ballY);
      if (d < nearestD) { nearestD = d; nearest = mate; }
    }
    if (nearest === p) {
      return { x: ballX, y: ballY, speed: TUNING.aiSpeed };
    }
    var back = 0.35;
    return {
      x: spot.x + (ownGoalX - spot.x) * back * 0.4 + (ballX - spot.x) * 0.15,
      y: spot.y + (ballY - spot.y) * 0.2,
      speed: TUNING.aiSpeed * 0.75,
    };
  }
  // Loose ball: everyone who is closest chases it.
  return { x: ballX, y: ballY, speed: TUNING.aiSpeed };
}

// What an AI carrier does with the ball.
function aiCarrier(state, p, dt) {
  p.decideT -= dt;
  if (p.decideT > 0) return;
  p.decideT = TUNING.dribbleKick + state.rng() * 0.4;
  var goalX = attackedGoalX(p.team);
  var goalD = dist(p.x, p.y, goalX, CENTER.y);
  var nearestOpp = 1e9;
  for (var i = 0; i < state.players.length; i++) {
    var opp = state.players[i];
    if (opp.team === p.team) continue;
    nearestOpp = Math.min(nearestOpp, dist(p.x, p.y, opp.x, opp.y));
  }
  if (goalD < TUNING.shootRange && state.rng() < 0.65) {
    var mouth = goalMouth();
    var aimY = CENTER.y + (state.rng() - 0.5) * (mouth.bottom - mouth.top) * 0.8;
    shootBall(state, p, goalX, aimY, TUNING.shootPower);
    return;
  }
  if (nearestOpp < 55 && state.rng() < 0.7) {
    passBall(state, p);
  }
}

// --- the step --------------------------------------------------------------

function stepState(state, world, input, dt) {
  updateParticles(state, dt);
  state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.35);

  if (state.phase === 'title') {
    // The teams hold formation behind the title; nothing moves.
    return;
  }

  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    // Players drift back toward formation while the crowd celebrates.
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      var roleIndex = p.team === 0 ? i : i - 5;
      var spot = formationSpot(p.team, roleIndex);
      moveToward(p, spot.x, spot.y, TUNING.aiSpeed * 0.4, dt);
    }
    if (state.goalTimer <= 0) {
      if (state.time <= 0) {
        endMatch(state);
      } else {
        resetKickoff(state, 1 - state.scorer);
        state.phase = 'kickoff';
        state.kickoffTimer = KICKOFF_COUNTDOWN;
      }
    }
    return;
  }

  if (state.phase === 'kickoff') {
    state.kickoffTimer -= dt;
    if (state.kickoffTimer <= 0) {
      state.phase = 'playing';
      state.sounds.push('whistle');
    }
    return;
  }

  if (state.phase === 'fulltime') return;
  if (state.phase !== 'playing') return;

  // The clock runs only while the ball is live.
  state.time -= dt;
  if (state.time <= 0) {
    state.time = 0;
    endMatch(state);
    return;
  }

  var ball = state.ball;

  // --- the controlled striker -------------------------------------------
  for (var pi = 0; pi < state.players.length; pi++) {
    var pl = state.players[pi];
    if (pl.tackleCd > 0) pl.tackleCd -= dt;
    if (pl.controlled) {
      var mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      var my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      var ml = Math.sqrt(mx * mx + my * my) || 1;
      var sprinting = input.sprint && pl.stamina > 1 && (mx !== 0 || my !== 0);
      if (sprinting) pl.stamina = Math.max(0, pl.stamina - TUNING.sprintDrain * dt);
      else pl.stamina = Math.min(100, pl.stamina + TUNING.sprintRegen * dt);
      var speed = TUNING.playerSpeed * (sprinting ? TUNING.sprintMultiplier : 1);
      var tvx = (mx / ml) * speed;
      var tvy = (my / ml) * speed;
      var k = Math.min(1, TUNING.accel * dt);
      pl.vx += (tvx - pl.vx) * k;
      pl.vy += (tvy - pl.vy) * k;
      pl.x = clamp(pl.x + pl.vx * dt, PITCH.x - 8, PITCH.x + PITCH.w + 8);
      pl.y = clamp(pl.y + pl.vy * dt, PITCH.y - 8, PITCH.y + PITCH.h + 8);
      if (mx !== 0 || my !== 0) pl.face = Math.atan2(my, mx);
      // Shoot, pass, or shoot toward the clicked point.
      if (ball.owner === pl) {
        if (input.shoot) {
          input.shoot = false;
          var goalX = attackedGoalX(pl.team);
          var mouth = goalMouth();
          var aimY = CENTER.y;
          if (input.up) aimY = mouth.top + 18;
          else if (input.down) aimY = mouth.bottom - 18;
          shootBall(state, pl, goalX, aimY, TUNING.shootPower);
        } else if (input.pass) {
          input.pass = false;
          passBall(state, pl);
        } else if (input.click) {
          var c = input.click;
          input.click = null;
          shootBall(state, pl, c.x, c.y, clamp(dist(pl.x, pl.y, c.x, c.y) * 1.6, 420, TUNING.shootPower));
        }
      } else {
        input.shoot = false;
        input.pass = false;
        input.click = null;
      }
      continue;
    }
    // --- AI players ------------------------------------------------------
    var target = aiTarget(state, pl);
    moveToward(pl, target.x, target.y, target.speed, dt);
    if (ball.owner === pl) aiCarrier(state, pl, dt);
  }

  // --- tackling ------------------------------------------------------------
  if (ball.owner) {
    var carrier = ball.owner;
    for (var ti = 0; ti < state.players.length; ti++) {
      var opp = state.players[ti];
      if (opp.team === carrier.team || opp.tackleCd > 0) continue;
      if (dist(opp.x, opp.y, carrier.x, carrier.y) < TUNING.tackleRange) {
        if (state.rng() < 0.45) {
          // Won the ball: it pops loose away from the tackler.
          var ang = Math.atan2(carrier.y - opp.y, carrier.x - opp.x) + (state.rng() - 0.5) * 0.8;
          ball.owner = null;
          ball.lastTouch = opp.team;
          ball.looseT = 0.25;
          ball.passTarget = null;
          ball.vx = Math.cos(ang) * 190;
          ball.vy = Math.sin(ang) * 190;
          opp.tackleCd = 0.7;
          state.sounds.push('kick');
          spawnDust(state, ball.x, ball.y, 4);
        } else {
          opp.tackleCd = 0.35;
        }
        break;
      }
    }
  }

  // --- the ball ------------------------------------------------------------
  if (ball.owner) {
    var o = ball.owner;
    ball.x = o.x + Math.cos(o.face) * 15;
    ball.y = o.y + Math.sin(o.face) * 15;
    ball.vx = 0;
    ball.vy = 0;
    ball.trail.length = 0;
  } else {
    if (ball.looseT > 0) ball.looseT -= dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    var damp = Math.exp(-TUNING.ballFriction * dt);
    ball.vx *= damp;
    ball.vy *= damp;
    var spd = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    if (spd < TUNING.ballStop) { ball.vx = 0; ball.vy = 0; }
    if (spd > 120) {
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 9) ball.trail.shift();
    }

    // Goalkeeper save: a fast ball inside the keeper's reach is caught.
    for (var gi = 0; gi < state.players.length; gi++) {
      var gk = state.players[gi];
      if (gk.role !== 'GK') continue;
      if (ball.looseT <= 0 && spd > 300 && dist(gk.x, gk.y, ball.x, ball.y) < 24) {
        ball.owner = gk;
        ball.lastTouch = gk.team;
        ball.vx = 0; ball.vy = 0; ball.trail.length = 0;
        state.sounds.push('save');
        spawnDust(state, ball.x, ball.y, 5);
        break;
      }
    }

    // A defender in the ball's path blocks a hard shot.
    if (!ball.owner && spd > 420) {
      for (var bi = 0; bi < state.players.length; bi++) {
        var blocker = state.players[bi];
        if (blocker.team === ball.lastTouch) continue;
        if (dist(blocker.x, blocker.y, ball.x, ball.y) < 13) {
          ball.vx *= -0.3;
          ball.vy = ball.vy * 0.3 + (state.rng() - 0.5) * 160;
          ball.lastTouch = blocker.team;
          ball.looseT = 0.15;
          state.sounds.push('kick');
          spawnDust(state, ball.x, ball.y, 5);
          break;
        }
      }
    }

    // Trapping a loose ball.
    if (!ball.owner && ball.looseT <= 0) {
      var trapper = null;
      var trapD = 1e9;
      for (var ci = 0; ci < state.players.length; ci++) {
        var cand = state.players[ci];
        var cd = dist(cand.x, cand.y, ball.x, ball.y);
        var reach = cand === ball.passTarget ? 22 : TUNING.pickupRange;
        if (cd < reach && spd < 560 && cd < trapD) { trapD = cd; trapper = cand; }
      }
      if (trapper) {
        ball.owner = trapper;
        ball.lastTouch = trapper.team;
        ball.vx = 0; ball.vy = 0; ball.trail.length = 0;
        ball.passTarget = null;
      }
    }

    // Out of play: goals, corners, goal kicks, throw-ins.
    if (!ball.owner) {
      var mouth = goalMouth();
      if (ball.x < PITCH.x) {
        if (ball.y > mouth.top && ball.y < mouth.bottom) {
          goalScored(state, 1); // Wolves attack the left goal
        } else if (ball.lastTouch === 1) {
          awardRestart(state, 0, PITCH.x + 40, CENTER.y); // goal kick
        } else {
          var cy = ball.y < CENTER.y ? PITCH.y + 16 : PITCH.y + PITCH.h - 16;
          awardRestart(state, 1, PITCH.x + 16, cy); // corner
        }
      } else if (ball.x > PITCH.x + PITCH.w) {
        if (ball.y > mouth.top && ball.y < mouth.bottom) {
          goalScored(state, 0); // Foxes attack the right goal
        } else if (ball.lastTouch === 0) {
          awardRestart(state, 1, PITCH.x + PITCH.w - 40, CENTER.y); // goal kick
        } else {
          var cy2 = ball.y < CENTER.y ? PITCH.y + 16 : PITCH.y + PITCH.h - 16;
          awardRestart(state, 0, PITCH.x + PITCH.w - 16, cy2); // corner
        }
      } else if (ball.y < PITCH.y) {
        awardRestart(state, 1 - ball.lastTouch, clamp(ball.x, PITCH.x + 20, PITCH.x + PITCH.w - 20), PITCH.y + 14);
      } else if (ball.y > PITCH.y + PITCH.h) {
        awardRestart(state, 1 - ball.lastTouch, clamp(ball.x, PITCH.x + 20, PITCH.x + PITCH.w - 20), PITCH.y + PITCH.h - 14);
      }
    }
  }
}

// --- ending the match ------------------------------------------------------

function endMatch(state) {
  state.phase = 'fulltime';
  state.ball.owner = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  var f = state.score[0];
  var w = state.score[1];
  if (f > w) state.result = 'EMBER FOXES WIN THE LANTERN CUP';
  else if (w > f) state.result = 'FROST WOLVES WIN THE LANTERN CUP';
  else state.result = 'DEAD LEVEL — THE CUP IS SHARED';
  state.sounds.push('fulltime');
}

// Start a match from the title screen.
function startMatch(state) {
  resetKickoff(state, 0);
  state.phase = 'kickoff';
  state.kickoffTimer = KICKOFF_COUNTDOWN;
  state.sounds.push('whistle');
}
