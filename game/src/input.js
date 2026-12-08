// Lantern Cup — keyboard and mouse. WASD or arrows to move, Shift to
// sprint, Space to shoot, X to pass, click to shoot toward the pointer,
// Enter to kick off, R to play again. Keys are held state; shoot, pass,
// click, start and restart are one-shot flags the simulation consumes.

// The keys the game listens to, so the page never scrolls while playing.
var GAME_KEYS = [
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ',
  'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', 'Shift', 'x', 'X', 'Enter', 'r', 'R',
];

function freshInput() {
  return {
    up: false, down: false, left: false, right: false,
    sprint: false,
    shoot: false, pass: false, click: null,
    start: false, restart: false,
  };
}

function attachInput(canvas, input, onFirstGesture) {
  var gestured = false;
  function gesture() {
    if (!gestured) {
      gestured = true;
      if (onFirstGesture) onFirstGesture();
    }
  }
  function key(e, down) {
    if (GAME_KEYS.indexOf(e.key) !== -1) e.preventDefault();
    gesture();
    var k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') input.up = down;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') input.down = down;
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = down;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = down;
    else if (k === 'Shift') input.sprint = down;
    else if (down && k === ' ') input.shoot = true;
    else if (down && (k === 'x' || k === 'X')) input.pass = true;
    else if (down && k === 'Enter') input.start = true;
    else if (down && (k === 'r' || k === 'R')) input.restart = true;
  }
  window.addEventListener('keydown', function (e) { key(e, true); });
  window.addEventListener('keyup', function (e) { key(e, false); });
  canvas.addEventListener('mousedown', function (e) {
    gesture();
    var rect = canvas.getBoundingClientRect();
    var scaleX = canvas.width / rect.width;
    var scaleY = canvas.height / rect.height;
    input.click = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  });
  // A click anywhere also counts as the gesture that starts audio.
  window.addEventListener('pointerdown', gesture);
}
