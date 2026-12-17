// Bullet movement, bounces and hits.

/* ---------- bullets ---------- */
// shield=true for reflections off boss orbs / bulwark shields: they use up a bounce
// but don't charge the shot (no amp, nova, homing, and no re-hit reset)
function onBounce(b, x, y, shield) {
  if (shield) {
    burst(x, y, '#ffffff', 3, 160, 0.2, 2);
    sfx('bounce');
    return;
  }
  b.used++;
  b.dmg += S.amp * S.dmgMul;
  b.hit.clear();
  burst(x, y, BC[Math.min(b.used, 5)], 5, 220, 0.25, 2);
  sfx('bounce');
  if (S.homing) {
    const t = nearestVisible(b.x, b.y, b.r * 0.9);
    if (t) {
      const sp = Math.hypot(b.vx, b.vy),
        cur = Math.atan2(b.vy, b.vx),
        a = lerpA(cur, Math.atan2(t.y - b.y, t.x - b.x), S.homing);
      b.vx = Math.cos(a) * sp;
      b.vy = Math.sin(a) * sp;
    }
  }
  if (S.nova) {
    const R = 45 + S.nova * 18;
    ring(x, y, C.mg, R, 0.3);
    for (const e of enemies)
      if (
        !e.dead &&
        Math.abs(e.x - x) < R + e.r &&
        Math.abs(e.y - y) < R + e.r &&
        Math.hypot(e.x - x, e.y - y) < R + e.r
      )
        hurtEnemy(e, S.nova * 0.75 * S.dmgMul, b);
  }
  if (state === 'title' && Math.random() < 0.3) gwave(x, y, 8);
}
function updBullets(dt) {
  for (const b of bullets) {
    b.life -= dt;
    if (b.life <= 0) {
      b.dead = 1;
      continue;
    }
    const sp = Math.hypot(b.vx, b.vy),
      steps = Math.max(1, Math.ceil((sp * dt) / 9)),
      h = dt / steps;
    for (let s = 0; s < steps && !b.dead; s++) {
      b.x += b.vx * h;
      b.y += b.vy * h;
      if (collide(b, b.r, true)) {
        if (b.en) {
          b.dead = 1;
          burst(b.x, b.y, C.red, 4, 150, 0.2, 2);
          break;
        }
        b.b--;
        if (b.b < 0) {
          b.dead = 1;
          burst(b.x, b.y, BC[Math.min(b.used, 5)], 6, 180, 0.25, 2);
          break;
        }
        onBounce(b, b.x, b.y);
      }
      if (b.en) {
        if (!P.dead && Math.hypot(b.x - P.x, b.y - P.y) < P.r * 0.55 + b.r) {
          b.dead = 1;
          hurtPlayer();
        }
        continue;
      }
      for (const e of enemies) {
        if (e.dead || (e.lair && !e.aggro)) continue; // shots pass through dormant bosses
        // cheap reject before the detailed checks (bosses reach further: orbs and shields)
        const reach = e.r + b.r + (e.type === 'boss' ? 70 : e.type === 'bulwark' ? 16 : 2);
        if (Math.abs(e.x - b.x) > reach || Math.abs(e.y - b.y) > reach) continue;
        if (e.orbs)
          for (const o of e.orbs) {
            const dx = b.x - o.x,
              dy = b.y - o.y,
              d = Math.hypot(dx, dy);
            if (d < 14 + b.r && d > 0) {
              const nx = dx / d,
                ny = dy / d,
                dot = b.vx * nx + b.vy * ny;
              b.x = o.x + nx * (14 + b.r);
              b.y = o.y + ny * (14 + b.r);
              if (dot < 0) {
                b.vx -= 2 * dot * nx;
                b.vy -= 2 * dot * ny;
                if (--b.b < 0) {
                  b.dead = 1;
                  break;
                }
                onBounce(b, b.x, b.y, true);
              }
            }
          }
        if (b.dead) break;
        if (e.type === 'bulwark') {
          const dx = b.x - e.x,
            dy = b.y - e.y,
            d = Math.hypot(dx, dy),
            R = e.r + 12 + b.r;
          if (d < R && d > e.r * 0.6) {
            const da = Math.abs(((((Math.atan2(dy, dx) - e.rot + Math.PI) % TAU) + TAU) % TAU) - Math.PI);
            if (da < 1.1) {
              const nx = dx / d,
                ny = dy / d,
                dot = b.vx * nx + b.vy * ny;
              b.x = e.x + nx * R;
              b.y = e.y + ny * R;
              if (dot < 0) {
                b.vx -= 2 * dot * nx;
                b.vy -= 2 * dot * ny;
                e.flash = 0.6;
                if (--b.b < 0) {
                  b.dead = 1;
                  break;
                }
                onBounce(b, b.x, b.y, true);
              }
              continue;
            }
          }
        }
        if (e.kind === 'reactor') {
          const dx = b.x - e.x,
            dy = b.y - e.y,
            d = Math.hypot(dx, dy) || 1,
            SR = reactorR(e),
            th = 6 + b.r;
          if (Math.abs(d - SR) < th && inReactorSeg(e, Math.atan2(dy, dx))) {
            const sn = d > SR ? 1 : -1,
              nx = (dx / d) * sn,
              ny = (dy / d) * sn,
              dot = b.vx * nx + b.vy * ny;
            b.x = e.x + (dx / d) * (SR + sn * th);
            b.y = e.y + (dy / d) * (SR + sn * th);
            if (dot < 0) {
              b.vx -= 2 * dot * nx;
              b.vy -= 2 * dot * ny;
              if (--b.b < 0) {
                b.dead = 1;
                break;
              }
              onBounce(b, b.x, b.y, true);
            }
            continue;
          }
        }
        if (b.hit.has(e)) continue;
        if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + b.r) ** 2) {
          b.hit.add(e);
          hurtEnemy(e, b.dmg, b);
          if (b.pierce > 0) b.pierce--;
          else {
            b.dead = 1;
            break;
          }
        }
      }
    }
  }
  prune(bullets, b => !b.dead);
}
