// Lantern Cup — the painting: night sky, stands and crowd, floodlights,
// the striped pitch with its lines and goals, the players and the ball.
// Everything is Canvas 2D primitives; no images, no network.

// --- the stadium ----------------------------------------------------------

function drawSky(ctx, world) {
  var g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#ffffff';
  for (var i = 0; i < world.stars.length; i++) {
    var s = world.stars[i];
    ctx.globalAlpha = s.a;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStands(ctx, world, crowdExcite, time) {
  // Stand bands above and below the pitch.
  ctx.fillStyle = COLORS.stand;
  ctx.fillRect(0, 64, FIELD.width, PITCH.y - 64);
  ctx.fillRect(0, PITCH.y + PITCH.h, FIELD.width, FIELD.height - (PITCH.y + PITCH.h));
  ctx.fillStyle = COLORS.standEdge;
  ctx.fillRect(0, PITCH.y - 6, FIELD.width, 6);
  ctx.fillRect(0, PITCH.y + PITCH.h, FIELD.width, 6);
  // Roofline adverts: the harbour sponsors, in the stadium's own palette.
  ctx.fillStyle = '#1a2447';
  ctx.fillRect(0, 64, FIELD.width, 4);
  // The crowd, bouncing harder the more excited it is.
  for (var i = 0; i < world.crowd.length; i++) {
    var c = world.crowd[i];
    var bounce = crowdExcite * Math.abs(Math.sin(time * 7 + c.phase)) * 7;
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.arc(c.x, c.y - bounce, c.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloodlights(ctx, world) {
  for (var i = 0; i < world.lights.length; i++) {
    var L = world.lights[i];
    // A soft cone of light falling toward the pitch.
    var g = ctx.createRadialGradient(L.x, L.y, 4, L.x, L.y, 260);
    g.addColorStop(0, 'rgba(255, 243, 196, 0.20)');
    g.addColorStop(1, 'rgba(255, 243, 196, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(L.x, L.y, 260, 0, Math.PI * 2);
    ctx.fill();
    // The tower mast and its lamp head.
    ctx.strokeStyle = '#3a4a7a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(L.x, L.y + 8);
    ctx.lineTo(L.x, L.y + 34);
    ctx.stroke();
    ctx.fillStyle = '#e8ecff';
    ctx.fillRect(L.x - 16, L.y - 6, 32, 12);
    ctx.fillStyle = COLORS.flood;
    ctx.fillRect(L.x - 13, L.y - 3, 26, 6);
  }
}

// --- the pitch -------------------------------------------------------------

function drawPitch(ctx) {
  // Mow stripes, alternating down the pitch.
  var stripes = 12;
  for (var i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.pitchA : COLORS.pitchB;
    ctx.fillRect(PITCH.x + (i * PITCH.w) / stripes, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(CENTER.x, PITCH.y);
  ctx.lineTo(CENTER.x, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  var boxes = [
    { x: PITCH.x, dir: 1 },
    { x: PITCH.x + PITCH.w, dir: -1 },
  ];
  for (var b = 0; b < boxes.length; b++) {
    var box = boxes[b];
    var bx = box.dir === 1 ? box.x : box.x - 168;
    ctx.strokeRect(bx, CENTER.y - 132, 168, 264);
    var sx = box.dir === 1 ? box.x : box.x - 64;
    ctx.strokeRect(sx, CENTER.y - 72, 64, 144);
    // Penalty spot and arc.
    ctx.beginPath();
    ctx.arc(box.x + box.dir * 118, CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(box.x + box.dir * 118, CENTER.y, 62, box.dir === 1 ? -0.9 : Math.PI - 0.9, box.dir === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs.
  var corners = [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ];
  for (var c = 0; c < corners.length; c++) {
    ctx.beginPath();
    ctx.arc(corners[c][0], corners[c][1], 14, corners[c][2], corners[c][2] + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  var mouth = goalMouth();
  var goals = [
    { x: PITCH.x - GOAL.depth, dir: 1 }, // Foxes' goal, left
    { x: PITCH.x + PITCH.w, dir: -1 }, // Wolves' goal, right
  ];
  for (var g = 0; g < goals.length; g++) {
    var goal = goals[g];
    var gx = goal.dir === 1 ? goal.x : goal.x;
    // Net: a pale mesh behind the mouth.
    ctx.fillStyle = 'rgba(232, 242, 228, 0.16)';
    ctx.fillRect(Math.min(gx, gx + GOAL.depth * goal.dir), mouth.top, GOAL.depth, mouth.bottom - mouth.top);
    ctx.strokeStyle = 'rgba(232, 242, 228, 0.5)';
    ctx.lineWidth = 1;
    for (var ny = mouth.top + 12; ny < mouth.bottom; ny += 12) {
      ctx.beginPath();
      ctx.moveTo(Math.min(gx, gx + GOAL.depth * goal.dir), ny);
      ctx.lineTo(Math.max(gx, gx + GOAL.depth * goal.dir), ny);
      ctx.stroke();
    }
    for (var nx = 0; nx <= GOAL.depth; nx += 9) {
      ctx.beginPath();
      ctx.moveTo(gx + nx * goal.dir, mouth.top);
      ctx.lineTo(gx + nx * goal.dir, mouth.bottom);
      ctx.stroke();
    }
    // Posts and crossbar, thick white.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(goal.x + GOAL.depth * goal.dir, mouth.top);
    ctx.lineTo(goal.x, mouth.top);
    ctx.lineTo(goal.x, mouth.bottom);
    ctx.lineTo(goal.x + GOAL.depth * goal.dir, mouth.bottom);
    ctx.stroke();
  }
}

// --- players and the ball --------------------------------------------------

function drawPlayer(ctx, p, time) {
  var team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 12, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The controlled striker gets a gold ring and a marker, so the player
  // always knows which fox is theirs.
  if (p.controlled) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 32);
    ctx.lineTo(p.x - 7, p.y - 22);
    ctx.lineTo(p.x + 7, p.y - 22);
    ctx.closePath();
    ctx.fill();
  }
  // Body: shirt circle with a darker ring, white number.
  ctx.fillStyle = team.dark;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick: a small nose showing which way the player runs.
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.face) * 6, p.y + Math.sin(p.face) * 6);
  ctx.lineTo(p.x + Math.cos(p.face) * 13, p.y + Math.sin(p.face) * 13);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
}

function drawBall(ctx, ball) {
  // Trail, so a fast shot reads as motion.
  for (var i = 0; i < ball.trail.length; i++) {
    var t = ball.trail[i];
    ctx.globalAlpha = 0.10 + (0.25 * i) / ball.trail.length;
    ctx.fillStyle = COLORS.ball;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Shadow, then the ball with its dark outline and patches.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 6, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.ball;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.ballMark;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = COLORS.ballMark;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 4.5, ball.y - 3, 1.4, 0, Math.PI * 2);
  ctx.arc(ball.x + 4.5, ball.y + 2.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, particles) {
  for (var i = 0; i < particles.length; i++) {
    var p = particles[i];
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}
