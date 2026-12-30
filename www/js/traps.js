// What traps look like on the ground, and as pictures on their buttons. up: 1 the moment one goes off, back to 0 soon after.
import { poly, box, dot, line, rod, sprite } from './brush.js';
const bed = g => { dot(g, 'rgba(0,0,0,.35)', 0.03, 0.05, 0.46, 0.33); dot(g, '#3a2c20', 0, 0.02, 0.44, 0.31); dot(g, '#241a14', 0, 0.02, 0.38, 0.26); };
const spike = (g, x, y, h) => { poly(g, '#17161c', x - 0.055, y + 0.01, x, y - h - 0.025, x + 0.055, y + 0.01); poly(g, '#aeb2bd', x - 0.038, y, x, y - h, x + 0.002, y); poly(g, '#5a5c68', x + 0.002, y, x, y - h, x + 0.038, y); };
const SPOTS = [[-0.17, -0.12], [0.02, -0.15], [0.2, -0.1], [-0.27, 0.03], [-0.08, 0.02], [0.11, 0.03], [0.29, 0.06], [-0.17, 0.17], [0.02, 0.19], [0.2, 0.18]];
const ART = {
  spikes(g, up, good) { bed(g); for (const a of [-0.13, 0.05, 0.2]) line(g, '#6b4c30', 0.035, -0.33, a, 0.33, a); for (const [x, y] of SPOTS) spike(g, x, y, (good ? 0.17 : 0.12) + up * 0.24); if (good) for (const x of [-0.4, 0.4]) { rod(g, '#8a6038', 0.045, x, 0.06, x, -0.1); dot(g, '#c9a24a', x, -0.11, 0.03); } },
  snare(g, up, good) { bed(g); const q = 1 - up * 0.65; line(g, '#17161c', 0.075, -0.36 * q, 0.02, -0.25 * q, -0.17 * q, 0, -0.24 * q, 0.25 * q, -0.17 * q, 0.36 * q, 0.02, 0.25 * q, 0.2 * q, 0, 0.27 * q, -0.25 * q, 0.2 * q, -0.36 * q, 0.02); line(g, good ? '#c9a24a' : '#8d9099', 0.04, -0.36 * q, 0.02, -0.25 * q, -0.17 * q, 0, -0.24 * q, 0.25 * q, -0.17 * q, 0.36 * q, 0.02, 0.25 * q, 0.2 * q, 0, 0.27 * q, -0.25 * q, 0.2 * q, -0.36 * q, 0.02); for (let i = 0; i < 12; i++) { const a = i * 0.5236, x = Math.cos(a) * 0.34 * q, y = 0.02 + Math.sin(a) * 0.23 * q, k = up ? 0.2 : 0.09; poly(g, '#d5d8df', x - 0.03, y, x + 0.03, y, x * 0.86, y - k); } dot(g, '#7a7d88', 0, 0.02, 0.1, 0.065); dot(g, '#b9bcc8', -0.02, 0.005, 0.05, 0.03); line(g, '#b08a5a', 0.03, 0.36, 0.05, 0.44, 0.16, 0.36, 0.24); },
  pot(g, up) { bed(g); dot(g, '#1b1210', 0, -0.03, 0.27, 0.25); dot(g, '#a5532e', 0, -0.03, 0.245, 0.225); line(g, '#e6c25a', 0.03, -0.22, -0.03, -0.1, 0.02, 0.1, 0.02, 0.22, -0.03); dot(g, '#1b1210', 0, -0.23, 0.12, 0.06); dot(g, '#c86f3f', 0, -0.24, 0.1, 0.045); dot(g, '#2b1712', 0, -0.24, 0.065, 0.028); line(g, '#d9c9a0', 0.028, 0, -0.24, 0.05, -0.33, 0.12, -0.34); },
};
export function drawTrap(g, k, x, y, up, good, now, wait) {
  g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round'; if (wait) g.globalAlpha = 0.55; const step = Math.round(up * 5), p = sprite(`trap${k}${step}${good}`, 1.3, 1.3, 0.65, 0.8, g => ART[k](g, step / 5, good), 0, true); g.drawImage(p.c, -p.ax, -p.ay, p.w, p.h);
  if (k === 'pot') { const q = 0.6 + Math.sin(now / 70 + x) * 0.25; g.fillStyle = `rgba(255,150,50,${q * 0.4})`; g.beginPath(); g.arc(0.12, -0.34, 0.1, 0, 7); g.fill(); g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(0.12, -0.34, 0.03, 0, 7); g.fill(); }
  g.restore();
}
export const trapIcon = (g, k) => { g.translate(0.5, 0.56); g.scale(1.02, 1.02); g.lineCap = g.lineJoin = 'round'; ART[k](g, 0.3, false); };
