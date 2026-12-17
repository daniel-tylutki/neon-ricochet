// Per-frame simulation step.

/* ---------- update ---------- */
function updCamera(rdt) {
  if (state === 'title') {
    cam.x = homeX();
    cam.y = homeY();
  } else {
    const k = Math.min(1, rdt * 7);
    cam.x += (P.x - cam.x) * k;
    cam.y += (P.y - cam.y) * k;
  }
  cam.x = VW >= WW ? WW / 2 : clamp(cam.x, VW / 2, WW - VW / 2);
  cam.y = VH >= WH ? WH / 2 : clamp(cam.y, VH / 2, WH - VH / 2);
  vX0 = cam.x - VW / 2;
  vY0 = cam.y - VH / 2;
  mouse.x = vX0 + mouse.sx;
  mouse.y = vY0 + mouse.sy;
}
function update(dt, rdt) {
  shake = Math.max(0, shake - rdt * 45);
  flash = Math.max(0, flash - rdt * 2.5);
  banner -= rdt;
  if (state !== 'over') slowmo += (1 - slowmo) * Math.min(1, rdt * 2.5);
  updCamera(rdt);
  if (state === 'pause') return;
  if (state === 'title') {
    demoT -= dt;
    if (demoT <= 0 && bullets.length < 14) {
      demoT = 0.35;
      const a = rnd(TAU),
        x = homeX() + rnd(-200, 200),
        y = homeY() + rnd(-120, 120);
      if (freeSpot(x, y, 10))
        bullets.push({
          x,
          y,
          vx: Math.cos(a) * 520,
          vy: Math.sin(a) * 520,
          r: 5,
          dmg: 1,
          b: 4,
          used: 0,
          pierce: 0,
          life: 5,
          hit: new Set(),
        });
    }
  }
  if (state === 'play') {
    updPlayer(dt);
    if (mode === 'world') {
      const z = zoneAt(P.x, P.y);
      if (z !== curZone) {
        curZone = z;
        const L = LAIRS.find(l => l.z === z);
        if (!(L && L.state === 'dormant')) {
          showBanner(
            z.name,
            'Threat level ' + threatOf(z) + (L && L.state === 'dead' ? '. Boss defeated.' : ''),
            z.col,
          );
          sfx('zone');
        }
      }
      updLairs(dt);
      updPopulation(dt);
      updSpawns(dt);
      if (pendingLv > 0) {
        lvDelay -= rdt;
        if (lvDelay <= 0) showUpgrades();
      }
    } else updArena(dt);
    comboT -= dt;
    if (comboT <= 0) combo = 0;
  }
  if (state === 'play' || state === 'over') {
    updNav();
    for (const e of enemies) {
      if (e.dead) continue;
      // idle enemies far from the ship sleep
      if (!e.aggro && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 > 1800 * 1800) {
        e.t += dt;
        continue;
      }
      wave = e.lvl;
      updEnemy(e, dt);
    }
    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i];
      for (let j = i + 1; j < enemies.length; j++) {
        const b = enemies[j],
          rr = a.r + b.r,
          dx = b.x - a.x,
          dy = b.y - a.y;
        if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
        const d = Math.hypot(dx, dy) || 1,
          o = rr - d;
        if (o > 0) {
          const wa = a.type === 'boss' ? 0 : b.type === 'boss' ? 1 : 0.5,
            nx = (dx / d) * o,
            ny = (dy / d) * o;
          a.x -= nx * wa;
          a.y -= ny * wa;
          b.x += nx * (1 - wa);
          b.y += ny * (1 - wa);
        }
      }
    }
    prune(enemies, e => !e.dead);
    if (mode === 'world') updPickups(dt);
  }
  if (state === 'over') {
    deathT -= rdt;
    if (deathT <= 0 && $('over').hidden) showOver();
  }
  if (state !== 'upgrade') updBullets(dt);
  for (const p of parts) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const f = Math.pow(0.04, dt);
    p.vx *= f;
    p.vy *= f;
  }
  prune(parts, p => p.life > 0);
  for (const p of pops) p.t += rdt;
  prune(pops, p => p.t < POP_LIFE);
  for (const r of rings) r.t += dt;
  prune(rings, r => r.t < r.life);
  for (const t of texts) {
    t.life -= dt;
    t.y -= dt * 40;
  }
  prune(texts, t => t.life > 0);
  for (const g of gwaves) g.t += dt;
  prune(gwaves, g => g.t < 1);
  for (const g of ghosts) g.life -= dt;
  prune(ghosts, g => g.life > 0);
}
