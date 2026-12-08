// Seeded RNG (mulberry32). Every gameplay decision, crowd seat and star
// comes from a seeded stream, never from Math.random, so the same seed
// replays the same match and the same screenshots.

// mulberry32 — small, fast, good enough for a game.
function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A number in [min, max) from a stream.
function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array from a stream.
function randPick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}
