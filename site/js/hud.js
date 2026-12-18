// Score, health, wave/level and boss bar in the HTML overlay.

/* ---------- hud ---------- */
const hc = {};
function setT(id, v) {
  if (hc[id] !== v) {
    hc[id] = v;
    $(id).textContent = v;
  }
}
function setW(id, v) {
  const s = v.toFixed(1) + '%';
  if (hc[id] !== s) {
    hc[id] = s;
    $(id).style.width = s;
  }
}
function hud() {
  if (state === 'title') return;
  setT('score', score.toLocaleString());
  const mult = Math.min(5, 1 + Math.floor(combo / 5) * 0.5);
  setT('combo', combo < 3 ? '' : mult > 1 ? `${combo} in a row, points ×${mult}` : `${combo} in a row`);
  if (mode === 'arena') {
    setT('waveLbl', 'Wave ' + arenaWave);
    setT('waveSub', isBossWave(arenaWave) ? BOSS_INFO[bossKind(arenaWave)].name : '');
  } else {
    setT('waveLbl', 'Level ' + level);
    setT('waveSub', curZone ? curZone.name : '');
    setW('xpfill', 100 * clamp(xp / xpNeed(level), 0, 1));
  }
  const hk = S.hp + '/' + S.maxHp;
  if (hc.hp !== hk) {
    hc.hp = hk;
    $('hp').innerHTML = Array.from(
      { length: S.maxHp },
      (_, i) => `<i class="${i < S.hp ? 'on' : ''}"></i>`,
    ).join('');
  }
  const low = !P.dead && lowHp();
  if (hc.low !== low) {
    hc.low = low;
    $('hp').classList.toggle('low', low);
    $('lowhp').hidden = !low;
  }
  setW('dashfill', 100 * clamp(1 - P.dcd / S.dashCd, 0, 1));
  const L = activeLair;
  $('bossbar').hidden = !L;
  if (L) {
    let s = 0;
    for (const e of L.members) if (!e.dead) s += Math.max(0, e.hp);
    setW('bossfill', (100 * s) / (L.maxTotal || 1));
  }
}
