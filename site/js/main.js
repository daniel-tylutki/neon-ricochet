// Main loop and start-up. Loaded last.

/* ---------- loop ---------- */
let last = performance.now();
function frame(now) {
  let rdt = Math.min(0.05, (now - last) / 1000);
  last = now;
  let dt = rdt * slowmo;
  hsCD -= rdt;
  kick = Math.max(0, kick - rdt * kick * 9 - rdt * 0.004);
  if (hitStop > 0) {
    hitStop -= rdt;
    dt = 0;
  }
  lowPulse = Math.max(0, lowPulse - rdt * 2.2);
  if (state === 'play' && !P.dead && lowHp()) {
    hbT -= rdt;
    if (hbT <= 0) {
      hbT = S.hp <= 1 ? 0.6 : 0.9;
      sfx('heart');
      lowPulse = 1;
    }
  }
  update(dt, rdt);
  render();
  hud();
  music();
  requestAnimationFrame(frame);
}
function start(d) {
  if (d && d.muted === true) setMute(true);
  resetPlayer();
  requestAnimationFrame(frame);
}
start();
