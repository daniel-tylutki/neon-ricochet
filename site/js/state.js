// Game state shared by every other file: run progress, entity lists, input, best scores.

/* ---------- state ---------- */
// `wave` is the threat level in effect while an enemy is built or updated (set from that enemy's e.lvl).
let state = 'title',
  wave = 1,
  score = 0,
  kills = 0,
  combo = 0,
  comboT = 0;
let level = 1,
  xp = 0,
  pendingLv = 0,
  lvDelay = 0,
  curZone = null,
  activeLair = null,
  popT = 0;
// arena mode: wave number, enemies still waiting to spawn, and the current wave's boss group
let arenaWave = 0,
  queue = [],
  spawnT = 0,
  clearT = 0,
  arenaLair = null;
// progress number that the current mode scales with (level in the world, wave in the arena)
const prog = () => (mode === 'arena' ? arenaWave : level);
let enemies = [],
  bullets = [],
  parts = [],
  rings = [],
  pops = [],
  texts = [],
  gwaves = [],
  spawns = [],
  ghosts = [],
  pickups = [];
let deathT = 0,
  shake = 0,
  hitStop = 0,
  kick = 0,
  flash = 0,
  slowmo = 1,
  banner = 0,
  bannerTxt = '',
  bannerSub = '',
  bannerCol = C.mg,
  demoT = 0;
let lv = {},
  S = {},
  P = {};
const keys = {},
  mouse = { x: 0, y: 0, sx: W / 2, sy: H / 2, down: false };
let autoFire = false,
  touchMode = false,
  dashQ = false,
  joy = null,
  upgReady = 0,
  offer = [];

// Best scores are kept per mode. The arena came first, so it keeps the original storage key
// (and the best score players already had); the open world has its own.
const BEST_KEY = { world: 'neonRicochetBestWorld', arena: 'neonRicochetBest' };
const bests = { world: 0, arena: 0 };
let lastMode = 'world';
try {
  for (const m in BEST_KEY) bests[m] = +localStorage.getItem(BEST_KEY[m]) || 0;
  // a short-lived version saved arena scores under a separate key: fold it in and drop it
  const oldArena = +localStorage.getItem('neonRicochetBestArena') || 0;
  if (oldArena > bests.arena) {
    bests.arena = oldArena;
    localStorage.setItem(BEST_KEY.arena, oldArena);
  }
  localStorage.removeItem('neonRicochetBestArena');
  if (localStorage.getItem('neonRicochetMode') === 'arena') lastMode = 'arena';
} catch (e) {}

function resetPlayer() {
  S = {
    hp: 5,
    maxHp: 5,
    fire: 0.16,
    bspd: 820,
    dmg: 1,
    dmgMul: 1,
    bounces: 2,
    multi: 1,
    pierce: 0,
    br: 5,
    speed: 330,
    dashCd: 0.9,
    amp: 0,
    homing: 0,
    nova: 0,
  };
  P = {
    x: homeX(),
    y: homeY() + (mode === 'arena' ? 120 : 60),
    vx: 0,
    vy: 0,
    r: 14,
    ang: -Math.PI / 2,
    cd: 0,
    dcd: 0,
    dashT: 0,
    inv: 0,
    kick: 0,
    dead: false,
  };
  lv = {};
}
