// Boot and the game loop. Reads ?shot and ?seed from the URL: a shot name
// stages that moment of the match, paints twice and sets window.__shotReady
// for the screenshot tool. Without a shot, the game runs live for a player.
//
// The loop is a fixed 1/60 step with an accumulator, so the simulation
// never depends on the frame rate; rendering only reads state.

// Fits the 1280x720 field into the window, keeping the aspect.
function fitCanvas(canvas) {
  var scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = Math.floor(FIELD.width * scale) + 'px';
  canvas.style.height = Math.floor(FIELD.height * scale) + 'px';
}

function main() {
  var canvas = document.getElementById('game');
  if (!canvas) return;
  var ctx = canvas.getContext('2d', { alpha: false });
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || String(DEFAULT_SEED), 10);
  if (!Number.isFinite(seed)) seed = DEFAULT_SEED;
  var shotName = params.get('shot') || '';

  var world = buildWorld(seed);
  var state = freshState(seed);
  var input = freshInput();
  attachInput(canvas, input, function () { ensureAudio(); });

  fitCanvas(canvas);
  window.addEventListener('resize', function () { fitCanvas(canvas); });

  // The readiness seam the screenshot tool waits on.
  window.__GAME__ = { ready: false, frame: 0, state: 'title' };
  var startTime = performance.now();

  if (shotName) {
    // A staged screenshot: freeze the moment, paint twice, signal ready.
    stageShot(state, world, shotName);
    drawFrame(ctx, state, world, 1.5);
    drawFrame(ctx, state, world, 1.5);
    window.__GAME__.ready = true;
    window.__GAME__.frame = 10;
    window.__GAME__.state = state.phase;
    window.__shotReady = true;
    return;
  }

  // Live play: a fixed-step loop, so the physics never depends on the frame.
  var last = performance.now();
  var acc = 0;
  var STEP = 1 / 60;
  var MAX_STEPS = 5;
  function tick(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (input.restart && state.phase === 'fulltime') {
      state = freshState(seed);
      input.restart = false;
    }
    if (input.start && state.phase === 'title') {
      startMatch(state);
      input.start = false;
    }
    // A click on the title screen also kicks off.
    if (input.click && state.phase === 'title') {
      startMatch(state);
      input.click = null;
    }
    acc += dt;
    var steps = 0;
    while (acc >= STEP && steps < MAX_STEPS) {
      stepState(state, world, input, STEP);
      acc -= STEP;
      steps++;
    }
    if (steps === MAX_STEPS) acc = 0; // dump the backlog, never spiral
    drainSounds(state);
    drawFrame(ctx, state, world, (now - startTime) / 1000);
    window.__GAME__.frame++;
    window.__GAME__.state = state.phase;
    window.__GAME__.score = state.score.slice();
    window.__GAME__.time = state.time;
    window.__GAME__.ready = true;
    requestAnimationFrame(tick);
  }
  drawFrame(ctx, state, world, 0);
  window.__GAME__.ready = true;
  requestAnimationFrame(tick);
}

main();
