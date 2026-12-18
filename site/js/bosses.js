// The five bosses: Striker, Reactor, Twins, Warden and Glitch.

function updBoss(e, dt, dx, dy, d, toP) {
  switch (e.kind) {
    case 'striker':
      return updStriker(e, dt, dx, dy, d, toP);
    case 'reactor':
      updReactor(e, dt, dx, dy, d, toP);
      return false;
    case 'twins':
      updTwin(e, dt, dx, dy, d, toP);
      return false;
    case 'glitch':
      updGlitch(e, dt, dx, dy, d, toP);
      return false;
    default:
      updWarden(e, dt, dx, dy, d, toP);
      return false;
  }
}
function bossSummon(e, types, dist) {
  for (const type of types) {
    const a = rnd(TAU),
      [x, y] = zoneClamp(e, e.x + Math.cos(a) * dist, e.y + Math.sin(a) * dist);
    spawns.push({ x, y, type, size: 1, t: 0.7, max: 0.7, lvl: e.lvl, zone: e.zone });
  }
}

/* Striker: aims (telegraphed line), charges and ricochets off walls, then recovers and takes extra damage */
function updStriker(e, dt, dx, dy, d, toP) {
  const rage = e.hp < e.maxHp / 2;
  e.st -= dt;
  if (e.state === 0) {
    e.vx *= 0.88;
    e.vy *= 0.88;
    e.rot = lerpA(e.rot, toP, dt * (rage ? 6 : 4.5));
    if (e.st <= 0) {
      e.state = 1;
      e.hits = 0;
      e.maxHits = 2 + (rage ? 1 : 0) + (wave >= 30 ? 1 : 0);
      e.st = 3;
      e.tr = 0;
      const sp = Math.min(1150, 760 + wave * 6);
      e.vx = Math.cos(e.rot) * sp;
      e.vy = Math.sin(e.rot) * sp;
      sfx('edash');
      addShake(6);
    }
  } else if (e.state === 1) {
    e.rot = Math.atan2(e.vy, e.vx);
    if (rage || wave >= 20) {
      e.tr -= dt;
      if (e.tr <= 0) {
        e.tr = 0.1;
        fireEnemy(e.x, e.y, e.rot + Math.PI / 2, 110);
        fireEnemy(e.x, e.y, e.rot - Math.PI / 2, 110);
      }
    }
    burst(e.x - Math.cos(e.rot) * e.r, e.y - Math.sin(e.rot) * e.r, C.ora, 2, 120, 0.3, 3);
    if (e.st <= 0) strikerStop(e);
    return true;
  } else {
    e.vx *= 0.9;
    e.vy *= 0.9;
    e.rot += dt * 1.5;
    if (e.st <= 0) {
      e.state = 0;
      e.st = Math.max(0.65, 1.2 - wave * 0.008);
    }
  }
  return false;
}
function strikerImpact(e) {
  e.hits++;
  const k = 8 + Math.min(10, Math.floor(wave / 5)),
    off = rnd(TAU);
  for (let i = 0; i < k; i++) fireEnemy(e.x, e.y, off + (i / k) * TAU, 170);
  addShake(12);
  gwave(e.x, e.y, 35);
  ring(e.x, e.y, C.ora, 150, 0.4);
  sfx('kill');
  if (e.hits >= e.maxHits) {
    strikerStop(e);
    return;
  }
  // bend the rebound partly toward the player
  const sp = Math.hypot(e.vx, e.vy),
    a = lerpA(Math.atan2(e.vy, e.vx), Math.atan2(P.y - e.y, P.x - e.x), 0.45);
  e.vx = Math.cos(a) * sp;
  e.vy = Math.sin(a) * sp;
}
function strikerStop(e) {
  e.state = 2;
  e.st = e.hp < e.maxHp / 2 ? 1.1 : 1.5;
  e.vx *= 0.3;
  e.vy *= 0.3;
  e.stops++;
  if (wave >= 20 && e.stops % 2 === 0) bossSummon(e, ['dart', 'dart'], 110);
}

/* Reactor: slow core inside a rotating 3-segment shield; sweeping beams, gapped pulse rings, gap sprays */
const RSEG = 3,
  RHALF = 0.55;
const reactorR = e => e.r + 30;
function inReactorSeg(e, ang) {
  const span = TAU / RSEG,
    rel = (((ang - e.shA) % span) + span) % span;
  return rel < RHALF || rel > span - RHALF;
}
function updReactor(e, dt, dx, dy, d, toP) {
  const rage = e.hp < e.maxHp / 2;
  // drifts in a slow loop around its post instead of chasing
  const tx = e.hx + Math.cos(e.t * 0.3) * 170 - e.x,
    ty = e.hy - 20 + Math.sin(e.t * 0.42) * 70 - e.y,
    tl = Math.hypot(tx, ty) || 1;
  steer(e, (tx / tl) * Math.min(60, tl), (ty / tl) * Math.min(60, tl), dt * 1.2);
  e.rot += dt * 0.5;
  e.shA += dt * (rage ? 1.4 : 0.9);
  e.st -= dt;
  if (e.st <= 0) {
    e.phase = (e.phase + 1) % (wave >= 20 ? 4 : 3);
    if (e.phase === 0) {
      e.bState = 1;
      e.bT = 1;
      e.nb = 2 + (rage ? 1 : 0) + (wave >= 35 ? 1 : 0);
      e.beamA = toP + Math.PI / e.nb;
      e.bDir = Math.random() < 0.5 ? 1 : -1;
      e.st = 4.6;
      tone(120, 1, 'sawtooth', 0.08, 2);
    } else if (e.phase === 1) {
      e.pulses = 3 + (rage ? 1 : 0);
      e.pt = 0;
      e.st = 2.6;
    } else if (e.phase === 2) {
      e.spray = 1.6;
      e.sp = 0;
      e.st = 2.4;
    } else {
      bossSummon(e, ['dart', 'drone', 'drone'], 130);
      e.st = 1.8;
    }
  }
  if (e.bState === 1) {
    e.bT -= dt;
    if (e.bT <= 0) {
      e.bState = 2;
      e.bT = 2.6;
      addShake(8);
      sfx('big');
    }
  } else if (e.bState === 2) {
    e.bT -= dt;
    e.beamA += dt * e.bDir * (rage ? 0.85 : 0.65);
    if (e.bT <= 0) e.bState = 0;
    const px = P.x - e.x,
      py = P.y - e.y;
    for (let i = 0; i < e.nb; i++) {
      const a = e.beamA + (i / e.nb) * TAU,
        ux = Math.cos(a),
        uy = Math.sin(a);
      if (px * ux + py * uy > 0 && Math.abs(px * uy - py * ux) < 9 + P.r * 0.5) hurtPlayer();
    }
  }
  if (e.pulses > 0) {
    e.pt -= dt;
    if (e.pt <= 0) {
      e.pt = 0.65;
      e.pulses--;
      const k = 30,
        gap = rnd(TAU);
      for (let i = 0; i < k; i++) {
        const a = (i / k) * TAU;
        if (Math.abs(((((a - gap + Math.PI) % TAU) + TAU) % TAU) - Math.PI) < 0.42) continue;
        fireEnemy(e.x, e.y, a, 175);
      }
    }
  }
  if (e.spray > 0) {
    e.spray -= dt;
    e.sp -= dt;
    if (e.sp <= 0) {
      e.sp = 0.11;
      for (let j = 0; j < RSEG; j++) {
        const a = e.shA + ((j + 0.5) / RSEG) * TAU,
          R = reactorR(e);
        fireEnemy(e.x + Math.cos(a) * R, e.y + Math.sin(a) * R, a, 250);
      }
    }
  }
}

/* Twins: Sol chases and fires aimed triples, Luna circles and fires rings; a tether between them hurts.
   Kill one and the other enrages. */
function updTwin(e, dt, dx, dy, d, toP) {
  const mate = enemies.find(o => o !== e && !o.dead && o.kind === 'twins');
  if (!mate && !e.enraged) {
    e.enraged = true;
    addText(e.x, e.y - 70, 'Enraged', e.col, 24);
    ring(e.x, e.y, e.col, 220, 0.6);
    addShake(10);
  }
  const k = e.enraged ? 1.45 : 1;
  e.st -= dt;
  if (e.twin === 0) {
    steer(e, (dx / d) * 95 * k, (dy / d) * 95 * k, dt * 1.2);
    e.rot += dt * 2;
    if (e.st <= 0) {
      e.st = e.enraged ? 0.65 : 1.1;
      for (let i = -1; i <= 1; i++) fireEnemy(e.x, e.y, toP + i * 0.22, Math.min(420, 280 + wave * 2));
    }
  } else {
    const want = d > 380 ? 1 : d < 280 ? -1 : 0;
    steer(e, (dx / d) * 80 * want - (dy / d) * 95 * k, (dy / d) * 80 * want + (dx / d) * 95 * k, dt * 1.5);
    e.rot -= dt * 1.5;
    if (e.st <= 0) {
      e.st = e.enraged ? 1.3 : 2.2;
      const n = 12 + Math.min(10, wave >> 2);
      for (let i = 0; i < n; i++) fireEnemy(e.x, e.y, (i / n) * TAU + e.rot, 190);
    }
    if (e.enraged) {
      e.sp -= dt;
      if (e.sp <= 0) {
        e.sp = 0.11;
        fireEnemy(e.x, e.y, e.t * 3, 200);
      }
    }
    // tether cycle: 1s warning, active, then 1.4s off
    if (mate) {
      const on = wave >= 30 ? 3.6 : 2.8;
      e.tc = (e.tc + dt) % (1 + on + 1.4);
      e.tether = e.tc < 1 ? 1 : e.tc < 1 + on ? 2 : 0;
      if (e.tether === 2) {
        const vx = mate.x - e.x,
          vy = mate.y - e.y,
          l2 = vx * vx + vy * vy || 1,
          t = clamp(((P.x - e.x) * vx + (P.y - e.y) * vy) / l2, 0, 1);
        if (Math.hypot(e.x + vx * t - P.x, e.y + vy * t - P.y) < 8 + P.r * 0.5) hurtPlayer();
      }
    } else e.tether = 0;
  }
}
function updWarden(e, dt, dx, dy, d, toP) {
  e.rot += dt * 0.6;
  e.orbA += dt * (e.hp < e.maxHp / 2 ? 2.2 : 1.4);
  steer(e, (dx / d) * 55, (dy / d) * 55, dt);
  const n = (e.hp < e.maxHp / 2 ? 6 : 4) + (wave >= 25 ? 2 : 0);
  e.orbs = [];
  for (let i = 0; i < n; i++) {
    const a = e.orbA + (i / n) * TAU;
    e.orbs.push({ x: e.x + Math.cos(a) * (e.r + 36), y: e.y + Math.sin(a) * (e.r + 36) });
  }
  e.st -= dt;
  if (e.st <= 0) {
    e.phase = (e.phase + 1) % (wave >= 15 ? 4 : 3);
    if (e.phase === 0) {
      const k = 14 + Math.min(12, wave);
      for (let i = 0; i < k; i++) fireEnemy(e.x, e.y, (i / k) * TAU + e.rot, 200);
      e.st = 2.2;
      ring(e.x, e.y, C.red, 140, 0.5);
    } else if (e.phase === 1) {
      e.spiral = 1.8;
      e.st = 2.8;
    } else if (e.phase === 2) {
      bossSummon(e, wave >= 20 ? ['dart', 'dart', 'drone', 'drone'] : ['drone', 'drone', 'drone'], 120);
      e.st = 2.4;
    } else {
      e.fan = 3 + Math.min(3, Math.floor((wave - 15) / 10));
      e.ft = 0;
      e.st = 2.4;
    }
  }
  if (e.spiral > 0) {
    e.spiral -= dt;
    e.sp -= dt;
    if (e.sp <= 0) {
      e.sp = wave >= 25 ? 0.06 : 0.075;
      const a = e.t * 4.5;
      fireEnemy(e.x, e.y, a, 230);
      fireEnemy(e.x, e.y, a + Math.PI, 230);
    }
  }
  // late-boss aimed fan volleys
  if (e.fan > 0) {
    e.ft -= dt;
    if (e.ft <= 0) {
      e.ft = 0.28;
      e.fan--;
      for (let k = -2; k <= 2; k++) fireEnemy(e.x, e.y, toP + k * 0.17, 310);
    }
  }
}

/* Glitch: drifts straight through walls; blinks to a marked spot and bursts, sprays static, spins a pixel cross */
function updGlitch(e, dt, dx, dy, d, toP) {
  const rage = e.hp < e.maxHp / 2;
  e.rot += dt * 0.7;
  // signal noise: the body twitches a few pixels now and then (drawing only)
  if (Math.random() < dt * 8) {
    e.jx = rnd(-6, 6);
    e.jy = rnd(-4, 4);
  } else {
    e.jx *= 0.8;
    e.jy *= 0.8;
  }
  if (e.bState === 1) {
    // holds still while the marker where it will reappear flickers
    e.vx *= 0.85;
    e.vy *= 0.85;
    e.bT -= dt;
    if (e.bT <= 0) glitchBlink(e, rage);
    return;
  }
  // drift toward the ship (and circle it when close), walls or not
  const sp = rage ? 120 : 90,
    keep = d > 260 ? 1 : d < 180 ? -0.6 : 0;
  steer(e, (dx / d) * sp * keep - (dy / d) * 40, (dy / d) * sp * keep + (dx / d) * 40, dt * 1.5);
  e.st -= dt;
  if (e.st <= 0) {
    e.phase = (e.phase + 1) % 3;
    if (e.phase === 0) {
      // mark a free spot near the ship, then blink there
      let bx = P.x,
        by = P.y;
      for (let i = 0; i < 12; i++) {
        const a = rnd(TAU),
          r = rnd(200, 300);
        bx = clamp(P.x + Math.cos(a) * r, A.x0 + 60, A.x1 - 60);
        by = clamp(P.y + Math.sin(a) * r, A.y0 + 60, A.y1 - 60);
        if (freeSpot(bx, by, e.r)) break;
      }
      e.bx = bx;
      e.by = by;
      e.bState = 1;
      e.bT = rage ? 0.55 : 0.75;
      e.st = rage ? 1.6 : 2.2;
      sfx('glitch');
    } else if (e.phase === 1) {
      e.spray = rage ? 1.8 : 1.4;
      e.sp = 0;
      e.st = 2.3;
    } else {
      e.cross = 1.6;
      e.ct = 0;
      e.st = 2.2;
    }
  }
  // static: a jittery stream aimed roughly at the ship
  if (e.spray > 0) {
    e.spray -= dt;
    e.sp -= dt;
    if (e.sp <= 0) {
      e.sp = wave >= 25 ? 0.05 : 0.065;
      fireEnemy(e.x, e.y, toP + rnd(-0.45, 0.45), rnd(200, 300));
    }
  }
  // pixel cross: rotating arms of shots
  if (e.cross > 0) {
    e.cross -= dt;
    e.ct -= dt;
    if (e.ct <= 0) {
      e.ct = 0.12;
      const arms = rage ? 5 : 4;
      for (let i = 0; i < arms; i++) fireEnemy(e.x, e.y, e.rot * 2 + (i / arms) * TAU, 210);
    }
  }
}
function glitchBlink(e, rage) {
  burst(e.x, e.y, '#2af5ff', 14, 260, 0.35, 2);
  ring(e.x, e.y, '#ff2a6d', e.r * 2, 0.3);
  e.x = e.bx;
  e.y = e.by;
  e.vx = e.vy = 0;
  e.bState = 0;
  const k = 12 + Math.min(10, Math.floor(wave / 4)),
    off = rnd(TAU);
  for (let i = 0; i < k; i++) fireEnemy(e.x, e.y, off + (i / k) * TAU, 190);
  if (rage) for (let i = 0; i < k; i++) fireEnemy(e.x, e.y, off + ((i + 0.5) / k) * TAU, 130);
  ring(e.x, e.y, e.col, 150, 0.4);
  gwave(e.x, e.y, 30);
  addShake(8);
  sfx('glitch');
  if (wave >= 20 && Math.random() < 0.5) bossSummon(e, ['weaver', 'weaver'], 120);
}
// keeps the Glitch inside the world (it ignores walls, but not the outer edge or the solid cells)
function glitchBounds(e) {
  const r = e.r;
  e.x = clamp(e.x, A.x0 + r, A.x1 - r);
  e.y = clamp(e.y, A.y0 + r, A.y1 - r);
  if (mode === 'world')
    for (const R of VOID_CELLS) {
      if (e.x + r <= R.x || e.x - r >= R.x + R.w || e.y + r <= R.y || e.y - r >= R.y + R.h) continue;
      const l = e.x + r - R.x,
        rr = R.x + R.w - (e.x - r),
        t = e.y + r - R.y,
        bt = R.y + R.h - (e.y - r),
        m = Math.min(l, rr, t, bt);
      if (m === l) e.x -= l;
      else if (m === rr) e.x += rr;
      else if (m === t) e.y -= t;
      else e.y += bt;
    }
  return false;
}
