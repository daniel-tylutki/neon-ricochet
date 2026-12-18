// Enemy stats, behaviour, damage, kills and delayed spawns. Bosses live in bosses.js.

/* ---------- enemies ---------- */
// Enemy health by threat level: linear growth up to 12, then roughly quartic. Cubic was still too easy late
// on (75x base at threat 50) and the old exponential curve unkillable (about 1200x); this gives about 6x at
// threat 20, 24x at 30, 71x at 40 and 172x at 50.
const hpScale = w => {
  const x = Math.max(0, w - 12);
  return (1 + (w - 1) * 0.1) * (1 + x * 0.08 + x * x * 0.006 + x * x * x * 0.0003);
};
const spdScale = w => 1 + Math.min(0.45, (w - 1) * 0.01);
const eliteChance = w => (w < 14 ? 0 : Math.min(0.35, (w - 13) * 0.02));
// Threat of new enemies = your level + 3 per danger step of the zone they live in (the wave number in the arena)
const threatOf = z => (mode === 'arena' ? arenaWave : level + z.danger * 3);
// Arena: a boss every BOSS_EVERY waves, cycling through these in order (wave 10, 20, 30, 40, 50, then repeat)
const BOSS_EVERY = 10;
const BOSSES = ['warden', 'striker', 'reactor', 'twins', 'glitch'];
const isBossWave = w => w % BOSS_EVERY === 0;
const bossKind = w => BOSSES[(Math.max(1, Math.round(w / BOSS_EVERY)) - 1) % BOSSES.length];
const BOSS_INFO = {
  warden: { name: 'The Warden', col: C.red, hint: 'Its shield orbs reflect shots. Bank around them.' },
  striker: {
    name: 'The Striker',
    col: C.ora,
    hint: 'It charges and ricochets off walls. Hit it hard while it recovers.',
  },
  reactor: {
    name: 'The Reactor',
    col: C.vio,
    hint: 'Shoot through the gaps in its shield. Stay out of the beams.',
  },
  twins: {
    name: 'The Twins',
    col: C.yel,
    hint: 'Never cross the tether between them. Kill one to break it.',
  },
  glitch: {
    name: 'The Glitch',
    col: '#ff3df2',
    hint: 'It moves through walls and blinks to the flickering marker. Keep moving.',
  },
};
function makeEnemy(type, x, y, size, elite, opt) {
  const e = {
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      t: rnd(10),
      flash: 0,
      rot: rnd(TAU),
      size: size || 0,
      state: 0,
      st: 0,
    },
    hs = hpScale(wave),
    sm = spdScale(wave);
  switch (type) {
    case 'drone':
      e.size = size || 2;
      e.r = e.size === 2 ? 18 : 11;
      e.hp = (e.size === 2 ? 3 : 1) * hs;
      e.col = C.lime;
      e.score = e.size === 2 ? 100 : 50;
      e.spd = (e.size === 2 ? 115 : 165) * sm;
      break;
    case 'weaver':
      e.r = 10;
      e.hp = hs;
      e.col = C.yel;
      e.score = 60;
      e.spd = 220 * sm;
      break;
    case 'dart':
      e.r = 15;
      e.hp = 3 * hs;
      e.col = C.ora;
      e.score = 150;
      e.st = rnd(1, 2);
      e.spd = 640 * sm;
      break;
    case 'turret':
      e.r = 20;
      e.hp = 6 * hs;
      e.col = C.vio;
      e.score = 200;
      e.st = rnd(1.5, 2.5);
      e.burst = 0;
      e.bt = 0;
      break;
    case 'splitter':
      e.size = size || 3;
      e.r = [0, 12, 20, 30][e.size];
      e.hp = [0, 1, 3, 7][e.size] * hs;
      e.col = C.mg;
      e.score = [0, 40, 90, 220][e.size];
      e.spd = [0, 150, 95, 60][e.size] * sm;
      break;
    case 'bulwark':
      e.r = 24;
      e.hp = 12 * hs;
      e.col = '#3dffc5';
      e.score = 400;
      e.spd = 80 * sm;
      e.rot = Math.atan2(P.y - y, P.x - x);
      break;
    case 'hive':
      e.r = 28;
      e.hp = 16 * hs;
      e.col = C.blue;
      e.score = 500;
      e.st = rnd(1.5, 2.5);
      break;
    case 'boss': {
      const kind = (opt && opt.kind) || 'warden';
      e.kind = kind;
      e.hp = (60 + wave * 10) * hs;
      e.score = 5000;
      e.phase = 0;
      e.name = BOSS_INFO[kind].name;
      if (kind === 'warden') {
        e.r = 56;
        e.col = C.red;
        e.st = 2;
        e.orbA = 0;
        e.orbs = [];
        e.spiral = 0;
        e.sp = 0;
        e.fan = 0;
        e.ft = 0;
      } else if (kind === 'striker') {
        e.r = 42;
        e.hp *= 0.85;
        e.col = C.ora;
        e.st = 1.6;
        e.rot = Math.atan2(P.y - y, P.x - x);
        e.hits = 0;
        e.maxHits = 2;
        e.tr = 0;
        e.stops = 0;
      } else if (kind === 'reactor') {
        e.r = 46;
        e.hp *= 0.55;
        e.col = C.vio;
        e.st = 1.8;
        e.shA = 0;
        e.bState = 0;
        e.bT = 0;
        e.beamA = 0;
        e.nb = 2;
        e.bDir = 1;
        e.pulses = 0;
        e.pt = 0;
        e.spray = 0;
        e.sp = 0;
      } else if (kind === 'glitch') {
        e.r = 40;
        e.hp *= 0.7;
        e.col = '#ff3df2';
        e.st = 1.6;
        e.bState = 0;
        e.bT = 0;
        e.bx = x;
        e.by = y;
        e.spray = 0;
        e.sp = 0;
        e.cross = 0;
        e.ct = 0;
        e.jx = 0;
        e.jy = 0;
      } else {
        e.r = 38;
        e.hp *= 0.6;
        e.twin = opt.twin || 0;
        e.col = e.twin ? C.mg : C.yel;
        e.name = e.twin ? 'Luna' : 'Sol';
        e.score = 3000;
        e.st = rnd(1, 2);
        e.sp = 0;
        e.tc = 0;
        e.tether = 0;
        e.enraged = false;
      }
      break;
    }
  }
  if (elite && type !== 'boss') {
    e.elite = true;
    e.hp *= 2.5;
    e.r *= 1.2;
    e.score *= 3;
    if (e.spd) e.spd *= 1.15;
  }
  e.maxHp = e.hp;
  return e;
}
// create an enemy that belongs to zone z (threat comes from the zone unless o.lvl is given)
function addEnemy(z, type, x, y, o = {}) {
  wave = o.lvl || threatOf(z);
  const e = makeEnemy(type, x, y, o.size, o.elite, o);
  e.lvl = wave;
  e.zone = z.i;
  e.hx = x;
  e.hy = y;
  e.aggro = !!o.aggro;
  e.wt = 0;
  enemies.push(e);
  return e;
}
function steer(e, tx, ty, k) {
  k = Math.min(1, k);
  e.vx += (tx - e.vx) * k;
  e.vy += (ty - e.vy) * k;
}
function fireEnemy(x, y, a, spd) {
  bullets.push({ en: true, x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 6, life: 6 });
  sfx('eshoot');
}
// An idle enemy notices the ship within NOTICE_R if no wall blocks its view, then chases it until the ship
// is more than LOSE_R away (open world only; the arena is small enough that everything always chases).
// From the middle of a zone (360 from its top and bottom walls) nothing in the next zone can notice the ship.
const NOTICE_R = 350,
  LOSE_R = 750;
// wake an enemy and any idle pack-mates around it that are still within range of the ship
function aggroEnemy(e) {
  e.aggro = true;
  for (const o of enemies)
    if (
      !o.aggro &&
      !o.dead &&
      o.type !== 'boss' &&
      Math.abs(o.x - e.x) < 280 &&
      Math.abs(o.y - e.y) < 280 &&
      (o.x - P.x) ** 2 + (o.y - P.y) ** 2 < LOSE_R * LOSE_R
    )
      o.aggro = true;
}
const zoneClamp = (e, x, y) => {
  const z = zoneOf(e.zone);
  return [clamp(x, z.x + 60, z.x + W - 60), clamp(y, z.y + 60, z.y + H - 60)];
};

function updEnemy(e, dt) {
  e.t += dt;
  e.flash = Math.max(0, e.flash - dt * 6);
  const dx = P.x - e.x,
    dy = P.y - e.y,
    d = Math.hypot(dx, dy) || 1,
    toP = Math.atan2(dy, dx);
  if (e.type === 'boss' && !e.aggro) {
    // dormant boss: drift back to its post and recover
    const hx = e.hx - e.x,
      hy = e.hy - e.y,
      hl = Math.hypot(hx, hy) || 1;
    steer(e, (hx / hl) * Math.min(160, hl), (hy / hl) * Math.min(160, hl), dt * 2);
    e.rot += dt * 0.3;
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.12 * dt);
    e.state = 0;
    e.bState = 0;
    e.tether = 0;
    e.spiral = 0;
    e.fan = 0;
    e.pulses = 0;
    e.spray = 0;
    if (e.orbs) e.orbs = [];
    e.cross = 0;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.kind === 'glitch') glitchBounds(e);
    else collide(e, e.r, false);
    return;
  }
  if (e.aggro && mode === 'world' && e.type !== 'boss' && d > LOSE_R) {
    // the ship got away: give up and wander around where it is now, counted in the zone it ended up in
    e.aggro = false;
    e.wx = undefined;
    e.hx = e.x;
    e.hy = e.y;
    e.zone = zoneAt(e.x, e.y).i;
  }
  if (!e.aggro) {
    if (d < NOTICE_R && !P.dead && clearPath(e.x, e.y, P.x, P.y, 2)) aggroEnemy(e);
    else {
      // idle: wander around home
      e.wt -= dt;
      if (e.wt <= 0 || e.wx === undefined) {
        e.wt = rnd(2, 4.5);
        const a = rnd(TAU),
          r = rnd(0, 170);
        e.wx = e.hx + Math.cos(a) * r;
        e.wy = e.hy + Math.sin(a) * r;
      }
      const wx = e.wx - e.x,
        wy = e.wy - e.y,
        wl = Math.hypot(wx, wy) || 1,
        sp = wl > 300 ? 120 : wl > 12 ? 45 : 0;
      steer(e, (wx / wl) * sp, (wy / wl) * sp, dt * 2);
      if (e.type === 'weaver' || e.type === 'dart') {
        if (Math.hypot(e.vx, e.vy) > 5) e.rot = Math.atan2(e.vy, e.vx);
      } else e.rot += dt * 0.8;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      collide(e, e.r, false);
      return;
    }
  }
  // where to head: straight at the ship when the way is clear, else the next waypoint around the walls
  let mx = dx,
    my = dy,
    md = d,
    toM = toP;
  if (e.type !== 'boss') {
    navTarget(e, dt);
    mx = e.navX - e.x;
    my = e.navY - e.y;
    md = Math.hypot(mx, my) || 1;
    toM = Math.atan2(my, mx);
  }
  const lost = e.type !== 'boss' && !e.navSee;
  let bounce = false;
  switch (e.type) {
    case 'drone':
      steer(e, (mx / md) * e.spd, (my / md) * e.spd, dt * 2.5);
      e.rot += dt * 2;
      break;
    case 'weaver': {
      // weaves less while finding its way round a wall
      const a = toM + Math.sin(e.t * 5) * (lost ? 0.35 : 0.9);
      steer(e, Math.cos(a) * e.spd, Math.sin(a) * e.spd, dt * 4);
      e.rot = Math.atan2(e.vy, e.vx);
      bounce = true;
      break;
    }
    case 'dart':
      e.st -= dt;
      if (e.state === 0) {
        e.rot = lerpA(e.rot, toM, dt * 6);
        e.vx *= 0.9;
        e.vy *= 0.9;
        // only dashes once it faces its target; round a wall it dashes just as far as the next waypoint
        if (e.st <= 0 && Math.abs(lerpA(0, toM - e.rot, 1)) < 0.35) {
          e.state = 1;
          e.st = lost ? Math.min(0.55, md / e.spd + 0.04) : 0.55;
          e.vx = Math.cos(e.rot) * e.spd;
          e.vy = Math.sin(e.rot) * e.spd;
          sfx('edash');
        }
      } else {
        bounce = true;
        e.rot = Math.atan2(e.vy, e.vx);
        if (e.st <= 0) {
          e.state = 0;
          e.st = 1.1;
        }
      }
      break;
    case 'turret': {
      const want = d > 340 ? 1 : d < 260 ? -1 : 0;
      if (lost) steer(e, (mx / md) * 90, (my / md) * 90, dt * 2);
      else steer(e, (dx / d) * 90 * want - (dy / d) * 45, (dy / d) * 90 * want + (dx / d) * 45, dt * 2);
      e.rot += dt;
      e.st -= dt;
      // holds its burst until it has a clear shot
      if (e.st <= 0 && !lost) {
        e.st = e.elite ? 1.8 : 2.4;
        e.burst = 3 + Math.min(3, Math.floor(wave / 15));
        e.bt = 0;
      }
      if (e.burst > 0) {
        e.bt -= dt;
        if (e.bt <= 0) {
          e.bt = 0.16;
          e.burst--;
          fireEnemy(e.x, e.y, toP, Math.min(460, 250 + wave * 4));
        }
      }
      break;
    }
    case 'splitter':
      steer(e, (mx / md) * e.spd, (my / md) * e.spd, dt * 1.5);
      e.rot += dt * (4 - e.size);
      break;
    case 'bulwark':
      // turns slowly to keep its shield facing you: bank shots in from behind
      e.rot = lerpA(e.rot, toM, dt * (lost ? 3 : 1.3));
      steer(e, Math.cos(e.rot) * e.spd, Math.sin(e.rot) * e.spd, dt * 2);
      break;
    case 'hive': {
      const want = d > 420 ? 1 : d < 320 ? -1 : 0;
      if (lost) steer(e, (mx / md) * 70, (my / md) * 70, dt * 1.5);
      else steer(e, (dx / d) * 70 * want + (dy / d) * 35, (dy / d) * 70 * want - (dx / d) * 35, dt * 1.5);
      e.rot += dt * 0.8;
      e.st -= dt;
      if (e.st <= 0) {
        e.st = e.elite ? 2.4 : 3.2;
        if (enemies.length + spawns.length < (mode === 'arena' ? 45 : ECAP + 10))
          for (let i = 0; i < 2; i++) {
            const a = rnd(TAU);
            spawns.push({
              x: clamp(e.x + Math.cos(a) * 60, A.x0 + 40, A.x1 - 40),
              y: clamp(e.y + Math.sin(a) * 60, A.y0 + 40, A.y1 - 40),
              type: 'drone',
              size: 1,
              t: 0.5,
              max: 0.5,
              lvl: e.lvl,
              zone: e.zone,
            });
          }
        ring(e.x, e.y, e.col, e.r * 2.2, 0.4);
      }
      break;
    }
    case 'boss':
      bounce = updBoss(e, dt, dx, dy, d, toP);
      break;
  }
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  // the Glitch passes through walls: it is only kept inside the world
  const hit = e.kind === 'glitch' ? glitchBounds(e) : collide(e, e.r, bounce);
  if (hit && e.kind === 'striker' && e.state === 1) strikerImpact(e);
}

function hurtEnemy(e, dmg, b) {
  if (e.dead) return;
  if (e.lair && !e.aggro) return; // dormant bosses can't be hurt; they wake when you enter their zone
  if (!e.aggro) aggroEnemy(e);
  if (e.kind === 'striker' && e.state === 2) dmg *= 1.6; // exposed while recovering
  e.hp -= dmg;
  e.flash = 1;
  burst(e.x, e.y, e.col, 4, 200, 0.3, 2);
  sfx('hit');
  if (e.hp <= 0) killEnemy(e, b);
}
const BANK = ['', 'Bank shot', 'Double bank', 'Trick shot', 'Impossible'];
function killEnemy(e, b) {
  e.dead = true;
  kills++;
  wave = e.lvl;
  const used = b ? b.used : 0;
  combo++;
  comboT = 2.6;
  const mult = Math.min(5, 1 + Math.floor(combo / 5) * 0.5),
    pts = Math.round(e.score * (1 + used * 0.5) * mult);
  score += pts;
  addText(e.x, e.y - e.r - 6, '+' + pts, used ? BC[Math.min(used, 5)] : '#fff', used ? 20 : 16);
  if (used) addText(e.x, e.y - e.r - 30, BANK[Math.min(used, 4)], BC[Math.min(used, 5)], 15);
  burst(
    e.x,
    e.y,
    e.col,
    e.type === 'boss' ? 160 : 22 + e.r,
    e.type === 'boss' ? 700 : 380,
    e.type === 'boss' ? 1.6 : 0.7,
    3,
  );
  burst(e.x, e.y, '#ffffff', 8, 250, 0.3, 2);
  ring(e.x, e.y, e.col, e.r * 3.2, 0.45);
  gwave(e.x, e.y, e.type === 'boss' ? 60 : 14 + e.r * 0.4);
  addShake(e.type === 'boss' ? 30 : 4 + e.r * 0.15);
  killPop(e.x, e.y, e.col, e.r);
  sfx('kill');
  // open world only: XP (scales with the enemy's threat level, so dangerous zones pay more), and health
  // from elites (bosses drop theirs below); normal enemies drop none, so healing comes from the zone pads
  if (mode === 'world') {
    const xpv =
      e.type === 'boss'
        ? Math.round(xpNeed(level) * (e.kind === 'twins' ? 0.6 : 1.1))
        : Math.max(1, Math.round((e.score / 10) * (1 + (e.lvl - 1) * 0.1)));
    dropXP(e.x, e.y, xpv);
    if (e.elite && e.type !== 'boss' && Math.random() < 0.25) dropHealth(e.x, e.y, null);
  }
  const z = zoneOf(e.zone);
  if (e.type === 'drone' && e.size === 2)
    for (let i = 0; i < 2; i++) {
      const c = addEnemy(z, 'drone', e.x + rnd(-8, 8), e.y + rnd(-8, 8), {
        size: 1,
        lvl: e.lvl,
        aggro: true,
      });
      const a = rnd(TAU);
      c.vx = Math.cos(a) * 240;
      c.vy = Math.sin(a) * 240;
    }
  if (e.type === 'splitter' && e.size > 1)
    for (let i = 0; i < (e.size === 3 ? 3 : 2); i++) {
      const c = addEnemy(z, 'splitter', e.x, e.y, { size: e.size - 1, lvl: e.lvl, aggro: true });
      const a = (i / 3) * TAU + rnd(0.5);
      c.vx = Math.cos(a) * 260;
      c.vy = Math.sin(a) * 260;
    }
  if (e.type === 'boss') {
    const L = e.lair,
      last = !L || L.members.every(m => m.dead);
    sfx('big');
    hitStop = 0.12;
    slowmo = last ? 0.25 : 0.5;
    flash = 0.6;
    for (let i = 0; i < 5; i++)
      setTimeout(() => {
        ring(e.x + rnd(-60, 60), e.y + rnd(-60, 60), [e.col, C.mg, C.yel][i % 3], 260, 0.7);
        burst(e.x, e.y, C.yel, 40, 600, 1, 3);
      }, i * 120);
    if (mode === 'world')
      for (let i = 0; i < 3; i++) dropHealth(e.x + rnd(-50, 50), e.y + rnd(-50, 50), null);
    addText(e.x, e.y - 90, e.name + ' destroyed', C.yel, 30);
    if (last) {
      bullets = bullets.filter(b => !b.en);
      if (L && activeLair === L) activeLair = null;
      if (L && !L.arena) {
        L.state = 'dead';
        L.respT = 150;
        addText(e.x, e.y - 125, 'Returns in 2:30', C.yel, 17);
      }
    }
  }
}

function updSpawns(dt) {
  for (const s of spawns) {
    s.t -= dt;
    if (s.t <= 0) {
      s.done = 1;
      const e = addEnemy(zoneOf(s.zone), s.type, s.x, s.y, {
        size: s.size,
        lvl: s.lvl,
        aggro: true,
        elite: s.elite,
        kind: s.kind,
        twin: s.twin,
      });
      burst(s.x, s.y, e.col, 14, 260, 0.5, 2);
      ring(s.x, s.y, e.col, e.r * 2.5, 0.35);
      // arena bosses join this wave's boss group, which drives the boss bar and music
      if (e.type === 'boss' && arenaLair) {
        e.lair = arenaLair;
        arenaLair.members.push(e);
        arenaLair.maxTotal += e.maxHp;
        activeLair = arenaLair;
        addShake(18);
        gwave(s.x, s.y, 50);
        sfx('big');
      }
    }
  }
  prune(spawns, s => !s.done);
}
