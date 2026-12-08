// Lantern Cup — every tuning number, colour and layout rect for the game.
// The match is a night final at the harbour stadium: Ember Foxes (orange,
// the player's team, attacking right) against Frost Wolves (ice blue,
// attacking left). One file holds the numbers so the rest of the code
// reads like the game it plays.

// The canvas is fixed at 1280x720, the size of every screenshot.
var FIELD = { width: 1280, height: 720 };

// The pitch sits inside the stands. Goals stand on its left and right ends.
var PITCH = { x: 64, y: 108, w: 1152, h: 504 };
var GOAL = { mouth: 150, depth: 26 }; // mouth height, and how far the net sticks out
var CENTER = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

// A match lasts three minutes of play. The clock only runs while the ball
// is live, so a goal celebration never eats match time.
var MATCH_SECONDS = 180;
var GOAL_CELEBRATION = 2.6; // seconds the GOAL banner stays up
var KICKOFF_COUNTDOWN = 1.2; // seconds of "KICK-OFF" before play resumes

var TUNING = {
  playerSpeed: 208, // the controlled striker, pixels per second
  sprintMultiplier: 1.32,
  sprintDrain: 24, // stamina per second while sprinting
  sprintRegen: 13, // stamina per second otherwise
  aiSpeed: 186, // outfield AI, slightly slower than a sprinting player
  gkSpeed: 176,
  accel: 14, // how fast a player reaches target velocity (per second)
  ballFriction: 0.85, // exponential damping per second on a rolling ball
  ballStop: 12, // below this speed the ball is treated as still
  shootPower: 660,
  passPower: 430,
  tackleRange: 15, // an opponent this close to the carrier can win the ball
  pickupRange: 16, // a loose ball this close is trapped
  shootRange: 330, // an AI carrier inside this range of the goal will shoot
  dribbleKick: 0.55, // seconds a carrier holds the ball before AI re-decides
};

var COLORS = {
  skyTop: '#0a1230',
  skyBottom: '#101d42',
  stand: '#131c38',
  standEdge: '#1d2a52',
  pitchA: '#2e8b46',
  pitchB: '#2a7f3f',
  line: '#e8f2e4',
  fox: '#ff7a1a', // Ember Foxes — warm orange, the accent colour
  foxDark: '#c85a08',
  foxTrim: '#ffd9a8',
  wolf: '#5fb7e8', // Frost Wolves — cool ice blue
  wolfDark: '#2f7fb0',
  wolfTrim: '#d6efff',
  ball: '#f8f8f2',
  ballMark: '#1c1c22',
  gold: '#ffc53d',
  ink: '#10131c',
  panel: 'rgba(8, 12, 28, 0.82)',
  panelEdge: '#3a4a7a',
  text: '#f4f6ff',
  muted: '#aab6d8',
  flood: '#fff3c4',
};

// The two teams. Names, colours and shirt numbers are original.
var TEAMS = [
  {
    name: 'EMBER FOXES',
    short: 'FOX',
    shirt: COLORS.fox,
    dark: COLORS.foxDark,
    trim: COLORS.foxTrim,
    attacksRight: true,
    numbers: [1, 4, 5, 8, 9],
  },
  {
    name: 'FROST WOLVES',
    short: 'WOLF',
    shirt: COLORS.wolf,
    dark: COLORS.wolfDark,
    trim: COLORS.wolfTrim,
    attacksRight: false,
    numbers: [1, 2, 3, 7, 10],
  },
];

// Where each role lines up for a kick-off, as a fraction of the pitch from
// the team's own goal line. The striker (index 4) takes the kick-off.
var FORMATION = [
  { x: 0.03, y: 0.5 }, // goalkeeper
  { x: 0.20, y: 0.22 }, // defender
  { x: 0.20, y: 0.78 }, // defender
  { x: 0.38, y: 0.5 }, // midfielder
  { x: 0.48, y: 0.5 }, // striker — the player controls this one
];
var ROLES = ['GK', 'DF', 'DF', 'MF', 'ST'];

// Default seed, so a run with no query string replays exactly.
var DEFAULT_SEED = 20261208;
