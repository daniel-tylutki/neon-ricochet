// Wall collision for ships, enemies and bullets; free-spot checks; health-pad placement.

/* ---------- world collision ---------- */
function collide(o, r, bounce) {
  let hit = false;
  if (o.x - r < A.x0) {
    o.x = A.x0 + r;
    o.vx = bounce ? Math.abs(o.vx) : Math.max(0, o.vx);
    hit = true;
  }
  if (o.x + r > A.x1) {
    o.x = A.x1 - r;
    o.vx = bounce ? -Math.abs(o.vx) : Math.min(0, o.vx);
    hit = true;
  }
  if (o.y - r < A.y0) {
    o.y = A.y0 + r;
    o.vy = bounce ? Math.abs(o.vy) : Math.max(0, o.vy);
    hit = true;
  }
  if (o.y + r > A.y1) {
    o.y = A.y1 - r;
    o.vy = bounce ? -Math.abs(o.vy) : Math.min(0, o.vy);
    hit = true;
  }
  for (const R of nearObs(o.x, o.y)) {
    const px = clamp(o.x, R.x, R.x + R.w),
      py = clamp(o.y, R.y, R.y + R.h);
    let nx = o.x - px,
      ny = o.y - py;
    const d = Math.hypot(nx, ny);
    if (d >= r) continue;
    if (d === 0) {
      const l = o.x - R.x,
        rr = R.x + R.w - o.x,
        t = o.y - R.y,
        bt = R.y + R.h - o.y,
        m = Math.min(l, rr, t, bt);
      if (m === l) {
        nx = -1;
        ny = 0;
        o.x = R.x - r;
      } else if (m === rr) {
        nx = 1;
        ny = 0;
        o.x = R.x + R.w + r;
      } else if (m === t) {
        nx = 0;
        ny = -1;
        o.y = R.y - r;
      } else {
        nx = 0;
        ny = 1;
        o.y = R.y + R.h + r;
      }
    } else {
      nx /= d;
      ny /= d;
      o.x = px + nx * r;
      o.y = py + ny * r;
    }
    const dot = o.vx * nx + o.vy * ny;
    if (dot < 0) {
      const k = bounce ? 2 : 1;
      o.vx -= k * dot * nx;
      o.vy -= k * dot * ny;
    }
    hit = true;
  }
  return hit;
}
function freeSpot(x, y, r) {
  if (x - r < A.x0 || x + r > A.x1 || y - r < A.y0 || y + r > A.y1) return false;
  return !obstacles.some(R => x + r > R.x && x - r < R.x + R.w && y + r > R.y && y - r < R.y + R.h);
}
// a health pad in every zone (away from the boss in the corners)
for (const z of ZONES) {
  const cands = z.boss
    ? [
        [W / 2, H - 110],
        [W / 2, 110],
      ]
    : [
        [W / 2, H / 2],
        [W / 2, H / 2 + 150],
        [W / 2, H / 2 - 150],
        [W / 2 + 250, H / 2],
      ];
  let p = cands.find(c => freeSpot(z.x + c[0], z.y + c[1], 34)) || cands[0];
  z.station = { x: z.x + p[0], y: z.y + p[1], cd: 0, has: false };
}
