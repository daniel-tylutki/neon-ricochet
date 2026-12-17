// Starting, ending and pausing games; the title and game-over screens.

/* ---------- flow ---------- */
function clearField() {
  enemies = [];
  bullets = [];
  spawns = [];
  texts = [];
  ghosts = [];
  pickups = [];
  parts = [];
  rings = [];
  gwaves = [];
  slowmo = 1;
  activeLair = null;
  arenaLair = null;
  queue = [];
  banner = 0;
}
function startGame(m) {
  m = m === 'arena' ? 'arena' : 'world';
  lastMode = m;
  try {
    localStorage.setItem('neonRicochetMode', m);
  } catch (e) {}
  if (m === 'arena') setGeometry('arena', arenaLayout(1), W, H);
  else setGeometry('world', WORLD_OBS, W * 3, H * 3);
  resize();
  audio();
  resetPlayer();
  clearField();
  score = 0;
  kills = 0;
  combo = 0;
  comboT = 0;
  level = 1;
  xp = 0;
  pendingLv = 0;
  lvDelay = 0;
  curZone = null;
  popT = 0;
  arenaWave = 0;
  clearT = 0;
  cam.x = P.x;
  cam.y = P.y;
  if (m === 'world') {
    for (const z of ZONES) {
      z.respT = 0;
      z.station.has = false;
      z.station.cd = 0;
    }
    for (const L of LAIRS) spawnLair(L);
    // fill every zone with roaming enemies (out of sight of the start)
    for (const z of ZONES) {
      let tries = 0;
      while (zoneCounts().c[z.i] < popTarget(z) && tries++ < 40) spawnInZone(z, true);
    }
  } else nextWave();
  ['title', 'over', 'pause', 'upg'].forEach(id => ($(id).hidden = true));
  $('hud').hidden = false;
  $('xpbar').hidden = m === 'arena';
  $('pauseBtn').hidden = false;
  $('dashBtn').hidden = !touchMode;
  document.body.classList.add('playing');
  state = 'play';
}
// keeps the run's score if it beats this mode's best; true when it did
function saveBest() {
  if (score <= bests[mode]) return false;
  bests[mode] = score;
  try {
    localStorage.setItem(BEST_KEY[mode], score);
  } catch (e) {}
  return true;
}
function showOver() {
  const nb = saveBest();
  $('oScore').textContent = score.toLocaleString();
  const reached = mode === 'arena' ? `You reached wave ${arenaWave}` : `You reached level ${level}`;
  const killWord = kills === 1 ? 'kill' : 'kills';
  $('oLine').textContent =
    nb || !bests[mode]
      ? `${reached} with ${kills} ${killWord}.`
      : `${reached} with ${kills} ${killWord}. Your best is ${bests[mode].toLocaleString()}.`;
  $('newBest').hidden = !nb;
  $('over').hidden = false;
  $('hud').hidden = true;
  setTimeout(() => $('againBtn').focus(), 50);
}
function showBests() {
  const t = m => (bests[m] ? 'Best ' + bests[m].toLocaleString() : '');
  $('bestWorld').textContent = t('world');
  $('bestArena').textContent = t('arena');
  $('bestT').textContent = 'Press Enter to play ' + (lastMode === 'arena' ? 'Arena' : 'Open world') + '.';
  // the last-played mode's sign stays lit: that's the one Enter starts
  $('worldBtn').classList.toggle('is-last', lastMode === 'world');
  $('arenaBtn').classList.toggle('is-last', lastMode === 'arena');
}
function showTitle() {
  clearField();
  state = 'title';
  ['over', 'pause', 'upg', 'hud'].forEach(id => ($(id).hidden = true));
  $('pauseBtn').hidden = true;
  $('dashBtn').hidden = true;
  showBests();
  $('title').hidden = false;
  setTimeout(() => $(lastMode === 'arena' ? 'arenaBtn' : 'worldBtn').focus(), 50);
}
function setPause(on) {
  if (on && state === 'play') {
    state = 'pause';
    $('pause').hidden = false;
    document.body.classList.remove('playing');
    mouse.down = false;
  } else if (!on && state === 'pause') {
    state = 'play';
    $('pause').hidden = true;
    document.body.classList.add('playing');
  }
}
$('worldBtn').onclick = () => startGame('world');
$('arenaBtn').onclick = () => startGame('arena');
$('againBtn').onclick = () => startGame(mode);
$('menuBtn').onclick = showTitle;
// quitting from the pause screen still counts the score towards the best
$('quitBtn').onclick = () => {
  saveBest();
  showTitle();
};
$('resumeBtn').onclick = () => setPause(false);
$('pauseBtn').onclick = () => setPause(state === 'play');
function setMute(m) {
  muted = m;
  if (master) master.gain.value = muted ? 0 : 0.5;
  $('muteIco').setAttribute(
    'd',
    muted
      ? 'M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6'
      : 'M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 0 1 0 8M19.5 5.5a8.5 8.5 0 0 1 0 13',
  );
}
$('mute').onclick = () => {
  audio();
  setMute(!muted);
};
showBests();
addEventListener('blur', () => setPause(true));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) setPause(true);
});
