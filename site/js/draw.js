// Drawing helpers and sprites: grid, enemies, player, aim path, pickups.

/* ---------- render ---------- */
function drawGrid() {
  const i0 = Math.floor(vX0 / GS),
    j0 = Math.floor(vY0 / GS);
  for (let j = 0; j < GRn; j++)
    for (let i = 0; i < GCn; i++) {
      let x = (i0 + i) * GS,
        y = (j0 + j) * GS;
      for (const g of gwaves) {
        const dx = x - g.x,
          dy = y - g.y,
          d = Math.hypot(dx, dy) || 1,
          rad = g.t * 750,
          k = Math.exp(-(((d - rad) / 55) ** 2)) * g.str * (1 - g.t);
        x += (dx / d) * k;
        y += (dy / d) * k;
      }
      const n = (j * GCn + i) * 2;
      gp[n] = x;
      gp[n + 1] = y;
    }
  // the floor is pegboard: one small hole per grid point, pushed around by the shock waves
  ctx.save();
  ctx.beginPath();
  ctx.rect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
  ctx.clip();
  ctx.fillStyle = 'rgba(150,200,215,.13)';
  ctx.beginPath();
  for (let n = 0; n < GCn * GRn * 2; n += 2) ctx.rect(gp[n] - 1.5, gp[n + 1] - 1.5, 3, 3);
  ctx.fill();
  ctx.restore();
}
function poly(n, r, rot, x, y) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    i
      ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
let aMul = 1; // opacity multiplier for neon(); drawEnemy sets it from the enemy's health
// Strokes the current path as a lit glass tube: a wide soft halo, the coloured glass,
// and a thin hot core that is nearly white. fill (0-1) tints the inside of closed shapes.
function neon(col, w, fill) {
  if (fill) {
    ctx.globalAlpha = fill * aMul;
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.strokeStyle = col;
  ctx.globalAlpha = 0.16 * aMul;
  ctx.lineWidth = w * 5;
  ctx.stroke();
  ctx.globalAlpha = 0.85 * aMul;
  ctx.lineWidth = w * 1.4;
  ctx.stroke();
  ctx.strokeStyle = tubeCore(col);
  ctx.globalAlpha = aMul;
  ctx.lineWidth = Math.max(1, w * 0.5);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
// A wall drawn as one bent tube running round the rectangle. Real tubes can't close on
// themselves, so it stops just short of one corner; tubeEnds() then paints the electrode ends.
const TUBE_GAP = 9;
function tubeRect(x, y, w, h, col, lw) {
  const g = Math.min(TUBE_GAP, h / 3);
  ctx.beginPath();
  ctx.moveTo(x, y + h - g);
  ctx.lineTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + g, y + h);
  neon(col, lw);
}
// Electrode ends (blacked-out glass where the tube stops) and the clips that hold each tube
// off the board. Drawn with normal blending, since the glow pass only adds light.
function tubeEnds(x, y, w, h, lw) {
  const g = Math.min(TUBE_GAP, h / 3),
    cap = 7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#05090b';
  ctx.lineWidth = lw * 2.2;
  ctx.beginPath();
  ctx.moveTo(x, y + h - g);
  ctx.lineTo(x, y + h - g - cap);
  ctx.moveTo(x + g, y + h);
  ctx.lineTo(x + g + cap, y + h);
  ctx.stroke();
  // clips: a short dark band across the tube at the middle of each long side
  ctx.strokeStyle = 'rgba(14,24,28,.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  if (w >= h) {
    ctx.moveTo(x + w / 2, y - lw * 1.6);
    ctx.lineTo(x + w / 2, y + lw * 1.6);
    ctx.moveTo(x + w / 2, y + h - lw * 1.6);
    ctx.lineTo(x + w / 2, y + h + lw * 1.6);
  } else {
    ctx.moveTo(x - lw * 1.6, y + h / 2);
    ctx.lineTo(x + lw * 1.6, y + h / 2);
    ctx.moveTo(x + w - lw * 1.6, y + h / 2);
    ctx.lineTo(x + w + lw * 1.6, y + h / 2);
  }
  ctx.stroke();
}
// Regular enemies dim as they lose health (full brightness at full health, about 25% when nearly dead).
// Bosses stay bright since they have the health bar. A hit adds a small brief brightness bump on top,
// small enough that enemies under constant fire still visibly fade.
function healthFade(e) {
  if (e.type === 'boss') return e.aggro ? 1 : 0.55;
  const k = clamp(e.hp / e.maxHp, 0, 1);
  return Math.min(1, 0.25 + 0.75 * k + e.flash * 0.25);
}
function drawEnemy(e) {
  aMul = healthFade(e);
  // a sleeping boss outside its own zone is on its way home and can't be hit or hit you: draw it as a ghost
  if (e.lair && !e.aggro && !inZone(e.lair.z, e.x, e.y)) aMul *= 0.3;
  drawEnemyBody(e);
  aMul = 1;
}
function drawEnemyBody(e) {
  const col = e.flash > 0.5 ? '#ffffff' : e.col,
    x = e.x,
    y = e.y,
    r = e.r;
  ctx.globalAlpha = 0.35 * aMul;
  const gs = r * 4;
  ctx.drawImage(glow(e.col), x - gs / 2, y - gs / 2, gs, gs);
  ctx.globalAlpha = 1;
  switch (e.type) {
    case 'drone':
      poly(4, r * 1.15, e.rot, x, y);
      neon(col, 2.2, 0.12);
      poly(4, r * 0.45, -e.rot * 1.5, x, y);
      neon(col, 1.5);
      break;
    case 'weaver': {
      const c = Math.cos(e.rot),
        s = Math.sin(e.rot);
      ctx.beginPath();
      ctx.moveTo(x + c * r * 1.6, y + s * r * 1.6);
      ctx.lineTo(x - s * r * 0.8, y + c * r * 0.8);
      ctx.lineTo(x - c * r * 1.2, y - s * r * 1.2);
      ctx.lineTo(x + s * r * 0.8, y - c * r * 0.8);
      ctx.closePath();
      neon(col, 2, 0.15);
      break;
    }
    case 'dart': {
      if (e.aggro && e.state === 0 && e.st < 0.6) {
        ctx.globalAlpha = 0.5 * (1 - e.st / 0.6);
        ctx.strokeStyle = C.ora;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 10]);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(e.rot) * 500, y + Math.sin(e.rot) * 500);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      const c = Math.cos(e.rot),
        s = Math.sin(e.rot);
      ctx.beginPath();
      ctx.moveTo(x + c * r * 1.5, y + s * r * 1.5);
      ctx.lineTo(x - c * r + s * -r * 0.9, y - s * r + c * r * 0.9);
      ctx.lineTo(x - c * r * 0.4, y - s * r * 0.4);
      ctx.lineTo(x - c * r - s * -r * 0.9, y - s * r - c * r * 0.9);
      ctx.closePath();
      neon(col, 2.2, 0.15);
      if (e.state === 1) burst(x - c * r, y - s * r, C.ora, 1, 80, 0.25, 2);
      break;
    }
    case 'turret': {
      poly(6, r, e.rot, x, y);
      neon(col, 2.2, 0.1);
      const a = e.aggro ? Math.atan2(P.y - y, P.x - x) : e.rot;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, r * 0.35, 0, TAU);
      neon(e.burst > 0 ? C.red : col, 2, 0.4);
      break;
    }
    case 'splitter':
      poly(5, r, e.rot, x, y);
      neon(col, 2.2, 0.1);
      if (e.size > 1) {
        poly(5, r * 0.5, -e.rot, x, y);
        neon(col, 1.5);
      }
      break;
    case 'bulwark':
      poly(6, r, e.rot + Math.PI / 6, x, y);
      neon(col, 2.2, 0.12);
      poly(3, r * 0.45, e.rot, x, y);
      neon(col, 1.5);
      ctx.beginPath();
      ctx.arc(x, y, r + 12, e.rot - 1.1, e.rot + 1.1);
      neon(e.flash > 0.3 ? '#ffffff' : '#bfffee', 4);
      break;
    case 'hive': {
      poly(6, r, e.rot, x, y);
      neon(col, 2.4, 0.12);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.4, 0, TAU);
      neon(col, 1.8, 0.3);
      const pulse = e.aggro && e.st < 0.6 ? 1 - e.st / 0.6 : 0;
      for (let i = 0; i < 3; i++) {
        const a = -e.rot * 2 + (i / 3) * TAU;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68, 4 + pulse * 3, 0, TAU);
        neon(C.lime, 1.5, 0.5);
      }
      break;
    }
    case 'boss':
      if (e.kind === 'striker') {
        drawStriker(e, col);
        break;
      }
      if (e.kind === 'reactor') {
        drawReactor(e, col);
        break;
      }
      if (e.kind === 'twins') {
        drawTwin(e, col);
        break;
      }
      if (e.kind === 'glitch') {
        drawGlitch(e, col);
        break;
      }
      {
        poly(8, r, e.rot, x, y);
        neon(col, 3, 0.1);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -e.rot * 1.5 + (i / 10) * TAU,
            rr = i % 2 ? r * 0.35 : r * 0.7;
          i
            ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
            : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        }
        ctx.closePath();
        neon(C.mg, 2);
        const pulse = 1 + Math.sin(e.t * 6) * 0.15;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.2 * pulse, 0, TAU);
        neon(C.yel, 2, 0.6);
        for (const o of e.orbs) {
          ctx.globalAlpha = 0.6;
          ctx.drawImage(glow(C.red), o.x - 30, o.y - 30, 60, 60);
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.arc(o.x, o.y, 12, 0, TAU);
          neon('#ffd0dc', 2, 0.5);
        }
        break;
      }
  }
  if (e.elite) {
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -e.t * 30;
    ctx.beginPath();
    ctx.arc(x, y, r + 7, 0, TAU);
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
}
function drawStriker(e, col) {
  const x = e.x,
    y = e.y,
    r = e.r,
    c = Math.cos(e.rot),
    s = Math.sin(e.rot);
  if (e.aggro && e.state === 0 && e.st < 0.9) {
    const k = 1 - e.st / 0.9;
    ctx.globalAlpha = 0.25 + 0.5 * k;
    ctx.strokeStyle = C.ora;
    ctx.lineWidth = 2 + k * 4;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -e.t * 80;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + c * 1500, y + s * 1500);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  const pt = (px, py) => [x + px * c - py * s, y + px * s + py * c];
  ctx.beginPath();
  [
    [r * 1.5, 0],
    [-r * 0.2, -r * 1.05],
    [-r, -r * 0.7],
    [-r * 0.55, 0],
    [-r, r * 0.7],
    [-r * 0.2, r * 1.05],
  ].forEach((p, i) => {
    const [q, w] = pt(p[0], p[1]);
    i ? ctx.lineTo(q, w) : ctx.moveTo(q, w);
  });
  ctx.closePath();
  neon(col, 3, 0.12);
  ctx.beginPath();
  [
    [r * 0.8, 0],
    [-r * 0.1, -r * 0.5],
    [-r * 0.35, 0],
    [-r * 0.1, r * 0.5],
  ].forEach((p, i) => {
    const [q, w] = pt(p[0], p[1]);
    i ? ctx.lineTo(q, w) : ctx.moveTo(q, w);
  });
  ctx.closePath();
  neon(C.yel, 1.8);
  if (e.state === 2) {
    const p = 1 + Math.sin(e.t * 14) * 0.2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.32 * p, 0, TAU);
    neon('#ffffff', 2.5, 0.7);
    ctx.beginPath();
    ctx.arc(x, y, r + 14, 0, TAU);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = C.yel;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
}
function drawReactor(e, col) {
  const x = e.x,
    y = e.y,
    r = e.r,
    SR = reactorR(e);
  if (e.bState) {
    for (let i = 0; i < e.nb; i++) {
      const a = e.beamA + (i / e.nb) * TAU,
        ex = x + Math.cos(a) * 1600,
        ey = y + Math.sin(a) * 1600;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      if (e.bState === 1) {
        ctx.globalAlpha = 0.35 + 0.35 * Math.abs(Math.sin(e.t * 18));
        ctx.strokeStyle = C.red;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = C.vio;
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = 22;
        ctx.stroke();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#e6d6ff';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  poly(6, r, e.rot, x, y);
  neon(col, 3, 0.12);
  poly(6, r * 0.6, -e.rot * 1.6, x, y);
  neon(C.mg, 1.8);
  const p = 1 + Math.sin(e.t * 7) * 0.15;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.25 * p, 0, TAU);
  neon('#ffffff', 2, 0.6);
  for (let j = 0; j < RSEG; j++) {
    const a = e.shA + (j / RSEG) * TAU;
    ctx.beginPath();
    ctx.arc(x, y, SR, a - RHALF, a + RHALF);
    neon(e.flash > 0.5 ? '#ffffff' : '#c9a8ff', 5);
  }
}
function drawTwin(e, col) {
  const x = e.x,
    y = e.y,
    r = e.r;
  if (e.twin === 1 && e.tether) {
    const m = enemies.find(o => o !== e && !o.dead && o.kind === 'twins');
    if (m) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(m.x, m.y);
      if (e.tether === 1) {
        ctx.globalAlpha = 0.3 + 0.4 * Math.abs(Math.sin(e.t * 16));
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = C.mg;
        ctx.lineWidth = 18;
        ctx.stroke();
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = '#fff3a8';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  if (e.twin === 0) {
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = e.rot + (i / 16) * TAU,
        rr = i % 2 ? r * 0.72 : r * 1.12;
      i
        ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
        : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    neon(col, 2.6, 0.12);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.42, 0, TAU);
    neon('#ffffff', 2, 0.45);
  } else {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    neon(col, 2.6, 0.1);
    ctx.beginPath();
    ctx.arc(x + Math.cos(e.rot) * r * 0.35, y + Math.sin(e.rot) * r * 0.35, r * 0.72, 0, TAU);
    neon(col, 1.8);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.18, 0, TAU);
    neon('#ffffff', 2, 0.6);
  }
  if (e.enraged) {
    ctx.beginPath();
    ctx.arc(x, y, r + 10 + Math.sin(e.t * 10) * 3, 0, TAU);
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = C.red;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}
function drawPlayer() {
  if (P.dead) return;
  for (const g of ghosts) {
    ctx.globalAlpha = (g.life / 0.25) * 0.5;
    shipPath(g.x, g.y, g.ang);
    ctx.strokeStyle = C.cy;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.globalAlpha = 0.25;
  ctx.drawImage(glow(C.blue), P.x - 60, P.y - 60, 120, 120);
  ctx.globalAlpha = 1;
  if (P.inv > 0 && Math.floor(P.inv * 14) % 2) ctx.globalAlpha = 0.35;
  const k = P.kick * 3,
    x = P.x - Math.cos(P.ang) * k,
    y = P.y - Math.sin(P.ang) * k;
  shipPath(x, y, P.ang);
  neon(C.cy, 2.4, 0.18);
  ctx.beginPath();
  ctx.arc(x, y, 3, 0, TAU);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.globalAlpha = 1;
}
function shipPath(x, y, a) {
  const r = P.r,
    c = Math.cos(a),
    s = Math.sin(a),
    pt = (px, py) => [x + px * c - py * s, y + px * s + py * c];
  ctx.beginPath();
  [
    [r * 1.4, 0],
    [-r, -r * 0.9],
    [-r * 0.45, 0],
    [-r, r * 0.9],
  ].forEach((p, i) => {
    const [q, w] = pt(p[0], p[1]);
    i ? ctx.lineTo(q, w) : ctx.moveTo(q, w);
  });
  ctx.closePath();
}
function drawAimPath() {
  const o = {
    x: P.x + Math.cos(P.ang) * 16,
    y: P.y + Math.sin(P.ang) * 16,
    vx: Math.cos(P.ang),
    vy: Math.sin(P.ang),
  };
  let bounces = 0,
    maxB = Math.min(2, S.bounces);
  ctx.fillStyle = C.cy;
  for (let i = 0; i < 110; i++) {
    o.x += o.vx * 8;
    o.y += o.vy * 8;
    if (collide(o, S.br, true)) {
      bounces++;
      if (bounces > maxB) break;
    }
    if (i % 3 === 0) {
      ctx.globalAlpha = 0.32 * (1 - i / 110) * (bounces ? 0.7 : 1);
      ctx.fillRect(o.x - 1.5, o.y - 1.5, 3, 3);
    }
  }
  ctx.globalAlpha = 1;
}
function crossPath(x, y, s, t) {
  ctx.beginPath();
  ctx.rect(x - t, y - s, t * 2, s * 2);
  ctx.rect(x - s, y - t, s * 2, t * 2);
}
function drawPickups() {
  // health pads on the ground
  if (mode === 'world')
    for (const z of ZONES) {
      const s = z.station;
      if (!onScreen(s.x, s.y, 60)) continue;
      ctx.setLineDash([5, 7]);
      ctx.lineDashOffset = -performance.now() / 90;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 26, 0, TAU);
      ctx.globalAlpha = s.has ? 0.55 : 0.18;
      ctx.strokeStyle = HEAL;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
  const xpPath = new Path2D();
  let anyXp = false;
  for (const p of pickups) {
    if (!onScreen(p.x, p.y, 30)) continue;
    if (p.k === 'xp') {
      anyXp = true;
      const s = 3.2 + Math.min(3, p.v / 12);
      xpPath.moveTo(p.x, p.y - s);
      xpPath.lineTo(p.x + s, p.y);
      xpPath.lineTo(p.x, p.y + s);
      xpPath.lineTo(p.x - s, p.y);
      xpPath.closePath();
      continue;
    }
    // health cross: bobs gently, blinks before it expires
    if (p.life < 5 && Math.floor(p.life * 6) % 2) continue;
    const y = p.y + Math.sin(p.t * 3) * 3;
    ctx.globalAlpha = 0.55;
    ctx.drawImage(glow(HEAL), p.x - 30, y - 30, 60, 60);
    ctx.globalAlpha = 1;
    crossPath(p.x, y, 11, 4);
    neon(HEAL, 2, 0.55);
  }
  if (anyXp) {
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = C.lime;
    ctx.fill(xpPath);
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = C.lime;
    ctx.lineWidth = 5;
    ctx.stroke(xpPath);
    ctx.globalAlpha = 1;
  }
}

// The Glitch: a diamond frame whose red and cyan colour fringes pull apart, dead pixels flickering inside,
// and now and then a torn slice of the body shoved sideways. While it gets ready to blink, a flickering
// frame marks where it will reappear.
function glitchShape(x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = rot + (i / 4) * TAU + Math.PI / 4;
    i
      ? ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      : ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}
function drawGlitch(e, col) {
  const x = e.x + e.jx,
    y = e.y + e.jy,
    r = e.r,
    split = 3 + Math.abs(e.jx) * 0.8 + (e.bState === 1 ? 4 : 0);
  glitchShape(x - split, y, r, e.rot);
  neon('#ff2a6d', 2);
  glitchShape(x + split, y, r, e.rot);
  neon('#2af5ff', 2);
  glitchShape(x, y, r, e.rot);
  neon(col, 3, 0.12);
  for (let i = 0; i < 6; i++) {
    if (((e.t * 12 + i * 7) | 0) % 5 === 0) continue; // this pixel is dead for a moment
    const a = -e.rot * 1.7 + i * 1.05,
      rr = r * (0.25 + (i % 3) * 0.15),
      s = 5 + (i % 2) * 3;
    ctx.beginPath();
    ctx.rect(x + Math.cos(a) * rr - s / 2, y + Math.sin(a) * rr - s / 2, s, s);
    neon(i % 2 ? '#2af5ff' : col, 1.5, 0.6);
  }
  if (Math.random() < 0.18) {
    const by = y + rnd(-r, r * 0.6),
      bh = rnd(6, 14);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - r * 1.8, by, r * 3.6, bh);
    ctx.clip();
    glitchShape(x + rnd(-14, 14), y, r, e.rot);
    neon('#ffffff', 2.5, 0.25);
    ctx.restore();
  }
  if (e.bState === 1 && Math.random() < 0.8) {
    const s = r * 1.1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.rect(e.bx - s, e.by - s, s * 2, s * 2);
    neon(col, 1.5);
    ctx.setLineDash([]);
    glitchShape(e.bx + rnd(-3, 3), e.by, r * 0.5, e.rot);
    neon('#2af5ff', 1.5);
  }
}
