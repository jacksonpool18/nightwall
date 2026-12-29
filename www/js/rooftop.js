// The keep's own guards. They stand on its roof and shoot by themselves; the sim says who shoots at what.
import { ROOF, FIT, rng } from './sim.js';
const men = new WeakMap();
const crew = e => { let l = men.get(e); if (!l) { l = ROOF.map(([x, y], i) => ({ i, x, y, id: e.id * 10 + i, ph: rng(e.id * 7 + i)() * 6, face: x < 2 ? -1 : 1, man: true, hp: 1, max: 1, swing: 0, moving: 0, fl: 0, torch: 0, cast: 0, hurt: 0, parry: 0 })); men.set(e, l); } return l; };
export const loose = (e, i, right, now) => { const m = crew(e)[i]; if (m) { m.swing = now; m.face = right ? 1 : -1; m.turn = now; } };
const flame = (g, x, y, s, t) => { for (const [c, w, h] of [['#e2461a', 1, 1], ['#ff9430', 0.7, 0.74], ['#ffe08a', 0.4, 0.45]]) { const H = 0.3 * s * h * (0.85 + 0.15 * Math.sin(t * 11)), W = 0.085 * s * w; g.fillStyle = c; g.beginPath(); g.moveTo(x - W, y); g.quadraticCurveTo(x - W, y - H * 0.6, x + Math.sin(t * 8) * 0.03 * s, y - H); g.quadraticCurveTo(x + W, y - H * 0.5, x + W, y); g.fill(); } };
// A low parapet in front of each post, so the guards stand behind it.
const parapet = (g, x, y, w) => { const n = Math.round(w / 0.16); g.fillStyle = '#17131a'; g.fillRect(x - w / 2 - 0.02, y - 0.1, w + 0.04, 0.16); g.fillStyle = '#85817c'; g.fillRect(x - w / 2, y - 0.08, w, 0.12); for (let i = 0; i < n; i += 2) { const a = x - w / 2 + i * w / n; g.fillStyle = '#17131a'; g.fillRect(a - 0.02, y - 0.2, w / n + 0.04, 0.14); g.fillStyle = '#a19d95'; g.fillRect(a, y - 0.18, w / n, 0.13); } };
export function rooftop(g, e, o, unit, now) {
  const lv = e.guard || 0, t = now / 1000, work = e.fit > 0;
  for (const m of crew(e)) {
    const x = e.x + m.x, y = e.y + m.y; if (lv && m.i === 1) continue; // three ballistas: the big one has the middle of the roof
    m.o = o; m.k = lv ? 'ballista' : 'archer'; if (m.swing && now - m.swing > 3000) m.swing = 0;
    const big = m.i === 0, X = lv && big ? e.x + 2 : x, s = lv ? big ? 0.8 : 0.52 : 0.56; m.rx = m.ry = 0;
    g.save(); g.translate(X, y); g.scale(s, s); unit(g, m, now); g.restore();
    if (lv > 1) { const a = X + (big ? 0.62 : 0.32) * -m.face; g.fillStyle = '#2b2a31'; g.fillRect(a - 0.07, y - 0.24, 0.14, 0.07); g.fillRect(a - 0.02, y - 0.18, 0.04, 0.18); flame(g, a, y - 0.23, big ? 1 : 0.8, t + m.i); }
    parapet(g, X, y + 0.03, lv && big ? 1.5 : lv ? 0.72 : 0.42);
    if (work) { const q = (t * 1.6 + m.i * 0.3) % 1; g.fillStyle = `rgba(255,214,130,${1 - q})`; for (let i = 0; i < 4; i++) { const w = i * 1.6 + Math.floor(t * 1.6); g.beginPath(); g.arc(X + Math.cos(w) * q * 0.4, y - 0.25 - Math.sin(q * 3.14) * 0.25 + Math.sin(w) * q * 0.2, 0.03, 0, 7); g.fill(); } } // hammering
  }
  if (work) { const w = 1.9, x = e.x + 1.05, y = e.y - 1.75; g.fillStyle = '#120e0d'; g.fillRect(x, y, w, 0.13); g.fillStyle = '#e8c06a'; g.fillRect(x, y, w * (1 - e.fit / FIT), 0.13); }
}
