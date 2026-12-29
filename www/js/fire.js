// Fire that burns inside something. The flames are painted once, as a loop of frames, then drawn between the back and the front
// of the iron basket that holds them.
import { sprite, poly, box, dot, line, rod } from './brush.js';
const N = 20, TAU = 6.2832;
// One tongue of flame: wide and round low down, drawn out to a tip, with ripples that climb it.
function tongue(g, x, w, h, f, ph, sway, lean) {
  const L = [], R = [], n = 12; for (let i = 0; i <= n; i++) { const t = i / n, c = x + lean * t * t + Math.sin(TAU * (f - t * 0.8) + ph) * sway * t ** 1.3, b = w * Math.min(1, 0.72 + t * 1.6) * (1 - t) ** 0.72, q = w * 0.3 * t * (1 - t) * 2; L.push([c - b + Math.sin(TAU * (2 * f - t * 1.7) + ph) * q, -t * h]); R.unshift([c + b + Math.sin(TAU * (2 * f - t * 1.5) + ph + 2) * q, -t * h]); }
  const p = [...L, ...R]; g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); g.closePath();
}
function paint(g, k) {
  const f = k / N, beat = 1 + Math.sin(TAU * f) * 0.07 + Math.sin(TAU * 3 * f + 1) * 0.04;
  const layer = (stops, list) => { const v = g.createLinearGradient(0, 0.02, 0, -0.5); stops.forEach(([a, c]) => v.addColorStop(a, c)); g.fillStyle = v; for (const a of list) { tongue(g, a[0], a[1], a[2] * beat, f, a[3], a[4], a[5]); g.fill(); } };
  layer([[0, '#ff8a26'], [0.45, '#f4591c'], [0.8, 'rgba(206,44,20,.9)'], [1, 'rgba(170,28,18,.5)']], [[-0.055, 0.055, 0.29, 1.4, 0.03, -0.035], [0.058, 0.05, 0.25, 3.6, 0.03, 0.04], [0, 0.092, 0.47, 0, 0.05, 0.01]]);
  const q = f, y = -0.36 - q * 0.17, x = 0.03 + Math.sin(TAU * f) * 0.025; g.globalAlpha = Math.sin(q * 3.1416) * 0.9; g.fillStyle = '#f4591c'; g.beginPath(); g.moveTo(x - 0.018, y); g.quadraticCurveTo(x - 0.02, y - 0.04, x + 0.008, y - 0.075); g.quadraticCurveTo(x + 0.025, y - 0.03, x + 0.014, y + 0.008); g.fill(); g.globalAlpha = 1; // a lick that has broken away
  layer([[0, '#ffc04a'], [0.5, '#ff9a2c'], [0.85, 'rgba(255,120,30,.7)']], [[-0.036, 0.036, 0.2, 2.2, 0.025, -0.02], [0.012, 0.064, 0.34, 0.5, 0.04, 0.008]]);
  layer([[0, '#fff2b4'], [0.3, '#ffe07a'], [0.55, 'rgba(255,196,70,.75)']], [[0.004, 0.042, 0.225, 0.9, 0.026, 0]]);
  layer([[0, '#ffffff'], [0.25, 'rgba(255,250,214,.6)']], [[0, 0.024, 0.11, 1.2, 0.01, 0]]);
}
const flames = k => sprite('fire' + k, 0.6, 0.72, 0.3, 0.66, g => paint(g, k), 0, true, 220);
export const blaze = (g, x, y, s, t) => { const p = flames(((Math.floor(t * 17) % N) + N) % N); g.drawImage(p.c, x - p.ax * s, y - p.ay * s, p.w * s, p.h * s); };
// The iron basket: a ring with three claws, bars below it, and coals that show between them.
const basket = () => sprite('basket', 0.5, 0.5, 0.25, 0.25, g => {
  poly(g, '#e8641e', -0.09, 0, 0.09, 0, 0.05, 0.1, -0.05, 0.1); for (const [x, y] of [[-0.045, 0.035], [0.03, 0.05], [0, 0.02]]) dot(g, '#ffc860', x, y, 0.016);
  for (const [a, b] of [[-0.098, -0.052], [-0.036, -0.02], [0.036, 0.02], [0.098, 0.052]]) line(g, '#34333d', 0.026, a, 0, b, 0.1);
  box(g, '#4b4a56', -0.115, -0.018, 0.23, 0.04); line(g, 'rgba(255,206,140,.75)', 0.011, -0.1, -0.013, 0.1, -0.013);
  for (const x of [-0.1, 0, 0.1]) { poly(g, '#3a3944', x - 0.019, -0.01, x + x * 0.28 - 0.004, -0.09, x + x * 0.28 + 0.008, -0.09, x + 0.019, -0.01); line(g, 'rgba(255,190,110,.55)', 0.009, x + x * 0.2, -0.07, x, -0.015); }
  box(g, '#2b2a33', -0.055, 0.095, 0.11, 0.03);
}, 0.3);
let soft; const shine = () => { if (soft) return soft; soft = document.createElement('canvas'); soft.width = soft.height = 128; const g = soft.getContext('2d'), v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, 'rgba(255,168,78,.62)'); v.addColorStop(0.3, 'rgba(255,140,56,.3)'); v.addColorStop(0.65, 'rgba(255,116,40,.08)'); v.addColorStop(1, 'rgba(255,110,40,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); return soft; };
// A lit basket whose ring is at x, y. The light it throws has no edge.
export function burn(g, x, y, s, t, halo = 1) {
  const a = g.globalAlpha, r = (0.42 + Math.sin(t * 9) * 0.02 + Math.sin(t * 23) * 0.012) * s; if (halo) { g.globalAlpha = a * halo * (0.85 + Math.sin(t * 13) * 0.1); g.drawImage(shine(), x - r, y - 0.17 * s - r, r * 2, r * 2); }
  g.globalAlpha = a; blaze(g, x, y + 0.035 * s, s, t); const p = basket(); g.drawImage(p.c, x - p.ax * s, y - p.ay * s, p.w * s, p.h * s);
  for (let i = 0; i < 2; i++) { const q = (t * 0.55 + i * 0.5 + x) % 1; g.globalAlpha = a * (1 - q) * Math.min(1, q * 6); g.fillStyle = q < 0.5 ? '#ffd27a' : '#ff8a3a'; g.beginPath(); g.arc(x + Math.sin(t * 3 + i * 2.4) * 0.05 * s + (i - 0.5) * q * 0.1, y - (0.25 + q * 0.5) * s, 0.011 * s, 0, 7); g.fill(); } g.globalAlpha = a;
}
// What holds it up: a shaft bound with cord, in an iron collar bolted to the stone.
export function shaft(g, x, y, l) { rod(g, '#6a452b', 0.05, x, y, x, y + l); for (const q of [0.12, 0.2, 0.28]) line(g, '#c7ab7c', 0.02, x - 0.024, y + l * q + 0.012, x + 0.024, y + l * q - 0.006); box(g, '#34333d', x - 0.075, y + l * 0.6, 0.15, 0.055); for (const k of [-0.052, 0.052]) dot(g, '#a9abb6', x + k, y + l * 0.6 + 0.027, 0.011); }
export const holder = l => sprite('holder' + l, 0.4, 0.8, 0.2, 0.1, g => shaft(g, 0, 0, l), 0.4);
