// What marks a commander out from the rest of the squad: an officer's crest or a high collar in the colour of the banner, and a gold star.
import { sprite, poly, box, dot, line, shade } from './brush.js';
const GOLD = '#e9bd4a', TOP = { recruit: [0, -0.8], footman: [0, -0.86], archer: [0, -0.84], knight: [0, -1.26] }, STAR = { recruit: [-0.2, -0.36], footman: [-0.2, -0.37], knight: [-0.2, -0.8], archer: [0.02, -0.5], mage: [0.02, -0.6], warlock: [0.02, -0.6], nurse: [0.02, -0.5] };
const star = (g, x, y, r) => { const at = k => Array.from({ length: 10 }, (_, i) => { const a = i * 0.6283 - 1.5708, q = (i % 2 ? 0.45 : 1) * r * k; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }).flat(); poly(g, '#3a2408', ...at(1.45)); poly(g, GOLD, ...at(1)); dot(g, '#fff3c4', x - r * 0.15, y - r * 0.2, r * 0.2); };
// Behind the head: a fan of bristles from ear to ear for fighters, a stiff pointed collar for those in robes.
export const crest = (k, c) => sprite('crest' + k + c, 1.2, 1.2, 0.6, 0.8, g => {
  if (!TOP[k]) { for (const s of [-1, 1]) { poly(g, GOLD, s * 0.05, 0.12, s * 0.16, 0.14, s * 0.36, -0.2, s * 0.2, -0.13); poly(g, c, s * 0.06, 0.1, s * 0.15, 0.12, s * 0.31, -0.14, s * 0.19, -0.08); } return; }
  const n = 13, R = 0.31; for (let i = 0; i < n; i++) { const a = Math.PI * (1.06 + 0.88 * i / (n - 1)), b = a + 0.12, r = R - (i % 2) * 0.012; poly(g, i % 2 ? c : shade(c, 0.78), Math.cos(a - 0.12) * 0.13, Math.sin(a - 0.12) * 0.13, Math.cos(a - 0.12) * r, Math.sin(a - 0.12) * r, Math.cos(b) * r, Math.sin(b) * r, Math.cos(b) * 0.13, Math.sin(b) * 0.13); }
  g.strokeStyle = GOLD; g.lineWidth = 0.045; g.beginPath(); g.arc(0, 0, 0.165, Math.PI, 0); g.stroke();
});
export const crestAt = k => TOP[k] || [0.01, k === 'nurse' ? -0.6 : -0.7];
export const badge = k => sprite('badge' + k, 0.5, 0.5, 0.25, 0.25, g => star(g, 0, 0, k === 'knight' || k === 'footman' ? 0.088 : 0.07));
export const badgeAt = k => STAR[k];
