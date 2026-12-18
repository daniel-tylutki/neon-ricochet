// Draws one frame: world, entities, effects and screen overlays.

const POP_LIFE = 0.22;
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#060c0f';
  ctx.fillRect(0, 0, cv.width, cv.height);
  const sx = shake ? rnd(-shake, shake) : 0,
    sy = shake ? rnd(-shake, shake) : 0,
    k = dpr * scale * (1 + kick);
  // centred on the camera, so the kill zoom kick pushes in toward the middle of the screen
  ctx.setTransform(k, 0, 0, k, k * (sx - cam.x) + cv.width / 2, k * (sy - cam.y) + cv.height / 2);
  // floor: background glow, zone tints and faint zone names
  const fx0 = Math.max(A.x0, vX0),
    fy0 = Math.max(A.y0, vY0),
    fx1 = Math.min(A.x1, vX0 + VW),
    fy1 = Math.min(A.y1, vY0 + VH);
  const bg = ctx.createRadialGradient(cam.x, cam.y, 50, cam.x, cam.y, Math.max(VW, VH) * 0.7);
  bg.addColorStop(0, '#10212a');
  bg.addColorStop(1, BOARD);
  ctx.fillStyle = bg;
  ctx.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 84px "Big Shoulders",sans-serif';
  if (mode === 'world')
    for (const z of ZONES) {
      if (!rectOnScreen(z.x, z.y, W, H, 0)) continue;
      ctx.globalAlpha = 0.045;
      ctx.fillStyle = z.col;
      {
        const x0 = Math.max(z.x, A.x0),
          y0 = Math.max(z.y, A.y0);
        ctx.fillRect(x0, y0, Math.min(z.x + W, A.x1) - x0, Math.min(z.y + H, A.y1) - y0);
      }
      // the zone name, painted faintly on the board
      ctx.globalAlpha = 0.07;
      ctx.fillText(z.name, z.x + W / 2, z.y + H / 2);
    }
  ctx.globalAlpha = 1;
  drawGrid();
  // the solid cells beside the Null Sector are outside the world: paint them like the space beyond the walls
  if (mode === 'world') {
    ctx.fillStyle = '#060c0f';
    for (const R of VOID_CELLS) if (rectOnScreen(R.x, R.y, R.w, R.h, 0)) ctx.fillRect(R.x, R.y, R.w, R.h);
  }
  ctx.globalCompositeOperation = 'lighter';
  if (state !== 'title' && !P.dead) {
    ctx.globalAlpha = 0.1;
    ctx.drawImage(glow(C.blue), P.x - 280, P.y - 280, 560, 560);
    ctx.globalAlpha = 1;
  }
  // walls: argon-blue tubes for the boundary and zone walls, rose for obstacles
  const walls = obstacles.filter(R => rectOnScreen(R.x, R.y, R.w, R.h, 20));
  for (const R of walls) {
    if (R.void) continue;
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = R.wall ? C.blue : C.mg;
    ctx.fillRect(R.x, R.y, R.w, R.h);
  }
  ctx.globalAlpha = 1;
  tubeRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0, C.blue, 2.2);
  for (const R of walls) tubeRect(R.x, R.y, R.w, R.h, R.wall ? C.blue : C.mg, 2);
  ctx.globalCompositeOperation = 'source-over';
  tubeEnds(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0, 2.2);
  for (const R of walls) tubeEnds(R.x, R.y, R.w, R.h, 2);
  ctx.globalCompositeOperation = 'lighter';
  if (state !== 'title') drawPickups();
  for (const s of spawns) {
    if (!onScreen(s.x, s.y, 70)) continue;
    const f = s.t / s.max;
    ctx.globalAlpha = 1 - f;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 10 + f * 50, 0, TAU);
    ctx.strokeStyle = s.type === 'boss' ? C.red : '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.x - 8, s.y);
    ctx.lineTo(s.x + 8, s.y);
    ctx.moveTo(s.x, s.y - 8);
    ctx.lineTo(s.x, s.y + 8);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (state === 'play' && !touchMode) drawAimPath();
  for (const e of enemies) {
    if (e.type === 'boss' ? onScreen(e.x, e.y, 1700) : onScreen(e.x, e.y, e.r + 80)) drawEnemy(e);
  }
  // bullets: glows per bullet, but trails and cores batched into one path per colour
  const trails = new Map(),
    vis = bullets.filter(b => onScreen(b.x, b.y, 30));
  ctx.lineCap = 'round';
  for (const b of vis) {
    const col = b.en ? C.red : BC[Math.min(b.used, 5)],
      gs = b.r * (b.en ? 7 : 6);
    ctx.globalAlpha = b.en ? 0.9 : 0.75;
    ctx.drawImage(glow(col), b.x - gs / 2, b.y - gs / 2, gs, gs);
    if (!b.en) {
      let t = trails.get(col);
      if (!t) trails.set(col, (t = []));
      t.push(b);
    }
  }
  ctx.globalAlpha = 1;
  for (const [col, arr] of trails) {
    ctx.strokeStyle = col;
    ctx.lineWidth = arr[0].r * 1.4;
    ctx.beginPath();
    for (const b of arr) {
      ctx.moveTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
  }
  if (vis.length) {
    ctx.beginPath();
    for (const b of vis) {
      ctx.moveTo(b.x + b.r * 0.6, b.y);
      ctx.arc(b.x, b.y, b.r * 0.6, 0, TAU);
    }
    ctx.fillStyle = '#fff';
    ctx.fill();
  }
  if (state !== 'title') drawPlayer();
  ctx.lineCap = 'round';
  // particles: grouped by colour / fade step / width so hundreds draw in a few strokes
  const pb = new Map();
  for (const p of parts) {
    if (!onScreen(p.x, p.y, 30)) continue;
    const a = Math.ceil((p.life / p.max) * 4);
    if (a <= 0) continue;
    const w = Math.max(1, Math.round(p.size)),
      key = p.col + a + '_' + w;
    let g = pb.get(key);
    if (!g) pb.set(key, (g = { col: p.col, a: a / 4, w, list: [] }));
    g.list.push(p);
  }
  for (const g of pb.values()) {
    ctx.globalAlpha = g.a;
    ctx.strokeStyle = g.col;
    ctx.lineWidth = g.w;
    ctx.beginPath();
    for (const p of g.list) {
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
    }
    ctx.stroke();
  }
  // kill flashes: a burst of the enemy's colour that swells and fades, with a white-hot centre
  for (const p of pops) {
    if (!onScreen(p.x, p.y, p.r * 6)) continue;
    const f = p.t / POP_LIFE,
      gs = p.r * (3 + f * 4);
    ctx.globalAlpha = (1 - f) * (1 - f);
    ctx.drawImage(glow(p.col), p.x - gs, p.y - gs, gs * 2, gs * 2);
    const ws = p.r * 1.6 * (1 - f);
    ctx.drawImage(glow('#ffffff'), p.x - ws, p.y - ws, ws * 2, ws * 2);
  }
  for (const r of rings) {
    if (!onScreen(r.x, r.y, r.max)) continue;
    const f = r.t / r.life;
    ctx.globalAlpha = (1 - f) * 0.9;
    ctx.strokeStyle = r.col;
    ctx.lineWidth = 3 * (1 - f) + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.max * (1 - (1 - f) ** 3), 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of texts) {
    if (!onScreen(t.x, t.y, 120)) continue;
    ctx.globalAlpha = Math.min(1, (t.life / t.max) * 2);
    ctx.font = `700 ${t.size + 2}px "Big Shoulders",sans-serif`;
    ctx.shadowColor = t.col;
    ctx.shadowBlur = texts.length > 10 ? 0 : 10;
    ctx.fillStyle = t.col;
    ctx.fillText(t.txt, t.x, t.y);
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  // screen-space overlays (without the kill zoom kick)
  if (banner > 0 && state === 'play') {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    const f = banner > 2.3 ? (2.6 - banner) / 0.3 : Math.min(1, banner / 0.5);
    ctx.globalAlpha = f;
    ctx.font = '800 62px "Big Shoulders",sans-serif';
    ctx.shadowColor = bannerCol;
    ctx.shadowBlur = 28;
    ctx.fillStyle = tubeCore(bannerCol);
    ctx.fillText(bannerTxt, VW / 2, VH * 0.3 - (1 - f) * 20);
    ctx.font = '400 21px "Big Shoulders",sans-serif';
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e8f2ef';
    bannerSub.split('\n').forEach((line, i) => line && ctx.fillText(line, VW / 2, VH * 0.3 + 46 + i * 26));
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  if (mode === 'world' && (state === 'play' || state === 'pause' || state === 'upgrade')) drawMinimap();
  if (joy && state === 'play') {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(joy.ox, joy.oy, 55, 0, TAU);
    ctx.stroke();
    // the knob stays inside the ring: limited by distance, so it moves on a circle, not a square
    const dx = joy.x - joy.ox,
      dy = joy.y - joy.oy,
      k = Math.min(1, 55 / (Math.hypot(dx, dy) || 1)),
      jx = dx * k,
      jy = dy * k;
    ctx.beginPath();
    ctx.arc(joy.ox + jx, joy.oy + jy, 22, 0, TAU);
    ctx.fillStyle = C.cy;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if ((state === 'play' || state === 'pause') && !P.dead && lowHp()) {
    // red vignette that throbs with the heartbeat; stronger at 1 hp
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const key = cv.width + 'x' + cv.height;
    if (vigKey !== key) {
      vigKey = key;
      const w = cv.width,
        h = cv.height;
      vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.hypot(w, h) / 2);
      vig.addColorStop(0, 'rgba(255,30,70,0)');
      vig.addColorStop(0.6, 'rgba(255,30,70,.35)');
      vig.addColorStop(1, 'rgba(255,30,70,1)');
    }
    const crit = S.hp <= 1,
      base = crit ? 0.42 : 0.26,
      amp = reduce ? 0 : crit ? 0.4 : 0.25;
    ctx.globalAlpha = Math.min(1, base + lowPulse * amp);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.globalAlpha = 1;
  }
  if (flash > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = `rgba(255,40,90,${flash * 0.3})`;
    ctx.fillRect(0, 0, cv.width, cv.height);
  }
  if (state === 'play' && !touchMode) drawCrosshair();
}
// The aiming reticle: drawn last and in screen space, so no glow covers it and it doesn't shake.
// White over a dark outline, so it reads against every neon colour and against the dark floor.
function drawCrosshair() {
  const x = mouse.sx,
    y = mouse.sy;
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, TAU);
  ctx.moveTo(x - 17, y);
  ctx.lineTo(x - 12, y);
  ctx.moveTo(x + 12, y);
  ctx.lineTo(x + 17, y);
  ctx.moveTo(x, y - 17);
  ctx.lineTo(x, y - 12);
  ctx.moveTo(x, y + 12);
  ctx.lineTo(x, y + 17);
  ctx.strokeStyle = 'rgba(3,8,10,.9)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 2.6, 0, TAU);
  ctx.fillStyle = 'rgba(3,8,10,.9)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 1.4, 0, TAU);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
}
