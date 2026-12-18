// Canvas sizing, camera and glow sprites.

/* ---------- canvas & camera ---------- */
const cv = $('c'),
  ctx = cv.getContext('2d');
let scale = 1,
  dpr = 1,
  VW = W,
  VH = H,
  vX0 = 0,
  vY0 = 0;
// where the camera rests on the title screen and where the ship starts
const homeX = () => (mode === 'arena' ? W / 2 : HUB.x + W / 2),
  homeY = () => (mode === 'arena' ? H / 2 : HUB.y + H / 2);
const cam = { x: HUB.x + W / 2, y: HUB.y + H / 2 };
const GS = 40;
let gp = new Float32Array(0),
  GCn = 0,
  GRn = 0;
function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  // show about one zone's worth of world; wider or taller windows see more
  // (portrait phones zoom in a bit so things aren't tiny). The arena always fits whole.
  scale =
    mode === 'arena' || innerWidth >= innerHeight
      ? Math.min(innerWidth / W, innerHeight / H)
      : innerWidth / H;
  VW = innerWidth / scale;
  VH = innerHeight / scale;
  GCn = Math.ceil(VW / GS) + 2;
  GRn = Math.ceil(VH / GS) + 2;
  gp = new Float32Array(GCn * GRn * 2);
}
addEventListener('resize', resize);
resize();
const onScreen = (x, y, m) => Math.abs(x - cam.x) < VW / 2 + m && Math.abs(y - cam.y) < VH / 2 + m;
const rectOnScreen = (x, y, w, h, m) =>
  x + w > vX0 - m && x < vX0 + VW + m && y + h > vY0 - m && y < vY0 + VH + m;

const glows = {};
function glow(col) {
  if (glows[col]) return glows[col];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, col);
  r.addColorStop(0.25, col + '88');
  r.addColorStop(1, col + '00');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return (glows[col] = c);
}
// When Chrome's GPU process crashes or resets (the tab flashes grey for a moment), it restores the main
// canvas but the cached sprite canvases come back blank: enemy bullets lose their red glow, the ship its halo.
// Drop every cached image so the next frame redraws them.
cv.addEventListener('contextrestored', () => {
  for (const k in glows) delete glows[k];
  mmBase = null;
  vigKey = '';
});
