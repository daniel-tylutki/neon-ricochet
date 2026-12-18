// Synthesised sound effects and the background music loop.

/* ---------- audio ---------- */
let ac = null,
  master = null,
  mbus = null,
  nbuf = null,
  muted = false;
function audio() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ac.destination);
    mbus = ac.createGain();
    mbus.gain.value = 0.45;
    mbus.connect(master);
    nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) {
    ac = null;
  }
}
function tone(f, dur, type, vol, slide, t0, bus) {
  if (!ac) return;
  const t = t0 || ac.currentTime,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(bus || master);
  o.start(t);
  o.stop(t + dur + 0.05);
}
function noise(dur, vol, freq, type, t0, bus) {
  if (!ac) return;
  const t = t0 || ac.currentTime,
    s = ac.createBufferSource(),
    f = ac.createBiquadFilter(),
    g = ac.createGain();
  s.buffer = nbuf;
  f.type = type || 'bandpass';
  f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(bus || master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}
const lastS = {};
function sfx(n) {
  if (!ac || muted) return;
  const now = ac.currentTime,
    gap = { shoot: 0.05, bounce: 0.035, hit: 0.03, eshoot: 0.07, kill: 0.04, xp: 0.03 }[n] || 0;
  if (gap && lastS[n] && now - lastS[n] < gap) return;
  lastS[n] = now;
  switch (n) {
    case 'shoot':
      tone(rnd(820, 900), 0.07, 'square', 0.04, 0.45);
      break;
    case 'bounce':
      tone(rnd(1300, 1800), 0.06, 'triangle', 0.07, 0.6);
      break;
    case 'hit':
      tone(260, 0.06, 'square', 0.05, 0.5);
      break;
    case 'kill':
      noise(0.3, 0.28, 900);
      tone(180, 0.25, 'sawtooth', 0.09, 0.25);
      break;
    case 'big':
      noise(1.2, 0.5, 350);
      tone(90, 1, 'sawtooth', 0.25, 0.2);
      break;
    case 'hurt':
      noise(0.45, 0.4, 600);
      tone(140, 0.45, 'sawtooth', 0.25, 0.35);
      break;
    case 'heart':
      tone(62, 0.14, 'sine', 0.38, 0.55);
      tone(55, 0.16, 'sine', 0.28, 0.55, now + 0.16);
      break;
    case 'lowhp':
      [0, -3, -6].forEach((s, i) => tone(midi(76 + s), 0.12, 'square', 0.06, 0, now + i * 0.09));
      break;
    case 'dash':
      tone(300, 0.18, 'sine', 0.16, 3);
      noise(0.15, 0.08, 2500, 'highpass');
      break;
    case 'eshoot':
      tone(560, 0.12, 'sine', 0.05, 0.5);
      break;
    case 'glitch':
      noise(0.14, 0.22, 2600, 'highpass');
      tone(rnd(300, 1400), 0.09, 'square', 0.05, rnd(0.3, 3));
      break;
    case 'edash':
      tone(220, 0.22, 'sawtooth', 0.05, 2.2);
      break;
    case 'xp':
      tone(rnd(1500, 1900), 0.05, 'sine', 0.035);
      break;
    case 'heal':
      [0, 4, 7, 12].forEach((s, i) => tone(midi(72 + s), 0.12, 'triangle', 0.08, 0, now + i * 0.05));
      break;
    case 'zone':
      [0, 7].forEach((s, i) => tone(midi(64 + s), 0.25, 'triangle', 0.06, 0, now + i * 0.12));
      break;
    case 'spawn':
      tone(180, 0.3, 'triangle', 0.04, 3);
      break;
    case 'wave':
      [0, 4, 7, 12].forEach((s, i) => tone(midi(69 + s), 0.2, 'square', 0.05, 0, now + i * 0.08));
      break;
    case 'clear':
      [0, 3, 7, 10, 12, 15].forEach((s, i) => tone(midi(72 + s), 0.16, 'triangle', 0.08, 0, now + i * 0.06));
      break;
    case 'up':
      [0, 7, 12, 19].forEach((s, i) => tone(midi(76 + s), 0.14, 'square', 0.05, 0, now + i * 0.05));
      break;
  }
}
let mNext = 0,
  mStep = 0;
const PROG = [
  [45, [0, 3, 7]],
  [41, [0, 4, 7]],
  [48, [0, 4, 7]],
  [43, [0, 4, 7]],
];
function bass(f, t) {
  const o = ac.createOscillator(),
    fl = ac.createBiquadFilter(),
    g = ac.createGain();
  o.type = 'sawtooth';
  o.frequency.value = f;
  fl.type = 'lowpass';
  fl.frequency.setValueAtTime(1000, t);
  fl.frequency.exponentialRampToValueAtTime(180, t + 0.2);
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(fl);
  fl.connect(g);
  g.connect(mbus);
  o.start(t);
  o.stop(t + 0.25);
}
function music() {
  if (!ac || muted || !(state === 'play' || state === 'upgrade')) return;
  if (mNext < ac.currentTime) mNext = ac.currentTime + 0.05;
  while (mNext < ac.currentTime + 0.25) {
    const s = mStep % 16,
      [root, ch] = PROG[(mStep >> 4) % 4],
      t = mNext,
      boss = !!activeLair;
    if (s % 2 === 0) bass(midi(root + (s % 4 ? 12 : 0)), t);
    if (s % 4 === 0) tone(150, 0.18, 'sine', 0.32, 0.25, t, mbus);
    if (s % 4 === 2) noise(0.04, 0.05, 8000, 'highpass', t, mbus);
    if (s === 4 || s === 12) noise(0.13, 0.13, 1800, 'bandpass', t, mbus);
    if (boss && s % 2 === 1) noise(0.03, 0.03, 9000, 'highpass', t, mbus);
    tone(midi(root + 24 + ch[s % 3] + (s >= 8 ? 12 : 0)), 0.09, 'square', 0.016, 0, t, mbus);
    mNext += 0.115;
    mStep++;
  }
}
