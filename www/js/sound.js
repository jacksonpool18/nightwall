// Every sound is made in code; there are no audio files.
// Effects are placed left to right and get quieter with distance. Ambience has its own switch.
let ac, fxBus, amb, hiss, dest = null, live = 0;
// Levels from 0 to 1. `all` is the master and turns the rest down with it.
export const sound = { all: 1, fx: 1, music: 1, ambience: 1 };
let master = null, broken = false;
export function setLevel(k, v) { sound[k] = Math.max(0, Math.min(1, v)); if (!ac || !master) return; const t = ac.currentTime; master.gain.setTargetAtTime(curve(sound.all), t, 0.03); fxBus.gain.setTargetAtTime(0.6 * curve(sound.fx), t, 0.03); if (amb) amb.was = null; if (tune) tune.was = null; }
const curve = v => v ** 1.7; // so the middle of a slider sounds like the middle
export function wake() {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume()?.catch?.(() => {});
    if (fxBus) return;
    const all = ac.createDynamicsCompressor(); all.threshold.value = -16; all.ratio.value = 6; all.attack.value = 0.004; all.release.value = 0.2; master = ac.createGain(); master.gain.value = curve(sound.all); all.connect(master); master.connect(ac.destination); // a big battle stays under control
    fxBus = ac.createGain(); fxBus.gain.value = 0.6 * curve(sound.fx); fxBus.connect(all); dest = fxBus;
    const n = ac.sampleRate * 4, b = hiss = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    ambience(all); band(all);
  } catch { broken = true; }
}
const R = (a, b) => a + Math.random() * (b - a);
// A shaped note, and a shaped burst of noise. f1 is where the pitch or filter ends up.
function env(g, t, dur, vol, att) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(att, dur * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function start(s, g, t, dur, off) { live++; s.onended = () => { live--; g.disconnect(); }; off === undefined ? s.start(t) : s.start(t, off); s.stop(t + dur + 0.02); }
function tone(type, f0, f1, dur, vol, at = 0, att = 0.006) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, dur, vol, att); o.connect(g).connect(dest); start(o, g, t, dur); }
function noise(type, f0, f1, q, dur, vol, at = 0, att = 0.004) { const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, dur, vol, att); s.connect(f).connect(g).connect(dest); start(s, g, t, dur, R(0, 3)); }
// A voice from the throat: a rough low note through a moving filter.
function growl(f0, f1, dur, vol, lo, hi) { const t = ac.currentTime, o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), w = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o2.type = 'square'; o2.frequency.value = R(23, 31); w.gain.value = f0 * 0.22; o2.connect(w).connect(o.frequency); f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(lo, t); f.frequency.linearRampToValueAtTime(hi, t + dur * 0.35); f.frequency.linearRampToValueAtTime(lo, t + dur); env(g, t, dur, vol, 0.04); o.connect(f).connect(g).connect(dest); start(o, g, t, dur); o2.start(t); o2.stop(t + dur + 0.02); }
// A throat and a mouth: a buzzing note through three vowel shapes. `rough` adds gravel, `to` slides into a second vowel.
const VOWEL = { a: [730, 1090, 2440], o: [570, 840, 2410], u: [320, 800, 2240], e: [530, 1840, 2480], i: [300, 2200, 3000] };
function voice(v, f0, peak, f1, dur, vol, { at = 0, rough = 0, to = v, breath = 0.12, att = 0.03 } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(), mix = ac.createGain(), s = ac.createBufferSource(), air = ac.createGain(); o.type = 'sawtooth';
  o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(peak, t + dur * 0.3); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  s.buffer = hiss; s.loop = true; air.gain.value = breath; s.connect(air).connect(mix); o.connect(mix); env(g, t, dur, vol * 2.4, att); g.connect(dest);
  if (rough) { const l = ac.createOscillator(), d = ac.createGain(); l.type = 'square'; l.frequency.value = R(26, 38); d.gain.value = f0 * rough; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + dur + 0.02); }
  VOWEL[v].forEach((f, i) => { const b = ac.createBiquadFilter(), a = ac.createGain(); b.type = 'bandpass'; b.Q.value = 7 + i * 3; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(VOWEL[to][i], t + dur * 0.8); a.gain.value = [1, 0.6, 0.22][i]; mix.connect(b).connect(a).connect(g); });
  start(o, g, t, dur); s.start(t, R(0, 3)); s.stop(t + dur + 0.02);
}
const some = l => l[Math.floor(Math.random() * l.length)], who = () => some([R(115, 150), R(135, 175), R(200, 245)]); // three sorts of soldier
const whoosh = (vol, f, dur = 0.16) => noise('bandpass', f * 0.6, f * 1.5, 1.4, dur, vol, 0, dur * 0.45);
const steel = (vol, f, at = 0) => { tone('triangle', f, f * 0.985, 0.28, vol, at, 0.002); tone('sine', f * 2.76, f * 2.7, 0.18, vol * 0.5, at, 0.002); tone('sine', f * 5.4, f * 5.3, 0.09, vol * 0.25, at, 0.002); };
const thud = (vol, f, at = 0) => { tone('sine', f, f * 0.45, 0.16, vol, at, 0.003); noise('lowpass', f * 7, f * 3, 0.7, 0.07, vol * 0.7, at); };
const chime = (list, dur, vol, step) => list.forEach((f, i) => tone('triangle', f, f, dur, vol, i * step));

const FX = {
  // your troops
  recruit: () => { whoosh(0.16, 900); thud(0.16, 210, 0.07); }, footman: () => { whoosh(0.24, 1500); steel(0.075, R(820, 1050), 0.08); }, knight: () => { whoosh(0.26, 1100, 0.2); thud(0.3, 130, 0.09); steel(0.07, R(600, 720), 0.1); },
  arrow: () => { tone('triangle', R(210, 250), 120, 0.09, 0.24, 0, 0.002); noise('bandpass', 2600, 1100, 2, 0.17, 0.2, 0.01, 0.03); }, frost: () => { chime([R(1500, 1700), 2100, 2800], 0.24, 0.06, 0.035); noise('highpass', 4200, 7000, 0.8, 0.26, 0.08, 0, 0.05); }, dark: () => { tone('sawtooth', 95, 230, 0.32, 0.13, 0, 0.1); tone('sine', 340, 120, 0.36, 0.15); noise('bandpass', 380, 900, 3, 0.3, 0.2, 0, 0.12); },
  catapult: () => { noise('bandpass', 500, 260, 7, 0.22, 0.4, 0, 0.02); thud(0.5, 105, 0.12); whoosh(0.3, 500, 0.4); }, bolt: () => { tone('sawtooth', 165, 62, 0.16, 0.24, 0, 0.002); thud(0.34, 150); noise('bandpass', 1900, 700, 1.6, 0.26, 0.26, 0.02, 0.03); }, heal: () => chime([660, 880], 0.3, 0.045, 0.09),
  chop: () => { thud(0.13, R(230, 280)); noise('bandpass', 1300, 800, 3, 0.05, 0.16); }, pick: () => { steel(0.04, R(1500, 1900)); noise('highpass', 3000, 2400, 1, 0.04, 0.08); }, crystal: () => chime([R(1700, 1900), 2540], 0.3, 0.032, 0.02), hammer: () => { thud(0.13, R(300, 350)); thud(0.07, 330, 0.13); },
  // theirs
  ghoul: () => { growl(R(120, 160), 80, 0.24, 0.32, 500, 1100); noise('bandpass', 2400, 1200, 2, 0.08, 0.14, 0.08); }, hound: () => { growl(R(150, 180), 85, 0.17, 0.5, 450, 1300); noise('bandpass', 1500, 2600, 4, 0.04, 0.24, 0.13); }, brute: () => { growl(70, 44, 0.42, 0.55, 260, 600); thud(0.5, 95, 0.14); }, behemoth: () => { growl(58, 36, 0.75, 0.8, 200, 700); thud(0.65, 72, 0.22); }, rider: () => { whoosh(0.25, 1200, 0.2); steel(0.06, R(480, 560), 0.09); },
  grave: () => { noise('bandpass', 500, 1500, 1.2, 0.34, 0.28, 0, 0.12); tone('sine', 520, 180, 0.34, 0.1); },
  // voices of your people
  yell: () => { const f = who(); voice(some(['a', 'e', 'a']), f * 1.1, f * 1.6, f * 1.15, R(0.2, 0.32), 0.2, { rough: 0.08 }); }, grunt: () => { const f = who(); voice(some(['u', 'o', 'e']), f * 1.1, f * 1.2, f * 0.8, R(0.1, 0.17), 0.2, { rough: 0.1, breath: 0.25 }); }, ouch: () => { const f = who(); voice(some(['a', 'o']), f * 1.4, f * 1.5, f * 0.85, R(0.14, 0.22), 0.2, { rough: 0.06 }); }, cry: () => { const f = who(); voice('a', f * 1.5, f * 1.75, f * 0.6, R(0.5, 0.75), 0.22, { to: 'u', rough: 0.05 }); },
  aye: () => { const f = who(); voice('a', f, f * 1.12, f * 0.92, 0.2, 0.13, { to: 'i' }); }, charge: () => { for (let i = 0; i < 6; i++) { const f = who(); voice('a', f * 1.2, f * 1.7, f * 1.2, R(0.6, 0.95), 0.085, { at: R(0, 0.22), rough: 0.08, att: 0.1 }); } }, neigh: () => { for (let i = 0; i < 5; i++) voice('e', 720 - i * 75, 780 - i * 75, 640 - i * 80, 0.12, 0.09, { at: i * 0.085, rough: 0.05 }); },
  // voices of the dead
  groan: () => { const f = R(68, 98); voice('o', f, f * 1.25, f * 0.8, R(0.8, 1.3), 0.17, { to: some(['u', 'a']), rough: 0.12, breath: 0.4, att: 0.25 }); }, moan: () => { const f = R(85, 115); voice('u', f * 1.2, f * 1.3, f * 0.7, 0.28, 0.2, { to: 'o', rough: 0.2, breath: 0.4 }); }, gurgle: () => { const f = R(80, 100); voice('a', f * 1.4, f * 1.5, f * 0.45, 0.85, 0.24, { to: 'u', rough: 0.35, breath: 0.5 }); },
  rattle: () => { for (let i = 0; i < 5; i++) tone('square', R(700, 1500), R(600, 900), 0.025, 0.045, i * R(0.03, 0.05), 0.001); }, bones: () => { for (let i = 0; i < 10; i++) tone('square', R(500, 1500), R(350, 700), 0.035, 0.055, i * i * 0.008 + R(0, 0.02), 0.001); }, yelp: () => { voice('i', 420, 760, 330, 0.17, 0.16); }, howl: () => { voice('u', 300, 520, 170, 0.8, 0.2, { rough: 0.05 }); },
  hiss: () => { for (const [v, a] of [['i', 0], ['e', 0.11], ['u', 0.2]]) voice(v, 62, 66, 55, 0.13, 0.09, { at: a, breath: 1.6 }); }, wraith: () => { voice('i', 420, 560, 130, 0.9, 0.13, { to: 'u', breath: 1.2 }); }, bellow: () => { voice('o', 62, 88, 38, 0.6, 0.42, { to: 'a', rough: 0.3, breath: 0.3 }); }, laugh: () => { for (let i = 0; i < 4; i++) voice('a', 92 - i * 7, 96 - i * 7, 74 - i * 7, 0.26, 0.34, { at: i * 0.3, rough: 0.12, breath: 0.3 }); },
  // feet, hooves, wheels, one short stretch at a time
  march: () => { for (let i = 0; i < 4; i++) noise('lowpass', R(420, 700), 200, 0.8, 0.07, R(0.13, 0.2), i * 0.085 + R(0, 0.03)); }, hooves: () => { for (const a of [0, 0.08, 0.2, 0.28]) { thud(R(0.1, 0.15), R(170, 240), a); noise('bandpass', 1100, 700, 2, 0.03, 0.07, a); } }, wheels: () => { noise('lowpass', 180, 130, 1, 0.4, 0.34, 0, 0.12); tone('triangle', R(560, 700), R(480, 620), 0.13, 0.018, R(0, 0.2), 0.05); }, shuffle: () => { for (let i = 0; i < 2; i++) noise('bandpass', R(480, 700), 300, 0.9, 0.19, 0.15, i * 0.19, 0.07); }, stomp: () => { thud(0.42, 62); noise('lowpass', 240, 90, 0.8, 0.2, 0.32); },
  // a door bangs open and someone runs out
  door: () => { noise('bandpass', 700, 1250, 14, 0.16, 0.5, 0, 0.05); thud(0.34, 135, 0.13); noise('lowpass', 900, 300, 0.8, 0.07, 0.3, 0.13); }, march: () => { for (let i = 0; i < 6; i++) noise('lowpass', 650, 260, 0.8, 0.055, 0.32 - i * 0.04, i * 0.105); }, stone2: () => { thud(0.2, 190); noise('bandpass', 1500, 900, 2, 0.06, 0.16); }, latch: () => { thud(0.14, 260); thud(0.1, 340, 0.07); }, page: () => { noise('highpass', 2600, 5200, 0.8, 0.16, 0.1, 0, 0.07); tone('triangle', 660, 660, 0.18, 0.05, 0.06); }, belltap: () => bell(0.07, 0), steelpick: () => { steel(0.07, 900); steel(0.05, 760, 0.09); },
  torch: () => { noise('bandpass', 500, 1700, 0.9, 0.3, 0.2, 0, 0.05); noise('highpass', 3000, 2200, 1, 0.05, 0.07, 0.12); },
  // what lands
  hit: () => thud(0.22, R(150, 200)), parry: () => { steel(0.17, R(1250, 1450)); noise('highpass', 5000, 3000, 1, 0.05, 0.22); }, ice: () => { chime([2300, 1850, 1400], 0.16, 0.045, 0.03); noise('highpass', 5000, 2500, 1, 0.16, 0.12); }, blast: () => { noise('lowpass', 1100, 120, 0.8, 0.45, 0.5); tone('sine', 130, 42, 0.36, 0.34); }, boom: () => { noise('lowpass', 1600, 90, 0.8, 0.8, 0.85); tone('sine', 105, 30, 0.65, 0.6); },
  die: () => { tone('triangle', R(230, 270), 85, 0.3, 0.13); thud(0.18, 110, 0.18); }, slain: () => { growl(R(150, 190), 48, 0.42, 0.3, 700, 260); noise('bandpass', 1900, 500, 2, 0.16, 0.12, 0.16); }, fallen: () => { growl(75, 26, 1.3, 0.9, 480, 140); thud(0.8, 62, 0.8); }, crumble: () => { noise('lowpass', 900, 110, 0.7, 1.1, 0.8, 0, 0.03); for (let i = 0; i < 5; i++) thud(R(0.15, 0.35), R(90, 190), R(0, 0.7)); },
  // spells
  glow: () => { tone('sine', 1500, 420, 0.78, 0.07, 0, 0.05); noise('highpass', 6500, 3800, 1, 0.22, 0.24, 0.8); for (const [f, a] of [[3100, 0.8], [2550, 0.84], [3600, 0.9]]) tone('triangle', f, f * 0.97, 0.14, 0.07, a); noise('lowpass', 900, 250, 1.2, 0.3, 0.3, 0.82); tone('sine', 260, 620, 0.12, 0.08, 0.98); tone('sine', 320, 760, 0.1, 0.06, 1.12); },
fire: () => { tone('sine', 1250, 300, 0.78, 0.08, 0, 0.05); noise('bandpass', 3200, 1400, 1, 0.75, 0.08, 0, 0.3); noise('lowpass', 2600, 90, 0.8, 1.3, 1, 0.8); tone('sine', 105, 28, 1, 0.7, 0.8); noise('lowpass', 420, 200, 0.6, 3.6, 0.2, 1.1, 0.5); for (let i = 0; i < 12; i++) noise('highpass', 2600, 1800, 1, 0.03, 0.12, 1.3 + Math.random() * 3.6); }, freeze: () => { noise('bandpass', 420, 950, 3, 3, 0.3, 0.2, 0.8); noise('bandpass', 900, 380, 3, 3, 0.26, 2.8, 0.7); chime([2600, 2100, 1650, 1250, 990], 0.5, 0.075, 0.05); noise('highpass', 7000, 2200, 0.8, 0.9, 0.2, 0, 0.1); }, warcry: () => { for (const [f, a] of [[147, 0], [220, 0.22]]) { tone('sawtooth', f, f * 1.01, 0.6, 0.15, a, 0.08); tone('sawtooth', f * 1.5, f * 1.51, 0.6, 0.08, a, 0.08); } }, stone: () => { noise('lowpass', 300, 500, 2, 0.7, 0.6, 0, 0.2); thud(0.5, 85, 0.35); steel(0.05, 420, 0.38); }, medi: () => chime([523, 659, 784], 0.45, 0.11, 0.08),
  // buttons and news
  tap: () => tone('triangle', 420, 520, 0.06, 0.13), order: () => tone('triangle', 260, 330, 0.09, 0.14), no: () => tone('square', 140, 110, 0.14, 0.07), built: () => { hammerTwice(); chime([392, 587], 0.35, 0.15, 0.12); }, ready: () => tone('triangle', 520, 660, 0.14, 0.13), alert: () => { tone('square', 330, 330, 0.12, 0.08); tone('square', 330, 330, 0.12, 0.08, 0.18); },
  night: () => { for (const [f, v, a] of [[98, 0.16, 0], [147, 0.1, 0.1], [73, 0.13, 0.8]]) tone('sawtooth', f, f * 0.99, 1.9, v, a, 0.25); bell(0.16, 0); bell(0.12, 1.5); }, dawn: () => chime([392, 494, 587, 784], 0.7, 0.13, 0.16), boss: () => { growl(62, 34, 2.4, 1, 220, 760); thud(0.9, 55, 0.2); thud(0.9, 52, 1.1); },
};
const hammerTwice = () => { thud(0.2, 310); thud(0.2, 340, 0.12); };
const bell = (v, at) => { for (const [m, k] of [[1, 1], [2, 0.6], [2.4, 0.4], [3, 0.25], [4.5, 0.15]]) tone('sine', 196 * m, 195 * m, 2.6 / Math.sqrt(m), v * k, at, 0.004); };
// The least time between two of the same, so a hundred swords do not become one roar.
const GAP = { hit: 80, arrow: 70, footman: 80, recruit: 90, knight: 110, ghoul: 120, hound: 160, brute: 260, behemoth: 420, rider: 110, die: 110, slain: 100, yell: 260, grunt: 200, ouch: 230, cry: 260, groan: 700, moan: 230, gurgle: 260, rattle: 200, bones: 180, yelp: 260, howl: 400, hiss: 420, wraith: 400, bellow: 600, laugh: 3500, neigh: 1500, aye: 250, charge: 1500, door: 220, march: 0, hooves: 0, wheels: 0, shuffle: 0, stomp: 0, torch: 140, parry: 90, blast: 110, boom: 130, frost: 90, dark: 130, grave: 130, ice: 90, chop: 210, pick: 230, crystal: 260, hammer: 240, heal: 420, crumble: 300 };
const last = {}, URGENT = new Set(['tap', 'order', 'no', 'alert', 'night', 'dawn', 'boss', 'built', 'ready', 'fire', 'freeze', 'warcry', 'stone', 'medi', 'crumble', 'fallen', 'door', 'march', 'aye', 'charge', 'laugh']);
export const NAMES = Object.keys(FX);
export function play(k, vol = 1, pan = 0) {
  if (broken || !sound.all || !sound.fx || !fxBus || ac.state !== 'running' || !FX[k] || vol < 0.03) return; const n = performance.now(); if (n - (last[k] ?? -1e9) < (GAP[k] || 40) || (live > 90 && !URGENT.has(k))) return; last[k] = n;
  dest = fxBus; let v; if (vol < 1 || pan) { v = ac.createGain(); v.gain.value = vol; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); v.connect(p).connect(fxBus); } else v.connect(fxBus); dest = v; }
  FX[k](); dest = fxBus;
}

// --- ambience: wind and birds by day; low wind, crickets, owls and wolves by night ---
function ambience(out) {
  const loop = (type, f, q, vol, rate) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(), sway = ac.createOscillator(), depth = ac.createGain(); s.buffer = hiss; s.loop = true; s.playbackRate.value = rate; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; sway.frequency.value = R(0.07, 0.13); depth.gain.value = f * 0.35; sway.connect(depth).connect(fl.frequency); s.connect(fl).connect(g); s.start(); sway.start(); g.full = vol; return g; };
  const all = ac.createGain(); all.gain.value = 0; all.connect(out); amb = { all, day: loop('bandpass', 520, 0.6, 0.075, 0.9), night: loop('lowpass', 210, 1.2, 0.3, 0.6), birds: ac.createGain(), dark: ac.createGain(), next: 0, crick: 0, far: 0, was: null };
  for (const g of [amb.day, amb.night, amb.birds, amb.dark]) g.connect(all); amb.birds.gain.value = amb.dark.gain.value = 0;
}
const CALLS = {
  chirp: () => { const f = R(2300, 3600), n = 2 + Math.floor(R(0, 4)); for (let i = 0; i < n; i++) tone('sine', f * R(0.95, 1.1), f * R(1.05, 1.35), 0.09, 0.05, i * 0.13, 0.02); }, whistle: () => { const f = R(1700, 2200); tone('sine', f, f * 1.22, 0.24, 0.045, 0, 0.05); tone('sine', f * 1.2, f * 0.86, 0.34, 0.045, 0.28, 0.05); }, crow: () => { for (let i = 0; i < 3; i++) setTimeout(() => { if (!amb || ac.state !== 'running') return; dest = amb.birds; growl(430, 330, 0.24, 0.09, 1100, 1500); dest = fxBus; }, i * 380); },
  owl: () => { for (const [a, d] of [[0, 0.2], [0.34, 0.14], [0.56, 0.5]]) tone('sine', 392, 350, d, 0.12, a, 0.05); }, wolf: () => { const f = R(290, 350); tone('sine', f, f * 1.7, 0.8, 0.06, 0, 0.3); tone('sine', f * 1.7, f * 1.05, 1.9, 0.07, 0.65, 0.2); tone('triangle', f * 1.7, f * 1.05, 1.9, 0.015, 0.65, 0.2); }, gust: () => noise('bandpass', 240, 520, 2, 3.4, 0.22, 0, 1.6),
};
// Called every frame. `night` picks the mood; `active` is false while paused, away or muted.
export function tick(night, active) {
  if (tune) music(night, active && sound.all && sound.music && !document.hidden);
  if (!amb) return; const on = !!(active && sound.all && sound.ambience && !document.hidden), t = ac.currentTime, key = `${night}${on}`;
  if (key !== amb.was) { amb.was = key; const to = (g, v, s) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, s); }; to(amb.all, on ? curve(sound.ambience) : 0, on ? 0.8 : 0.15); to(amb.day, night ? 0 : amb.day.full, 1.6); to(amb.night, night ? amb.night.full : 0, 1.6); to(amb.birds, night ? 0 : 1, 0.7); to(amb.dark, night ? 1 : 0, 1.2); amb.next = t + R(1, 3); amb.far = t + R(7, 14); }
  if (!on || ac.state !== 'running') return;
  if (night && t > amb.crick) { dest = amb.dark; const f = [4150, 4480][Math.random() < 0.6 ? 0 : 1], v = R(0.008, 0.018); for (let i = 0; i < 3; i++) tone('sine', f, f, 0.045, v, i * 0.06, 0.015); amb.crick = t + R(0.32, 0.75); }
  if (t > amb.next) { dest = night ? amb.dark : amb.birds; const r = Math.random(); night ? (r < 0.6 ? CALLS.owl : CALLS.gust)() : (r < 0.55 ? CALLS.chirp : r < 0.93 ? CALLS.whistle : CALLS.crow)(); amb.next = t + (night ? R(9, 19) : R(1.8, 6)); }
  if (night && t > amb.far) { dest = amb.dark; CALLS.wolf(); amb.far = t + R(18, 34); }
  dest = fxBus;
}

// --- music: a lone lute by day; slow strings, a far bell and a heartbeat by night. Both sit well under the battle ---
let tune = null;
const hz = n => 440 * 2 ** ((n - 69) / 12);
// One plucked string, worked out once and then played faster or slower for every other note.
function string(f) { const sr = ac.sampleRate, n = sr * 2.6 | 0, p = Math.round(sr / f), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0); let e = 0; for (let i = 0; i < p; i++) { e = e * 0.45 + (Math.random() * 2 - 1) * 0.55; d[i] = e; } for (let i = p; i < n; i++) d[i] = (d[i - p] + d[i - p + 1 < i ? i - p + 1 : i - p]) * 0.4985; for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / (sr * 0.4)); return b; }
function band(out) {
  const all = ac.createGain(), echo = ac.createDelay(1), back = ac.createGain(), wet = ac.createGain(); all.gain.value = 0; echo.delayTime.value = 0.38; back.gain.value = 0.36; wet.gain.value = 0.34; all.connect(out); all.connect(echo); echo.connect(back).connect(echo); echo.connect(wet).connect(out);
  tune = { all, bus: null, base: hz(55), str: string(hz(55)), was: null, night: null, at: 0, beat: 0, lead: 4 };
}
function pluck(n, vol, t) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = tune.str; s.playbackRate.value = hz(n) / tune.base; g.gain.value = vol; s.connect(g).connect(tune.bus); s.start(t); }
function bow(n, vol, t, dur) { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(680, t + dur * 0.5); f.frequency.linearRampToValueAtTime(240, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.15); f.connect(g).connect(tune.bus); for (const c of [-6, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + dur * 1.15 + 0.05); } }
function knell(n, vol, t) { for (const [m, k, d] of [[1, 1, 3], [2.4, 0.45, 1.8], [3.9, 0.2, 0.9]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz(n) * m; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * k, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(tune.bus); o.start(t); o.stop(t + d + 0.05); } }
function heart(vol, t) { for (const [a, v] of [[0, 1], [0.28, 0.6]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(74, t + a); o.frequency.exponentialRampToValueAtTime(40, t + a + 0.22); g.gain.setValueAtTime(0.0001, t + a); g.gain.linearRampToValueAtTime(vol * v, t + a + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + a + 0.3); o.connect(g).connect(tune.bus); o.start(t + a); o.stop(t + a + 0.35); } }
// Chords as [bass, three notes]. Day is in D with a folk seventh, night in A minor.
const DAY_CH = [[38, 62, 66, 69], [36, 60, 64, 67], [43, 59, 62, 67], [38, 62, 66, 69], [35, 62, 66, 71], [43, 59, 62, 67], [45, 61, 64, 69], [38, 62, 66, 69]], DAY_SC = [62, 64, 66, 67, 69, 71, 72, 74, 76, 78], NIGHT_CH = [[33, 57, 60, 64], [29, 53, 57, 60], [38, 57, 62, 65], [28, 56, 59, 64]], NIGHT_SC = [69, 71, 72, 76, 77, 80, 81];
function music(night, on) {
  on = !!on; const T = tune, t = ac.currentTime, key = `${night}${on}`;
  if (key !== T.was) { T.was = key; T.all.gain.cancelScheduledValues(t); T.all.gain.setTargetAtTime(on ? curve(sound.music) : 0, t, on ? 0.6 : 0.12);
    if (night !== T.night) { const old = T.bus; if (old) { old.gain.setTargetAtTime(0, t, 0.9); setTimeout(() => old.disconnect(), 9000); } T.bus = ac.createGain(); T.bus.connect(T.all); T.night = night; T.beat = 0; T.at = t + 2.6; } }
  if (!on || ac.state !== 'running') return; if (T.at < t - 0.5) T.at = t + 0.1;
  while (T.at < t + 0.35) { // write the next half beat a moment ahead
    const b = T.beat++, at = T.at + R(0, 0.012);
    if (!night) { const c = DAY_CH[(b >> 3) % 8], i = b % 8, rest = (b >> 3) % 16 > 11; T.at += 0.36;
      if (i === 0) pluck(c[0] + 12, 0.15, at); if (i === 4 && !rest) pluck(c[0] + 19, 0.08, at); if ([1, 2, 3, 5, 6, 7].includes(i) && Math.random() < (rest ? 0.25 : 0.62)) pluck(c[1 + (i * 2 + (b >> 5)) % 3], R(0.05, 0.08), at);
      if (!rest && i % 2 === 0 && Math.random() < 0.45) { T.lead = Math.max(0, Math.min(DAY_SC.length - 1, T.lead + some([-2, -1, -1, 1, 1, 2]))); pluck(i === 0 ? c[1 + b % 3] + 12 : DAY_SC[T.lead] + 12, R(0.05, 0.075), at); }
    } else { const c = NIGHT_CH[(b >> 3) % 4], i = b % 8; T.at += 0.52;
      if (i === 0) { bow(c[0] + 12, 0.055, at, 4.3); for (const n of c.slice(1)) bow(n, 0.021, at, 4.3); } if (i % 4 === 0) heart(0.14, at); if ((i === 3 || i === 6) && Math.random() < 0.4) knell(some(NIGHT_SC), 0.032, at); if (i === 7 && Math.random() < 0.3) pluck(c[2] - 12, 0.08, at);
    }
  }
}
