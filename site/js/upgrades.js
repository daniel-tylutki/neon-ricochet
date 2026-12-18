// Upgrade cards and the upgrade screen.

/* ---------- upgrades ---------- */
const UPS = [
  {
    id: 'bounce',
    name: 'Extra bounce',
    desc: 'Shots bounce off walls one more time.',
    col: C.cy,
    max: 6,
    ico: 'M4 36L14 8l10 28 10-28 6 16',
    fx: () => S.bounces++,
  },
  {
    id: 'rate',
    name: 'Overclock',
    desc: 'Fire 18% faster.',
    col: C.yel,
    max: 6,
    ico: 'M8 10l10 12-10 12M20 10l10 12-10 12M32 10l6 12-6 12',
    fx: () => (S.fire *= 0.82),
  },
  {
    id: 'multi',
    name: 'Split barrel',
    desc: 'Fire one more shot per volley in a spread.',
    col: C.ora,
    max: 4,
    ico: 'M6 22h12M18 22l18-12M18 22h20M18 22l18 12',
    fx: () => S.multi++,
  },
  {
    id: 'amp',
    name: 'Ricochet amp',
    desc: 'Each bounce adds +1 damage to that shot.',
    col: C.mg,
    max: 4,
    ico: 'M6 34l12-24 6 14 6-8 8 18',
    fx: () => S.amp++,
  },
  {
    id: 'seek',
    name: 'Seeker angle',
    desc: 'After a bounce, shots bend toward the nearest enemy in clear line of sight.',
    col: C.lime,
    max: 3,
    ico: 'M22 4v10M22 30v10M4 22h10M30 22h10M16 22a6 6 0 1 0 12 0a6 6 0 1 0-12 0',
    fx: () => (S.homing = Math.min(1, S.homing + 0.35)),
  },
  {
    id: 'pierce',
    name: 'Phase rounds',
    desc: 'Shots pass through one more enemy.',
    col: C.vio,
    max: 4,
    ico: 'M4 22h36M30 12l10 10-10 10M15 9v26',
    fx: () => S.pierce++,
  },
  {
    id: 'big',
    name: 'Heavy core',
    desc: 'Bigger shots that deal +1 damage.',
    col: C.red,
    max: 3,
    ico: 'M8 22a14 14 0 1 0 28 0a14 14 0 1 0-28 0M18 22a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
    fx: () => {
      S.br += 2;
      S.dmg++;
    },
  },
  {
    id: 'speed',
    name: 'Thrusters',
    desc: 'Move 12% faster and dash recharges 15% sooner.',
    col: C.blue,
    max: 4,
    ico: 'M6 14h14M4 22h20M6 30h14M26 10l12 12-12 12',
    fx: () => {
      S.speed *= 1.12;
      S.dashCd *= 0.85;
    },
  },
  {
    id: 'hp',
    name: 'Hull plating',
    desc: '+1 max health and a full repair.',
    col: '#7dffd8',
    max: 4,
    ico: 'M22 5l14 8v10c0 8-6 13-14 16-8-3-14-8-14-16V13z',
    fx: () => {
      S.maxHp++;
      S.hp = S.maxHp;
    },
  },
  {
    id: 'nova',
    name: 'Bounce nova',
    desc: 'Every bounce bursts, damaging enemies nearby.',
    col: C.pink,
    max: 3,
    ico: 'M22 4v8M22 32v8M4 22h8M32 22h8M9 9l6 6M29 29l6 6M35 9l-6 6M15 29l-6 6',
    fx: () => S.nova++,
  },
  {
    id: 'vel',
    name: 'Rail coils',
    desc: 'Shots fly 20% faster.',
    col: '#b8f2ff',
    max: 3,
    ico: 'M4 15h26M4 29h26M28 8l12 14-12 14',
    fx: () => (S.bspd *= 1.2),
  },
  {
    id: 'repair',
    name: 'Patch kit',
    desc: 'Restore 2 health.',
    col: '#7dffd8',
    max: Infinity,
    cond: () => S.hp < S.maxHp,
    ico: 'M22 8v28M8 22h28',
    fx: () => (S.hp = Math.min(S.maxHp, S.hp + 2)),
  },
];
const ENDLESS = [
  {
    id: 'core',
    name: 'Overcharge',
    desc: 'All damage +15% (of base).',
    col: C.red,
    max: Infinity,
    ico: 'M24 4L10 26h12l-4 14 16-24H22z',
    fx: () => (S.dmgMul += 0.15),
  },
  {
    id: 'tempo',
    name: 'Hyperclock',
    desc: 'Fire 5% faster.',
    col: C.yel,
    max: Infinity,
    ico: 'M22 8a14 14 0 1 0 .01 0M22 14v8l6 4',
    fx: () => (S.fire = Math.max(0.042, S.fire * 0.95)),
  },
  {
    id: 'bounty',
    name: 'Bounty',
    desc: 'Instantly gain bonus points that grow as you progress.',
    col: C.lime,
    max: Infinity,
    ico: 'M8 14h28v20H8zM14 14v-4h16v4M22 20v8',
    fx: () => {
      const p = 250 * prog();
      score += p;
      addText(P.x, P.y - 60, '+' + p.toLocaleString(), C.lime, 20);
    },
  },
];
function showUpgrades() {
  state = 'upgrade';
  setPlaying(false);
  mouse.down = false;
  const pool = UPS.filter(u => (lv[u.id] || 0) < u.max && (!u.cond || u.cond()));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // when health is low, always offer the Patch kit
  if (lowHp()) {
    const k = pool.findIndex(u => u.id === 'repair');
    if (k > 0) pool.unshift(pool.splice(k, 1)[0]);
  }
  offer = pool.slice(0, 3);
  for (const u of [...ENDLESS].sort(() => Math.random() - 0.5)) if (offer.length < 3) offer.push(u);
  $('upgTitle').textContent =
    mode === 'arena' ? 'Wave ' + arenaWave + ' cleared' : 'Level ' + (level - pendingLv + 1) + '!';
  $('cards').innerHTML = offer
    .map((u, i) => {
      const l = lv[u.id] || 0;
      return `<button class="card" style="--c:${u.col};--n:${i}" data-i="${i}"><kbd>${i + 1}</kbd><svg viewBox="0 0 44 44"><path d="${u.ico}"/></svg><b>${u.name}</b><span>${u.desc}</span><em>${u.id === 'repair' ? 'Health ' + S.hp + ' of ' + S.maxHp : l ? 'Level ' + l + ' to ' + (l + 1) : 'New'}</em></button>`;
    })
    .join('');
  $('upg').hidden = false;
  // picks open as the cards finish rising in (the entrance animation in style.css)
  upgReady = performance.now() + 550;
}
function pick(i) {
  if (state !== 'upgrade' || performance.now() < upgReady || !offer[i]) return;
  const u = offer[i];
  lv[u.id] = (lv[u.id] || 0) + 1;
  u.fx();
  sfx('up');
  $('upg').hidden = true;
  state = 'play';
  setPlaying(true);
  ring(P.x, P.y, u.col, 160, 0.5);
  burst(P.x, P.y, u.col, 30, 350, 0.6, 2);
  addText(P.x, P.y - 36, u.name, u.col, 18);
  if (mode === 'arena') nextWave();
  else {
    pendingLv--;
    if (pendingLv > 0) lvDelay = 0.35;
  }
}
$('cards').addEventListener('click', e => {
  const c = e.target.closest('.card');
  if (c) pick(+c.dataset.i);
});
