// The keep's own guards. They stand on its roof and shoot by themselves; the sim says who shoots at what.
import { ROOF, FIT, CREWS, rng } from './sim.js';
import { sprite, box, dot, line, rod, poly, shade } from './brush.js';
import { teeth, upright, spikes } from './art.js';
import { canopy } from './stages.js';
import { burn } from './fire.js';
import { inLook, look, rock } from './mason.js';
import { skinOf } from './skins.js';
const men = new WeakMap();
const crew = e => { let l = men.get(e); if (!l) { l = ROOF.map(([x, y], i) => ({ i, x, y, id: e.id * 10 + i, ph: rng(e.id * 7 + i)() * 6, face: x < 2 ? -1 : 1, man: true, hp: 1, max: 1, swing: 0, moving: 0, fl: 0, torch: 0, cast: 0, hurt: 0, parry: 0 })); men.set(e, l); } return l; };
const pair = e => { let l = men.get(e); if (!l) { l = [0, 1].map(i => ({ i, x: 0.5, y: 0, id: e.id * 10 + i, ph: rng(e.id * 7 + i)() * 6, face: i ? 1 : -1, man: true, hp: 1, max: 1, swing: 0, moving: 0, fl: 0, torch: 0, cast: 0, hurt: 0, parry: 0 })); men.set(e, l); } return l; };
export const loose = (e, i, right, now) => { const m = (e.k === 'keep' ? crew(e) : pair(e))[i]; if (m) { m.swing = now; m.face = right ? 1 : -1; m.turn = now; } };
// The building's own battlements, painted again in front of whoever stands behind them: the same stone, tooth for tooth.
const parapet = (g, x, y, w, n, tone = '#aba79e', flat = false) => { const p = sprite('para' + look() + w + n + tone + flat, w + 1.4, 1.4, 0.5, 1.2, g => { const f = () => teeth(g, 0, 0, w, n, tone); flat ? upright(f) : f(); box(g, rock(tone), -0.015, 0, w + 0.03, 0.16); if (look() === 'snow') box(g, '#ffffff', -0.015, -0.005, w + 0.03, 0.07); line(g, 'rgba(255,250,236,.6)', 0.022, 0.01, 0.012, w - 0.01, 0.012); }, 0.8), h = p.h - 0.09, S = p.c.height / p.h; g.drawImage(p.c, 0, 0, p.c.width, h * S, x - p.ax, y - p.ay, p.w, h); };
// A great crossbow built into the roof: dark timber and iron on a drum of the castle's own stone.
const OAK = '#5d4431', IRON = '#5a5b66';
const drum = () => sprite('drum' + look(), 1.6, 1.2, 0.8, 0.95, g => {
  dot(g, '#4d494b', 0, 0, 0.44, 0.13); box(g, rock('#77716c'), -0.44, -0.2, 0.88, 0.2); for (let i = 0; i < 5; i++) line(g, 'rgba(16,10,16,.75)', 0.018, -0.3 + i * 0.15, -0.2, -0.3 + i * 0.15, 0.06); const v = g.createLinearGradient(-0.44, 0, 0.44, 0); v.addColorStop(0, 'rgba(255,244,220,.16)'); v.addColorStop(0.4, 'rgba(255,244,220,0)'); v.addColorStop(1, 'rgba(14,6,26,.5)'); g.fillStyle = v; g.fillRect(-0.44, -0.2, 0.88, 0.26);
  dot(g, rock('#a09c93'), 0, -0.2, 0.44, 0.13); dot(g, '#2c2a30', 0, -0.21, 0.34, 0.095); dot(g, IRON, 0, -0.225, 0.31, 0.08); for (const k of [-1, 1]) { rod(g, shade(OAK, 0.8), 0.09, k * 0.22, -0.23, k * 0.07, -0.66); } rod(g, OAK, 0.12, 0, -0.25, 0, -0.68); for (const y of [-0.36, -0.56]) { box(g, '#2c2a30', -0.12, y, 0.24, 0.06); line(g, 'rgba(214,216,230,.4)', 0.012, -0.11, y + 0.014, 0.11, y + 0.014); } }, 0.6);
const stock = () => sprite('stock', 2.6, 1.9, 1, 1.6, g => {
  rod(g, shade(OAK, 0.72), 0.12, -0.56, -0.62, 0.62, -0.72); rod(g, shade(OAK, 1.15), 0.1, -0.6, -0.67, 0.6, -0.77); line(g, '#241812', 0.026, -0.52, -0.7, 0.56, -0.795); for (const x of [-0.4, 0, 0.36]) { line(g, '#2c2a30', 0.07, x, -0.76 - x * 0.085 + 0.02, x + 0.01, -0.62 - x * 0.085); dot(g, '#a3a2ad', x, -0.69 - x * 0.085, 0.017); }
  const limb = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0.2, -1.34); g.quadraticCurveTo(0.78, -0.98, 0.5, -0.26); g.stroke(); }; limb('#15121a', 0.15); limb(IRON, 0.11); limb('#8b8c98', 0.03); limb('rgba(20,14,24,0)', 0.01); for (const [x, y] of [[0.36, -1.21], [0.53, -0.99], [0.6, -0.6]]) dot(g, OAK, x, y, 0.075); line(g, '#cfc6b0', 0.024, 0.2, -1.34, -0.32, -0.71, 0.5, -0.26); poly(g, '#2c2a30', 0.42, -0.94, 0.6, -0.96, 0.62, -0.62, 0.44, -0.6); dot(g, '#a3a2ad', 0.52, -0.78, 0.035);
  dot(g, '#2c2a30', -0.5, -0.62, 0.1); dot(g, IRON, -0.5, -0.62, 0.075); for (let i = 0; i < 4; i++) rod(g, shade(OAK, 1.2), 0.025, -0.5, -0.62, -0.5 + Math.cos(i * 1.57 + 0.6) * 0.17, -0.62 + Math.sin(i * 1.57 + 0.6) * 0.17); }, 0.6);
const dart = () => sprite('dart', 2.2, 0.8, 0.8, 1.2, g => { rod(g, '#a08a62', 0.045, -0.32, -0.75, 0.9, -0.86); poly(g, '#c9ccd4', 0.84, -0.94, 1.12, -0.88, 0.86, -0.78); poly(g, '#7a7884', -0.34, -0.8, -0.18, -0.83, -0.14, -0.76, -0.28, -0.7); }, 0.4);
// Spikes along a battlement that is drawn live, as one ready-made picture.
const thorns = (g, x, y, w, n, tall) => { if (['iron', 'crystal', 'oak', 'sand', 'gold', 'temple', 'viking', 'roman', 'aztec', 'china', 'brutal'].includes(look())) return; const p = sprite('thorns' + [look(), w, n, tall], 2.6, 0.9, 0.2, 0.7, g => spikes(g, 0, 0, w, n, tall), 0.5); g.drawImage(p.c, x - p.ax, y - p.ay, p.w, p.h); };
const put = (g, p) => g.drawImage(p.c, -p.ax, -p.ay, p.w, p.h);
function engine(g, x, y, s, m, now) { const a = m.swing ? (now - m.swing) / 1100 : 1, kick = a < 0.12 ? a / 0.12 : a < 1 ? 1 - (a - 0.12) / 0.88 : 0; g.save(); g.translate(x, y); g.scale(s, s); put(g, drum()); g.scale(m.face, 1); g.rotate(-0.05 * kick); g.translate(-0.14 * kick, 0); put(g, stock()); if (a > 0.72 || a < 0.05) put(g, dart()); g.restore(); }
// Where they stand: just behind the battlements of the side towers and of the middle one.
const POST = [[1.5, -0.34], [2.5, -0.34], [0.56, 0.62], [3.52, 0.62]];
export const rooftop = (g, e, ...a) => inLook(skinOf(e.k, e.o), () => onKeep(g, e, ...a)), lookout = (g, e, ...a) => inLook(skinOf(e.k, e.o), () => onTower(g, e, ...a));
function onKeep(g, e, o, unit, now, rich = false) {
  const lv = e.guard || 0, t = now / 1000, work = e.fit > 0;
  for (const m of crew(e)) {
    if (lv && m.i === 1) continue; // three ballistas: the big one has the middle of the roof
    m.o = o; m.k = 'archer'; if (m.swing && now - m.swing > 3000) m.swing = 0; const big = m.i === 0, X = e.x + (lv && big ? 2 : POST[m.i][0]), y = e.y + POST[m.i][1]; m.rx = m.ry = 0;
    if (lv) engine(g, X, y - (big ? 0.1 : 0.06), big ? 0.72 : 0.5, m, now); else { g.save(); g.translate(X, y - 0.04); g.scale(0.56, 0.56); unit(g, m, now); g.restore(); }
    if (lv > 1) { const a = X + (big ? 0.62 : 0.32) * -m.face; g.fillStyle = '#17131a'; g.fillRect(a - 0.035, y - 0.26, 0.07, 0.3); g.fillStyle = '#4b4a56'; g.fillRect(a - 0.02, y - 0.26, 0.04, 0.29); burn(g, a, y - 0.34, big ? 1.05 : 0.85, t + m.i); }
  }
  parapet(g, e.x + 1.05, e.y - 0.28, 1.9, 5); parapet(g, e.x, e.y + 0.67, 0.9, 3); parapet(g, e.x + 3.1, e.y + 0.67, 0.9, 3); if (rich) { thorns(g, e.x + 1.05, e.y - 0.28, 1.9, 5, 0.8); thorns(g, e.x, e.y + 0.67, 0.9, 3, 0.8); thorns(g, e.x + 3.1, e.y + 0.67, 0.9, 3, 0.8); }
  for (const m of crew(e)) { if (lv && m.i === 1) continue; const X = e.x + (lv && m.i === 0 ? 2 : POST[m.i][0]), y = e.y + POST[m.i][1];
    if (work) { const q = (t * 1.6 + m.i * 0.3) % 1; g.fillStyle = `rgba(255,214,130,${1 - q})`; for (let i = 0; i < 4; i++) { const w = i * 1.6 + Math.floor(t * 1.6); g.beginPath(); g.arc(X + Math.cos(w) * q * 0.4, y - 0.25 - Math.sin(q * 3.14) * 0.25 + Math.sin(w) * q * 0.2, 0.03, 0, 7); g.fill(); } } // hammering
  }
  if (work) { const w = 1.9, x = e.x + 1.05, y = e.y - 1.75; g.fillStyle = '#120e0d'; g.fillRect(x, y, w, 0.13); g.fillStyle = '#e8c06a'; g.fillRect(x, y, w * (1 - e.fit / FIT), 0.13); }
}
// The archers or mages on top of a tower, behind its battlements.
export const DECK = { tower: -0.86, spire: -0.76 };
function onTower(g, e, o, unit, now, up = 0, lv = 0) {
  const n = CREWS[e.k][e.guard || 0].men, y = e.y + DECK[e.k] - up, t = now / 1000, s = n > 1 ? 0.52 : 0.6;
  for (const m of pair(e).slice(0, n)) { m.o = o; m.k = e.k === 'tower' ? 'archer' : 'mage'; m.rx = m.ry = 0; if (m.swing && now - m.swing > 3000) m.swing = 0; g.save(); g.translate(e.x + (n > 1 ? m.i ? 0.71 : 0.29 : 0.5), y); g.scale(s, s); unit(g, m, now); g.restore(); }
  const cold = e.k === 'spire', w = 0.88, x = e.x + 0.06, foot = cold ? -0.8 : -0.88; if (cold) { const p = sprite('canopy' + look() + lv, 2.2, 3.6, 0.5, 3.5, g => canopy(g, lv, 0), 0.8); g.drawImage(p.c, e.x - p.ax, e.y - up - p.ay, p.w, p.h); } parapet(g, x, e.y + foot - up, w, 4, cold ? '#a19d97' : '#aba79e'); if (lv > 2) thorns(g, x, e.y + foot - up, w, 4, 0.72);
  if ((e.guard || 0) > 1) for (const a of [0, 1]) if (cold) { // charged crystals hang from the eaves
    const X = e.x + (a ? 1.0 : 0.0), Y = e.y - 1.47 - up, p = 0.75 + Math.sin(t * 3 + a * 5) * 0.25, c = sprite('charm', 0.6, 0.8, 0.3, 0.1, g => { line(g, '#4c4d59', 0.02, 0, 0, 0, 0.13); box(g, '#34343c', -0.035, 0.11, 0.07, 0.04); poly(g, '#6fc4e6', -0.055, 0.2, 0, 0.14, 0, 0.36); poly(g, '#c4f2ff', -0.055, 0.2, 0, 0.14, 0, 0.36, -0.02, 0.2); poly(g, '#3f8cb4', 0.055, 0.2, 0, 0.14, 0, 0.36); }, 0.3); g.save(); g.translate(X, Y); g.rotate(Math.sin(t * 1.6 + a * 2) * 0.12); g.fillStyle = `rgba(143,224,255,${0.26 * p})`; g.beginPath(); g.arc(0, 0.24, 0.15, 0, 7); g.fill(); g.drawImage(c.c, -c.ax, -c.ay, c.w, c.h); g.restore();
  } else { const X = e.x + (a ? 0.89 : 0.13), Y = e.y - 1.13 - up; burn(g, X, Y - 0.1, 0.8, t + a * 3); }
  if (e.fit > 0) { const q = t * 1.6 % 1, by = e.y - (cold ? 2.4 : 1.72) - up; g.fillStyle = `rgba(255,214,130,${1 - q})`; for (let i = 0; i < 4; i++) { const a = i * 1.6 + Math.floor(t * 1.6); g.beginPath(); g.arc(e.x + 0.5 + Math.cos(a) * q * 0.45, y - 0.2 - Math.sin(q * 3.14) * 0.25 + Math.sin(a) * q * 0.2, 0.03, 0, 7); g.fill(); } g.fillStyle = '#120e0d'; g.fillRect(e.x + 0.05, by, 0.9, 0.12); g.fillStyle = '#e8c06a'; g.fillRect(e.x + 0.05, by, 0.9 * (1 - e.fit / FIT), 0.12); }
}
