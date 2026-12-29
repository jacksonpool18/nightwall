// The blizzard: ground that freezes over, driving snow, and monsters caked in ice.
import { rng } from './sim.js';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let sheet;
// Frozen ground with a ragged, snowy edge. Painted once and reused, turned a different way each time.
function ground() {
  if (sheet) return sheet; const S = 512, c = sheet = canvas(S, S), g = c.getContext('2d'), r = rng(77), H = S / 2, R = H * 0.8;
  const patch = (x, y, q, col, a) => { const f = g.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, `rgba(${col},${a})`); f.addColorStop(0.6, `rgba(${col},${a * 0.7})`); f.addColorStop(1, `rgba(${col},0)`); g.fillStyle = f; g.fillRect(x - q, y - q, q * 2, q * 2); };
  patch(H, H, R * 1.1, '74,112,142', 0.9); for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = R * (0.6 + r() * 0.38), q = 22 + r() * 40; patch(H + Math.cos(a) * d, H + Math.sin(a) * d, q, '176,200,216', 0.42); } // drifts round the edge
  for (let i = 0; i < 22; i++) { const a = r() * 6.283, d = R * r() * 0.75; g.save(); g.translate(H + Math.cos(a) * d, H + Math.sin(a) * d); g.rotate(r() * 3); g.fillStyle = `rgba(${i % 2 ? '118,160,188' : '52,88,118'},.4)`; g.beginPath(); for (let j = 0; j < 7; j++) { const b = j / 7 * 6.283, q = 20 + r() * 34; g.lineTo(Math.cos(b) * q, Math.sin(b) * q * 0.7); } g.fill(); g.restore(); }
  const crack = (x, y, a, n, w) => { for (let i = 0; i < n; i++) { const X = x + Math.cos(a) * (10 + r() * 16), Y = y + Math.sin(a) * (10 + r() * 16); for (const [col, o, k] of [['rgba(28,56,82,.6)', 1.5, 1], ['rgba(190,220,236,.7)', 0, 0.55]]) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); g.moveTo(x + o, y + o); g.lineTo(X + o, Y + o); g.stroke(); } x = X; y = Y; a += (r() - 0.5) * 1.1; if (Math.hypot(x - H, y - H) > R * 0.86) return; if (r() < 0.25 && w > 1.4) crack(x, y, a + (r() < 0.5 ? 0.9 : -0.9), n / 2, w * 0.65); } };
  g.lineCap = 'round'; for (let i = 0; i < 8; i++) crack(H + (r() - 0.5) * 60, H + (r() - 0.5) * 60, i * 0.785 + r() * 0.5, 14, 3.4);
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = R * Math.sqrt(r()) * 0.88, x = H + Math.cos(a) * d, y = H + Math.sin(a) * d, h = 12 + r() * 22, w = 4 + r() * 4, t = (r() - 0.5) * 12; for (const [col, m, e] of [['#234a66', w + 2, 2], ['#7fb4d2', w, 0]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x - m, y + e); g.lineTo(x + t, y - h - e); g.lineTo(x + m, y + e); g.fill(); } g.fillStyle = '#cfe8f4'; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + t, y - h); g.lineTo(x - w * 0.1, y); g.fill(); }
  return c;
}
// q: how far the ice has spread, 0 to 1. a: how solid it is; it fades as it melts.
export function ice(g, x, y, rad, q, a) { const R = rad * 1.3 * (0.35 + 0.65 * q); g.save(); g.globalAlpha = a * Math.min(1, q * 1.6); g.translate(x, y); g.scale(Math.sin(x * 9 + y) > 0 ? 1 : -1, 1); g.imageSmoothingEnabled = true; g.drawImage(ground(), -R, -R, R * 2, R * 2); g.restore(); }
// Snow driven sideways across the area, in front of everyone. k: how hard it blows.
export function snow(g, x, y, rad, k, now) {
  g.lineCap = 'round'; const T = now / 1000;
  for (let i = 0; i < 9; i++) { const t = (T * 0.42 + i * 0.111) % 1, X = x + (t * 2 - 1) * rad * 1.15, Y = y - 0.5 + Math.sin(i * 2.7) * rad * 0.75, s = 0.7 + i % 3 * 0.3; g.fillStyle = `rgba(232,245,252,${0.13 * k * Math.sin(t * 3.14)})`; g.beginPath(); g.ellipse(X, Y, s * 1.7, s * 0.6, 0.1, 0, 7); g.fill(); }
  for (let i = 0; i < 90; i++) {
    const sp = 0.7 + i % 7 * 0.09, t = (T * sp + i * 0.618) % 1, lane = (i * 0.382) % 1 * 2 - 1, W = Math.sqrt(Math.max(0.05, 1 - lane * lane)) * rad * 1.15, X = x + (t * 2 - 1) * W, Y = y - 0.55 + lane * rad + (t - 0.5) * 1.3 + Math.sin(T * 3 + i) * 0.12, near = i % 4 === 0;
    g.globalAlpha = k * Math.sin(t * 3.14) * (near ? 0.95 : 0.7); if (near) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(X, Y, 0.045 + i % 3 * 0.012, 0, 7); g.fill(); } else { g.strokeStyle = '#e6f5fd'; g.lineWidth = 0.028; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - 0.2 - sp * 0.12, Y - 0.07); g.stroke(); }
  }
  g.globalAlpha = 1;
}
const done = new WeakMap();
// The same picture of a figure, frozen: blue skin, snow on every top edge, icicles hanging underneath.
// Only a few are made per frame, so freezing a crowd never causes a stutter; until its turn, a figure keeps its own picture.
export function iced(s, w) {
  let o = done.get(s); if (o) return o; if (w.chips-- <= 0) return s; const W = s.c.width, H = s.c.height, c = canvas(W, H), g = c.getContext('2d'), px = W / s.w, solid = s.c.getContext('2d').getImageData(0, 0, W, H).data, at = (x, y) => y >= 0 && y < H && solid[(y * W + x) * 4 + 3] > 150;
  g.drawImage(s.c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.6; g.fillStyle = '#3f94cc'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.12; g.drawImage(s.c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.5;
  const f = g.createLinearGradient(0, 0, W * 0.5, H); f.addColorStop(0, '#cfeefb'); f.addColorStop(0.5, 'rgba(150,208,238,.2)'); f.addColorStop(1, 'rgba(24,70,120,.6)'); g.fillStyle = f; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const step = Math.max(2, Math.round(px * 0.035)), thick = Math.max(2, px * 0.05);
  for (let x = 0, n = 0; x < W; x += step, n++) for (let y = 1; y < H; y += 1) if (at(x, y) && !at(x, y - 1)) {
    let d = 0; while (d < px * 0.12 && at(x, y + d)) d++; if (d >= px * 0.08) { g.fillStyle = '#f3fbff'; g.beginPath(); g.ellipse(x, y + thick * 0.25, step * 1.1, thick * (0.55 + (n * 7 % 5) * 0.09), 0, 0, 7); g.fill(); } y += d;
  } else if (at(x, y - 1) && !at(x, y) && n % 3 === 0) { let d = 0; while (d < px * 0.12 && !at(x, y + d) && y + d < H) d++; if (d >= px * 0.1) { const l = px * (0.07 + (n * 5 % 4) * 0.025); for (const [col, m] of [['rgba(40,84,116,.8)', 1.5], ['#cdf0fd', 0]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x - step * 0.7 - m, y - 1); g.lineTo(x, y + l + m); g.lineTo(x + step * 0.7 + m, y - 1); g.fill(); } } }
  o = { ...s, c }; done.set(s, o); return o;
}
