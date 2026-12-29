// All art is drawn in code and cached as sprites, so it stays sharp on any screen.
import { homely } from './homely.js';
import { UNITS, BUILDINGS, SPELLS, rng } from './sim.js';
import { whole, bare, parts, skull, sprite, cache, poly, box, dot, line, rod, shade } from './brush.js';
import { TEAM, portrait, mine } from './figures.js';
export { TEAM };

const seeded = (x, y) => rng(Math.round(x * 371 + y * 911) + 5);
const lit = whole((g, x, y, w = 0.12, h = 0.2) => { // a window: stone sill, glowing panes, a bar down the middle
  box(g, '#2a1712', x - 0.035, y - 0.035, w + 0.07, h + 0.07); dot(g, 'rgba(255,170,80,.22)', x + w / 2, y + h / 2, w * 1.3, h); g.fillStyle = '#ff9f45'; g.fillRect(x, y, w, h); g.fillStyle = '#ffe2a0'; g.fillRect(x + w * 0.2, y + h * 0.35, w * 0.6, h * 0.6);
  line(g, '#2a1712', 0.022, x + w / 2, y, x + w / 2, y + h); line(g, '#2a1712', 0.018, x, y + h * 0.45, x + w, y + h * 0.45); box(g, '#99958e', x - 0.05, y + h + 0.03, w + 0.1, 0.035);
});
// A block of masonry seen slightly from above: top face, then a front built of separate stones.
function stone(g, x, y, w, h, top = 0.3, tone = 0) {
  const T = [['#96928a', '#625f5f', '#4a474b'], ['#7f7973', '#524d4f', '#3c383d']][tone], r = seeded(x, y);
  box(g, T[1], x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let n = 0, j = y; j < y + h; j += 0.19, n++) for (let i = x - (n % 2) * 0.17; i < x + w;) { const l = 0.24 + r() * 0.2, q = r(); g.fillStyle = q < 0.4 ? `rgba(255,248,232,${0.04 + q * 0.3})` : `rgba(16,10,22,${(q - 0.4) * 0.36})`; g.fillRect(i, j, l, 0.19); line(g, 'rgba(255,248,232,.16)', 0.014, i + 0.02, j + 0.022, i + l - 0.02, j + 0.022); line(g, 'rgba(20,14,20,.62)', 0.02, i, j, i + l, j, i + l, j + 0.19); if (r() < 0.1) line(g, 'rgba(20,14,20,.6)', 0.014, i + l * 0.4, j + 0.02, i + l * 0.55, j + 0.09, i + l * 0.45, j + 0.16); i += l; }
  g.fillStyle = 'rgba(16,8,28,.3)'; g.fillRect(x + w * 0.72, y, w * 0.28, h); const v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, 'rgba(255,244,220,.12)'); v.addColorStop(1, 'rgba(12,6,20,.36)'); g.fillStyle = v; g.fillRect(x, y, w, h);
  for (let i = 0; i < w * 9; i++) dot(g, `rgba(${r() < 0.5 ? '92,116,66' : '70,92,58'},.55)`, x + r() * w, y + h - r() * r() * 0.32, 0.02 + r() * 0.045, 0.02 + r() * 0.02); g.restore();
  if (top) { box(g, T[0], x, y - top, w, top); for (let i = 0; i < w * top * 14; i++) line(g, 'rgba(24,16,22,.28)', 0.014, x + r() * w * 0.9, y - r() * top, x + r() * w, y - r() * top); line(g, 'rgba(255,248,232,.4)', 0.02, x + 0.01, y - 0.01, x + w - 0.01, y - 0.01); }
}
const teeth = (g, x, y, w, n, tone = '#a19d95') => { const s = w / (n * 2 - 1); for (let i = 0; i < n; i++) { const a = x + i * 2 * s; box(g, tone, a, y - 0.23, s, 0.12); box(g, '#6b686a', a, y - 0.12, s, 0.15); line(g, 'rgba(255,248,232,.5)', 0.016, a + 0.01, y - 0.215, a + s - 0.01, y - 0.215); } };
const planks = (g, c, x, y, w, h, step = 0.15) => { const r = seeded(x, y); box(g, c, x, y, w, h); for (let i = x, n = 0; i < x + w - 0.02; i += step, n++) { const l = Math.min(step, x + w - i); g.fillStyle = r() < 0.5 ? `rgba(255,235,200,${r() * 0.14})` : `rgba(14,8,14,${r() * 0.22})`; g.fillRect(i, y, l, h); line(g, 'rgba(24,14,12,.75)', 0.018, i, y, i, y + h); line(g, 'rgba(24,14,12,.3)', 0.012, i + l * 0.5, y + r() * h * 0.5, i + l * 0.45, y + h * (0.5 + r() * 0.5)); dot(g, '#c9b79a', i + l / 2, y + 0.05, 0.012); } box(g, shade(c, 0.7), x - 0.02, y + h - 0.07, w + 0.04, 0.07); };
const door = whole((g, x, y, w, h, c = '#5e432e') => { box(g, '#8f8b84', x - 0.06, y - 0.06, w + 0.12, h + 0.06); planks(g, c, x, y, w, h, w / 4); for (const k of [0.2, 0.65]) box(g, '#3a383c', x, y + h * k, w, 0.045); dot(g, '#d9a93f', x + w * 0.78, y + h * 0.5, 0.026); });
const barrel = whole((g, x, y, r = 0.12) => { poly(g, '#8a6743', x - r * 0.8, y, x - r, y - r, x - r * 0.8, y - r * 2, x + r * 0.8, y - r * 2, x + r, y - r, x + r * 0.8, y); for (const k of [0.4, 1.6]) line(g, '#4d4f55', 0.03, x - r * 0.88, y - r * k, x + r * 0.88, y - r * k); dot(g, '#a57f55', x, y - r * 2, r * 0.8, r * 0.28); });
const crate = whole((g, x, y, a = 0.22) => { box(g, '#97714a', x, y - a, a, a); box(g, '#b58a5c', x, y - a * 1.35, a, a * 0.35); line(g, '#5f432a', 0.028, x + 0.02, y - 0.02, x + a - 0.02, y - a + 0.02); g.strokeStyle = '#6f5136'; g.lineWidth = 0.03; g.strokeRect(x + 0.02, y - a + 0.02, a - 0.04, a - 0.04); });
const sack = whole((g, x, y) => { poly(g, '#b8a078', x - 0.12, y, x - 0.13, y - 0.12, x - 0.04, y - 0.2, x + 0.04, y - 0.2, x + 0.13, y - 0.11, x + 0.12, y); line(g, '#6f5136', 0.025, x - 0.05, y - 0.19, x + 0.05, y - 0.19); });
const torch = whole((g, x, y) => { rod(g, '#5a3a24', 0.045, x, y, x, y - 0.24); dot(g, 'rgba(255,150,60,.25)', x, y - 0.32, 0.18); poly(g, '#ff8a2c', x - 0.06, y - 0.24, x - 0.03, y - 0.36, x + 0.01, y - 0.44, x + 0.06, y - 0.32, x + 0.05, y - 0.23); poly(g, '#ffe27a', x - 0.025, y - 0.24, x, y - 0.35, x + 0.03, y - 0.24); });
const grass = (g, s, n) => { const r = seeded(s, n); for (let i = 0; i < n; i++) { const x = 0.06 + r() * (s - 0.12), y = s - 0.02 - r() * 0.05, c = r() < 0.5 ? '#6d7a4c' : '#55643f'; for (const d of [-0.05, 0, 0.05]) line(g, c, 0.018, x, y, x + d, y - 0.08 - r() * 0.07); } };
const flag = whole((g, x, y, c) => { rod(g, '#4a3526', 0.04, x, y, x, y - 0.78); dot(g, '#e6c25a', x, y - 0.8, 0.04); poly(g, c, x + 0.02, y - 0.76, x + 0.2, y - 0.8, x + 0.36, y - 0.7, x + 0.56, y - 0.72, x + 0.42, y - 0.57, x + 0.54, y - 0.4, x + 0.34, y - 0.38, x + 0.18, y - 0.46, x + 0.02, y - 0.4); line(g, 'rgba(255,246,226,.5)', 0.022, x + 0.03, y - 0.7, x + 0.2, y - 0.74, x + 0.36, y - 0.64); line(g, 'rgba(14,6,20,.3)', 0.03, x + 0.2, y - 0.78, x + 0.18, y - 0.47); dot(g, '#efe5cd', x + 0.24, y - 0.59, 0.05); });
const roof = (g, x, y, w, h, a = '#74403a', b = '#55303a') => { // two slopes of overlapping shingles
  const m = x + w / 2, r = seeded(x + w, y), rows = Math.max(4, Math.round(h / 0.17)); poly(g, a, x - 0.14, y, m, y - h, m, y); poly(g, b, m, y - h, x + w + 0.14, y, m, y); g.save(); g.beginPath(); g.moveTo(x - 0.14, y); g.lineTo(m, y - h); g.lineTo(x + w + 0.14, y); g.clip();
  for (let n = 0; n < rows; n++) { const yy = y - h * n / rows, t = h / rows; line(g, 'rgba(18,8,14,.5)', 0.022, x - 0.2, yy, x + w + 0.2, yy); for (let i = x - 0.2 + (n % 2) * 0.07; i < x + w + 0.2; i += 0.14) { line(g, 'rgba(18,8,14,.4)', 0.014, i, yy, i, yy - t); if (r() < 0.35) { g.fillStyle = r() < 0.5 ? 'rgba(255,225,190,.12)' : 'rgba(12,4,14,.2)'; g.fillRect(i, yy - t, 0.14, t); } } line(g, 'rgba(255,230,200,.13)', 0.014, x - 0.2, yy - t + 0.022, x + w + 0.2, yy - t + 0.022); }
  for (let i = 0; i < w * 4; i++) dot(g, 'rgba(96,120,66,.4)', x + r() * w, y - r() * h * 0.5, 0.03 + r() * 0.04, 0.02); g.restore(); rod(g, '#a5825a', 0.045, x - 0.14, y, m, y - h, x + w + 0.14, y);
};

// The sign of the barracks: two swords crossed behind a shield.
const crossed = whole((g, x, y, c) => {
  for (const s of [-1, 1]) { g.save(); g.translate(x, y); g.scale(s, 1); g.rotate(0.75); poly(g, '#d4d8dd', -0.045, 0.2, -0.045, -0.4, 0, -0.52, 0.045, -0.4, 0.045, 0.2); line(g, '#8d929b', 0.016, 0, 0.18, 0, -0.42); box(g, '#d9a93f', -0.13, 0.2, 0.26, 0.055); rod(g, '#5a3a24', 0.05, 0, 0.27, 0, 0.38); dot(g, '#d9a93f', 0, 0.42, 0.04); g.restore(); }
  poly(g, c, x - 0.17, y - 0.17, x, y - 0.21, x + 0.17, y - 0.17, x + 0.14, y + 0.08, x, y + 0.23, x - 0.14, y + 0.08); line(g, '#efe5cd', 0.03, x, y - 0.17, x, y + 0.17); line(g, '#efe5cd', 0.03, x - 0.13, y - 0.04, x + 0.13, y - 0.04);
});
const wheel = whole((g, x, y, r) => { dot(g, '#2b1d16', x, y, r); dot(g, '#8a6846', x, y, r * 0.84); dot(g, '#2b1d16', x, y, r * 0.62); for (let a = 0; a < 3; a++) line(g, '#8a6846', r * 0.18, x + Math.cos(a * 1.05) * r * 0.7, y + Math.sin(a * 1.05) * r * 0.7, x - Math.cos(a * 1.05) * r * 0.7, y - Math.sin(a * 1.05) * r * 0.7); dot(g, '#c9a24a', x, y, r * 0.24); });
export const FORGE = g => { g.translate(2.52, 2.84); g.scale(0.58, 0.58); g.translate(-2.5, -2.84); }; // the forge is drawn large and set down at a little over half that
const B = {
  keep(g, c) {
    stone(g, 0.3, 1.5, 3.4, 2.2, 0.9); teeth(g, 0.3, 0.62, 3.4, 8);
    stone(g, 1.05, 0.1, 1.9, 1.9, 0.4); teeth(g, 1.05, -0.28, 1.9, 5);
    for (const x of [0, 3.1]) { stone(g, x, 1, 0.9, 2.8, 0.35); teeth(g, x, 0.67, 0.9, 3); lit(g, x + 0.38, 1.7); }
    poly(g, '#17100f', 1.55, 3.7, 1.55, 2.8, 2, 2.4, 2.45, 2.8, 2.45, 3.7);
    g.globalAlpha = 0.7; for (let i = 0; i < 4; i++) line(g, '#6e5a48', 0.05, 1.66 + i * 0.23, 2.75, 1.66 + i * 0.23, 3.7); g.globalAlpha = 1;
    lit(g, 1.35, 0.9, 0.18, 0.34); lit(g, 1.9, 0.75, 0.2, 0.42); lit(g, 2.46, 0.9, 0.18, 0.34);
    flag(g, 2, -0.4, c); flag(g, 0.45, 0.5, c); flag(g, 3.55, 0.5, c);
  },
  hovel(g, c) { stone(g, 0.25, 1.05, 1.5, 0.8, 0.1, 1); roof(g, 0.25, 1.1, 1.5, 1.05); door(g, 0.85, 1.38, 0.32, 0.47); lit(g, 0.42, 1.35, 0.2, 0.2); lit(g, 1.38, 1.35, 0.2, 0.2); box(g, '#4b494c', 1.35, 0.2, 0.22, 0.5); box(g, c, 0.8, 1.2, 0.42, 0.1); },
  store(g, c) {
    planks(g, '#6b4f39', 0.15, 0.95, 1.7, 0.9);
    roof(g, 0.15, 1, 1.7, 0.75, '#625f56', '#474549'); box(g, '#18100e', 0.7, 1.2, 0.6, 0.65); lit(g, 0.92, 1.3, 0.16, 0.18);
    for (let i = 0; i < 3; i++) dot(g, ['#8a6743', '#6f5136', '#8a6743'][i], 0.22 + i * 0.17, 1.8 - (i === 1 ? 0.14 : 0), 0.1); dot(g, '#e0b04a', 1.6, 1.78, 0.14, 0.1); box(g, c, 0.7, 1.08, 0.6, 0.09);
  },
  barracks(g, c) {
    stone(g, 0.2, 1.5, 2.6, 1.3, 0.2, 1); roof(g, 0.2, 1.5, 2.6, 1.25); stone(g, 0.05, 1.05, 0.7, 1.8, 0.25); teeth(g, 0.05, 0.82, 0.7, 3);
    door(g, 1.25, 2.08, 0.55, 0.72); lit(g, 2.1, 1.95, 0.2, 0.26); lit(g, 0.33, 1.5, 0.14, 0.3); flag(g, 0.4, 0.65, c);
    crossed(g, 1.52, 1.12, c);
  },
  sanctum(g, c) {
    stone(g, 0.45, 1.4, 2.1, 1.4, 0.2, 1); roof(g, 0.44, 1.45, 2.12, 1.95, '#4c3d66', '#352a49');
    for (const x of [0.2, 2.35]) { stone(g, x, 1.2, 0.45, 1.6, 0.1); roof(g, x + 0.06, 1.12, 0.33, 0.92, '#4c3d66', '#352a49'); }
    whole(g => { dot(g, '#170f1d', 1.5, 1.9, 0.4); dot(g, '#b45cff', 1.5, 1.9, 0.32); dot(g, '#f0d6ff', 1.5, 1.9, 0.15); line(g, '#170f1d', 0.05, 1.5, 1.5, 1.5, 2.3); line(g, '#170f1d', 0.05, 1.1, 1.9, 1.9, 1.9); })(g);
    whole(g => { box(g, '#120c14', 1.3, 2.42, 0.4, 0.4); })(g); box(g, c, 0.95, 1.42, 1.1, 0.08);
  },
  academy(g, c) {
    stone(g, 0.2, 1.05, 1.6, 0.8, 0.2); for (const x of [0.28, 0.62, 1.22, 1.56]) whole(g => { box(g, '#a7a198', x, 0.98, 0.14, 0.87); box(g, '#6d6964', x + 0.09, 0.98, 0.05, 0.87); })(g);
    poly(g, '#8a8781', 0.08, 0.98, 1, 0.42, 1, 0.98); poly(g, '#65625f', 1, 0.42, 1.92, 0.98, 1, 0.98); whole(g => { dot(g, '#2f6b66', 1, 0.42, 0.42, 0.36); box(g, '#8a8781', 0.55, 0.42, 0.9, 0.14); dot(g, '#e9b23f', 1, 0.03, 0.07); })(g);
    door(g, 0.84, 1.28, 0.32, 0.57, '#4a3a2e'); lit(g, 0.92, 1.4, 0.16, 0.24); whole(g => { poly(g, '#efe5cd', 0.74, 0.7, 0.99, 0.76, 0.99, 0.94, 0.74, 0.88); poly(g, '#d3c7aa', 1.26, 0.7, 1.01, 0.76, 1.01, 0.94, 1.26, 0.88); })(g); box(g, c, 0.2, 1.02, 1.6, 0.07);
  },
  tower(g, c) { stone(g, 0.18, -0.35, 0.64, 1.3, 0.1); stone(g, 0.06, -0.7, 0.88, 0.4, 0.22); teeth(g, 0.06, -0.88, 0.88, 4); lit(g, 0.43, -0.12, 0.14, 0.28); flag(g, 0.78, -0.62, c); },
  spire(g, c) { stone(g, 0.2, -0.3, 0.6, 1.25, 0.1, 1); stone(g, 0.06, -0.62, 0.88, 0.36, 0.22, 1); for (const x of [0.1, 0.9]) rod(g, '#5b6a86', 0.07, x, -0.7, x, -1.4); poly(g, '#33507a', -0.04, -1.36, 0.5, -1.76, 0.5, -1.36); poly(g, '#23385a', 0.5, -1.76, 1.04, -1.36, 0.5, -1.36); line(g, '#8fa3c8', 0.03, -0.02, -1.36, 1.02, -1.36); whole(g => { dot(g, '#1a2233', 0.5, 0.1, 0.17); dot(g, '#8fe0ff', 0.5, 0.1, 0.13); dot(g, '#fff', 0.5, 0.1, 0.05); })(g); whole(g => { dot(g, '#8fe0ff', 0.5, -1.78, 0.085); })(g); box(g, c, 0.2, 0.45, 0.6, 0.1); },
  workshop(g, c) { // a timber shed built onto a great stone forge. Its fire, smoke and sparks are drawn live.
    planks(g, '#70543b', 0.05, 1.35, 2.35, 1.45, 0.18); roof(g, 0.05, 1.4, 2.35, 1, '#6d6258', '#4b4342'); box(g, '#17100e', 0.63, 1.8, 0.9, 1); box(g, c, 0.61, 1.67, 0.94, 0.1); wheel(g, 0.24, 2.58, 0.25); flag(g, 1.22, 0.45, c); g.save(); FORGE(g);
    // the chimney
    poly(g, '#17131a', 2.02, 0.75, 2.18, -1.42, 2.82, -1.42, 2.98, 0.75); stone(g, 2.14, -0.55, 0.72, 1.4, 0.1); stone(g, 2.2, -1.32, 0.6, 0.85, 0.08); stone(g, 2.1, -1.58, 0.8, 0.26, 0.1); box(g, '#0e0a0c', 2.22, -1.62, 0.56, 0.08); for (const y of [-0.98, -0.3, 0.32]) { box(g, '#2b2a31', 2.12, y, 0.76, 0.1); box(g, '#6b6a76', 2.12, y, 0.76, 0.03); for (const x of [2.2, 2.5, 2.8]) dot(g, '#a3a2ad', x, y + 0.055, 0.022); }
    // its belly, wider than the shed door is tall
    poly(g, '#17131a', 1.78, 2.86, 1.8, 1.4, 2.06, 0.68, 2.94, 0.68, 3.2, 1.4, 3.22, 2.86); stone(g, 1.84, 1.35, 1.32, 1.47, 0.25); stone(g, 2, 0.74, 1, 0.68, 0.16);
    for (const y of [1.3, 2.62]) { box(g, '#2b2a31', 1.8, y, 1.4, 0.13); box(g, '#6b6a76', 1.8, y, 1.4, 0.035); for (let i = 0; i < 6; i++) dot(g, '#a3a2ad', 1.9 + i * 0.24, y + 0.075, 0.026); }
    // the mouth, under an arch of blocks
    whole(g => {
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 + i / 8), x = 2.5 + Math.cos(a) * 0.5, y = 2.05 + Math.sin(a) * 0.46; dot(g, '#17131a', x, y, 0.13); dot(g, i % 2 ? '#8d8991' : '#77737d', x, y, 0.105); } for (const x of [2, 2.89]) for (let i = 0; i < 3; i++) box(g, i % 2 ? '#8d8991' : '#77737d', x, 2.06 + i * 0.19, 0.12, 0.17);
    poly(g, '#1a0c08', 2.11, 2.6, 2.11, 2.05, 2.24, 1.76, 2.5, 1.65, 2.76, 1.76, 2.89, 2.05, 2.89, 2.6); poly(g, '#ff7a22', 2.17, 2.6, 2.17, 2.15, 2.32, 1.92, 2.5, 1.8, 2.68, 1.92, 2.83, 2.15, 2.83, 2.6); poly(g, '#ffd66a', 2.28, 2.6, 2.3, 2.3, 2.5, 2.06, 2.7, 2.3, 2.72, 2.6);
    })(g);
    line(g, '#2b2a31', 0.15, 1.86, 0.98, 1.6, 1.0, 1.55, 1.42); line(g, '#8a5a3c', 0.09, 1.86, 0.98, 1.6, 1.0, 1.55, 1.42); // the bellows pipe from the shed
    g.restore(); g.translate(0.36, 0.06); whole(g => { box(g, '#2b2a31', 1.5, 2.72, 0.3, 0.07); box(g, '#3a383f', 1.6, 2.6, 0.12, 0.2); poly(g, '#7d7c88', 1.42, 2.48, 1.88, 2.48, 1.84, 2.6, 1.56, 2.62); })(g); g.translate(-0.36, -0.06); // the anvil
  },
  tent(g, c) { poly(g, '#e4dcc8', 0.05, 1.85, 0.75, 0.3, 1, 0.2, 1, 1.85); poly(g, '#bdb39c', 1, 0.2, 1.25, 0.3, 1.95, 1.85, 1, 1.85); whole(g => { poly(g, '#2a1f1b', 0.72, 1.85, 1, 0.95, 1.28, 1.85); })(g); whole(g => { box(g, '#c23b36', 0.42, 1.22, 0.3, 0.1); box(g, '#c23b36', 0.52, 1.12, 0.1, 0.3); })(g); lit(g, 0.95, 1.5, 0.1, 0.18); flag(g, 1, 0.25, c); },
  altar(g, c) { stone(g, 0.15, 1.3, 1.7, 0.55, 0.35, 1); stone(g, 0.5, 0.95, 1, 0.45, 0.25); for (const x of [0.12, 1.62]) { stone(g, x, 0.3, 0.28, 1.35, 0.1); whole(g => { dot(g, '#7fe6ff', x + 0.14, 0.08, 0.1, 0.14); })(g); } whole(g => { poly(g, '#3f9fd0', 0.78, 0.35, 1, -0.2, 1, 0.75); poly(g, '#7fe6ff', 1, -0.2, 1.22, 0.35, 1, 0.75); })(g); box(g, c, 0.5, 1.02, 1, 0.09); },
  wall(g) { stone(g, 0, 0.3, 1, 0.7, 0.42); teeth(g, 0, -0.08, 1, 3); },
  hut(g, c) {
    planks(g, '#8a6a48', 0.25, 0.95, 1.5, 0.95);
    roof(g, 0.19, 1.05, 1.62, 0.8, '#b8904e', '#94713a'); door(g, 0.45, 1.38, 0.34, 0.52); lit(g, 1.02, 1.3, 0.22, 0.22);
    whole(g => { line(g, '#8a6b48', 0.07, 0.82, 0.92, 1.2, 0.5); box(g, '#c3c7cc', 1.02, 0.4, 0.34, 0.15); })(g); // the hammer over the door
    for (let i = 0; i < 3; i++) box(g, i % 2 ? '#c9a066' : '#b58a52', 1.4, 1.78 - i * 0.1, 0.5, 0.09); flag(g, 0.35, 0.8, c);
  },
  auto(g, c) { // a wooden derrick with a turning wheel
    poly(g, '#6b4a2e', 0.02, 1, 0.14, 1, 0.52, -0.55, 0.44, -0.55); poly(g, '#8a6440', 0.86, 1, 0.98, 1, 0.56, -0.55, 0.48, -0.55); line(g, '#7a5636', 0.06, 0.16, 0.6, 0.84, 0.6); line(g, '#7a5636', 0.05, 0.27, 0.15, 0.73, 0.15); line(g, '#5a3f28', 0.04, 0.14, 0.95, 0.74, 0.18);
    dot(g, '#4d4f55', 0.5, -0.45, 0.25); dot(g, '#a9adb3', 0.5, -0.45, 0.2); dot(g, '#4d4f55', 0.5, -0.45, 0.14); for (let i = 0; i < 4; i++) { const a = i * 0.785 + 0.3; line(g, '#a9adb3', 0.04, 0.5 - Math.cos(a) * 0.2, -0.45 - Math.sin(a) * 0.2, 0.5 + Math.cos(a) * 0.2, -0.45 + Math.sin(a) * 0.2); }
    line(g, '#d9d0b8', 0.03, 0.5, -0.4, 0.5, 0.6); box(g, '#7d8188', 0.38, 0.55, 0.24, 0.24); box(g, '#5a5f68', 0.5, 0.55, 0.12, 0.24); poly(g, c, 0.5, -0.95, 0.9, -0.84, 0.5, -0.72); line(g, '#5a3f28', 0.04, 0.5, -0.95, 0.5, -0.62);
  },
  scarecrow(g, c) { // the soul lantern: an iron crook over a heap of skulls, with a cage hanging from it. The spirit inside is drawn live.
    dot(g, '#1d1a20', 0.5, 0.9, 0.52, 0.17); dot(g, '#3a3540', 0.5, 0.86, 0.44, 0.14);
    const crook = (col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0.16, 0.88); g.lineTo(0.2, 0.2); g.lineTo(0.13, -0.5); g.quadraticCurveTo(0.08, -1.32, 0.44, -1.34); g.quadraticCurveTo(0.68, -1.33, 0.64, -1.12); g.stroke(); };
    crook('#151217', 0.15); crook('#4b4a55', 0.1); crook('#7d7c8a', 0.03); for (const [x, y, a] of [[0.19, 0.35, -1], [0.14, -0.35, -1], [0.12, -0.85, -1], [0.3, -1.3, 0]]) poly(g, '#33313b', x, y - 0.07, a ? x - 0.17 : x - 0.05, a ? y - 0.13 : y - 0.2, a ? x : x + 0.07, y + 0.05);
    const skull = (x, y, r) => whole(g => { dot(g, '#17131a', x, y, r * 1.18, r * 1.1); dot(g, '#cfc6ac', x, y, r, r * 0.92); box(g, '#cfc6ac', x - r * 0.55, y + r * 0.5, r * 1.1, r * 0.5); dot(g, '#efe8d2', x - r * 0.25, y - r * 0.35, r * 0.4); dot(g, '#1b1419', x - r * 0.38, y + r * 0.12, r * 0.27); dot(g, '#1b1419', x + r * 0.38, y + r * 0.12, r * 0.27); for (let i = -1; i < 2; i++) line(g, '#1b1419', r * 0.1, x + i * r * 0.3, y + r * 0.65, x + i * r * 0.3, y + r * 0.98); })(g);
    skull(0.42, 0.62, 0.14); skull(0.72, 0.64, 0.13); skull(0.3, 0.8, 0.13); skull(0.58, 0.8, 0.15); skull(0.85, 0.82, 0.12);
    for (const [x, y, h] of [[0.06, 0.9, 0.16], [0.98, 0.9, 0.12]]) whole(g => { box(g, '#17131a', x - 0.055, y - h - 0.02, 0.11, h + 0.04); box(g, '#ded2b4', x - 0.035, y - h, 0.07, h); poly(g, '#cfe0ff', x - 0.035, y - h, x, y - h - 0.13, x + 0.035, y - h); })(g);
    whole(g => { poly(g, c, 0.15, -0.12, 0.31, -0.06, 0.27, 0.36, 0.2, 0.24, 0.12, 0.38, 0.1, 0); line(g, '#1d1a20', 0.05, 0.08, -0.1, 0.32, -0.06); })(g);
    whole(g => {
    line(g, '#8b8a98', 0.035, 0.64, -1.12, 0.64, -0.92); poly(g, '#151217', 0.64, -1.0, 0.98, -0.74, 0.3, -0.74); poly(g, '#4b4a55', 0.64, -0.95, 0.9, -0.76, 0.38, -0.76); // the cage's roof and floor
    box(g, 'rgba(24,28,48,.55)', 0.37, -0.74, 0.54, 0.62); dot(g, '#8fb0f5', 0.64, -0.46, 0.17, 0.22); dot(g, '#e4edff', 0.64, -0.47, 0.12, 0.17); for (let i = 0; i < 4; i++) line(g, '#33313b', 0.035, 0.39 + i * 0.167, -0.74, 0.39 + i * 0.167, -0.15); box(g, '#151217', 0.31, -0.15, 0.66, 0.13); box(g, '#5d5c69', 0.34, -0.13, 0.6, 0.07); poly(g, '#33313b', 0.56, -0.02, 0.64, 0.14, 0.72, -0.02);
    })(g);
  },
  gate(g, c) { stone(g, 0, -0.05, 1, 1.05, 0.32); teeth(g, 0, -0.35, 1, 3); whole(g => { poly(g, '#1a1110', 0.2, 1, 0.2, 0.45, 0.5, 0.2, 0.8, 0.45, 0.8, 1); for (let i = 0; i < 3; i++) line(g, '#7d6a56', 0.04, 0.32 + i * 0.18, 0.4, 0.32 + i * 0.18, 1); })(g); box(g, c, 0.2, 0.03, 0.6, 0.1); },
};

// Small things that stand around each building and make it look lived in.
const PROPS = {
  keep(g) { torch(g, 1.36, 3.5); torch(g, 2.64, 3.5); barrel(g, 0.98, 3.86); barrel(g, 1.2, 3.92, 0.1); crate(g, 2.86, 3.92); for (const x of [1.18, 2.62]) { poly(g, '#8c2f33', x, 2.0, x + 0.24, 2.0, x + 0.24, 2.62, x + 0.12, 2.5, x, 2.62); dot(g, '#e6c25a', x + 0.12, 2.22, 0.06); } },
  hovel(g) { barrel(g, 0.36, 1.9, 0.1); sack(g, 1.62, 1.92); for (let i = 0; i < 3; i++) dot(g, '#a07a50', 1.3 + i * 0.1, 1.9 - (i === 1 ? 0.08 : 0), 0.055); },
  store(g) { crate(g, 1.36, 1.95); crate(g, 1.42, 1.72, 0.17); sack(g, 0.6, 1.95); },
  barracks(g) { rod(g, '#6f5136', 0.05, 2.0, 2.86, 2.72, 2.86); rod(g, '#6f5136', 0.05, 2.0, 2.52, 2.72, 2.52); for (let i = 0; i < 4; i++) { rod(g, '#8a6b48', 0.028, 2.1 + i * 0.17, 2.92, 2.1 + i * 0.17, 2.3); poly(g, '#d4d8dd', 2.06 + i * 0.17, 2.32, 2.1 + i * 0.17, 2.16, 2.14 + i * 0.17, 2.32); } dot(g, '#a9423a', 1.02, 2.62, 0.15); dot(g, '#efe5cd', 1.02, 2.62, 0.1); dot(g, '#a9423a', 1.02, 2.62, 0.05); },
  sanctum(g) { for (const x of [0.9, 2.1]) { rod(g, '#4a4152', 0.05, x, 2.86, x, 2.5); dot(g, 'rgba(190,110,255,.3)', x, 2.42, 0.17); poly(g, '#d58bff', x - 0.06, 2.5, x, 2.28, x + 0.06, 2.5); } for (let i = 0; i < 4; i++) box(g, ['#7a3a4a', '#3a5a7a', '#6a6a3a', '#5a3a7a'][i], 0.62, 2.84 - i * 0.06, 0.24, 0.055); },
  academy(g) { for (let i = 0; i < 3; i++) box(g, ['#8c2f33', '#2f6b66', '#b58a3c'][i], 1.36, 1.86 - i * 0.055, 0.24, 0.05); rod(g, '#c9b79a', 0.03, 0.32, 1.92, 0.62, 1.86); torch(g, 0.72, 1.86); },
  tent(g) { crate(g, 0.02, 1.96, 0.2); for (let i = 0; i < 2; i++) { poly(g, '#8fe59a', 1.62 + i * 0.13, 1.92, 1.72 + i * 0.13, 1.92, 1.71 + i * 0.13, 1.8, 1.63 + i * 0.13, 1.8); box(g, '#c9a066', 1.645 + i * 0.13, 1.75, 0.045, 0.05); } for (const [a, b] of [[0.75, 0.05], [1.25, 1.95]]) line(g, 'rgba(60,44,36,.6)', 0.02, a, 0.32, b, 1.88); for (let i = 0; i < 5; i++) line(g, 'rgba(60,44,36,.3)', 0.018, 0.86 + i * 0.07, 0.4, 0.3 + i * 0.32, 1.82); },
  altar(g) { for (let i = 0; i < 5; i++) line(g, '#7fe6ff', 0.03, 0.56 + i * 0.2, 1.24, 0.64 + i * 0.2, 1.32, 0.58 + i * 0.2, 1.36); for (const x of [0.4, 1.6]) { box(g, '#e8e2cc', x - 0.03, 1.78, 0.06, 0.14); poly(g, '#ffd27a', x - 0.025, 1.78, x, 1.68, x + 0.025, 1.78); } },
};
// What the base-wide upgrades add to walls, gates, towers and the keep: iron bands, then spikes, then steel plates edged with gold.
const band = (g, x, y, w) => { box(g, '#24222a', x, y, w, 0.12); box(g, '#5b5a66', x, y, w, 0.04); for (let i = 0; i < Math.max(2, Math.round(w / 0.22)); i++) dot(g, '#b4b3bf', x + 0.09 + i * (w - 0.18) / Math.max(1, Math.round(w / 0.22) - 1), y + 0.075, 0.024); };
const spikes = (g, x, y, w, n) => { for (let i = 0; i < n; i++) { const a = x + (i + 0.5) * w / n; poly(g, '#24222a', a - 0.075, y + 0.04, a, y - 0.27, a + 0.075, y + 0.04); poly(g, '#b9bdc8', a - 0.045, y + 0.02, a, y - 0.21, a + 0.045, y + 0.02); } };
const plate = (g, x, y, w, h) => { box(g, '#24222a', x, y, w, h); box(g, '#6f7a8d', x + 0.025, y + 0.025, w - 0.05, h - 0.05); poly(g, '#93a0b5', x + 0.025, y + 0.025, x + w * 0.55, y + 0.025, x + w * 0.3, y + h - 0.025, x + 0.025, y + h - 0.025); for (const [a, b] of [[0.06, 0.06], [w - 0.06, 0.06], [0.06, h - 0.06], [w - 0.06, h - 0.06]]) dot(g, '#d9dde6', x + a, y + b, 0.02); };
const FORT = { // [bands, spikes, plates and gold], each a list of places
  wall: [[[0, 0.36, 1], [0, 0.84, 1]], [[0, -0.2, 1, 3]], [[0.03, 0.5, 0.3, 0.32], [0.35, 0.5, 0.3, 0.32], [0.67, 0.5, 0.3, 0.32]], [0, 0.29, 1]],
  gate: [[[0, 0.34, 0.2], [0.8, 0.34, 0.2], [0, 0.84, 0.2], [0.8, 0.84, 0.2]], [[0, -0.55, 1, 3]], [[0.01, 0.48, 0.17, 0.34], [0.82, 0.48, 0.17, 0.34]], [0, -0.07, 1]],
  tower: [[[0.16, -0.28, 0.68], [0.16, 0.74, 0.68]], [], [[0.2, 0.2, 0.17, 0.44], [0.63, 0.2, 0.17, 0.44]], [0.05, -0.4, 0.9]],
  spire: [[[0.18, -0.22, 0.64], [0.18, 0.72, 0.64]], [], [[0.22, 0.58, 0.24, 0.16], [0.54, 0.58, 0.24, 0.16]], [0.05, -0.34, 0.9]],
  keep: [[[0, 1.42, 0.9], [3.1, 1.42, 0.9], [0, 3.3, 0.9], [3.1, 3.3, 0.9]], [[0, 0.5, 0.9, 3], [3.1, 0.5, 0.9, 3]], [[0.16, 2.6, 0.58, 0.5], [3.26, 2.6, 0.58, 0.5]], [0.95, 1.55, 2.1]],
};
const fortify = whole((g, k, lv) => { const F = FORT[k]; if (!F) return; if (lv > 2) for (const p of F[2]) plate(g, ...p); for (const b of F[0]) band(g, ...b); if (lv > 1) for (const p of F[1]) spikes(g, ...p); if (lv > 2) { const [x, y, w] = F[3]; box(g, '#24222a', x, y - 0.02, w, 0.1); box(g, '#e6c25a', x, y, w, 0.055); box(g, '#fff0b0', x, y, w, 0.018); } });
const shell = (g, k, c) => B[k](g, c), trim = (g, k, c, lv) => { PROPS[k]?.(g); if (lv) fortify(g, k, lv); homely(g, k, c); };
export function buildingSprite(k, team, lv = 0) { const s = BUILDINGS[k].size; return sprite('b' + k + team + (lv ? '+' + lv : ''), s + 0.8, s + 2.2, 0.4, 1.9, g => { const c = TEAM[team] || '#a93434'; B[k](g, c); PROPS[k]?.(g); if (lv) fortify(g, k, lv); if (s > 1) grass(g, s, s * 4); homely(g, k, c); }, 0.8); }
// The same building taken apart for the builders: the plain walls and roof, and every object that belongs on them.
export function kitOf(k, team, lv = 0) {
  const s = BUILDINGS[k].size, c = TEAM[team] || '#a93434', at = [s + 0.8, s + 2.2, 0.4, 1.9];
  return { walls: sprite('w' + k + team, ...at, g => { bare(() => shell(g, k, c)); if (s > 1) grass(g, s, s * 4); }, 0.8), bits: parts(...at, g => shell(g, k, c), g => trim(g, k, c, lv)) };
}
export function treeSprite(v) { // three pines, a dead tree, a broad oak
  return sprite('tree' + v, 2.4, 2.9, 1.2, 2.4, g => {
    dot(g, 'rgba(0,0,0,.35)', 0.1, 0.05, 0.55, 0.18); const r = rng(v * 31 + 7);
    for (const a of [-0.2, 0, 0.18]) line(g, '#2c211b', 0.06, 0, -0.06, a, 0.06);
    if (v < 3) {
      rod(g, '#4a3628', 0.15, 0, 0.03, 0, -0.5); const c = [['#36563f', '#24392b'], ['#436046', '#2c4030'], ['#304c4a', '#203435']][v];
      for (let i = 0; i < 6; i++) { const w = 0.68 - i * 0.098, y = -0.2 - i * 0.29, h = 0.58, L = [-w, y], R = [w, y], n = 5; for (let k = 1; k < n; k++) { const q = k / n; L.push(-w * (1 - q), y + (k % 2 ? 0.1 : 0) - 0.01); R.push(w * (1 - q), y + (k % 2 ? 0.1 : 0) - 0.01); }
        poly(g, c[0], ...L, 0, y + 0.07, 0, y - h); poly(g, c[1], ...R, 0, y + 0.07, 0, y - h); for (let k = 0; k < 9; k++) { const q = r() * 2 - 1, d = r(); line(g, q < 0 ? 'rgba(150,190,130,.4)' : 'rgba(6,16,12,.45)', 0.016, q * w * d, y - h * (1 - d) * 0.95, q * w * d + q * 0.07, y - h * (1 - d) * 0.95 + 0.08); } }
    } else if (v === 3) {
      rod(g, '#54453e', 0.17, 0, 0.03, 0.03, -0.45, 0.04, -0.85); for (const p of [[0.02, -0.5, -0.22, -0.8, -0.42, -1.05, -0.64, -1.08], [0.04, -0.7, 0.25, -1.0, 0.4, -1.2, 0.7, -1.2], [0.04, -0.8, -0.03, -1.2, -0.08, -1.45, 0.08, -1.84], [-0.24, -0.82, -0.26, -1.35, -0.38, -1.5], [0.28, -1.02, 0.3, -1.5, 0.42, -1.64], [-0.05, -1.35, -0.2, -1.6]]) rod(g, '#54453e', 0.06, ...p);
      for (let i = 0; i < 8; i++) line(g, 'rgba(20,12,10,.5)', 0.014, -0.05 + r() * 0.12, -r() * 0.7, -0.04 + r() * 0.12, -r() * 0.8); dot(g, '#17100e', 0.03, -0.52, 0.045, 0.06);
    } else {
      rod(g, '#54402f', 0.2, 0, 0.03, 0.02, -0.7); rod(g, '#54402f', 0.09, 0.02, -0.55, -0.3, -0.95); rod(g, '#54402f', 0.09, 0.02, -0.6, 0.32, -1.0);
      for (const [x, y, q, c] of [[-0.42, -0.95, 0.34, '#39492f'], [0.42, -0.98, 0.34, '#33422d'], [0, -0.92, 0.36, '#2f3d2a'], [-0.24, -1.3, 0.36, '#4a5a38'], [0.24, -1.34, 0.35, '#3f4f33'], [0, -1.6, 0.32, '#556640']]) { dot(g, c, x, y, q, q * 0.85); for (let k = 0; k < 16; k++) { const a = r() * 6.3, d = Math.sqrt(r()) * q; dot(g, r() < 0.55 ? 'rgba(170,185,110,.42)' : 'rgba(10,18,10,.4)', x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 0.035, 0.024); } }
    }
  }, 0.5);
}
export function goldSprite(v) {
  return sprite('gold' + v, 1.6, 1.7, 0.8, 1.2, g => {
    dot(g, 'rgba(0,0,0,.4)', 0.05, 0.2, 0.66, 0.22); poly(g, '#665d58', -0.6, 0.24, -0.54, -0.18, -0.36, -0.46, -0.04, -0.66, 0.14, -0.5, 0.12, 0.24); poly(g, '#4a4343', 0.12, 0.24, 0.14, -0.5, 0.4, -0.44, 0.58, -0.1, 0.62, 0.22); poly(g, '#7c716a', -0.36, -0.46, -0.04, -0.66, 0.14, -0.5, -0.14, -0.3); poly(g, '#5a5150', -0.72, 0.26, -0.66, 0.06, -0.46, 0.02, -0.36, 0.26); poly(g, '#574e4d', 0.36, 0.27, 0.42, 0.08, 0.6, 0.04, 0.72, 0.27);
    line(g, 'rgba(20,12,16,.55)', 0.02, -0.4, -0.3, -0.26, -0.06, -0.34, 0.14); line(g, 'rgba(20,12,16,.55)', 0.02, 0.2, -0.36, 0.34, -0.1, 0.28, 0.16); line(g, '#f0bb45', 0.03, -0.5, -0.04, -0.38, -0.1, -0.3, -0.24); line(g, '#f0bb45', 0.026, 0.3, 0.12, 0.42, 0, 0.46, -0.14);
    for (const [x, y, q] of [[-0.24, -0.1, 0.13], [0.1, -0.28, 0.12], [0.27, 0.02, 0.14], [-0.04, 0.08, 0.1], [-0.14, -0.42, 0.07], [0.5, 0.14, 0.07], [-0.52, 0.14, 0.06]]) { poly(g, '#e9ad35', x - q, y + q * 0.2, x - q * 0.5, y - q * 0.8, x + q * 0.5, y - q * 0.9, x + q, y, x + q * 0.4, y + q * 0.9, x - q * 0.5, y + q * 0.9); poly(g, '#ffe48a', x - q * 0.5, y - q * 0.8, x + q * 0.5, y - q * 0.9, x + q * 0.1, y - q * 0.1, x - q * 0.6, y); dot(g, '#ffffff', x - q * 0.2, y - q * 0.5, 0.016); }
  }, 0.6);
}
export function elixirSprite() {
  return sprite('elixir', 1.8, 1.9, 0.9, 1.4, g => {
    dot(g, 'rgba(0,0,0,.4)', 0.04, 0.2, 0.7, 0.27); for (let i = 0; i < 13; i++) { const a = i * 0.483; dot(g, i % 2 ? '#6d656b' : '#857c82', Math.cos(a) * 0.56, 0.1 + Math.sin(a) * 0.22, 0.125, 0.09); } dot(g, '#7d1f78', 0, 0.09, 0.47, 0.18); dot(g, '#e65fd2', 0, 0.1, 0.41, 0.145); for (const [x, y, w] of [[-0.14, 0.06, 0.14], [0.16, 0.13, 0.1], [0.02, 0.18, 0.07]]) dot(g, 'rgba(255,220,250,.75)', x, y, w, 0.022);
    for (const [x, y, h, w] of [[-0.33, 0.02, 0.66, 0.13], [0.34, 0.05, 0.54, 0.12], [-0.12, -0.04, 0.5, 0.09], [0.08, -0.02, 0.98, 0.16], [0.24, 0, 0.36, 0.07]]) { poly(g, '#f59be8', x - w, y - h * 0.6, x - w * 0.2, y - h, x, y - h * 0.55, x - w * 0.1, y + 0.04, x - w * 0.7, y); poly(g, '#a83a9c', x - w * 0.2, y - h, x + w, y - h * 0.62, x + w * 0.65, y, x - w * 0.1, y + 0.04, x, y - h * 0.55); line(g, 'rgba(255,240,255,.85)', 0.016, x - w * 0.8, y - h * 0.58, x - w * 0.25, y - h * 0.93); }
  }, 0.3);
}
export function rockSprite(v) {
  return sprite('rock' + v, 1.8, 1.9, 0.9, 1.4, g => {
    if (v === 0) { dot(g, 'rgba(0,0,0,.4)', 0.05, 0.25, 0.42, 0.14); poly(g, '#5a5653', -0.36, 0.3, -0.36, 0.18, 0.36, 0.18, 0.36, 0.3); poly(g, '#85807b', -0.27, 0.2, -0.27, -0.42, -0.16, -0.6, 0, -0.66, 0.16, -0.6, 0.27, -0.42, 0.27, 0.2); poly(g, '#625e5c', 0.1, 0.2, 0.1, -0.62, 0.16, -0.6, 0.27, -0.42, 0.27, 0.2); line(g, '#3a383a', 0.05, -0.02, -0.42, -0.02, -0.06); line(g, '#3a383a', 0.05, -0.14, -0.29, 0.1, -0.29); line(g, 'rgba(30,24,28,.6)', 0.016, 0.14, -0.5, 0.06, -0.3, 0.16, -0.12); for (const [x, y] of [[-0.2, 0.14], [-0.1, 0.17], [0.18, 0.12], [0.02, 0.18]]) dot(g, 'rgba(104,130,76,.7)', x, y, 0.06, 0.03); }
    else { dot(g, 'rgba(0,0,0,.4)', 0.05, 0.25, 0.68, 0.2); poly(g, '#7a756e', -0.64, 0.28, -0.56, -0.08, -0.36, -0.36, 0.02, -0.54, 0.1, -0.2, 0.04, 0.28); poly(g, '#575353', 0.04, 0.28, 0.1, -0.2, 0.02, -0.54, 0.4, -0.32, 0.58, 0, 0.64, 0.28); poly(g, '#948e86', -0.36, -0.36, 0.02, -0.54, 0.1, -0.2, -0.2, -0.16); line(g, 'rgba(24,16,20,.6)', 0.02, -0.4, -0.16, -0.24, 0.04, -0.3, 0.2); line(g, 'rgba(24,16,20,.6)', 0.02, 0.24, -0.26, 0.36, -0.02, 0.28, 0.16); poly(g, '#6a6562', 0.38, 0.32, 0.44, 0.12, 0.62, 0.1, 0.74, 0.32); for (const [x, y, q] of [[-0.46, 0.04, 0.09], [-0.3, -0.3, 0.1], [0.02, -0.44, 0.08], [0.2, 0.18, 0.08]]) dot(g, 'rgba(104,130,76,.55)', x, y, q, q * 0.5); }
  }, 0.6);
}
// A mountain crag, for the deep rock of the campaign maps.
export function cragSprite(v) {
  return sprite('crag' + v, 3.6, 3.6, 1.8, 2.9, g => {
    const h = [-2.3, -1.75, -2.6][v], a = [-0.15, 0.2, 0.1][v], m = h * 0.55;
    poly(g, '#6f6a68', -1.6, 0.55, -1.3, -0.15, -0.95, m * 0.75, -0.6, m, a, h, a + 0.16, m, a - 0.05, -0.2, a + 0.1, 0.55); poly(g, '#45424a', a, h, a + 0.5, m * 1.15, 0.85, m * 0.8, 1.25, -0.2, 1.6, 0.55, a + 0.1, 0.55, a - 0.05, -0.2, a + 0.16, m);
    poly(g, '#8c8682', a, h, -0.6, m, -0.45, m * 0.7, a - 0.16, m * 1.1); poly(g, '#7d7774', -1.3, -0.15, -0.95, m * 0.75, -0.7, -0.3, -1, 0.1); poly(g, '#57535a', a + 0.5, m * 1.15, 0.85, m * 0.8, 0.7, -0.1, a + 0.35, -0.3);
    line(g, 'rgba(20,16,24,.55)', 0.035, -0.55, m * 0.8, -0.4, -0.35, -0.6, 0.25); line(g, 'rgba(20,16,24,.55)', 0.03, 0.75, m * 0.5, 0.9, -0.1, 0.8, 0.3); line(g, 'rgba(255,255,255,.18)', 0.03, a, h + 0.05, -0.55, m);
  }, 0.6);
}
// Scatter for the ground: tufts, flowers, stones, twigs, bones, mushrooms.
export const DECALS = 12;
export function decalSprite(v) {
  return sprite('decal' + v, 0.9, 0.7, 0.45, 0.5, g => {
    const r = rng(v * 53 + 3), tuft = (x, y, c, n = 5) => { for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * 0.05; line(g, i % 2 ? c : shade(c, 1.25), 0.02, x + d * 0.4, y, x + d, y - 0.09, x + d * 1.9, y - 0.13 - r() * 0.08); } };
    if (v < 4) { tuft(-0.1, 0.05, ['#64724a', '#58683f', '#737a4c', '#4d5d42'][v]); tuft(0.13, 0.1, '#5d6b45', 4); if (v === 2) for (const [x, y, c] of [[-0.16, -0.12, '#d9d2ea'], [0.02, -0.07, '#c9bfe0'], [0.17, -0.05, '#d9d2ea']]) { dot(g, c, x, y, 0.032); dot(g, '#e6c25a', x, y, 0.012); } if (v === 3) for (const [x, y] of [[-0.12, -0.1], [0.12, -0.04]]) dot(g, '#a8453f', x, y, 0.03); }
    else if (v < 7) for (let i = 0; i < 3 + v % 3; i++) { const x = -0.24 + r() * 0.48, y = -0.06 + r() * 0.2, q = 0.035 + r() * 0.05; dot(g, ['#77726b', '#66615c', '#85807a'][i % 3], x, y, q, q * 0.72); }
    else if (v === 7) { rod(g, '#5a4838', 0.028, -0.24, 0.08, 0, 0, 0.22, 0.02); rod(g, '#5a4838', 0.02, -0.02, 0, 0.08, -0.1); }
    else if (v === 8) { for (const [x, y, q] of [[-0.08, 0.04, 0.06], [0.06, 0.07, 0.045], [0.14, 0.02, 0.035]]) { rod(g, '#e0d7bf', 0.03, x, y + 0.04, x, y - 0.02); dot(g, '#a34a3c', x, y - 0.03, q, q * 0.65); dot(g, '#f3e8d4', x - 0.015, y - 0.045, 0.01); } }
    else if (v === 9) { rod(g, '#cfc6ae', 0.032, -0.2, 0.06, 0.04, -0.02); dot(g, '#cfc6ae', -0.21, 0.04, 0.026); dot(g, '#cfc6ae', 0.05, -0.04, 0.026); skull(g, '#d9d0b8', 0.17, 0.03, 0.07, 0, 0.2); }
    else if (v === 10) for (let i = 0; i < 7; i++) { const x = -0.25 + r() * 0.5, y = -0.08 + r() * 0.2; poly(g, ['#7a5a36', '#8a4c34', '#6b6038'][i % 3], x, y, x + 0.045, y - 0.025, x + 0.08, y + 0.01, x + 0.035, y + 0.028); }
    else { tuft(-0.12, 0.08, '#5d6b45', 4); tuft(0.02, 0.04, '#6d7a4c', 5); }
  }, 0, true);
}
export function icon(k) { // small picture for a button, as a data URL
  const key = 'i' + k; if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'); g.scale(2, 2);
  if (UNITS[k]) { const big = { lich: 42, knight: 50, catapult: 60, ballista: 54 }[k] || 72; g.translate(big < 72 ? 42 : 44, 90); g.scale(big, big); g.lineCap = 'round'; portrait(g, k, me.team); }
  else if (B[k]) { const s = BUILDINGS[k].size, z = 92 / (s + (s === 1 ? 0.95 : 0.75)); g.translate((96 - s * z) / 2, 95 - s * z); g.scale(z, z); g.lineCap = 'round'; B[k](g, TEAM[me.team]); }
  else if (SPELLS[k]) { g.scale(96, 96); g.lineCap = 'round'; SPELL_ART[k](g); }
  else { g.scale(96, 96); g.lineCap = 'round'; TECH_ART[k](g); }
  const url = c.toDataURL(); cache.set(key, url); return url;
}
const TECH_ART = {
  blade(g) { line(g, '#e3e6ea', 0.1, 0.25, 0.75, 0.8, 0.18); line(g, '#a57c4a', 0.09, 0.2, 0.55, 0.45, 0.8); line(g, '#7a5a34', 0.1, 0.14, 0.86, 0.26, 0.74); },
  plate(g) { poly(g, '#a9adb3', 0.16, 0.14, 0.84, 0.14, 0.8, 0.6, 0.5, 0.9, 0.2, 0.6); poly(g, '#7d8188', 0.5, 0.14, 0.84, 0.14, 0.8, 0.6, 0.5, 0.9); },
  shot(g) { dot(g, '#59564f', 0.58, 0.44, 0.27); dot(g, '#8a857e', 0.5, 0.35, 0.11); line(g, '#e9b23f', 0.05, 0.1, 0.72, 0.3, 0.58); line(g, '#e9b23f', 0.05, 0.14, 0.88, 0.42, 0.72); line(g, '#e9b23f', 0.05, 0.36, 0.94, 0.56, 0.78); },
  frame(g) { for (const x of [0.2, 0.5, 0.8]) line(g, '#8a6b48', 0.13, x, 0.16, x, 0.84); line(g, '#a9adb3', 0.09, 0.12, 0.34, 0.88, 0.34); line(g, '#a9adb3', 0.09, 0.12, 0.68, 0.88, 0.68); for (const x of [0.2, 0.5, 0.8]) for (const y of [0.34, 0.68]) dot(g, '#3a383a', x, y, 0.03); },
  power(g) { dot(g, '#7d1f78', 0.5, 0.5, 0.34); dot(g, '#e65fd2', 0.5, 0.5, 0.26); dot(g, '#ffd9f7', 0.44, 0.42, 0.1); for (let i = 0; i < 6; i++) { const a = i * 1.047; line(g, '#f59be8', 0.05, 0.5 + Math.cos(a) * 0.38, 0.5 + Math.sin(a) * 0.38, 0.5 + Math.cos(a) * 0.46, 0.5 + Math.sin(a) * 0.46); } },
  haste(g) { poly(g, '#f59be8', 0.58, 0.06, 0.24, 0.54, 0.46, 0.54, 0.36, 0.94, 0.76, 0.42, 0.53, 0.42); line(g, '#c06ab4', 0.05, 0.08, 0.3, 0.26, 0.3); line(g, '#c06ab4', 0.05, 0.04, 0.72, 0.24, 0.72); },
};
const SPELL_ART = {
  glow(g) { dot(g, 'rgba(90,255,120,.25)', 0.5, 0.58, 0.42); box(g, '#0f2415', 0.37, 0.1, 0.26, 0.34); dot(g, '#0f2415', 0.5, 0.62, 0.32); box(g, '#a8d8cc', 0.42, 0.2, 0.16, 0.24); dot(g, '#a8d8cc', 0.5, 0.62, 0.27); box(g, '#8a6a42', 0.4, 0.07, 0.2, 0.13); g.fillStyle = '#3fdc62'; g.beginPath(); g.arc(0.5, 0.62, 0.24, -0.2, 3.34); g.fill(); dot(g, '#d9ffdd', 0.43, 0.72, 0.035); dot(g, '#d9ffdd', 0.58, 0.68, 0.028); dot(g, '#ffffff', 0.38, 0.53, 0.04); },
  medipack(g) { box(g, '#8f5a3a', 0.14, 0.32, 0.72, 0.5); box(g, '#ece6d8', 0.14, 0.32, 0.72, 0.14); g.strokeStyle = '#8f5a3a'; g.lineWidth = 0.07; g.strokeRect(0.36, 0.18, 0.28, 0.16); box(g, '#ece6d8', 0.34, 0.42, 0.32, 0.34); box(g, '#c23b36', 0.46, 0.45, 0.09, 0.28); box(g, '#c23b36', 0.37, 0.545, 0.27, 0.09); },
  fire(g) { poly(g, '#d9431f', 0.16, 0.6, 0.2, 0.28, 0.32, 0.4, 0.44, 0.1, 0.58, 0.32, 0.72, 0.16, 0.78, 0.4, 0.88, 0.62, 0.7, 0.86, 0.3, 0.86); poly(g, '#ffb03a', 0.26, 0.6, 0.34, 0.46, 0.46, 0.26, 0.6, 0.44, 0.7, 0.36, 0.76, 0.64, 0.6, 0.82, 0.38, 0.82); dot(g, '#120c10', 0.5, 0.64, 0.27); dot(g, '#3d3944', 0.5, 0.64, 0.23); dot(g, '#6a6473', 0.43, 0.57, 0.09); line(g, '#ff6a24', 0.05, 0.34, 0.72, 0.46, 0.66, 0.54, 0.76, 0.66, 0.68); box(g, '#8d929b', 0.43, 0.36, 0.14, 0.08); line(g, '#c9a066', 0.045, 0.5, 0.36, 0.55, 0.24, 0.66, 0.22); dot(g, '#fff3c4', 0.68, 0.21, 0.055); },
  frost(g) { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.cos(a), y = Math.sin(a); line(g, '#9fe6ff', 0.07, 0.5, 0.5, 0.5 + x * 0.38, 0.5 + y * 0.38); line(g, '#9fe6ff', 0.05, 0.5 + x * 0.24 - y * 0.12 + x * 0.08, 0.5 + y * 0.24 + x * 0.12 + y * 0.08, 0.5 + x * 0.22, 0.5 + y * 0.22, 0.5 + x * 0.24 + y * 0.12 + x * 0.08, 0.5 + y * 0.24 - x * 0.12 + y * 0.08); } dot(g, '#fff', 0.5, 0.5, 0.07); },
  rage(g) { poly(g, '#e9b23f', 0.14, 0.42, 0.62, 0.2, 0.62, 0.78, 0.14, 0.58); dot(g, '#a87a24', 0.62, 0.49, 0.1, 0.29); line(g, '#ff7a4a', 0.07, 0.8, 0.3, 0.9, 0.22); line(g, '#ff7a4a', 0.07, 0.82, 0.5, 0.94, 0.5); line(g, '#ff7a4a', 0.07, 0.8, 0.7, 0.9, 0.78); },
  ward(g) { poly(g, '#8d99a8', 0.16, 0.14, 0.84, 0.14, 0.8, 0.6, 0.5, 0.92, 0.2, 0.6); poly(g, '#5f6b7a', 0.5, 0.14, 0.84, 0.14, 0.8, 0.6, 0.5, 0.92); line(g, '#d8e2ee', 0.05, 0.26, 0.24, 0.46, 0.44, 0.36, 0.62); },
};
export const me = { get team() { return mine.team; }, set team(v) { mine.team = v; } }; // this player's seat
export function resetIcons() { for (const k of [...cache.keys()]) if (k[0] === 'i') cache.delete(k); }
