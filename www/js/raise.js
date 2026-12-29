// A building going up. Its finished picture is cut into bricks (or planks, or strips of cloth), which drop into place
// row by row from the ground, with scaffolding climbing beside them. Laid bricks are kept on a canvas of the site's
// own, so a frame only draws the few still falling.
import { BUILDINGS } from './sim.js';

const KIND = { hovel: 'wood', store: 'wood', hut: 'wood', auto: 'wood', workshop: 'wood', scarecrow: 'wood', tent: 'cloth' };
const CUT = { stone: [0.3, 0.165], wood: [0.62, 0.15], cloth: [0.8, 0.13] }, PILE = { stone: ['#8f8a84', '#6f6a66'], wood: ['#a5825a', '#8a6844'], cloth: ['#e6dcc4', '#c4b797'] };
const FLY = 0.38; // seconds a brick is in the air
const plans = new WeakMap(); // picture -> its bricks, in the order they are laid
function plan(sp, kind) {
  let l = plans.get(sp); if (l) return l; l = [];
  const [bw, bh] = CUT[kind], Q = 24, c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(sp.w * Q)); c.height = Math.max(1, Math.ceil(sp.h * Q)); // a small copy is enough to see where the picture is empty
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(sp.c, 0, 0, sp.w * Q, sp.h * Q); const d = g.getImageData(0, 0, c.width, c.height).data;
  for (let r = 0; r * bh < sp.h; r++) {
    const y1 = sp.h - r * bh, y0 = Math.max(0, y1 - bh), row = [];
    for (let x = r % 2 ? -bw / 2 : 0; x < sp.w; x += bw) {
      const x0 = Math.max(0, x), x1 = Math.min(sp.w, x + bw); let on = 0, all = 0;
      for (let py = Math.floor(y0 * Q); py < Math.min(c.height, y1 * Q); py++) for (let px = Math.floor(x0 * Q); px < Math.min(c.width, x1 * Q); px++) { all++; if (d[(py * c.width + px) * 4 + 3] > 60) on++; }
      if (on) row.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, full: on > all * 0.9 });
    }
    if (r % 2) row.reverse(); l.push(...row); // masons work along and back
  }
  c.width = c.height = 1; plans.set(sp, l); return l;
}
const lay = (g, sp, b, dx, dy) => { const S = sp.c.width / sp.w, x = Math.floor(b.x * S), y = Math.floor(b.y * S), w = Math.min(sp.c.width, Math.ceil((b.x + b.w) * S)) - x, h = Math.min(sp.c.height, Math.ceil((b.y + b.h) * S)) - y; if (w > 0 && h > 0) g.drawImage(sp.c, x, y, w, h, dx + x / S, dy + y / S, w / S, h / S); };
const pole = (g, x, y0, y1) => { g.strokeStyle = '#2a1c12'; g.lineWidth = 0.11; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.strokeStyle = '#9a7650'; g.lineWidth = 0.065; g.stroke(); };
const plank = (g, x0, x1, y) => { g.fillStyle = '#2a1c12'; g.fillRect(x0 - 0.02, y - 0.05, x1 - x0 + 0.04, 0.12); g.fillStyle = '#b48d60'; g.fillRect(x0, y - 0.03, x1 - x0, 0.075); };

export function raising(g, e, sp, now) {
  const kind = KIND[e.k] || 'stone', L = plan(sp, kind), n = L.length, X = e.x - sp.ax, Y = e.y - sp.ay;
  let w = e.site; if (!w || w.sp !== sp) { const c = document.createElement('canvas'); c.width = sp.c.width; c.height = sp.c.height; w = e.site = { sp, c, n: 0, at: e.prog / 100, t: now, g: c.getContext('2d') }; const S = c.width / sp.w; w.g.scale(S, S); }
  // Progress arrives in steps of a hundredth: glide between them. Everything is in place just before the building opens.
  const dt = Math.min(0.1, (now - w.t) / 1000); w.t = now; w.at += Math.max(0, e.prog / 100 - w.at) * Math.min(1, dt * 7);
  const air = Math.max(1, Math.min(14, n * FLY / BUILDINGS[e.k].time)), f = Math.min(n, w.at / 0.95 * (n + air) - air);
  while (w.n < n && w.n < f) lay(w.g, sp, L[w.n++], 0, 0);
  const s = e.s, l = e.x + 0.07, r = e.x + s - 0.07, foot = e.y + s - 0.06, topRow = L[Math.min(n - 1, w.n)], level = Math.min(foot - 0.25, Y + topRow.y + topRow.h), up = level - 0.42;
  g.fillStyle = 'rgba(24,17,14,.5)'; g.beginPath(); g.roundRect(e.x + 0.02, e.y + s * 0.3, s - 0.04, s * 0.7 + 0.04, 0.16); g.fill(); g.fillStyle = '#4b3a2c'; g.beginPath(); g.roundRect(e.x + 0.07, e.y + s * 0.3 + 0.05, s - 0.14, s * 0.7 - 0.07, 0.13); g.fill(); // dug earth
  for (let i = 0; i < s * 9; i++) { g.fillStyle = i % 3 ? 'rgba(28,20,15,.45)' : 'rgba(150,122,90,.4)'; g.fillRect(e.x + 0.14 + (i * 0.618 + e.id * 0.37) % 1 * (s - 0.32), e.y + s * 0.3 + 0.12 + (i * 0.383 + e.id * 0.71) % 1 * (s * 0.7 - 0.26), 0.05 + i % 4 * 0.02, 0.035); }
  g.lineCap = 'round'; pole(g, l, foot - 0.3, up); pole(g, r, foot - 0.3, up); if (s > 1) plank(g, l, r, up + 0.14); // the back of the scaffold
  g.drawImage(w.c, X, Y, sp.w, sp.h);
  g.lineWidth = 0.022; // fresh joints, still dark
  for (let i = Math.max(0, w.n - 44); i < w.n; i++) if (L[i].full) { const b = L[i]; g.strokeStyle = `rgba(24,14,12,${0.62 * (1 - (w.n - i) / 45)})`; g.strokeRect(X + b.x, Y + b.y, b.w, b.h); }
  for (let i = w.n; i < n && i < f + air; i++) { // on their way down
    const t = Math.max(0, Math.min(1, 1 - (i - f) / air)), b = L[i], h = (1 - t * t) * 0.85; g.save(); g.translate(X + b.x + b.w / 2, Y + b.y + b.h / 2 - h); g.rotate((1 - t) * (i % 2 ? 0.5 : -0.5)); g.globalAlpha = Math.min(1, t * 5); lay(g, sp, b, -b.x - b.w / 2, -b.y - b.h / 2); if (b.full) { g.strokeStyle = 'rgba(24,14,12,.7)'; g.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); } g.restore();
  }
  if (w.n && w.n < n) { const b = L[w.n - 1], q = f - w.n + 1; g.fillStyle = `rgba(214,198,170,${0.4 * Math.max(0, 1 - q)})`; for (const k of [-1, 0, 1]) { g.beginPath(); g.arc(X + b.x + b.w / 2 + k * (0.08 + q * 0.12), Y + b.y + b.h - q * 0.05, 0.05 + q * 0.05, 0, 7); g.fill(); } } // a puff of dust
  if (s > 1) { pole(g, l + 0.16, foot, up + 0.1); pole(g, r - 0.16, foot, up + 0.1); plank(g, l + 0.05, r - 0.05, level + 0.1); } // the front of it
  const left = Math.ceil((1 - w.n / n) * (s > 1 ? 9 : 4)), [a, b2] = PILE[kind], pw = kind === 'stone' ? 0.2 : 0.42; // what is still to be used
  for (let i = 0; i < left; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2, col = i - [0, 4, 7][row], per = kind === 'stone' ? pw : 0.12, x = e.x + s * 0.5 - 0.4 + (col + row * 0.5) * per * (kind === 'stone' ? 1 : 0.9), y = foot + 0.02 - row * 0.1; g.fillStyle = '#1f1612'; g.fillRect(x - 0.015, y - 0.015, pw + 0.01, 0.115); g.fillStyle = i % 2 ? a : b2; g.fillRect(x, y, pw - 0.02, 0.085); }
}
