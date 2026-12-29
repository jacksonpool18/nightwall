// The small things that make a building look lived in. All of it is painted into the building's own picture once, so it costs nothing to draw.
import { whole, poly, box, dot, line, rod } from './brush.js';
import { rng } from './sim.js';
const lantern = whole((g, x, y, c = '#ffb04a') => { line(g, '#2b2a31', 0.03, x - 0.1, y - 0.16, x, y - 0.18, x, y - 0.1); dot(g, 'rgba(255,170,80,.28)', x, y, 0.17); box(g, '#2b2a31', x - 0.055, y - 0.09, 0.11, 0.17); box(g, c, x - 0.032, y - 0.06, 0.064, 0.11); });
const ivy = whole((g, x, y, w, h, n) => { const r = rng(Math.round(x * 97 + y * 31) + 3); for (let i = 0; i < n; i++) { const q = r(), a = x + r() * w * (0.4 + q * 0.6), b = y + h * (1 - q * r()); line(g, 'rgba(52,70,40,.7)', 0.014, a, b, a + (r() - 0.5) * 0.08, b + 0.08); g.fillStyle = ['#4f6a3c', '#5f7d46', '#3f5733', '#76935a'][i % 4]; g.beginPath(); g.ellipse(a, b, 0.035 + r() * 0.02, 0.024 + r() * 0.014, r() * 3, 0, 7); g.fill(); } });
const washing = whole((g, x, y, w, ...cs) => { line(g, '#c9bfa4', 0.018, x, y, x + w / 2, y + 0.07, x + w, y); cs.forEach((c, i) => { const a = x + w * (i + 0.5) / cs.length - 0.07, b = y + 0.045 + (i % 2) * 0.015, l = i % 2 ? 0.2 : 0.26; poly(g, c, a, b, a + 0.15, b, a + 0.16, b + l, a + 0.08, b + l - 0.03, a - 0.01, b + l); line(g, 'rgba(20,10,20,.25)', 0.014, a + 0.07, b + 0.03, a + 0.075, b + l - 0.05); }); });
const flowers = whole((g, x, y, w) => { box(g, '#6b4a2e', x, y, w, 0.075); for (let i = 0; i < w / 0.045; i++) { const a = x + 0.03 + i * 0.045; line(g, '#5f7d46', 0.018, a, y, a + (i % 3 - 1) * 0.02, y - 0.06); dot(g, ['#d8574f', '#e8c25a', '#efe5cd', '#b77ad0'][i % 4], a + (i % 3 - 1) * 0.02, y - 0.075, 0.021); } });
const bucket = whole((g, x, y, c = '#4d7f96') => { poly(g, '#8a6743', x - 0.08, y - 0.14, x + 0.08, y - 0.14, x + 0.06, y, x - 0.06, y); line(g, '#4d4f55', 0.02, x - 0.075, y - 0.06, x + 0.075, y - 0.06); dot(g, c, x, y - 0.14, 0.065, 0.024); g.strokeStyle = '#4d4f55'; g.lineWidth = 0.016; g.beginPath(); g.arc(x, y - 0.14, 0.08, Math.PI, 0); g.stroke(); });
const logs = whole((g, x, y, n = 4) => { for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) { const a = x + (i + r / 2) * 0.115, b = y - 0.055 - r * 0.095; dot(g, '#6b4a2e', a, b, 0.057); dot(g, '#c79a66', a, b, 0.04); g.strokeStyle = '#8a6440'; g.lineWidth = 0.01; g.beginPath(); g.arc(a, b, 0.02, 0, 7); g.stroke(); } });
const axe = whole((g, x, y) => { box(g, '#7a5636', x - 0.11, y - 0.12, 0.22, 0.12); dot(g, '#c79a66', x, y - 0.12, 0.11, 0.045); rod(g, '#a5825a', 0.03, x - 0.02, y - 0.14, x + 0.16, y - 0.38); poly(g, '#c9ccd2', x - 0.07, y - 0.13, x + 0.03, y - 0.24, x + 0.07, y - 0.17, x, y - 0.1); });
const bench = whole((g, x, y, w = 0.4) => { for (const a of [x + 0.05, x + w - 0.05]) rod(g, '#5a3f28', 0.035, a, y, a, y - 0.12); box(g, '#97714a', x, y - 0.16, w, 0.05); });
const shield = whole((g, x, y, c, r = 0.11) => { poly(g, c, x - r, y - r, x, y - r * 1.25, x + r, y - r, x + r * 0.8, y + r * 0.5, x, y + r * 1.3, x - r * 0.8, y + r * 0.5); line(g, '#efe5cd', 0.024, x, y - r, x, y + r); line(g, '#efe5cd', 0.024, x - r * 0.75, y - r * 0.2, x + r * 0.75, y - r * 0.2); });
const hay = whole((g, x, y, w = 0.32) => { box(g, '#c9a44e', x, y - 0.2, w, 0.2); for (let i = 0; i < 9; i++) line(g, i % 2 ? '#e4c670' : '#96752f', 0.014, x + 0.02 + i * w / 9.5, y - 0.18 + i % 3 * 0.03, x + 0.03 + i * w / 9.5, y - 0.03); for (const k of [0.28, 0.72]) line(g, '#7a5a34', 0.02, x + w * k, y - 0.2, x + w * k, y); });
const broom = whole((g, x, y) => { rod(g, '#8a6b48', 0.028, x, y - 0.12, x + 0.09, y - 0.56); poly(g, '#c9a44e', x - 0.07, y, x + 0.06, y + 0.01, x + 0.03, y - 0.15, x - 0.02, y - 0.16); });
const sign = whole((g, x, y, draw) => { rod(g, '#4a3526', 0.035, x - 0.04, y - 0.03, x + 0.36, y - 0.03); for (const a of [x + 0.05, x + 0.29]) line(g, '#3a383c', 0.018, a, y - 0.02, a, y + 0.05); box(g, '#8a6440', x, y + 0.05, 0.34, 0.24); g.save(); g.translate(x + 0.17, y + 0.17); draw(g); g.restore(); });
const hen = whole((g, x, y, s = 1, c = '#efe5cd') => { g.save(); g.translate(x, y); g.scale(s, 1); line(g, '#d99a3a', 0.016, -0.015, 0, -0.01, -0.05); line(g, '#d99a3a', 0.016, 0.03, 0, 0.025, -0.05); dot(g, c, 0, -0.09, 0.075, 0.055); poly(g, c, -0.06, -0.1, -0.13, -0.17, -0.03, -0.13); dot(g, c, 0.07, -0.15, 0.036); poly(g, '#d99a3a', 0.1, -0.16, 0.14, -0.145, 0.1, -0.13); dot(g, '#c23b36', 0.065, -0.19, 0.018); g.restore(); });
const cat = whole((g, x, y, c = '#4b4148') => { dot(g, c, x, y - 0.07, 0.085, 0.065); dot(g, c, x + 0.075, y - 0.14, 0.05); poly(g, c, x + 0.035, y - 0.16, x + 0.045, y - 0.22, x + 0.075, y - 0.18); poly(g, c, x + 0.085, y - 0.18, x + 0.115, y - 0.22, x + 0.12, y - 0.15); g.strokeStyle = c; g.lineWidth = 0.03; g.beginPath(); g.moveTo(x - 0.07, y - 0.03); g.quadraticCurveTo(x - 0.2, y - 0.02, x - 0.16, y - 0.14); g.stroke(); dot(g, '#ffe27a', x + 0.065, y - 0.145, 0.01); dot(g, '#ffe27a', x + 0.095, y - 0.145, 0.01); });
const crow = whole((g, x, y, s = 1) => { g.save(); g.translate(x, y); g.scale(s, 1); poly(g, '#26232c', -0.1, -0.01, -0.03, -0.09, 0.05, -0.1, 0.06, -0.03, 0, -0.01); dot(g, '#26232c', 0.06, -0.11, 0.032); poly(g, '#8a8176', 0.085, -0.12, 0.13, -0.1, 0.085, -0.095); g.restore(); });
const moss = whole((g, x, y) => { for (let i = 0; i < 6; i++) dot(g, 'rgba(98,124,68,.6)', x + Math.sin(i * 2.4) * 0.07, y + Math.cos(i * 1.9) * 0.04, 0.035, 0.02); });
const patch = whole((g, x, y, a = 0.1) => { g.save(); g.translate(x, y); g.rotate(a); box(g, '#8a6b48', -0.13, -0.05, 0.26, 0.1); for (const k of [-0.1, 0.1]) dot(g, '#2b2a31', k, 0, 0.012); g.restore(); });
const ladder = whole((g, x, y, h) => { for (const k of [0, 0.17]) rod(g, '#97714a', 0.032, x + k, y, x + k + 0.09, y - h); for (let i = 1; i < h / 0.13; i++) line(g, '#b58a5c', 0.028, x + i * 0.13 / h * 0.09, y - i * 0.13, x + 0.17 + i * 0.13 / h * 0.09, y - i * 0.13); });
const steps = whole((g, x, y, w) => { box(g, '#8d8991', x - w / 2 - 0.05, y, w + 0.1, 0.07); box(g, '#a7a3a8', x - w / 2, y - 0.045, w, 0.05); });
const books = whole((g, x, y, n) => { for (let i = 0; i < n; i++) box(g, ['#7a3a4a', '#3a5a7a', '#6a6a3a', '#5a3a7a', '#2f6b66'][i % 5], x + (i % 3) * 0.015, y - 0.05 - i * 0.052, 0.2 - (i % 2) * 0.03, 0.045); });
const candles = whole((g, x, y, f = '#ffd27a') => { for (const [a, h] of [[0, 0.13], [0.06, 0.08], [-0.055, 0.06]]) { box(g, '#e8e2cc', x + a - 0.022, y - h, 0.044, h); poly(g, f, x + a - 0.018, y - h, x + a, y - h - 0.07, x + a + 0.018, y - h); } dot(g, 'rgba(232,226,204,.7)', x, y, 0.09, 0.02); });
const bottles = whole((g, x, y, ...cs) => cs.forEach((c, i) => { const a = x + i * 0.095, h = 0.09 + i % 2 * 0.03; poly(g, c, a - 0.036, y, a + 0.036, y, a + 0.03, y - h * 0.7, a + 0.012, y - h, a - 0.012, y - h, a - 0.03, y - h * 0.7); box(g, '#c9a066', a - 0.014, y - h - 0.028, 0.028, 0.03); }));
const herbs = whole((g, x, y, n) => { for (let i = 0; i < n; i++) { const a = x + i * 0.095; line(g, '#c9bfa4', 0.012, a, y, a, y + 0.05); poly(g, ['#6f8a4c', '#8b9a52', '#7a6a9a'][i % 3], a - 0.03, y + 0.17, a, y + 0.04, a + 0.03, y + 0.17); } });
const dummy = whole((g, x, y) => { rod(g, '#6b4a2e', 0.045, x, y, x, y - 0.5); rod(g, '#6b4a2e', 0.035, x - 0.17, y - 0.36, x + 0.17, y - 0.36); poly(g, '#c9a44e', x - 0.085, y - 0.42, x + 0.085, y - 0.42, x + 0.065, y - 0.16, x - 0.065, y - 0.16); line(g, '#7a5a34', 0.02, x - 0.08, y - 0.28, x + 0.08, y - 0.28); dot(g, '#c9a44e', x, y - 0.5, 0.07); line(g, '#5a2a22', 0.02, x - 0.05, y - 0.38, x + 0.05, y - 0.22); });
const barrow = whole((g, x, y) => { rod(g, '#7a5636', 0.03, x, y - 0.13, x + 0.44, y - 0.15); poly(g, '#8a6440', x + 0.1, y - 0.24, x + 0.42, y - 0.24, x + 0.35, y - 0.08, x + 0.15, y - 0.08); dot(g, '#4d4f55', x + 0.42, y - 0.06, 0.065); dot(g, '#8a6846', x + 0.42, y - 0.06, 0.042); line(g, '#5a3f28', 0.03, x + 0.14, y - 0.09, x + 0.12, y); for (let i = 0; i < 3; i++) dot(g, '#a7a3a8', x + 0.18 + i * 0.085, y - 0.26 - (i === 1 ? 0.03 : 0), 0.05); });
const garden = whole((g, x, y, w) => { box(g, '#4a3526', x, y - 0.07, w, 0.08); for (let i = 0; i < w / 0.11; i++) { const a = x + 0.055 + i * 0.11; for (const d of [-0.035, 0, 0.035]) line(g, '#6f8a4c', 0.022, a, y - 0.06, a + d, y - 0.14); if (i % 2) dot(g, '#c9612e', a, y - 0.06, 0.03); } });

const AT = {
  keep(g, c) {
    ivy(g, 0.02, 2.5, 0.5, 1.25, 46); ivy(g, 3.55, 2.1, 0.4, 1.65, 46); ivy(g, 1.08, 1.0, 0.24, 0.9, 16); steps(g, 2, 3.74, 0.86); flowers(g, 1.31, 1.3, 0.26); flowers(g, 2.42, 1.3, 0.26);
    shield(g, 2, 2.12, c, 0.17); lantern(g, 0.72, 2.35); lantern(g, 3.34, 2.35); washing(g, 0.86, 2.86, 0.52, '#efe5cd', '#a9635a', '#8fa7c4');
    hay(g, 3.18, 3.92, 0.34); bucket(g, 3.62, 3.92); logs(g, 0.14, 3.92, 4); axe(g, 0.72, 3.94); cat(g, 2.76, 3.5); hen(g, 1.42, 4.06); hen(g, 2.72, 4.08, -1, '#b5793f'); crow(g, 1.4, -0.42); crow(g, 3.32, 0.52, -1);
  },
  hovel(g, c) {
    flowers(g, 0.4, 1.62, 0.25); flowers(g, 1.35, 1.62, 0.25); ivy(g, 1.6, 1.1, 0.16, 0.75, 14); patch(g, 0.72, 0.72, -0.6); moss(g, 1.3, 0.75); washing(g, 1.36, 1.2, 0.5, '#efe5cd', c, '#b8905a'); steps(g, 1.01, 1.87, 0.36);
    broom(g, 1.27, 1.9); garden(g, 0.12, 2.12, 0.5); hen(g, 1.42, 2.14); hen(g, 1.72, 2.1, -1, '#b5793f'); bucket(g, 0.7, 1.96); cat(g, 0.6, 0.56, '#a8703c');
  },
  store(g, c) {
    sign(g, 1.42, 1.02, h => { dot(h, '#e6c25a', 0, 0, 0.07); dot(h, '#b58a3c', 0, 0, 0.035); }); lantern(g, 0.56, 1.38); patch(g, 1.3, 0.62, 0.5); moss(g, 0.6, 0.72); crow(g, 1, 0.26); barrow(g, 0.62, 2.14);
    for (let i = 0; i < 4; i++) dot(g, i % 2 ? '#c9612e' : '#8faa52', 1.24 + i * 0.075, 1.8 - (i % 2) * 0.03, 0.042); hay(g, 0.02, 2.08, 0.28); line(g, '#6f5136', 0.02, 0.2, 1.12, 0.24, 1.36, 0.3, 1.12); logs(g, 1.42, 2.12, 3); cat(g, 1.16, 2.14, '#6d6468');
  },
  barracks(g, c) {
    ivy(g, 0.08, 1.9, 0.3, 0.95, 22); shield(g, 1.05, 1.86, c); shield(g, 2.6, 1.9, '#8c2f33'); line(g, '#c7c9cc', 0.03, 0.92, 2.04, 1.18, 1.68); lantern(g, 1.98, 2.2); steps(g, 1.525, 2.82, 0.6);
    dummy(g, 0.42, 3.06); dummy(g, 0.86, 3.12); bench(g, 1.9, 3.16, 0.42); dot(g, '#a9adb3', 2.02, 2.97, 0.065, 0.055); box(g, '#5f636b', 1.955, 2.985, 0.13, 0.025); hay(g, 2.5, 3.16, 0.32); patch(g, 2.24, 1.3, 0.5); moss(g, 1, 1.36); crow(g, 0.55, 0.62, -1); washing(g, 2.28, 1.62, 0.5, '#8fa7c4', '#efe5cd');
  },
  sanctum(g, c) {
    ivy(g, 2.42, 1.8, 0.34, 1, 26); ivy(g, 0.24, 2.1, 0.3, 0.7, 14); steps(g, 1.5, 2.84, 0.44); lantern(g, 1.2, 2.36, '#d58bff'); lantern(g, 1.96, 2.36, '#d58bff'); candles(g, 1.12, 3.02, '#e0a8ff'); candles(g, 1.9, 3.03, '#e0a8ff');
    books(g, 2.32, 2.98, 5); books(g, 2.56, 2.99, 3); bottles(g, 0.2, 3, '#7ad0e8', '#d58bff', '#8fe59a'); dot(g, '#33303a', 0.72, 2.96, 0.14, 0.11); dot(g, '#9be36a', 0.72, 2.88, 0.115, 0.04); dot(g, '#d8ffb8', 0.68, 2.85, 0.022); dot(g, '#d8ffb8', 0.77, 2.82, 0.018); // a cauldron on the simmer
    for (const [x, y] of [[0.7, 1.75], [2.28, 1.66]]) { line(g, '#e6c25a', 0.02, x, y, x + 0.09, y + 0.16, x - 0.07, y + 0.06, x + 0.11, y + 0.05, x - 0.05, y + 0.17, x, y); } cat(g, 1.62, 3.12, '#2c2733'); crow(g, 1.24, 0.72);
  },
  academy(g, c) {
    ivy(g, 0.2, 1.2, 0.2, 0.62, 14); steps(g, 1, 1.87, 0.4); sign(g, 1.56, 1.16, h => { poly(h, '#efe5cd', -0.1, -0.05, 0, -0.03, 0.1, -0.05, 0.1, 0.06, 0, 0.08, -0.1, 0.06); line(h, '#7a3a4a', 0.014, 0, -0.03, 0, 0.08); }); books(g, 0.14, 2.06, 4); candles(g, 1.3, 2.06, '#a8f0d8'); bench(g, 1.5, 2.14, 0.38); books(g, 1.58, 1.98, 2);
    poly(g, '#efe5cd', 0.5, 2.14, 0.72, 2.08, 0.78, 2.16, 0.56, 2.22); line(g, '#7a6a5a', 0.012, 0.57, 2.15, 0.7, 2.115); line(g, '#7a6a5a', 0.012, 0.6, 2.18, 0.72, 2.145); rod(g, '#b58a3c', 0.04, 1.5, 0.26, 1.72, 0.1); line(g, '#4a3526', 0.025, 1.56, 0.24, 1.52, 0.42); line(g, '#4a3526', 0.025, 1.58, 0.24, 1.64, 0.42); crow(g, 0.3, 0.82); // a telescope on the roof
  },
  workshop(g, c) {
    logs(g, -0.12, 3.12, 4); axe(g, 0.5, 3.12); barrow(g, 1.94, 3.16); poly(g, '#efe5cd', 0.14, 1.72, 0.38, 1.7, 0.4, 2.02, 0.16, 2.04); line(g, '#4d7f96', 0.014, 0.19, 1.92, 0.28, 1.78, 0.35, 1.92); g.strokeStyle = '#4d7f96'; g.lineWidth = 0.014; g.beginPath(); g.arc(0.27, 1.93, 0.045, 0, 7); g.stroke(); // plans pinned to the wall
    g.translate(0.22, 0); line(g, '#8d929b', 0.028, 1.5, 1.72, 1.5, 1.95); box(g, '#5f636b', 1.45, 1.93, 0.1, 0.06); line(g, '#8d929b', 0.028, 1.64, 1.72, 1.62, 1.9); g.strokeStyle = '#8d929b'; g.beginPath(); g.arc(1.62, 1.95, 0.045, 0, 5); g.stroke(); g.translate(-0.22, 0); bucket(g, 1.62, 2.98); patch(g, 0.52, 1.12, -0.7); moss(g, 1.5, 1.22); lantern(g, 0.42, 1.62);
    for (let i = 0; i < 9; i++) dot(g, i % 3 ? '#2c2930' : '#45414b', 2.62 + (i % 5) * 0.09 + (i > 4 ? 0.045 : 0), 3.0 - (i > 4 ? 0.075 : 0), 0.055); crow(g, 0.5, 0.88, -1); // coal for the fire
  },
  tent(g, c) {
    rod(g, '#6b4a2e', 0.035, 1.66, 2.02, 1.66, 1.36); rod(g, '#6b4a2e', 0.035, 2.2, 2.02, 2.2, 1.36); line(g, '#c9bfa4', 0.018, 1.66, 1.4, 2.2, 1.4); herbs(g, 1.74, 1.4, 5); patch(g, 1.42, 1.02, 1.1); bucket(g, 0.36, 2.1, '#8fc4d8');
    bench(g, 1.42, 2.18, 0.42); for (let i = 0; i < 3; i++) { dot(g, '#efe9da', 1.52 + i * 0.105, 1.985, 0.045); dot(g, '#c9bfa8', 1.52 + i * 0.105, 1.985, 0.018); } bottles(g, -0.22, 2.12, '#d8574f', '#8fe59a', '#7ad0e8'); lantern(g, 0.5, 1.02); rod(g, '#8a6b48', 0.03, 0.56, 2.16, 0.98, 2.2); rod(g, '#8a6b48', 0.03, 0.54, 2.24, 0.96, 2.28); poly(g, '#ded2b4', 0.62, 2.15, 0.92, 2.18, 0.9, 2.28, 0.6, 2.25); // a stretcher
  },
  altar(g, c) {
    candles(g, 0.14, 2.04, '#a8ecff'); candles(g, 1.84, 2.05, '#a8ecff'); candles(g, 0.66, 0.68, '#a8ecff'); ivy(g, 0.16, 0.9, 0.2, 0.9, 15); ivy(g, 1.66, 0.8, 0.2, 1, 15); steps(g, 1, 1.88, 0.8);
    dot(g, '#b58a3c', 0.62, 2.06, 0.1, 0.045); for (let i = 0; i < 4; i++) dot(g, ['#e6c25a', '#d8574f', '#8faa52', '#e6c25a'][i], 0.56 + i * 0.045, 2.025, 0.026); for (let i = 0; i < 5; i++) dot(g, ['#d8574f', '#efe5cd', '#b77ad0'][i % 3], 1.28 + i * 0.07, 2.06 + (i % 2) * 0.03, 0.03); // offerings
    for (const x of [0.26, 1.76]) { poly(g, c, x - 0.07, 0.62, x + 0.07, 0.62, x + 0.06, 0.98, x, 0.92, x - 0.06, 0.98); } crow(g, 1.8, -0.02, -1);
  },
  hut(g, c) {
    ladder(g, 1.76, 2.04, 1.15); barrow(g, 0.42, 2.18); broom(g, 0.32, 1.94); logs(g, 0.92, 2.14, 3); flowers(g, 1.0, 1.6, 0.26); lantern(g, 0.36, 1.28); patch(g, 0.66, 0.72, -0.6); moss(g, 1.36, 0.78); poly(g, '#efe5cd', 1.4, 1.26, 1.6, 1.24, 1.61, 1.48, 1.42, 1.5); line(g, '#4d7f96', 0.014, 1.45, 1.43, 1.51, 1.31, 1.56, 1.42); bucket(g, -0.02, 2.02, '#b8b2a6'); cat(g, 1.42, 2.18);
  },
  auto(g) { bucket(g, 0.04, 1.18); lantern(g, 0.94, 0.3); patch(g, 0.18, 0.5, -1.3); },
  tower(g, c) { ivy(g, 0.2, 0.25, 0.22, 0.66, 14); shield(g, 0.5, 0.46, c, 0.1); ladder(g, 0.7, 1.1, 0.75); for (let i = 0; i < 4; i++) line(g, i % 2 ? '#d8574f' : '#efe5cd', 0.022, 0.03 + i * 0.045, 0.98, 0.02 + i * 0.05, 0.76); poly(g, '#7a5636', -0.02, 1.1, 0.0, 0.86, 0.2, 0.86, 0.2, 1.1); crow(g, 0.24, -0.98); },
  spire(g) { ivy(g, 0.22, 0.4, 0.24, 0.5, 11); candles(g, 0.1, 1.1, '#a8ecff'); books(g, 0.74, 1.12, 3); lantern(g, 0.86, 0.3, '#8fe0ff'); },
  gate(g) { lantern(g, 0.1, 0.42); lantern(g, 1, 0.42); },
};
export const homely = (g, k, c) => AT[k]?.(g, c);
// Chimneys with a hearth under them: [x, y], for smoke.
export const HEARTH = { hovel: [1.46, 0.16] };
