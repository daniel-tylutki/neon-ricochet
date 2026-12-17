// Particles, rings, floating text, screen shake, hit-stop and banners.

/* ---------- effects ---------- */
const PCAP = 900;
function burst(x, y, col, n, spd, life, size) {
  // past half the cap, thin out new bursts so mass kills don't flood the screen
  if (parts.length > PCAP / 2) n = Math.ceil(n * Math.max(0, 1 - (parts.length - PCAP / 2) / (PCAP / 2)));
  for (let i = 0; i < n && parts.length < PCAP; i++) {
    const a = rnd(TAU),
      s = spd * rnd(0.25, 1);
    parts.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: life * rnd(0.5, 1),
      max: life,
      size: size * rnd(0.6, 1.2),
      col,
    });
  }
}
function ring(x, y, col, max, life) {
  if (rings.length >= 60) rings.shift();
  rings.push({ x, y, col, max, life, t: 0 });
}
function gwave(x, y, str) {
  if (gwaves.length > 7) gwaves.shift();
  gwaves.push({ x, y, str, t: 0 });
}
function addText(x, y, txt, col, size) {
  if (texts.length >= 24) texts.shift();
  texts.push({ x, y, txt, col, size: size || 18, life: 1.1, max: 1.1 });
}
function addShake(v) {
  shake = Math.max(shake, reduce ? v * 0.3 : v);
}
let hsCD = 0;
function addHitStop(v) {
  if (hsCD > 0) return;
  hitStop = Math.max(hitStop, v);
  hsCD = 0.3;
}
function showBanner(t, sub, col) {
  banner = 2.6;
  bannerTxt = t;
  bannerSub = sub || '';
  bannerCol = col || C.mg;
}
