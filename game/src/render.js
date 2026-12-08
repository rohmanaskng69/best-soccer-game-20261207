// Lantern Cup — a frame: the stadium, the match, the scoreboard and the
// banners. Rendering only reads state; it never changes it.

// mm:ss from seconds left.
function clockText(seconds) {
  var s = Math.max(0, Math.ceil(seconds));
  var m = Math.floor(s / 60);
  var r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

function drawScoreboard(ctx, state) {
  var w = 460;
  var h = 52;
  var x = (FIELD.width - w) / 2;
  var y = 8;
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Foxes on the left in orange, Wolves on the right in blue, the clock
  // between the scores — the same layout on every screen.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.fox;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('FOX', x + 118, y + h / 2 - 9);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('EMBER', x + 118, y + h / 2 + 11);
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.wolf;
  ctx.fillText('WOLF', x + w - 118, y + h / 2 - 9);
  ctx.fillStyle = COLORS.text;
  ctx.fillText('FROST', x + w - 118, y + h / 2 + 11);
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(state.score[0] + '  —  ' + state.score[1], x + w / 2, y + h / 2 - 6);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(clockText(state.time), x + w / 2, y + h / 2 + 16);
  // "LANTERN CUP • FINAL" sits above the pitch, left of the board.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.muted;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('LANTERN CUP  •  FINAL', 24, 30);
  ctx.textAlign = 'right';
  ctx.fillText(state.phase === 'playing' ? '3:00 MATCH' : 'NIGHT AT HARBOUR STADIUM', FIELD.width - 24, 30);
}

function drawStamina(ctx, state) {
  var player = null;
  for (var i = 0; i < state.players.length; i++) {
    if (state.players[i].controlled) player = state.players[i];
  }
  if (!player) return;
  var x = 24;
  var y = FIELD.height - 40;
  var w = 190;
  var h = 12;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x - 10, y - 26, w + 20, 44, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPRINT  —  #9 ASH', x, y - 12);
  ctx.fillStyle = '#1a2447';
  ctx.fillRect(x, y, w, h);
  var frac = player.stamina / 100;
  ctx.fillStyle = frac > 0.35 ? COLORS.gold : '#e05a4e';
  ctx.fillRect(x, y, w * frac, h);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
}

function drawHints(ctx, state) {
  if (state.phase !== 'playing' && state.phase !== 'kickoff') return;
  var hint = 'WASD / ARROWS move   •   SHIFT sprint   •   SPACE shoot   •   X pass   •   CLICK shoot there';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  var w = ctx.measureText(hint).width;
  var x = FIELD.width - 24;
  var y = FIELD.height - 22;
  ctx.fillStyle = 'rgba(8, 12, 28, 0.78)';
  roundRect(ctx, x - w - 14, y - 13, w + 28, 26, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.text;
  ctx.fillText(hint, x, y);
}

function drawBanner(ctx, title, sub) {
  ctx.fillStyle = 'rgba(8, 12, 28, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(title, FIELD.width / 2, FIELD.height / 2 - 34);
  if (sub) {
    ctx.fillStyle = COLORS.text;
    ctx.font = '22px sans-serif';
    ctx.fillText(sub, FIELD.width / 2, FIELD.height / 2 + 26);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6, 10, 24, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 76px sans-serif';
  ctx.fillText('LANTERN CUP', FIELD.width / 2, 218);
  ctx.fillStyle = COLORS.text;
  ctx.font = '28px sans-serif';
  ctx.fillText('Ember Foxes  vs  Frost Wolves  —  a night final at Harbour Stadium', FIELD.width / 2, 282);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = COLORS.fox;
  ctx.fillText('You are #9 Ash, the Foxes striker.', FIELD.width / 2, 348);
  ctx.fillStyle = COLORS.text;
  ctx.font = '20px sans-serif';
  ctx.fillText('WASD / arrows to run  •  SHIFT to sprint  •  SPACE to shoot  •  X to pass  •  CLICK to shoot there', FIELD.width / 2, 396);
  ctx.fillText('Three minutes. Most goals wins the cup.', FIELD.width / 2, 428);
  // A pressable-looking button, even though any key starts the match.
  ctx.fillStyle = COLORS.fox;
  roundRect(ctx, FIELD.width / 2 - 170, 472, 340, 58, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PRESS ENTER TO KICK OFF', FIELD.width / 2, 502);
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(6, 10, 24, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('FULL-TIME', FIELD.width / 2, 216);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(state.result, FIELD.width / 2, 282);
  ctx.font = '28px sans-serif';
  ctx.fillText('Ember Foxes  ' + state.score[0] + ' — ' + state.score[1] + '  Frost Wolves', FIELD.width / 2, 332);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('Shots: Foxes ' + state.shots[0] + ' — Wolves ' + state.shots[1] + '    •    Passes: Foxes ' + state.passes[0] + ' — Wolves ' + state.passes[1], FIELD.width / 2, 378);
  ctx.fillStyle = COLORS.fox;
  roundRect(ctx, FIELD.width / 2 - 150, 424, 300, 54, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('PRESS R TO PLAY AGAIN', FIELD.width / 2, 452);
}

// A rounded rectangle path, filled or stroked by the caller.
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// One frame: stadium, pitch, players, ball, HUD, banners.
function drawFrame(ctx, state, world, time) {
  drawSky(ctx, world);
  drawStands(ctx, world, state.crowdExcite, time);
  drawFloodlights(ctx, world);
  drawPitch(ctx);
  drawGoals(ctx);
  // Players sort by y so lower ones draw over higher ones.
  var sorted = state.players.slice().sort(function (a, b) { return a.y - b.y; });
  for (var i = 0; i < sorted.length; i++) drawPlayer(ctx, sorted[i], time);
  drawBall(ctx, state.ball);
  drawParticles(ctx, state.particles);
  drawScoreboard(ctx, state);
  drawStamina(ctx, state);
  drawHints(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'goal') {
    var scorerName = state.scorer === 0 ? 'EMBER FOXES' : 'FROST WOLVES';
    drawBanner(ctx, 'GOAL!', scorerName + '  ' + state.score[0] + ' — ' + state.score[1]);
  } else if (state.phase === 'kickoff') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('KICK-OFF', FIELD.width / 2, FIELD.height / 2 - 120);
  } else if (state.phase === 'fulltime') {
    drawFullTime(ctx, state);
  }
}
