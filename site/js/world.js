// Open-world zones, wall geometry, and switching geometry between the two modes.

/* ---------- world: zones, walls ---------- */
// The world is a 3x3 block of zones with one more zone, the Null Sector, sticking out above the top
// middle (so the map reads as a house or pentagon shape). Grid rows run 0-3; the two empty cells beside
// the Null Sector are solid (VOID_CELLS).
// danger: 0 for the Hub, 1 for the edge zones, 2 for the boss corners, 3 for the Null Sector. It adds to
// enemy threat.
const WCOLS = 3,
  WROWS = 4,
  WORLD_W = W * WCOLS,
  WORLD_H = H * WROWS;
const ZDEF = {
  '1,0': {
    name: 'Null Sector',
    col: '#ff3df2',
    pool: ['weaver', 'dart', 'splitter'],
    layout: 3,
    boss: 'glitch',
    danger: 3,
  },
  '1,2': { name: 'The Hub', col: C.cy, pool: ['drone', 'drone', 'weaver'], layout: 1 },
  '1,1': { name: 'Gale Reach', col: C.yel, pool: ['weaver', 'dart', 'drone'], layout: 2 },
  '2,2': { name: 'Battery Yards', col: C.vio, pool: ['turret', 'drone', 'dart'], layout: 3 },
  '1,3': { name: 'Fracture Fields', col: C.mg, pool: ['splitter', 'drone', 'weaver'], layout: 4 },
  '0,2': { name: 'The Bulwarks', col: '#3dffc5', pool: ['bulwark', 'turret', 'weaver'], layout: 3 },
  '0,1': { name: "Warden's Keep", col: C.red, pool: ['drone', 'turret'], layout: 1, boss: 'warden' },
  '2,1': { name: 'Striker Run', col: C.ora, pool: ['dart', 'weaver'], layout: 1, boss: 'striker' },
  '2,3': { name: 'Reactor Core', col: C.vio, pool: ['turret', 'splitter'], layout: 1, boss: 'reactor' },
  '0,3': { name: 'Twin Hollow', col: C.yel, pool: ['weaver', 'splitter'], layout: 1, boss: 'twins' },
};
const ZONES = [],
  ZGRID = []; // grid cell (row * WCOLS + col) -> zone, or null for a solid cell
for (let cy = 0; cy < WROWS; cy++)
  for (let cx = 0; cx < WCOLS; cx++) {
    const def = ZDEF[cx + ',' + cy];
    if (!def) {
      ZGRID.push(null);
      continue;
    }
    const z = {
      i: ZONES.length,
      cx,
      cy,
      x: cx * W,
      y: cy * H,
      danger: (cx !== 1) + (cy !== 2),
      respT: 0,
      ...def,
    };
    ZONES.push(z);
    ZGRID.push(z);
  }
const cellZone = (cx, cy) => (cx < 0 || cy < 0 || cx >= WCOLS || cy >= WROWS ? null : ZGRID[cy * WCOLS + cx]);
const HUB = cellZone(1, 2);
// nothing can stand in a solid cell, but just in case, a point there counts as the zone below it
const zoneAt = (x, y) => {
  const cx = clamp(Math.floor(x / W), 0, WCOLS - 1);
  for (let cy = clamp(Math.floor(y / H), 0, WROWS - 1); cy < WROWS; cy++) {
    const z = cellZone(cx, cy);
    if (z) return z;
  }
  return HUB;
};
const inZone = (z, x, y) => x >= z.x && x < z.x + W && y >= z.y && y < z.y + H;

const WORLD_OBS = [];
for (const z of ZONES)
  for (const R of LAYOUTS[z.layout]) WORLD_OBS.push({ x: z.x + R.x, y: z.y + R.y, w: R.w, h: R.h });
// the solid cells: one block each, drawn as part of the outer wall
const VOID_CELLS = [];
for (let cy = 0; cy < WROWS; cy++)
  for (let cx = 0; cx < WCOLS; cx++)
    if (!cellZone(cx, cy)) {
      const R = { x: cx * W, y: cy * H, w: W, h: H, wall: 1, void: 1 };
      VOID_CELLS.push(R);
      WORLD_OBS.push(R);
    }
// walls between neighbouring zones, each with a doorway in the middle (none next to a solid cell)
for (let cy = 0; cy < WROWS; cy++)
  for (let cx = 1; cx < WCOLS; cx++) {
    if (!cellZone(cx - 1, cy) || !cellZone(cx, cy)) continue;
    const bx = cx * W,
      y0 = cy * H,
      m = y0 + H / 2,
      g = 130;
    WORLD_OBS.push(
      { x: bx - 14, y: y0, w: 28, h: m - g - y0, wall: 1 },
      { x: bx - 14, y: m + g, w: 28, h: y0 + H - m - g, wall: 1 },
    );
  }
for (let cy = 1; cy < WROWS; cy++)
  for (let cx = 0; cx < WCOLS; cx++) {
    if (!cellZone(cx, cy - 1) || !cellZone(cx, cy)) continue;
    const by = cy * H,
      x0 = cx * W,
      m = x0 + W / 2,
      g = 170;
    WORLD_OBS.push(
      { x: x0, y: by - 14, w: m - g - x0, h: 28, wall: 1 },
      { x: m + g, y: by - 14, w: x0 + W - m - g, h: 28, wall: 1 },
    );
  }
// in the arena, enemies belong to this single pseudo-zone (index -1)
const ARENA_Z = { i: -1, x: 0, y: 0, danger: 0, name: 'Arena', col: C.mg };
const zoneOf = i => (i < 0 ? ARENA_Z : ZONES[i]);
// spatial buckets so collision only tests obstacles near the object
const BS = 320;
let obstacles = [],
  BX = 1,
  BY = 1,
  buckets = [[]],
  mmBase = null;
// load a set of obstacles and the size of the playfield (the outer wall sits 24px inside it)
function setGeometry(m, obs, ww, wh) {
  mode = m;
  obstacles = obs;
  WW = ww;
  WH = wh;
  A.x1 = ww - 24;
  A.y1 = wh - 24;
  BX = Math.ceil(WW / BS);
  BY = Math.ceil(WH / BS);
  buckets = Array.from({ length: BX * BY }, () => []);
  for (const R of obstacles) {
    const m = 90;
    for (
      let by = Math.max(0, Math.floor((R.y - m) / BS));
      by <= Math.min(BY - 1, Math.floor((R.y + R.h + m) / BS));
      by++
    )
      for (
        let bx = Math.max(0, Math.floor((R.x - m) / BS));
        bx <= Math.min(BX - 1, Math.floor((R.x + R.w + m) / BS));
        bx++
      )
        buckets[by * BX + bx].push(R);
  }
}
const arenaLayout = n => LAYOUTS[n].map(R => ({ ...R }));
setGeometry('world', WORLD_OBS, WORLD_W, WORLD_H);
const nearObs = (x, y) =>
  buckets[clamp(Math.floor(y / BS), 0, BY - 1) * BX + clamp(Math.floor(x / BS), 0, BX - 1)];
