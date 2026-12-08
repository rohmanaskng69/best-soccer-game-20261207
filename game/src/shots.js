// Screenshot staging: each shot name is a moment in the match, reached
// through the game's own rules (positions, scores and the clock set as a
// match in progress would leave them). The scene is then painted twice
// and window.__shotReady is set, so a screenshot tool knows the frame is
// settled.

// The moments the screenshots show, in match order.
var SHOTS = {
  strike: 'A shot on goal: #9 Ash has just struck it, the keeper dives.',
  hud: 'Midfield, 1-0 up: the scoreboard, the clock and the sprint bar live.',
  night: 'A corner at night: floodlights, the crowd, the harbour stadium.',
  goal: 'GOAL! The Foxes celebrate — confetti, crowd on its feet, 2-1.',
};

// Put a player at a place and heading, as if they had run there.
function placePlayer(state, team, roleIndex, x, y, face) {
  var p = state.players[team === 0 ? roleIndex : 5 + roleIndex];
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  p.face = face === undefined ? (TEAMS[team].attacksRight ? 0 : Math.PI) : face;
  return p;
}

// A ball flying toward the right goal, with a visible trail behind it.
function flyingBall(state, x, y, vx, vy) {
  var ball = state.ball;
  ball.owner = null;
  ball.lastTouch = 0;
  ball.looseT = 0;
  ball.passTarget = null;
  ball.x = x; ball.y = y; ball.vx = vx; ball.vy = vy;
  ball.trail = [];
  for (var i = 1; i <= 8; i++) {
    ball.trail.push({ x: x - (vx * i) / 60, y: y - (vy * i) / 60 });
  }
}

// Brings a fresh state to the named moment.
function stageShot(state, world, name) {
  if (name === 'strike') {
    // 2:15 gone, Foxes 1-0 up, #9 has just shot from the edge of the box;
    // the ball flies at the top corner and the keeper dives across.
    state.phase = 'playing';
    state.time = 135;
    state.score = [1, 0];
    state.shots = [6, 3];
    placePlayer(state, 0, 4, 985, 352, 0); // #9 Ash, follow-through
    placePlayer(state, 0, 3, 900, 430, 0.3); // MF supporting
    placePlayer(state, 0, 1, 700, 250, 0);
    placePlayer(state, 0, 2, 700, 470, 0);
    placePlayer(state, 0, 0, 110, 350, 0); // Foxes GK, holding his line
    placePlayer(state, 1, 0, 1168, 322, Math.PI); // keeper diving across
    placePlayer(state, 1, 4, 1040, 400, Math.PI); // striker tracking back
    placePlayer(state, 1, 1, 1010, 300, Math.PI); // defender beaten
    placePlayer(state, 1, 2, 950, 470, Math.PI);
    placePlayer(state, 1, 3, 820, 360, Math.PI);
    flyingBall(state, 1085, 330, 540, -60);
    state.players[4].stamina = 72;
    spawnDust(state, 985, 352, 8);
    return;
  }
  if (name === 'hud') {
    // 1:24 left, Foxes 1-0 up, #9 has the ball in midfield with the
    // sprint bar half spent and the Wolves pressing.
    state.phase = 'playing';
    state.time = 84;
    state.score = [1, 0];
    state.shots = [7, 5];
    state.passes = [14, 11];
    var ash = placePlayer(state, 0, 4, 700, 385, 0.2);
    ash.stamina = 58;
    state.ball.owner = ash;
    state.ball.lastTouch = 0;
    state.ball.x = ash.x + 15;
    state.ball.y = ash.y + 3;
    placePlayer(state, 0, 3, 560, 330, 0.4);
    placePlayer(state, 0, 1, 420, 230, 0);
    placePlayer(state, 0, 2, 420, 490, 0);
    placePlayer(state, 0, 0, 110, 360, 0);
    placePlayer(state, 1, 4, 742, 350, Math.PI);
    placePlayer(state, 1, 3, 830, 430, Math.PI);
    placePlayer(state, 1, 1, 940, 250, Math.PI);
    placePlayer(state, 1, 2, 940, 470, Math.PI);
    placePlayer(state, 1, 0, 1170, 350, Math.PI);
    return;
  }
  if (name === 'night') {
    // A corner at 1-1 with 52 seconds left: the taker at the arc, the
    // box crowded, the floodlights and the crowd doing the talking.
    state.phase = 'playing';
    state.time = 52;
    state.score = [1, 1];
    state.shots = [9, 8];
    state.crowdExcite = 0.4;
    var taker = placePlayer(state, 0, 3, PITCH.x + PITCH.w - 18, PITCH.y + PITCH.h - 18, -2.2);
    state.ball.owner = taker;
    state.ball.lastTouch = 0;
    state.ball.x = taker.x - 10;
    state.ball.y = taker.y - 10;
    placePlayer(state, 0, 4, 1080, 330, 0.2);
    placePlayer(state, 0, 1, 1060, 270, 0);
    placePlayer(state, 0, 2, 1060, 420, 0);
    placePlayer(state, 0, 0, 120, 350, 0);
    placePlayer(state, 1, 4, 1100, 360, Math.PI);
    placePlayer(state, 1, 1, 1120, 300, Math.PI);
    placePlayer(state, 1, 2, 1120, 410, Math.PI);
    placePlayer(state, 1, 3, 980, 340, Math.PI);
    placePlayer(state, 1, 0, 1170, 355, Math.PI);
    return;
  }
  if (name === 'goal') {
    // Full-time is 31 seconds away and the Foxes have just made it 2-1:
    // the GOAL banner, confetti over the Wolves' goal, the crowd up.
    state.phase = 'goal';
    state.time = 31;
    state.score = [2, 1];
    state.shots = [11, 8];
    state.scorer = 0;
    state.goalTimer = 2.0;
    state.crowdExcite = 1;
    placePlayer(state, 0, 4, 1050, 330, -0.6);
    placePlayer(state, 0, 3, 950, 400, -0.4);
    placePlayer(state, 0, 1, 800, 280, 0);
    placePlayer(state, 0, 2, 820, 460, 0);
    placePlayer(state, 0, 0, 130, 350, 0);
    placePlayer(state, 1, 0, 1170, 330, Math.PI);
    placePlayer(state, 1, 4, 1000, 380, Math.PI);
    placePlayer(state, 1, 1, 1080, 300, Math.PI);
    placePlayer(state, 1, 2, 1080, 430, Math.PI);
    placePlayer(state, 1, 3, 900, 350, Math.PI);
    state.ball.owner = null;
    state.ball.lastTouch = 0;
    state.ball.x = 1180;
    state.ball.y = 340;
    state.ball.vx = 0;
    state.ball.vy = 0;
    spawnConfetti(state, PITCH.x + PITCH.w, CENTER.y);
    return;
  }
  // Unknown name: the kick-off, as freshState leaves it.
}

// The shot names, in the order they appear in shots.json.
function shotNames() {
  return ['strike', 'hud', 'night', 'goal'];
}
