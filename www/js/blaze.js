// Fire arrows, and whoever they set alight. Drawn after the night has fallen over the field, so the fire itself shines.
export const FLIGHT = 0.42; // seconds a fire arrow is in the air
const HOT = ['#d63a12', '#ff8a28', '#ffe08a'];
// One licking flame, its foot at x, y.
function lick(g, x, y, h, t, seed) {
  const beat = 0.62 + 0.26 * Math.sin(t * 7.3 + seed * 1.7) + 0.16 * Math.sin(t * 17 + seed * 3.1), base = g.globalAlpha;
  for (let i = 0; i < 3; i++) { const k = 1 - i * 0.29, H = h * k * beat, W = h * 0.2 * k, s = Math.sin(t * 6 + seed * 2.3) * h * 0.16 * k, q = Math.sin(t * 10 + seed) * W * 0.8; g.globalAlpha = base * [0.6, 0.8, 0.95][i]; g.fillStyle = HOT[i]; g.beginPath(); g.moveTo(x - W, y); g.bezierCurveTo(x - W * 1.3, y - H * 0.45, x + q - W * 0.3, y - H * 0.55, x + s, y - H); g.bezierCurveTo(x + q + W * 0.5, y - H * 0.6, x + W * 1.4, y - H * 0.4, x + W, y); g.quadraticCurveTo(x, y + W * 0.8, x - W, y); g.fill(); }
  g.globalAlpha = base;
}
const shaft = (g, x, y, a, l) => { const c = Math.cos(a), s = Math.sin(a); for (const [q, w, k] of [['#1d1410', 0.06, 1], ['#b98d58', 0.035, 1]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x - c * l * k, y - s * l * k); g.stroke(); } g.strokeStyle = '#d8574a'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(x - c * l * 0.82, y - s * l * 0.82); g.lineTo(x - c * l, y - s * l); g.stroke(); };
// Where a fire arrow is, p of the way there, and which way it points.
export function along([, x0, y0, x1, y1], p) { const up = 0.5; return [x0 + (x1 - x0) * p, y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * up, Math.atan2(y1 - y0 - Math.cos(p * Math.PI) * Math.PI * up, x1 - x0)]; }
export function arrow(g, a, p, now, blob) {
  g.globalCompositeOperation = 'lighter';
  for (let i = 14; i >= 0; i--) { const q = p - i * 0.022; if (q < 0) continue; const [x, y] = along(a, q), R = (i ? 0.2 : 0.62) * (1 - i / 17); g.globalAlpha = i ? 0.3 * (1 - i / 15) : 0.6; g.drawImage(blob('255,130,45'), x - R, y - R, R * 2, R * 2); } // the streak it leaves
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 6; i++) { const q = p - 0.07 - i * 0.05; if (q < 0) continue; const [x, y] = along(a, q); g.globalAlpha = 0.9 - i * 0.14; g.fillStyle = HOT[2 - (i >> 1)]; g.beginPath(); g.arc(x + Math.sin(now / 30 + i * 2) * 0.05, y + i * 0.03 + Math.cos(now / 37 + i) * 0.04, 0.045 - i * 0.004, 0, 7); g.fill(); } // sparks
  g.globalAlpha = 1; const [x, y, d] = along(a, p); shaft(g, x, y, d, 0.62); g.save(); g.translate(x, y); g.rotate(d - Math.PI / 2); lick(g, 0, 0.09, 0.44, now / 1000, 1); g.restore();
}
// A figure on fire. k: how fiercely, 0 to 1. w, h: its size in tiles. stuck: draw the arrow that did it.
export function burning(g, x, y, w, h, k, now, seed, face, stuck, blob) {
  const t = now / 1000, R = Math.max(w, h) * 1.05;
  if (stuck) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * (0.3 + Math.sin(t * 17 + seed) * 0.05); g.drawImage(blob('255,100,30'), x - R, y - h * 0.5 - R, R * 2, R * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; shaft(g, x + face * w * 0.08, y - h * 0.55, Math.PI / 2 + face * 0.75, 0.4); }
  g.globalAlpha = k; const big = w > 0.7, n = big ? 8 : 4; // tongues of every size, mostly along the back and shoulders
  for (let i = 0; i < n; i++) { const r = (i * 0.618 + seed * 0.37) % 1, f = (i + 0.5 + (r - 0.5) * 0.9) / n * 2 - 1, top = i % 3; lick(g, x + f * w * 0.46, y - h * (top ? 0.34 + r * 0.26 * (1 - Math.abs(f)) : 0.03), h * (top ? 0.42 + r * 0.42 : 0.3) * (0.4 + 0.6 * k), t, seed + i * 1.9); }
  for (let i = 0; i < 3; i++) { const q = (t * 0.9 + i / 3 + seed * 0.17) % 1; g.globalAlpha = k * (1 - q); g.fillStyle = q < 0.5 ? '#ffd27a' : '#ff7a2c'; g.beginPath(); g.arc(x + Math.sin(q * 6 + i * 2 + seed) * w * 0.4, y - h * 0.6 - q * 0.8, 0.032, 0, 7); g.fill(); } // embers
  g.globalAlpha = 1;
}
