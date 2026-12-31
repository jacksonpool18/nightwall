// The landscape behind the menus where you choose looks: a meadow by day, with the keep, the walls or a unit standing on it.
import { skinned, treeSprite, decalSprite } from './art.js';
import { flair } from './skins.js';
import { swept } from './shade.js';
import { rng } from './sim.js';
const TAU = Math.PI * 2;
// w, h: the size in pixels. at: how far down the horizon lies (0 to 1). z: pixels for each tile, for the trees and the grass.
export function meadow(g, w, h, at, z, clear = [0.5, 0.3]) {
  const y = h * at, r = rng(11), sky = g.createLinearGradient(0, 0, 0, y); sky.addColorStop(0, '#5f86a6'); sky.addColorStop(0.62, '#a9bfb9'); sky.addColorStop(1, '#ecd9ac'); g.fillStyle = sky; g.fillRect(0, 0, w, y + 2);
  for (const [cx, cy, s] of [[0.16, 0.3, 1], [0.62, 0.17, 1.3], [0.92, 0.44, 0.8]]) { g.fillStyle = 'rgba(255,248,232,.42)'; g.beginPath(); for (let i = 0; i < 6; i++) { const X = w * cx + (i - 2.5) * h * 0.05 * s, Y = y * cy, R = h * [0.02, 0.034, 0.046, 0.038, 0.03, 0.016][i] * s; g.moveTo(X + R * 1.7, Y); g.ellipse(X, Y, R * 1.7, R, 0, Math.PI, TAU); g.closePath(); } g.fill(); } // flat-bottomed clouds, each one shape
  for (const [c, up, n, ph] of [['#90a6a0', 0.17, 2.3, 0.4], ['#748b76', 0.1, 3.4, 2], ['#5d7657', 0.045, 5, 4.1]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, y + 2); for (let i = 0; i <= 40; i++) { const t = i / 40; g.lineTo(t * w, y - h * up * (0.55 + 0.3 * Math.sin(t * n * 3 + ph) + 0.15 * Math.sin(t * n * 7.3 + ph * 2))); } g.lineTo(w, y + 2); g.fill(); }
  const f = g.createLinearGradient(0, y, 0, h); f.addColorStop(0, '#7f8f56'); f.addColorStop(0.35, '#66794a'); f.addColorStop(1, '#46573a'); g.fillStyle = f; g.fillRect(0, y, w, h - y);
  for (let i = 0; i < 26; i++) { const q = r(); g.fillStyle = r() < 0.5 ? 'rgba(210,206,130,.09)' : 'rgba(30,48,30,.1)'; g.beginPath(); g.ellipse(r() * w, y + q * (h - y), h * (0.06 + q * 0.12), h * (0.008 + q * 0.02), 0, 0, TAU); g.fill(); }
  const stand = (s, x, Y, k) => g.drawImage(s.c, x - s.ax * k, Y - s.ay * k, s.w * k, s.h * k);
  for (let i = 0; i < 15; i++) { const x = (i + r() * 0.8) / 15, k = z * (0.42 + r() * 0.2), v = i % 5 === 3 ? 4 : i % 3; if (Math.abs(x - clear[0]) < clear[1]) continue; stand(treeSprite(v), x * w, y + h * (0.012 + r() * 0.05), k); }
  for (let i = 0; i < 26; i++) stand(decalSprite(i % 4), r() * w, y + h * 0.08 + r() * (h - y), z * (0.55 + r() * 0.35));
}
const SETS = { keep: [['keep', 0, 0, 1]], walls: [['wall', -2.5, 0, 0], ['wall', -1.5, 0, 1], ['gate', -0.5, 0, 0], ['wall', 0.5, 0, 2], ['wall', 1.5, 0, 3], ['tower', -3.5, 0, 0], ['spire', 2.5, 0, 0]] }, SIDE = { keep: 4 }, HOUR = 0.24;
// Puts the buildings of one look on the ground with their shadows. x, y: the middle of their feet.
function raise(g, id, part, x, y, z, lv) {
  const l = SETS[part].map(([k, dx, dy, v]) => ({ k, s: skinned(k, id, lv, v), n: SIDE[k] || 1, x: part === 'keep' ? -2 : dx, y: dy })), sh = document.createElement('canvas'), q = sh.getContext('2d'); sh.width = Math.ceil(g.canvas.width / 4); sh.height = Math.ceil(g.canvas.height / 4);
  q.scale(0.25, 0.25); q.translate(x, y); for (const b of l) { const e = swept({ s: b.s, sy: 1, lift: b.n, deep: b.n }, HOUR); q.drawImage(e.c, (b.x + e.x) * z, (e.y * 0.32 - 0.06) * z, e.w * z, e.h * 0.32 * z); } // the meadow is seen from lower down than the battlefield, so shadows lie flatter
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.34; g.imageSmoothingEnabled = true; g.drawImage(sh, 0, 0, sh.width * 4, sh.height * 4); g.restore();
  g.fillStyle = 'rgba(18,14,24,.3)'; for (const b of l) { g.beginPath(); g.ellipse(x + (b.x + b.n / 2 + 0.08) * z, y - 0.06 * z, b.n * 0.55 * z, 0.16 * z, 0, 0, TAU); g.fill(); }
  for (const b of l) g.drawImage(b.s.c, x + (b.x - b.s.ax) * z, y + (-b.n - b.s.ay) * z, b.s.w * z, b.s.h * z);
}
// How big one tile may be, for the look to fit in a space of w by h.
const fits = (part, w, h) => Math.min(...(part === 'keep' ? [w / 5.4, h / 6.7] : [w / 8.3, h / 4.1]));
const thumbs = {};
export function thumb(id, part = 'keep') {
  return thumbs[id + part] ||= (() => { const c = document.createElement('canvas'), w = c.width = 260, h = c.height = 190, g = c.getContext('2d'), k = part === 'keep'; meadow(g, w, h, 0.62, 30, [0.5, 0.3]); const z = k ? 32 : 46;
    if (k) raise(g, id, part, w / 2, h * 0.93, z, 1); else { g.save(); raise(g, id, part, w * 0.96, h * 0.9, z, 0); g.restore(); } return c.toDataURL('image/jpeg', 0.86); })();
}
// The big picture. free: the part of the canvas that nothing covers, as [left, top, right, bottom] from 0 to 1.
export function stand(cv, id, part, free) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, [l, t, r, b] = [free[0] * w, free[1] * h, free[2] * w, free[3] * h], z = fits(part, r - l, b - t), x = (l + r) / 2, y = b - z * 0.12, still = document.createElement('canvas'); still.width = w; still.height = h;
  const q = still.getContext('2d'); meadow(q, w, h, Math.max(0.3, (y - z * (part === 'keep' ? 1.9 : 1.5)) / h), z * 0.9, [x / w, (part === 'keep' ? 2.5 : 3.7) * z / w]); raise(q, id, part, x, y, z, 1);
  const frame = now => { if (!cv.isConnected) return; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, 0, 0); g.setTransform(z, 0, 0, z, x, y); for (const [k, dx, , v] of SETS[part]) if (k !== 'wall') flair(g, id, part === 'keep' ? -2 : dx, -(SIDE[k] || 1), SIDE[k] || 1, now, v + dx * 0.7); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
}
// A bare meadow for the wardrobe's figure.
let field = null; export function lawn(w, h) { if (field?.width === w && field.height === h) return field; field = document.createElement('canvas'); field.width = w; field.height = h; meadow(field.getContext('2d'), w, h, 0.52, h * 0.15, [0.5, 0.2]); return field; }
