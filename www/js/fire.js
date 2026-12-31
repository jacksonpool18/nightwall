// Fire that burns inside something. The flames are painted once, as a loop of frames, then drawn between the back and the front
// of the iron basket that holds them.
import { waver } from './shade.js';
import { sprite, poly, box, dot, line, rod } from './brush.js';
const N = 36, TAU = 6.2832;
// One tongue of flame: wide and round low down, drawn out to a tip, with ripples that climb it.
function tongue(g, x, w, h, f, ph, sway, lean) {
  const L = [], R = [], n = 12; for (let i = 0; i <= n; i++) { const t = i / n, c = x + lean * t * t + Math.sin(TAU * (f - t * 0.8) + ph) * sway * t ** 1.3, b = w * Math.min(1, 0.72 + t * 1.6) * (1 - t) ** 0.72, q = w * 0.3 * t * (1 - t) * 2; L.push([c - b + Math.sin(TAU * (2 * f - t * 1.7) + ph) * q, -t * h]); R.unshift([c + b + Math.sin(TAU * (2 * f - t * 1.5) + ph + 2) * q, -t * h]); }
  const p = [...L, ...R]; g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); g.closePath();
}
// Every tongue climbs, thins out and dies while the next one rises behind it, so the fire is never still and never repeats in place.
function paint(g, k) {
  const f = k / N, beat = 1 + Math.sin(TAU * f) * 0.08 + Math.sin(TAU * 3 * f + 1) * 0.05;
  const layer = (stops, list) => { const v = g.createLinearGradient(0, 0.02, 0, -0.52); stops.forEach(([a, c]) => v.addColorStop(a, c)); g.fillStyle = v; for (const a of list) { tongue(g, a[0], a[1], a[2] * beat, f, a[3], a[4], a[5]); g.fill(); } };
  const rise = (n, x, w, h, ph) => Array.from({ length: n }, (_, i) => { const q = (f + i / n + ph) % 1, u = Math.sin(q * Math.PI); return [x * (i % 2 ? -1 : 1) * (1 - q * 0.45), w * (0.45 + 0.55 * u), h * (0.35 + 0.75 * u), i * 2.1 + ph * 9, 0.045, (i % 2 ? 1 : -1) * 0.035 * q]; });
  layer([[0, '#ff7d22'], [0.4, '#ee4c18'], [0.75, 'rgba(200,38,18,.85)'], [1, 'rgba(150,22,16,.25)']], [...rise(3, 0.062, 0.056, 0.36, 0), [0, 0.094, 0.44, 0, 0.055, 0.01]]);
  for (const [o, X, C] of [[0, 0.03, '#f4591c'], [0.45, -0.045, '#ff8a2c'], [0.75, 0.01, '#e2451a']]) { const q = (f + o) % 1, y = -0.3 - q * 0.26, x = X + Math.sin(TAU * (f + o)) * 0.03, r = 1 - q * 0.55; g.globalAlpha = Math.sin(q * 3.1416) * 0.85; g.fillStyle = C; g.beginPath(); g.moveTo(x - 0.02 * r, y); g.quadraticCurveTo(x - 0.026 * r, y - 0.04 * r, x + 0.01 * r, y - 0.09 * r); g.quadraticCurveTo(x + 0.03 * r, y - 0.035 * r, x + 0.016 * r, y + 0.008); g.fill(); } g.globalAlpha = 1; // licks that break away
  layer([[0, '#ffc04a'], [0.45, '#ff9628'], [0.8, 'rgba(255,112,28,.7)']], [...rise(3, 0.036, 0.04, 0.27, 0.17), [0.008, 0.064, 0.32, 0.5, 0.045, 0.008]]);
  layer([[0, '#fff2b4'], [0.3, '#ffe07a'], [0.55, 'rgba(255,196,70,.7)']], [...rise(2, 0.018, 0.03, 0.17, 0.4), [0.004, 0.042, 0.22, 0.9, 0.03, 0]]);
  layer([[0, '#ffffff'], [0.25, 'rgba(255,250,214,.6)']], [[0, 0.025, 0.11, 1.2, 0.012, 0]]);
}
const flames = k => sprite('fire' + k, 0.64, 0.86, 0.32, 0.8, g => paint(g, k), 0, true, 200);
const at = t => flames(((Math.floor(t * 24) % N) + N) % N);
export const blaze = (g, x, y, s, t) => { // the draught pulls it up, lets it sink, and leans it over now and then
  const w = waver(t * 0.8, x * 3.1 + y), gust = Math.max(0, Math.sin(t * 0.9 + x * 2.3 + y)) ** 6, lean = Math.sin(t * 2.7 + x * 5) * 0.09 + gust * 0.34, H = 1 + w * 0.17 - gust * 0.2, W = 1 - w * 0.07;
  g.save(); g.translate(x, y); g.transform(1, 0, -lean, 1, 0, 0); const b = at(t * 0.83 + 0.5), a = g.globalAlpha; g.globalAlpha = a * 0.7; g.drawImage(b.c, (b.ax - b.w) * s * W * 0.92, -b.ay * s * H * 0.9, b.w * s * W * 0.92, b.h * s * H * 0.9); g.globalAlpha = a; const p = at(t); g.drawImage(p.c, -p.ax * s * W, -p.ay * s * H, p.w * s * W, p.h * s * H); g.restore(); };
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
  const a = g.globalAlpha, f = waver(t, x * 3 + y), r = (0.44 + f * 0.05) * s; if (halo) { g.globalAlpha = Math.min(1, a * halo * (0.86 + f * 0.2)); g.drawImage(shine(), x - r, y - 0.17 * s - r, r * 2, r * 2); }
  g.globalAlpha = a; blaze(g, x, y + 0.035 * s, s, t); const p = basket(); g.drawImage(p.c, x - p.ax * s, y - p.ay * s, p.w * s, p.h * s); g.globalAlpha = a * (0.3 + f * 0.25); g.fillStyle = '#ffb44e'; g.beginPath(); g.ellipse(x, y + 0.045 * s, 0.06 * s, 0.03 * s, 0, 0, 7); g.fill(); // the coals breathe
  { const q = (t * 0.4 + x * 1.7) % 1; g.globalAlpha = a * Math.sin(q * 3.14) * 0.2; const X = x + Math.sin(t * 1.3 + x) * 0.05 * s + q * 0.09 * s, Y = y - (0.45 + q * 0.4) * s, R = (0.07 + q * 0.11) * s, v = g.createRadialGradient(X, Y, 0, X, Y, R); v.addColorStop(0, '#6a5f66'); v.addColorStop(1, 'rgba(106,95,102,0)'); g.fillStyle = v; g.fillRect(X - R, Y - R, R * 2, R * 2); } // a wisp of smoke
  for (let i = 0; i < 4; i++) { const v = 0.42 + i * 0.13, n = Math.floor(t * v + i * 0.31 + x), q = (t * v + i * 0.31 + x) % 1, u = Math.sin(n * 12.9 + i * 4.7); g.globalAlpha = a * (1 - q) * Math.min(1, q * 6); g.fillStyle = q < 0.4 ? '#ffe08a' : q < 0.7 ? '#ff9a3a' : '#e2521e'; g.beginPath(); g.arc(x + (u * 0.06 + u * q * 0.16 + Math.sin(t * 5 + i * 2.4) * 0.025) * s, y - (0.18 + q * (0.45 + 0.25 * Math.abs(u))) * s, (0.013 - q * 0.006) * s, 0, 7); g.fill(); } g.globalAlpha = a;
}
// What holds it up: a shaft bound with cord, in an iron collar bolted to the stone.
export function shaft(g, x, y, l) { rod(g, '#6a452b', 0.05, x, y, x, y + l); for (const q of [0.12, 0.2, 0.28]) line(g, '#c7ab7c', 0.02, x - 0.024, y + l * q + 0.012, x + 0.024, y + l * q - 0.006); box(g, '#34333d', x - 0.075, y + l * 0.6, 0.15, 0.055); for (const k of [-0.052, 0.052]) dot(g, '#a9abb6', x + k, y + l * 0.6 + 0.027, 0.011); }
export const holder = l => sprite('holder' + l, 0.4, 0.8, 0.2, 0.1, g => shaft(g, 0, 0, l), 0.4);
