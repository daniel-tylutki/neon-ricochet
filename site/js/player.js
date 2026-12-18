// The player ship: damage, death, dash, aiming helpers and movement.

/* ---------- player ---------- */
// Low health: 1 hp is critical; 2 hp counts as low once you have 4+ max health
const lowHp = () => S.hp > 0 && (S.hp <= 1 || (S.hp <= 2 && S.maxHp >= 4));
let hbT = 0,
  lowPulse = 0,
  vig = null,
  vigKey = '';
function hurtPlayer() {
  if (P.inv > 0 || P.dead) return;
  const wasLow = lowHp();
  S.hp--;
  P.inv = 1.4;
  flash = 1;
  combo = 0;
  addShake(16);
  sfx('hurt');
  if (!wasLow && lowHp()) {
    addText(P.x, P.y - 50, S.hp <= 1 ? 'Critical health!' : 'Low health!', C.red, 22);
    setTimeout(() => sfx('lowhp'), 250);
    hbT = 0.6;
  }
  burst(P.x, P.y, C.red, 30, 400, 0.6, 3);
  ring(P.x, P.y, C.red, 180, 0.5);
  gwave(P.x, P.y, 40);
  bullets = bullets.filter(b => !(b.en && Math.hypot(b.x - P.x, b.y - P.y) < 170));
  if (S.hp <= 0) die();
}
function die() {
  P.dead = true;
  state = 'over';
  deathT = 1.9;
  slowmo = 0.3;
  hitStop = 0.15;
  burst(P.x, P.y, C.cy, 120, 600, 1.4, 3);
  burst(P.x, P.y, '#ffffff', 40, 400, 0.8, 2);
  ring(P.x, P.y, C.cy, 320, 0.9);
  gwave(P.x, P.y, 70);
  addShake(30);
  sfx('big');
  setPlaying(false);
  $('pauseBtn').hidden = true;
  $('dashBtn').hidden = true;
}
function dash() {
  if (P.dcd > 0 || P.dead) return;
  let mx = P.vx,
    my = P.vy,
    m = Math.hypot(mx, my);
  if (m < 40) {
    mx = Math.cos(P.ang);
    my = Math.sin(P.ang);
    m = 1;
  }
  P.vx = (mx / m) * 980;
  P.vy = (my / m) * 980;
  P.dashT = 0.15;
  P.inv = Math.max(P.inv, 0.32);
  P.dcd = S.dashCd;
  sfx('dash');
  ring(P.x, P.y, C.cy, 70, 0.3);
  burst(P.x, P.y, C.cy, 12, 200, 0.4, 2);
}
// true if a shot of radius pad can travel straight from (x0,y0) to (x1,y1) without hitting an obstacle
function clearPath(x0, y0, x1, y1, pad) {
  const dx = x1 - x0,
    dy = y1 - y0,
    lx = Math.min(x0, x1),
    hx = Math.max(x0, x1),
    ly = Math.min(y0, y1),
    hy = Math.max(y0, y1);
  for (const R of obstacles) {
    if (hx < R.x - pad || lx > R.x + R.w + pad || hy < R.y - pad || ly > R.y + R.h + pad) continue;
    // slab test against the obstacle grown by the shot's radius
    let t0 = 0,
      t1 = 1,
      miss = false;
    const ax = [
      [dx, x0, R.x - pad, R.x + R.w + pad],
      [dy, y0, R.y - pad, R.y + R.h + pad],
    ];
    for (const [dd, o, lo, hi] of ax) {
      if (Math.abs(dd) < 1e-9) {
        if (o <= lo || o >= hi) {
          miss = true;
          break;
        }
        continue;
      }
      let a = (lo - o) / dd,
        b = (hi - o) / dd;
      if (a > b) {
        const t = a;
        a = b;
        b = t;
      }
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
      if (t0 >= t1) {
        miss = true;
        break;
      }
    }
    if (!miss) return false;
  }
  return true;
}
// nearest enemy (within maxD) that a shot can reach in a straight line; used by Seeker and touch aim.
// Walks outward through every enemy in range, so a walled-off nearest enemy falls through to the next clear one.
function nearestVisible(x, y, pad, maxD = 900) {
  const c = [];
  for (const e of enemies) {
    if (e.dead) continue;
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < maxD * maxD) c.push([d, e]);
  }
  c.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < c.length; i++) if (clearPath(x, y, c[i][1].x, c[i][1].y, pad)) return c[i][1];
  return null;
}
function fire() {
  const n = S.multi,
    sp = 0.15;
  for (let i = 0; i < n; i++) {
    const a = P.ang + (i - (n - 1) / 2) * sp + rnd(-0.025, 0.025);
    bullets.push({
      x: P.x + Math.cos(P.ang) * 16,
      y: P.y + Math.sin(P.ang) * 16,
      vx: Math.cos(a) * S.bspd,
      vy: Math.sin(a) * S.bspd,
      r: S.br,
      dmg: S.dmg * S.dmgMul,
      b: S.bounces,
      used: 0,
      pierce: S.pierce,
      life: 2.8,
      hit: new Set(),
    });
  }
  const mx = P.x + Math.cos(P.ang) * 20,
    my = P.y + Math.sin(P.ang) * 20;
  for (let i = 0; i < 3; i++) {
    const a = P.ang + rnd(-0.4, 0.4),
      s = rnd(150, 350);
    parts.push({
      x: mx,
      y: my,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.12,
      max: 0.12,
      size: 2,
      col: C.cy,
    });
  }
  P.kick = 1;
  sfx('shoot');
}
function updPlayer(dt) {
  let mx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0),
    my = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  if (joy) {
    const jx = (joy.x - joy.ox) / 55,
      jy = (joy.y - joy.oy) / 55,
      jm = Math.hypot(jx, jy);
    if (jm > 0.15) {
      mx = jx / Math.max(1, jm);
      my = jy / Math.max(1, jm);
    }
  }
  const m = Math.hypot(mx, my);
  if (m > 1) {
    mx /= m;
    my /= m;
  }
  if (P.dashT > 0) {
    P.dashT -= dt;
    ghosts.push({ x: P.x, y: P.y, ang: P.ang, life: 0.25 });
  } else {
    const k = Math.min(1, dt * 12);
    P.vx += (mx * S.speed - P.vx) * k;
    P.vy += (my * S.speed - P.vy) * k;
  }
  P.x += P.vx * dt;
  P.y += P.vy * dt;
  collide(P, P.r, false);
  P.dcd -= dt;
  P.inv -= dt;
  P.cd -= dt;
  P.kick = Math.max(0, P.kick - dt * 8);
  if (dashQ) {
    dashQ = false;
    dash();
  }
  let firing;
  if (touchMode) {
    const tgt = nearestVisible(P.x, P.y, 4, 720);
    if (tgt) P.ang = lerpA(P.ang, Math.atan2(tgt.y - P.y, tgt.x - P.x), dt * 14);
    firing = !!tgt;
  } else {
    P.ang = Math.atan2(mouse.y - P.y, mouse.x - P.x);
    firing = mouse.down || autoFire;
  }
  if (firing && P.cd <= 0) {
    P.cd = S.fire;
    fire();
  }
  if (m > 0.1 && Math.random() < 0.6) {
    const a = Math.atan2(P.vy, P.vx) + Math.PI + rnd(-0.4, 0.4);
    parts.push({
      x: P.x - Math.cos(a + Math.PI) * 10,
      y: P.y - Math.sin(a + Math.PI) * 10,
      vx: Math.cos(a) * 120,
      vy: Math.sin(a) * 120,
      life: 0.25,
      max: 0.25,
      size: 2,
      col: C.blue,
    });
  }
  for (const e of enemies) {
    if (e.dead) continue;
    // a sleeping boss (heading back to its lair) is out of play: shots pass through it, and so does the ship
    if (e.lair && !e.aggro) continue;
    const reach = e.r + (e.type === 'boss' ? 90 : 20);
    if (Math.abs(e.x - P.x) > reach || Math.abs(e.y - P.y) > reach) continue;
    if (Math.hypot(e.x - P.x, e.y - P.y) < e.r + P.r * 0.75) {
      const a = Math.atan2(P.y - e.y, P.x - e.x);
      if (P.inv <= 0) {
        P.vx += Math.cos(a) * 500;
        P.vy += Math.sin(a) * 500;
      }
      if (!e.aggro) {
        if (e.lair) wakeLair(e.lair);
        else aggroEnemy(e);
      }
      hurtPlayer();
    }
    if (e.orbs) for (const o of e.orbs) if (Math.hypot(o.x - P.x, o.y - P.y) < 12 + P.r * 0.75) hurtPlayer();
    if (e.kind === 'reactor' && e.aggro) {
      // the shield zone is solid for the ship: get pushed out, and get hurt if you touch a segment or are inside
      const d = Math.hypot(P.x - e.x, P.y - e.y) || 1,
        SR = reactorR(e),
        lim = SR + P.r * 0.8;
      if (d < lim) {
        const a = Math.atan2(P.y - e.y, P.x - e.x);
        if (d < SR - 6 || inReactorSeg(e, a)) {
          hurtPlayer();
          P.x = e.x + Math.cos(a) * lim;
          P.y = e.y + Math.sin(a) * lim;
          P.vx += Math.cos(a) * 300;
          P.vy += Math.sin(a) * 300;
        }
      }
    }
  }
}
