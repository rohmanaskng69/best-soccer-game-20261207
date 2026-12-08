// The stadium that never changes during a match: the night sky, the
// floodlight towers, and the crowd in the stands. Built once from a seed,
// so the same seed paints the same stadium every time.

// One spectator: a seat in the stands, a shirt colour, and a jump phase
// for when the crowd celebrates a goal.
function makeCrowd(rng) {
  var crowd = [];
  var palette = ['#e8d8b0', '#c9d6ea', '#e8a87c', '#9fc6e8', '#f2e6c9', '#b8c4de', '#e8c9a0', '#8fb8d8'];
  // Top and bottom stands, two rows each; the sides stay open for the goals.
  var bands = [
    { y0: 70, y1: 102, rows: 2 },
    { y0: 618, y1: 700, rows: 3 },
  ];
  for (var b = 0; b < bands.length; b++) {
    var band = bands[b];
    for (var r = 0; r < band.rows; r++) {
      var y = band.y0 + ((band.y1 - band.y0) * (r + 0.5)) / band.rows;
      var count = Math.floor(PITCH.w / 15);
      for (var i = 0; i < count; i++) {
        crowd.push({
          x: PITCH.x + 8 + (i + 0.5) * ((PITCH.w - 16) / count) + randRange(rng, -3, 3),
          y: y + randRange(rng, -2, 2),
          color: randPick(rng, palette),
          phase: rng() * Math.PI * 2,
          size: randRange(rng, 3.2, 5.2),
        });
      }
    }
  }
  return crowd;
}

// Stars above the stadium roofline, dimmer the lower they sit.
function makeStars(rng) {
  var stars = [];
  for (var i = 0; i < 90; i++) {
    stars.push({
      x: rng() * FIELD.width,
      y: rng() * 62,
      r: randRange(rng, 0.6, 1.8),
      a: randRange(rng, 0.25, 0.9),
    });
  }
  return stars;
}

// Four floodlight towers, one past each corner of the pitch.
function makeFloodlights() {
  return [
    { x: 30, y: 78 }, { x: FIELD.width - 30, y: 78 },
    { x: 30, y: FIELD.height - 78 }, { x: FIELD.width - 30, y: FIELD.height - 78 },
  ];
}

// Builds the static stadium from a seed. The crowd and stars are drawn
// from their own streams, so adding a spectator never moves a star.
function buildWorld(seed) {
  var rng = mulberry32(seed);
  var crowdRng = mulberry32(seed + 101);
  var starRng = mulberry32(seed + 202);
  return {
    seed: seed,
    rng: rng,
    crowd: makeCrowd(crowdRng),
    stars: makeStars(starRng),
    lights: makeFloodlights(),
  };
}
