// What marks a commander out from the rest of the squad: a helmet of their own, and a gold star.
// The helmet is one of the squad's kinds made grander: a gold brow band with a stone, and a crest, plume, spikes or wings fixed to it.
import { sprite, poly, dot, line, shade } from './brush.js';
const GOLD = '#e9bd4a', DARK = '#4a3010', STAR = { recruit: [-0.2, -0.36], footman: [-0.2, -0.37], knight: [-0.2, -0.8], archer: [0.02, -0.5], mage: [0.02, -0.6], warlock: [0.02, -0.6], nurse: [0.02, -0.5], pike: [-0.21, -0.52] };
const star = (g, x, y, r) => { const at = k => Array.from({ length: 10 }, (_, i) => { const a = i * 0.6283 - 1.5708, q = (i % 2 ? 0.45 : 1) * r * k; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }).flat(); poly(g, '#3a2408', ...at(1.45)); poly(g, GOLD, ...at(1)); dot(g, '#fff3c4', x - r * 0.15, y - r * 0.2, r * 0.2); };
export const badge = k => sprite('badge' + k, 0.5, 0.5, 0.25, 0.25, g => star(g, 0, 0, k === 'knight' || k === 'footman' ? 0.088 : 0.07));
export const badgeAt = k => STAR[k];
// Which piece of the outfit is the helmet, and the kind a commander wears if nothing is chosen. Recruits and nurses have none: their leaders dress like the rest.
export const HEADGEAR = { footman: ['helm', 'nasal'], archer: ['top', 'cap'], knight: ['helm', 'plain'], mage: ['top', 'hat'], warlock: ['top', 'hood'] };
// The crown of each kind: how high its top is. Heads are all about 0.34 across.
const TOP = { footman: { great: -0.92, kettle: -0.96 }, archer: { band: -0.86 }, mage: { crown: -0.88, stag: -0.88 } };
const ELSE = { footman: -0.95, archer: -0.93, knight: -1.32, mage: -0.97, warlock: -1.02 };
const band = (g, y, stone) => { line(g, DARK, 0.066, -0.17, y - 0.01, 0, y + 0.012, 0.17, y - 0.005); line(g, GOLD, 0.042, -0.165, y - 0.01, 0, y + 0.012, 0.165, y - 0.005); line(g, 'rgba(255,248,214,.75)', 0.011, -0.15, y - 0.02, 0, y, 0.15, y - 0.017); dot(g, DARK, 0.09, y, 0.046); dot(g, stone, 0.09, y, 0.032); dot(g, '#fff', 0.08, y - 0.01, 0.009); };
// A brush of horsehair from the brow over to the neck, set in a gold comb that follows the helmet.
const brush = (g, top, c) => {
  const X = -0.005, Y = top + 0.175, r = 0.17, n = 15, a0 = -0.85, a1 = -3.45, P = (a, d) => [X + Math.cos(a) * d, Y + Math.sin(a) * d], long = q => 0.09 + Math.sin(Math.min(1, q * 1.15) * 2.75) * 0.085;
  const edge = k => { const p = []; for (let i = 0; i <= n; i++) p.push(...P(a0 + (a1 - a0) * i / n, r + long(i / n) + k)); for (let i = n; i >= 0; i--) p.push(...P(a0 + (a1 - a0) * i / n, r - 0.03)); return p; };
  poly(g, shade(c, 0.4), ...edge(0.018)); for (let i = 0; i < n; i++) { const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n; g.fillStyle = shade(c, i % 2 ? 1 : 0.78); g.beginPath(); g.moveTo(...P(u, r - 0.02)); g.lineTo(...P(u, r + long(i / n))); g.lineTo(...P(v, r + long((i + 1) / n))); g.lineTo(...P(v, r - 0.02)); g.fill(); }
  for (const [q, w] of [[DARK, 0.062], [GOLD, 0.038]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.arc(X, Y, r, a0, a1, true); g.stroke(); }
};
const plume = (g, x, y, c) => { for (const [k, q, l] of [[0.55, 0, 0.82], [1, 0.05, 1]]) { const f = z => { g.beginPath(); g.moveTo(x - z, y + z); g.bezierCurveTo(x - 0.02 - z, y - 0.3 * l - z, x - 0.24 * l, y - 0.4 * l - z, x - 0.4 * l - z, y - 0.2 * l + q); g.bezierCurveTo(x - 0.27 * l, y - 0.2 * l + z, x - 0.17 * l, y - 0.1 * l + z, x + 0.03 + z, y + z); g.closePath(); }; f(0.018); g.fillStyle = shade(c, 0.35); g.fill(); f(0); g.fillStyle = shade(c, k === 1 ? 1.1 : 0.7); g.fill(); } line(g, 'rgba(255,250,232,.6)', 0.012, x, y - 0.03, x - 0.07, y - 0.21, x - 0.2, y - 0.26, x - 0.32, y - 0.21); dot(g, DARK, x, y, 0.05); dot(g, GOLD, x, y, 0.036); };
// Helmets with horns, wings or spikes: their crest is painted first, so that everything on the helmet stands in front of it.
const BEHIND = ['wing', 'drake'], FACING = ['bone', 'viking'];
export const tuft = (g, k, kind, c) => (k === 'footman' || k === 'knight') && BEHIND.includes(kind) ? () => brush(g, TOP[k]?.[kind] ?? ELSE[k], c) : null;
// Helmets seen from the front wear the crest down the middle, from the brow up over the crown.
const mohawk = (g, x, y, c) => {
  const n = 7, B = (i, k) => [x + (i / n - 0.5) * (0.1 + k * 0.1), y + 0.015 - k * (0.17 + Math.sin(i / n * 3.14) * 0.09)], strip = (w, y1) => poly(g, w, x - 0.045, y - 0.01, x + 0.045, y - 0.01, x + 0.03, y1, x - 0.018, y1);
  const p = []; for (let i = 0; i <= n; i++) p.push(...B(i, 1.07)); p.push(x + 0.068, y + 0.03, x - 0.068, y + 0.03); poly(g, shade(c, 0.4), ...p); for (let i = 0; i < n; i++) { g.fillStyle = shade(c, i % 2 ? 1 : 0.78); g.beginPath(); g.moveTo(...B(i, 0)); g.lineTo(...B(i, 1)); g.lineTo(...B(i + 1, 1)); g.lineTo(...B(i + 1, 0)); g.fill(); }
  strip(shade(c, 0.9), y + 0.13); for (let i = 0; i < 4; i++) line(g, shade(c, 0.6), 0.012, x - 0.035, y + 0.012 + i * 0.03, x, y + 0.028 + i * 0.03, x + 0.035, y + 0.012 + i * 0.03); dot(g, DARK, x + 0.006, y + 0.14, 0.036); dot(g, GOLD, x + 0.006, y + 0.14, 0.025);
};
// Drawn straight onto the figure, over its helmet. c: the banner colour.
export function regalia(g, k, kind, c, orb) {
  const y = TOP[k]?.[kind] ?? ELSE[k];
  if (k === 'footman' || k === 'knight') { if (FACING.includes(kind)) mohawk(g, kind === 'bone' ? 0.03 : 0.025, k === 'knight' ? -1.37 : -0.96, c); else if (!BEHIND.includes(kind)) brush(g, y, c); if (kind !== 'drake' && kind !== 'bone' && kind !== 'great' && kind !== 'viking') band(g, y + (k === 'knight' ? 0.09 : 0.165), c); }
  else if (k === 'archer') { band(g, y + 0.125, c); plume(g, -0.1, y + 0.1, c); }
  else if (k === 'mage') { if (kind === 'hat' || kind === 'stars') { band(g, -0.855, orb); star(g, -0.255, -1.33, 0.075); plume(g, -0.13, -0.87, c); } else { band(g, y + 0.13, orb); plume(g, -0.1, y + 0.11, c); } }
  else { const Y = y + 0.13; for (const [x, h] of [[-0.14, 0.13], [-0.05, 0.2], [0.06, 0.26], [0.15, 0.15]]) { poly(g, DARK, x - 0.05, Y, x + 0.01, Y - h - 0.035, x + 0.055, Y); poly(g, GOLD, x - 0.032, Y, x + 0.01, Y - h, x + 0.036, Y); } band(g, Y, orb); }
}
