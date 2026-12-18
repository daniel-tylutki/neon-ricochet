// Constants, small helpers, colours and the arena wall layouts.

const W = 1280,
  H = 720,
  TAU = Math.PI * 2;
// Two game modes share this code:
//  'world': a 3x3 grid of zones plus the Null Sector on top, each the size of the arena (XP, levels, boss lairs)
//  'arena': a single screen with endless waves and an upgrade after each wave
// mode is the one whose geometry is loaded right now; WW/WH are that geometry's size.
let mode = 'world',
  WW = W * 3,
  WH = H * 3;
const $ = id => document.getElementById(id);
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerpA = (a, b, t) => {
  const d = ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return a + d * Math.min(1, t);
};
// remove items in place (no new array each frame, so less garbage-collection stutter)
const prune = (arr, keep) => {
  let j = 0;
  for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i];
  arr.length = j;
  return arr;
};
const midi = n => 440 * 2 ** ((n - 69) / 12);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Tube colours, after real sign gases and phosphors (the same values as the CSS custom properties).
const C = {
  cy: '#34f5d6', // turquoise phosphor: the player
  mg: '#ff4fa8', // rose phosphor
  yel: '#ffb93b', // amber
  lime: '#8cff6a', // green phosphor
  ora: '#ff7a2e',
  vio: '#b07cff',
  red: '#ff4b2b', // pure neon gas: anything that hurts you
  pink: '#ff6fae',
  white: '#ffffff',
  blue: '#5b86ff', // argon: the walls
};
const BOARD = '#0a1418'; // the lacquered sign board behind everything
// shot colour by number of bounces so far
const BC = [C.cy, '#7fb2ff', C.vio, C.mg, C.pink, C.yel];
const HEAL = '#7dffb0';
// the hot centre of a lit tube: the tube's colour pushed most of the way to white
const tubeCores = {};
function tubeCore(col) {
  if (tubeCores[col]) return tubeCores[col];
  const n = parseInt(col.slice(1), 16),
    mix = v => Math.round(v + (255 - v) * 0.72);
  const r = mix(n >> 16),
    g = mix((n >> 8) & 255),
    b = mix(n & 255);
  return (tubeCores[col] = `rgb(${r},${g},${b})`);
}
const A = { x0: 24, y0: 24, x1: WW - 24, y1: WH - 24 };
const LAYOUTS = [
  [],
  [
    { x: 300, y: 190, w: 56, h: 56 },
    { x: 924, y: 190, w: 56, h: 56 },
    { x: 300, y: 474, w: 56, h: 56 },
    { x: 924, y: 474, w: 56, h: 56 },
  ],
  [
    { x: 560, y: 332, w: 160, h: 56 },
    { x: 190, y: 120, w: 44, h: 170 },
    { x: 1046, y: 430, w: 44, h: 170 },
  ],
  [
    { x: 612, y: 110, w: 56, h: 130 },
    { x: 612, y: 480, w: 56, h: 130 },
    { x: 200, y: 332, w: 150, h: 56 },
    { x: 930, y: 332, w: 150, h: 56 },
  ],
  [
    { x: 420, y: 150, w: 440, h: 40 },
    { x: 420, y: 530, w: 440, h: 40 },
  ],
];
