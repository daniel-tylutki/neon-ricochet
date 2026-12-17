// Open-world zones, wall geometry, and switching geometry between the two modes.

/* ---------- world: zones, walls ---------- */
// danger: 0 for the Hub, 1 for the edge zones, 2 for the boss corners. It adds to enemy threat.
const ZDEF = {
  '1,1': { name: 'The Hub', col: C.cy, pool: ['drone', 'drone', 'weaver'], layout: 1 },
  '1,0': { name: 'Gale Reach', col: C.yel, pool: ['weaver', 'dart', 'drone'], layout: 2 },
  '2,1': { name: 'Battery Yards', col: C.vio, pool: ['turret', 'drone', 'dart'], layout: 3 },
  '1,2': { name: 'Fracture Fields', col: C.mg, pool: ['splitter', 'drone', 'weaver'], layout: 4 },
  '0,1': { name: 'The Bulwarks', col: '#3dffc5', pool: ['bulwark', 'turret', 'weaver'], layout: 3 },
  '0,0': { name: "Warden's Keep", col: C.red, pool: ['drone', 'turret'], layout: 1, boss: 'warden' },
  '2,0': { name: 'Striker Run', col: C.ora, pool: ['dart', 'weaver'], layout: 1, boss: 'striker' },
  '2,2': { name: 'Reactor Core', col: C.vio, pool: ['turret', 'splitter'], layout: 1, boss: 'reactor' },
  '0,2': { name: 'Twin Hollow', col: C.yel, pool: ['weaver', 'splitter'], layout: 1, boss: 'twins' },
};
const ZONES = [];
for (let cy = 0; cy < 3; cy++)
  for (let cx = 0; cx < 3; cx++)
    ZONES.push({
      i: ZONES.length,
      cx,
      cy,
      x: cx * W,
      y: cy * H,
      danger: (cx !== 1) + (cy !== 1),
      respT: 0,
      ...ZDEF[cx + ',' + cy],
    });
const HUB = ZONES[4];
const zoneAt = (x, y) => ZONES[clamp(Math.floor(y / H), 0, 2) * 3 + clamp(Math.floor(x / W), 0, 2)];
const inZone = (z, x, y) => x >= z.x && x < z.x + W && y >= z.y && y < z.y + H;

const WORLD_OBS = [];
for (const z of ZONES)
  for (const R of LAYOUTS[z.layout]) WORLD_OBS.push({ x: z.x + R.x, y: z.y + R.y, w: R.w, h: R.h });
// walls between zones, each with a doorway in the middle
for (const bx of [W, 2 * W])
  for (let cy = 0; cy < 3; cy++) {
    const y0 = cy * H,
      m = y0 + H / 2,
      g = 130;
    WORLD_OBS.push(
      { x: bx - 14, y: y0, w: 28, h: m - g - y0, wall: 1 },
      { x: bx - 14, y: m + g, w: 28, h: y0 + H - m - g, wall: 1 },
    );
  }
for (const by of [H, 2 * H])
  for (let cx = 0; cx < 3; cx++) {
    const x0 = cx * W,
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
setGeometry('world', WORLD_OBS, W * 3, H * 3);
const nearObs = (x, y) =>
  buckets[clamp(Math.floor(y / BS), 0, BY - 1) * BX + clamp(Math.floor(x / BS), 0, BX - 1)];
