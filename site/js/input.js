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
  // (an Esc that just released the pointer lock has already paused: don't let it resume straight away)
  if (e.code === 'KeyP' || (e.code === 'Escape' && performance.now() - unlockPauseT > 300))
    setPause(state === 'play');
  if (state === 'upgrade' && /^Digit[123]$/.test(e.code)) pick(+e.code[5] - 1);
  // Enter on the title starts the last-played mode (unless a mode button has focus: its own click handles it)
  if (e.code === 'Enter' && state === 'title' && !document.activeElement?.classList.contains('mode'))
    startGame(lastMode);
});
addEventListener('keyup', e => {
  keys[e.code] = false;
});
// While playing with a mouse, the pointer is locked to the game (the browser hides it and reports only
// movement), so it can't leave the window; the in-game crosshair follows that movement, kept on screen.
// The lock is released whenever play stops, and losing it (Esc, switching windows) pauses the game.
// Mouse only: a tap that starts a game must not lock the pointer (on touchscreens the browser can grant it,
// and the next touch then breaks the lock), so the lock follows the kind of pointer that was used last.
const pointerLocked = () => document.pointerLockElement === cv;
let unlockPauseT = -1e9,
  lastPointer = 'mouse';
addEventListener(
  'pointerdown',
  e => {
    lastPointer = e.pointerType;
    if (e.pointerType !== 'mouse' && pointerLocked()) document.exitPointerLock();
  },
  true,
);
function setPlaying(on) {
  document.body.classList.toggle('playing', on);
  if (on) lockPointer();
  // The lock stays on through the pause and upgrade screens (the game's own cursor works there), so the
  // browser's "press Esc to show your cursor" notice only appears when a game starts. Menus release it.
  else if (pointerLocked() && (state === 'title' || state === 'over')) document.exitPointerLock();
  updVCursor();
}
// The game's menu cursor: on the pause and upgrade screens, while the pointer is locked, an arrow drawn by
// the page follows the mouse, lights up the button under it and presses it on click.
const vcur = $('vcur');
let vHover = null;
const vMenu = () => pointerLocked() && (state === 'pause' || state === 'upgrade');
function updVCursor() {
  const on = vMenu();
  vcur.hidden = !on;
  if (!on) return setVHover(null);
  const x = mouse.sx * scale,
    y = mouse.sy * scale;
  vcur.style.transform = `translate(${x}px, ${y}px)`;
  const el = document.elementFromPoint(x, y);
  setVHover((el && el.closest('button')) || null);
}
function setVHover(el) {
  if (el === vHover) return;
  if (vHover) vHover.classList.remove('vhover');
  vHover = el;
  if (el) el.classList.add('vhover');
}
function lockPointer() {
  if (touchMode || lastPointer !== 'mouse' || pointerLocked() || !cv.requestPointerLock) return;
  // refused right after the player pressed Esc to leave it: the next click on the game tries again
  const p = cv.requestPointerLock();
  if (p && p.catch) p.catch(() => {});
}
document.addEventListener('pointerlockchange', () => {
  // (a touch that broke the lock is just switching to touch controls, not a reason to pause)
  if (!pointerLocked() && state === 'play' && lastPointer === 'mouse') {
    unlockPauseT = performance.now();
    setPause(true);
  }
  updVCursor();
});
// pointer position in view units; turned into world coordinates each frame as the camera moves
function setMouse(e) {
  if (pointerLocked()) {
    mouse.sx = clamp(mouse.sx + e.movementX / scale, 0, VW);
    mouse.sy = clamp(mouse.sy + e.movementY / scale, 0, VH);
  } else {
    mouse.sx = e.clientX / scale;
    mouse.sy = e.clientY / scale;
  }
  if (!vcur.hidden || vMenu()) updVCursor();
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
  // a click on the pause or upgrade screen while the pointer is locked presses the button under the game cursor
  if (vMenu()) {
    if (e.button === 0) {
      updVCursor();
      if (vHover) vHover.click();
    }
    return;
  }
  if (!pointerLocked()) setMouse(e);
  if (state === 'play') lockPointer();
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
