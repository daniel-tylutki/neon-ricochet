// Keyboard, mouse and touch input.

/* ---------- input ---------- */
addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && state === 'play')
    e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  if (state === 'play' && (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight'))
    dashQ = true;
  if (e.code === 'KeyF' && state === 'play') {
    autoFire = !autoFire;
    addText(P.x, P.y - 40, autoFire ? 'Auto-fire on' : 'Auto-fire off', '#fff', 15);
  }
  if (e.code === 'KeyP' || e.code === 'Escape') setPause(state === 'play');
  if (state === 'upgrade' && /^Digit[123]$/.test(e.code)) pick(+e.code[5] - 1);
  // Enter on the title starts the last-played mode (unless a mode button has focus: its own click handles it)
  if (e.code === 'Enter' && state === 'title' && !document.activeElement?.classList.contains('mode'))
    startGame(lastMode);
});
addEventListener('keyup', e => {
  keys[e.code] = false;
});
// pointer position in view units; turned into world coordinates each frame as the camera moves
function setMouse(e) {
  mouse.sx = e.clientX / scale;
  mouse.sy = e.clientY / scale;
}
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') {
    if (joy && e.pointerId === joy.id) {
      joy.x = e.clientX;
      joy.y = e.clientY;
    }
    return;
  }
  touchMode = false;
  $('dashBtn').hidden = true;
  setMouse(e);
});
cv.addEventListener('pointerdown', e => {
  audio();
  if (e.pointerType === 'touch') {
    if (!touchMode) {
      touchMode = true;
      if (state === 'play') $('dashBtn').hidden = false;
    }
    if (!joy) joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
    return;
  }
  touchMode = false;
  setMouse(e);
  if (e.button === 0) mouse.down = true;
  if (e.button === 2 && state === 'play') dashQ = true;
});
const endTouch = e => {
  if (joy && e.pointerId === joy.id) joy = null;
  if (e.pointerType !== 'touch' && e.button === 0) mouse.down = false;
};
addEventListener('pointerup', endTouch);
addEventListener('pointercancel', endTouch);
cv.addEventListener('contextmenu', e => e.preventDefault());
$('dashBtn').addEventListener('pointerdown', e => {
  e.preventDefault();
  if (state === 'play') dashQ = true;
});
