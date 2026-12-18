// Arena mode: wave building, spawning and wave clears.

// banner tips shown when a new enemy type or elites first appear
const WAVE_HINTS = {
  12: 'New: Bulwarks. Their front shield reflects shots. Hit them from behind.',
  14: 'Elites appear: dashed rings, much tougher.',
  17: 'New: Hives. They keep launching drones. Take them out fast.',
};

function buildWave(w) {
  const q = [];
  if (isBossWave(w)) {
    q.push('boss');
    for (let i = 0; i < Math.min(12, (w / 5) * 2); i++) q.push('weaver');
    for (let i = 0; i < Math.floor(w / 10); i++) q.push('turret');
    if (w >= 25) for (let i = 0; i < Math.floor(w / 15); i++) q.push('bulwark');
    if (w >= 35) q.push('hive');
    return q;
  }
  let budget = 5 + w * 3;
  const pool = [
    ['drone', 1, 1],
    ['weaver', 2, 1],
    ['dart', 3, 2],
    ['turret', 4, 3],
    ['splitter', 6, 4],
    ['bulwark', 12, 5],
    ['hive', 17, 7],
  ].filter(p => w >= p[1]);
  while (budget > 0) {
    const p = pool[(Math.random() * pool.length) | 0];
    if (p[0] === 'weaver') q.push('weaver', 'weaver', 'weaver');
    else q.push(p[0]);
    budget -= p[2];
  }
  return q;
}
function nextWave() {
  const w = ++arenaWave,
    boss = isBossWave(w);
  setGeometry('arena', arenaLayout(boss ? 1 : 1 + ((w - 1) % 4)), W, H);
  queue = buildWave(w);
  spawnT = 0.6;
  clearT = 0;
  arenaLair = { arena: true, members: [], maxTotal: 0 };
  const info = boss && BOSS_INFO[bossKind(w)];
  const hint = boss ? info.hint : WAVE_HINTS[w] || '';
  showBanner(boss ? info.name : 'Wave ' + w, hint, boss ? info.col : C.mg);
  sfx('wave');
  gwave(W / 2, H / 2, 30);
}
function updSpawning(dt) {
  spawnT -= dt;
  // keep the on-screen enemy count bounded: the rest of the wave waits in the queue
  if (queue.length && spawnT <= 0 && enemies.length + spawns.length < 40) {
    const batch = Math.min(queue.length, 1 + Math.floor(arenaWave / 3), 40 - enemies.length - spawns.length);
    for (let i = 0; i < batch; i++) {
      const type = queue.shift(),
        base = { type, lvl: arenaWave, zone: -1 };
      if (type === 'boss') {
        const kind = bossKind(arenaWave);
        if (kind === 'twins') {
          for (let t = 0; t < 2; t++)
            spawns.push({ ...base, x: W / 2 + (t ? 280 : -280), y: 190, kind, twin: t, t: 1.6, max: 1.6 });
          continue;
        }
        spawns.push({ ...base, x: W / 2, y: 180, kind, t: 1.6, max: 1.6 });
        continue;
      }
      let x,
        y,
        tries = 0;
      do {
        x = rnd(A.x0 + 50, A.x1 - 50);
        y = rnd(A.y0 + 50, A.y1 - 50);
        tries++;
      } while (tries < 40 && (Math.hypot(x - P.x, y - P.y) < 280 || !freeSpot(x, y, 36)));
      spawns.push({ ...base, x, y, elite: Math.random() < eliteChance(arenaWave), t: 0.9, max: 0.9 });
    }
    sfx('spawn');
    spawnT = Math.max(0.45, 1.3 - arenaWave * 0.05);
  }
}
function updArena(dt) {
  updSpawning(dt);
  updSpawns(dt);
  if (!queue.length && !spawns.length && !enemies.some(e => !e.dead)) {
    if (!clearT) {
      clearT = 1.1;
      sfx('clear');
      addText(P.x, P.y - 50, 'Wave cleared', C.cy, 24);
      bullets = bullets.filter(b => !b.en);
    } else {
      clearT -= dt;
      if (clearT <= 0) {
        clearT = 0;
        showUpgrades();
      }
    }
  }
}
