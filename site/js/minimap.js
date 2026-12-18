// Open-world minimap.

// minimap: walls are drawn once into an offscreen canvas, live dots on top every frame
// (open world only, so it always uses the world's size)
const MMW = 190,
  MMH = (MMW * WORLD_H) / WORLD_W;
function buildMinimap() {
  const c = document.createElement('canvas'),
    s = 2;
  c.width = MMW * s;
  c.height = MMH * s;
  const g = c.getContext('2d'),
    k = (MMW * s) / WORLD_W;
  g.fillStyle = 'rgba(8,16,20,.88)';
  g.fillRect(0, 0, c.width, c.height);
  for (const z of ZONES) {
    g.globalAlpha = 0.13;
    g.fillStyle = z.col;
    g.fillRect(z.x * k, z.y * k, W * k, H * k);
  }
  g.globalAlpha = 1;
  for (const R of WORLD_OBS) {
    if (R.void) continue;
    g.fillStyle = R.wall ? C.blue : C.mg;
    g.fillRect(R.x * k, R.y * k, Math.max(1.5, R.w * k), Math.max(1.5, R.h * k));
  }
  // the solid cells beside the Null Sector: cut out of the map, so its outline follows the world's shape
  for (const R of VOID_CELLS) g.clearRect(R.x * k, R.y * k, R.w * k, R.h * k);
  g.strokeStyle = 'rgba(91,134,255,.5)';
  g.lineWidth = 2;
  g.beginPath();
  const outline = [
    [W, 0],
    [2 * W, 0],
    [2 * W, H],
    [WORLD_W, H],
    [WORLD_W, WORLD_H],
    [0, WORLD_H],
    [0, H],
    [W, H],
  ];
  outline.forEach(([x, y], i) => {
    const px = clamp(x * k, 1, c.width - 1),
      py = clamp(y * k, 1, c.height - 1);
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  });
  g.closePath();
  g.stroke();
  mmBase = c;
}
function drawMinimap() {
  if (!mmBase) buildMinimap();
  const x0 = 14,
    y0 = innerHeight - 14 - MMH,
    k = MMW / WORLD_W;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 0.92;
  ctx.drawImage(mmBase, x0, y0, MMW, MMH);
  ctx.globalAlpha = 1;
  const dot = (x, y, r, col, a) => {
    ctx.globalAlpha = a;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x0 + x * k, y0 + y * k, r, 0, TAU);
    ctx.fill();
  };
  for (const p of pickups) if (p.k === 'hp') dot(p.x, p.y, 1.8, HEAL, 0.9);
  for (const e of enemies)
    if (e.type !== 'boss')
      dot(e.x, e.y, e.aggro ? 1.6 : 1.2, e.aggro ? C.red : '#ff8ab8', e.aggro ? 0.95 : 0.45);
  const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 250);
  for (const L of LAIRS) {
    const cx = L.z.x + W / 2,
      cy = L.z.y + H / 2,
      col = BOSS_INFO[L.kind].col;
    if (L.state === 'dead') {
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0 + cx * k - 3, y0 + cy * k - 3);
      ctx.lineTo(x0 + cx * k + 3, y0 + cy * k + 3);
      ctx.moveTo(x0 + cx * k + 3, y0 + cy * k - 3);
      ctx.lineTo(x0 + cx * k - 3, y0 + cy * k + 3);
      ctx.stroke();
      continue;
    }
    for (const e of L.members) if (!e.dead) dot(e.x, e.y, 4, col, L.state === 'active' ? 1 : pulse * 0.8);
  }
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 + vX0 * k, y0 + vY0 * k, VW * k, VH * k);
  dot(P.x, P.y, 2.6, C.cy, 1);
  ctx.globalAlpha = 1;
}
