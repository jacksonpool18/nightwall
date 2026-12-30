// A building going up. Its finished picture is cut into bricks (or planks, or strips of cloth), which drop into place
// row by row from the ground, with scaffolding climbing beside them. Laid bricks are kept on a canvas of the site's
// own, so a frame only draws the few still falling.
import { BUILDINGS } from './sim.js';

const KIND = { hovel: 'wood', store: 'wood', hut: 'wood', auto: 'wood', workshop: 'wood', scarecrow: 'wood', tent: 'cloth' };
const CUT = { stone: [0.3, 0.165], wood: [0.62, 0.15], cloth: [0.8, 0.13] }, PILE = { stone: ['#8f8a84', '#6f6a66'], wood: ['#a5825a', '#8a6844'], cloth: ['#e6dcc4', '#c4b797'] };
const FLY = 0.38; // seconds a brick is in the air
const plans = new WeakMap(); // finished picture -> its bricks and objects, in the order they are set
function plan(sp, kind, kit) {
  let P = plans.get(sp); if (P) return P; const { walls, bits } = kit(), l = [];
  const [bw, bh] = CUT[kind], Q = 24, c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(walls.w * Q)); c.height = Math.max(1, Math.ceil(walls.h * Q)); // a small copy is enough to see where the picture is empty
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(walls.c, 0, 0, walls.w * Q, walls.h * Q); const d = g.getImageData(0, 0, c.width, c.height).data;
  for (let r = 0; r * bh < walls.h; r++) {
    const y1 = walls.h - r * bh, y0 = Math.max(0, y1 - bh), row = [];
    for (let x = r % 2 ? -bw / 2 : 0; x < walls.w; x += bw) {
      const x0 = Math.max(0, x), x1 = Math.min(walls.w, x + bw); let on = 0, all = 0;
      for (let py = Math.floor(y0 * Q); py < Math.min(c.height, y1 * Q); py++) for (let px = Math.floor(x0 * Q); px < Math.min(c.width, x1 * Q); px++) { all++; if (d[(py * c.width + px) * 4 + 3] > 60) on++; }
      if (on) row.push({ pic: walls, sx: x0, sy: y0, x: x0 - walls.ax, y: y0 - walls.ay, w: x1 - x0, h: y1 - y0, full: on > all * 0.9 });
    }
    if (r % 2) row.reverse(); l.push(...row); // masons work along and back
  }
  c.width = c.height = 1;
  // A window, a door, a gem or a barrel is carried in whole, once the wall behind it stands. It is cut from the finished picture.
  const after = new Map(), S = sp.c.width / sp.w;
  for (const b of bits.sort((a, b) => b.y + b.h - a.y - a.h)) {
    const p = document.createElement('canvas'), t = p.getContext('2d'); p.width = Math.max(1, Math.round(b.w * S)); p.height = Math.max(1, Math.round(b.h * S)); t.drawImage(b.mask, 0, 0, p.width, p.height); t.globalCompositeOperation = 'source-in'; t.drawImage(sp.c, -(b.x + sp.ax) * S, -(b.y + sp.ay) * S);
    let at = 0; l.forEach((q, i) => { if (q.y < b.y + b.h && q.y + q.h > b.y && q.x < b.x + b.w && q.x + q.w > b.x) at = i; });
    if (!after.has(at)) after.set(at, []); after.get(at).push({ pic: { c: p, w: b.w, h: b.h }, sx: 0, sy: 0, x: b.x, y: b.y, w: b.w, h: b.h, whole: true });
  }
  const list = []; let u = 0; const add = (b, w) => { u += w; b.u = u; list.push(b); }, heavy = Math.max(1, l.length / 80); l.forEach((b, i) => { add(b, 1); for (const o of after.get(i) || []) add(o, heavy); });
  P = { list, u }; plans.set(sp, P); return P;
}
const lay = (g, b, dx, dy) => { const { c, w: pw } = b.pic; if (b.whole) { g.drawImage(c, dx, dy, b.w, b.h); return; } const S = c.width / pw, x = Math.floor(b.sx * S), y = Math.floor(b.sy * S), w = Math.min(c.width, Math.ceil((b.sx + b.w) * S)) - x, h = Math.min(c.height, Math.ceil((b.sy + b.h) * S)) - y; if (w > 0 && h > 0) g.drawImage(c, x, y, w, h, dx + x / S - b.sx, dy + y / S - b.sy, w / S, h / S); };
const pole = (g, x, y0, y1) => { g.strokeStyle = '#2a1c12'; g.lineWidth = 0.11; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.strokeStyle = '#9a7650'; g.lineWidth = 0.065; g.stroke(); };
const plank = (g, x0, x1, y) => { g.fillStyle = '#2a1c12'; g.fillRect(x0 - 0.02, y - 0.05, x1 - x0 + 0.04, 0.12); g.fillStyle = '#b48d60'; g.fillRect(x0, y - 0.03, x1 - x0, 0.075); };

export function raising(g, e, sp, now, kit) {
  const kind = KIND[e.k] || 'stone', { list: L, u: U } = plan(sp, kind, kit), n = L.length, X = e.x - sp.ax, Y = e.y - sp.ay;
  let w = e.site; if (!w || w.sp !== sp) { const c = document.createElement('canvas'); c.width = sp.c.width; c.height = sp.c.height; w = e.site = { sp, c, n: 0, at: e.prog / 100, t: now, g: c.getContext('2d') }; const S = c.width / sp.w; w.g.scale(S, S); w.g.translate(sp.ax, sp.ay); }
  // Progress arrives in steps of a hundredth: glide between them. Everything is in place just before the building opens.
  const dt = Math.min(0.1, (now - w.t) / 1000); w.t = now; w.at += Math.max(0, e.prog / 100 - w.at) * Math.min(1, dt * 7);
  const air = Math.max(1, Math.min(e.quick ? 40 : 14, U * FLY / (e.quick || BUILDINGS[e.k].time))), far = air * 1.7, f = Math.min(U, w.at / 0.95 * (U + far) - far);
  while (w.n < n && L[w.n].u <= f) { lay(w.g, L[w.n], L[w.n].x, L[w.n].y); w.n++; }
  const s = e.s, l = e.x + 0.07, r = e.x + s - 0.07, foot = e.y + s - 0.06, topRow = L.slice(0, w.n + 1).findLast(b => !b.whole), level = Math.min(foot - 0.25, e.y + topRow.y + topRow.h), up = level - 0.42;
  g.fillStyle = 'rgba(24,17,14,.5)'; g.beginPath(); g.roundRect(e.x + 0.02, e.y + s * 0.3, s - 0.04, s * 0.7 + 0.04, 0.16); g.fill(); g.fillStyle = '#4b3a2c'; g.beginPath(); g.roundRect(e.x + 0.07, e.y + s * 0.3 + 0.05, s - 0.14, s * 0.7 - 0.07, 0.13); g.fill(); // dug earth
  for (let i = 0; i < s * 9; i++) { g.fillStyle = i % 3 ? 'rgba(28,20,15,.45)' : 'rgba(150,122,90,.4)'; g.fillRect(e.x + 0.14 + (i * 0.618 + e.id * 0.37) % 1 * (s - 0.32), e.y + s * 0.3 + 0.12 + (i * 0.383 + e.id * 0.71) % 1 * (s * 0.7 - 0.26), 0.05 + i % 4 * 0.02, 0.035); }
  g.lineCap = 'round'; pole(g, l, foot - 0.3, up); pole(g, r, foot - 0.3, up); if (s > 1) plank(g, l, r, up + 0.14); // the back of the scaffold
  g.drawImage(w.c, X, Y, sp.w, sp.h);
  g.lineWidth = 0.022; // fresh joints, still dark
  for (let i = Math.max(0, w.n - 44); i < w.n; i++) if (L[i].full && !L.slice(i, w.n).some(o => o.whole && o.x < L[i].x + L[i].w && o.x + o.w > L[i].x && o.y < L[i].y + L[i].h && o.y + o.h > L[i].y)) { const b = L[i]; g.strokeStyle = `rgba(24,14,12,${0.62 * (1 - (w.n - i) / 45)})`; g.strokeRect(e.x + b.x, e.y + b.y, b.w, b.h); }
  for (let i = w.n; i < n && L[i].u < f + far; i++) { // on their way down
    const b = L[i], t = 1 - (b.u - f) / (b.whole ? far : air); if (t <= 0) continue; const h = (1 - t * t) * (b.whole ? 1.1 : 0.85); g.save(); g.translate(e.x + b.x + b.w / 2, e.y + b.y + b.h / 2 - h); if (b.whole) { const z = 1 + (1 - t) * 0.12; g.rotate(Math.sin(t * 9 + i) * 0.07 * (1 - t)); g.scale(z, z); } else g.rotate((1 - t) * (i % 2 ? 0.5 : -0.5)); g.globalAlpha = Math.min(1, t * 5); lay(g, b, -b.w / 2, -b.h / 2); if (b.full) { g.strokeStyle = 'rgba(24,14,12,.7)'; g.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); } g.restore();
  }
  if (w.n && w.n < n) { const b = L[w.n - 1], q = (f - b.u) / air, k0 = b.whole ? 1.5 : 1; if (q < 1) { g.fillStyle = `rgba(214,198,170,${0.4 * (1 - q)})`; for (const k of [-1, 0, 1]) { g.beginPath(); g.arc(e.x + b.x + b.w / 2 + k * (0.08 + q * 0.12) * k0, e.y + b.y + b.h - q * 0.05, (0.05 + q * 0.05) * k0, 0, 7); g.fill(); } } } // a puff of dust
  if (s > 1) { pole(g, l + 0.16, foot, up + 0.1); pole(g, r - 0.16, foot, up + 0.1); plank(g, l + 0.05, r - 0.05, level + 0.1); } // the front of it
  const left = Math.ceil((1 - w.n / n) * (s > 1 ? 9 : 4)), [a, b2] = PILE[kind], pw = kind === 'stone' ? 0.2 : 0.42; // what is still to be used
  for (let i = 0; i < left; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2, col = i - [0, 4, 7][row], per = kind === 'stone' ? pw : 0.12, x = e.x + s * 0.5 - 0.4 + (col + row * 0.5) * per * (kind === 'stone' ? 1 : 0.9), y = foot + 0.02 - row * 0.1; g.fillStyle = '#1f1612'; g.fillRect(x - 0.015, y - 0.015, pw + 0.01, 0.115); g.fillStyle = i % 2 ? a : b2; g.fillRect(x, y, pw - 0.02, 0.085); }
}
