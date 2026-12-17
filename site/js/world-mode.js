// Open-world mode: roaming population, boss lairs, XP and pickups.

/* ---------- population: roaming enemies that respawn out of sight ---------- */
const ECAP = 90;
const popTarget = z => 3 + z.danger * 2 + Math.min(5, Math.floor(level / 4));
function zonePool(z) {
  const t = threatOf(z),
    p = [...z.pool];
  if (t >= 12) p.push('bulwark');
  if (t >= 17) p.push('hive');
  return p;
}
// a free spot in the zone out of the player's sight (at game start, just not too close)
function hiddenSpot(z, r, initial) {
  for (let i = 0; i < 16; i++) {
    const x = rnd(z.x + 80, z.x + W - 80),
      y = rnd(z.y + 80, z.y + H - 80);
    if (!freeSpot(x, y, r)) continue;
    if (
      initial ? Math.hypot(x - P.x, y - P.y) < 420 : Math.hypot(x - P.x, y - P.y) < 700 || onScreen(x, y, 80)
    )
      continue;
    return [x, y];
  }
  return null;
}
function spawnInZone(z, initial) {
  const t = threatOf(z),
    pool = zonePool(z),
    type = pool[(Math.random() * pool.length) | 0],
    spot = hiddenSpot(z, 40, initial);
  if (!spot) return 0;
  const n = type === 'weaver' ? 3 : 1;
  for (let i = 0; i < n; i++)
    addEnemy(z, type, spot[0] + (i ? rnd(-40, 40) : 0), spot[1] + (i ? rnd(-40, 40) : 0), {
      elite: Math.random() < eliteChance(t),
    });
  return n;
}
function zoneCounts() {
  const c = ZONES.map(() => 0);
  let total = 0;
  for (const e of enemies)
    if (e.type !== 'boss' && !e.dead) {
      c[e.zone]++;
      total++;
    }
  return { c, total };
}
function updPopulation(dt) {
  popT -= dt;
  if (popT > 0) return;
  popT = 0.5;
  let { c, total } = zoneCounts();
  for (const z of ZONES) {
    z.respT -= 0.5;
    if (z.respT > 0 || total >= ECAP || c[z.i] >= popTarget(z)) continue;
    const n = spawnInZone(z);
    if (n) {
      z.respT = 3.5;
      total += n;
    }
  }
}

/* ---------- boss lairs: one boss in each corner zone ---------- */
const LAIRS = ZONES.filter(z => z.boss).map(z => ({
  z,
  kind: z.boss,
  state: 'dead',
  respT: 0,
  members: [],
  maxTotal: 1,
  offT: 0,
}));
const lairThreat = L => threatOf(L.z) + 2;
function spawnLair(L) {
  const z = L.z,
    cx = z.x + W / 2,
    cy = z.y + H / 2,
    lvl = lairThreat(L);
  L.members =
    L.kind === 'twins'
      ? [0, 1].map(t => addEnemy(z, 'boss', cx + (t ? 260 : -260), cy, { kind: 'twins', twin: t, lvl }))
      : [addEnemy(z, 'boss', cx, cy, { kind: L.kind, lvl })];
  for (const e of L.members) e.lair = L;
  L.maxTotal = L.members.reduce((s, e) => s + e.maxHp, 0);
  L.state = 'dormant';
}
function wakeLair(L) {
  if (L.state !== 'dormant') return;
  L.state = 'active';
  L.offT = 0;
  activeLair = L;
  for (const e of L.members) if (!e.dead) e.aggro = true;
  const info = BOSS_INFO[L.kind];
  showBanner(info.name, info.hint + '\nThreat level ' + L.members[0].lvl, info.col);
  sfx('big');
  addShake(12);
}
function sleepLair(L) {
  L.state = 'dormant';
  if (activeLair === L) activeLair = null;
  for (const e of L.members) if (!e.dead) e.aggro = false;
}
function updLairs(dt) {
  for (const L of LAIRS) {
    if (L.state === 'dead') {
      L.respT -= dt;
      if (L.respT <= 0 && !inZone(L.z, P.x, P.y)) spawnLair(L);
      continue;
    }
    if (L.state === 'dormant') {
      if (!P.dead && inZone(L.z, P.x, P.y)) wakeLair(L);
    } else {
      // the boss gives up (and recovers) once you've been out of its zone for a few seconds
      L.offT = inZone(L.z, P.x, P.y) ? 0 : L.offT + dt;
      if (L.offT > 3) sleepLair(L);
    }
  }
}

/* ---------- XP and pickups ---------- */
const xpNeed = L => Math.round(60 * Math.pow(L, 1.15) + 40);
function gainXP(v) {
  xp += v;
  while (xp >= xpNeed(level)) {
    xp -= xpNeed(level);
    level++;
    pendingLv++;
    lvDelay = 0.7;
    sfx('up');
    ring(P.x, P.y, C.lime, 220, 0.6);
    burst(P.x, P.y, C.lime, 40, 420, 0.8, 2);
    addText(P.x, P.y - 60, 'Level ' + level + '!', C.lime, 26);
  }
}
function dropXP(x, y, v) {
  const n = clamp(Math.ceil(v / 12), 1, 10);
  for (let i = 0; i < n; i++) {
    const a = rnd(TAU),
      s = rnd(60, 240);
    pickups.push({ k: 'xp', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, v: v / n, t: 0, life: 45 });
  }
}
function dropHealth(x, y, station) {
  pickups.push({
    k: 'hp',
    x,
    y,
    vx: station ? 0 : rnd(-90, 90),
    vy: station ? 0 : rnd(-90, 90),
    t: 0,
    life: station ? Infinity : 30,
    station,
  });
}
function updPickups(dt) {
  const f = Math.pow(0.03, dt);
  for (const p of pickups) {
    p.t += dt;
    p.life -= dt;
    if (p.life <= 0) {
      p.dead = 1;
      continue;
    }
    p.vx *= f;
    p.vy *= f;
    if (!P.dead && state === 'play') {
      const dx = P.x - p.x,
        dy = P.y - p.y,
        d = Math.hypot(dx, dy) || 1;
      if (p.k === 'xp') {
        // XP orbs get pulled in when you're close
        if (d < 260) {
          const s = Math.max(320, 1000 - d * 3),
            k = Math.min(1, dt * 10);
          p.vx += ((dx / d) * s - p.vx) * k;
          p.vy += ((dy / d) * s - p.vy) * k;
        }
        if (d < P.r + 10) {
          p.dead = 1;
          gainXP(p.v);
          sfx('xp');
        }
      } else if (d < P.r + 18 && S.hp < S.maxHp) {
        p.dead = 1;
        S.hp = Math.min(S.maxHp, S.hp + 1);
        sfx('heal');
        addText(P.x, P.y - 40, '+1 health', HEAL, 18);
        ring(P.x, P.y, HEAL, 90, 0.4);
        burst(p.x, p.y, HEAL, 16, 200, 0.5, 2);
        if (p.station) {
          p.station.has = false;
          p.station.cd = 45;
        }
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  prune(pickups, p => !p.dead);
  // too many orbs lying around: bank the oldest straight away
  if (pickups.length > 320)
    for (const p of pickups) {
      if (pickups.length <= 320) break;
      if (p.k === 'xp' && !p.dead) {
        p.dead = 1;
        gainXP(p.v);
      }
    }
  if (pickups.length > 320) prune(pickups, p => !p.dead);
  for (const z of ZONES) {
    const s = z.station;
    if (s.has) continue;
    s.cd -= dt;
    if (s.cd <= 0) {
      s.has = true;
      dropHealth(s.x, s.y, s);
    }
  }
}
