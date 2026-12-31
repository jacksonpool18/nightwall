// Shadows. By day everything throws one that turns with the sun: long to the west at dawn, short at noon, long to the east at dusk.
// By night they fall away from the torches and shake with the flames. All of them are drawn on one sheet, so where they cross
// they do not grow darker by day, and the sheet is laid on the ground under everything that stands.
import { S } from './brush.js';
import { view } from './visuals.js';
const TAU = Math.PI * 2;
// Where the sun is, p of the way through the day: how far a shadow reaches for each tile of height, and how strong it is.
export function sun(p) { const a = Math.PI * (0.1 + 0.8 * p), high = Math.sin(a); return { x: -Math.cos(a) * 1.4, y: -(0.26 + 0.2 * high), high, side: Math.cos(a) }; }
// How a flame wavers: never the same twice, and different for every torch.
export const waver = (t, ph) => 0.5 * Math.sin(t * 8.3 + ph) + 0.3 * Math.sin(t * 21.7 + ph * 2.3) + 0.2 * Math.sin(t * 39 + ph * 5.1);
let sheet = null, haze = null;
const FINE = 30; // a shadow needs only a small copy of the picture: this many dots for each tile
const small = s => { if (s.mini) return s.mini; const c = s.mini = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(s.w * FINE)); c.height = Math.max(2, Math.ceil(s.h * FINE)); const q = c.getContext('2d'); q.imageSmoothingEnabled = true; q.drawImage(s.c, 0, 0, c.width, c.height); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#090616'; q.fillRect(0, 0, c.width, c.height); return c; };
// The shadow of something solid, as it lies on the ground: its outline drawn along every point of its depth, as one shape without gaps.
// It is worked out small, once for each step of the sun, and kept with the picture.
const R = 18, TICKS = 240, THICK = 8;
const solidOf = s => { // the outline without poles and points, which have no depth of their own
  if (s.solid) return s.solid; const c = s.solid = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(s.w * THICK)); c.height = Math.max(2, Math.ceil(s.h * THICK)); const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(small(s), 0, 0, c.width, c.height);
  const d = q.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 205 ? 255 : 0; q.putImageData(d, 0, 0); return c;
};
export function swept(o, dusk) {
  const s = o.s, n = Math.round(dusk * TICKS), key = n * 100 + Math.round(o.sy * 20); if (s.sweep?.key === key) return s.sweep; const S = sun(n / TICKS), r = o.deep > 2 ? 0.7 : 1, cx = -S.x * r, d = -S.y * r, T = (s.ay + (o.lift || 0)) * o.sy, B = Math.max(0, s.h * o.sy - T);
  const e = s.sweep ||= { c: document.createElement('canvas') }, x0 = -s.ax + Math.min(-cx * T, cx * B) - 0.1, x1 = s.w - s.ax + Math.max(-cx * T, cx * B) + 0.1, y0 = -d * T - o.deep - 0.1, y1 = d * B + 0.1; e.key = key; e.x = x0; e.y = y0; e.w = x1 - x0; e.h = y1 - y0; e.c.width = Math.ceil(e.w * R); e.c.height = Math.ceil(e.h * R);
  const q = e.c.getContext('2d'); q.setTransform(R, 0, R * cx, R * d, -x0 * R, -y0 * R); q.drawImage(solidOf(s), -s.ax, -T, s.w, s.h * o.sy); q.setTransform(1, 0, 0, 1, 0, 0);
  for (let got = 1, D = o.deep * R; got < D;) { const m = Math.min(got, D - got); q.drawImage(e.c, 0, -m); got += m; } return e;
}
// items: { s: picture, x, y: foot, sx, sy, a, far: may a torch throw it, own: the lamp it carries, deep: how many tiles it reaches back, wide }
export function cast(g, items, lamps, now, { w, h, Z, ox, oy, dpr, day, night, dusk }) {
  if (view.light < 0.12) return; const fine = view.light > 0.5, u = fine ? 1.6 : 3, W = Math.ceil(w / u), H = Math.ceil(h / u), c = sheet ||= document.createElement('canvas'); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const q = c.getContext('2d'), k = Z / u, t = now / 1000; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, W, H);
  const lay = (o, x, y, a, b, cc, d, mid = 0, sx = o.sx) => { q.setTransform(k * a, k * b, k * cc, k * d, (x * Z + ox) / u, (y * Z + oy) / u); q.drawImage(small(o.s), (mid - o.s.ax) * sx, -(o.s.ay + (o.lift || 0)) * o.sy, o.s.w * sx, o.s.h * o.sy); };
  if (day > 0.02) {
    const S = sun(dusk); for (const o of items) { if (o.a < 0.05) continue; q.globalAlpha = o.a; const r = o.deep > 2 ? 0.7 : 1; if (o.deep) { const e = swept(o, dusk); q.setTransform(k, 0, 0, k, (o.x * Z + ox) / u, (o.y * Z + oy) / u); q.drawImage(e.c, e.x, e.y, e.w, e.h); } lay(o, o.x, o.y - (o.deep || 0) / 2, 1, 0, -S.x * r, -S.y * r); }
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; q.fillStyle = `rgba(0,0,0,${day * (0.4 + 0.14 * S.high)})`; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'source-over';
  }
  if (night > 0.03 && lamps.length) for (const o of items) {
    if (!o.far || o.a < 0.05) continue; const cx = o.x + (o.wide || 0) / 2, cy = o.y - (o.wide || 0) / 2; if (cx * Z + ox < -90 || cx * Z + ox > w + 90 || cy * Z + oy < -90 || cy * Z + oy > h + 90) continue;
    let A = null, B = null, a = 0, b = 0, e = 0; for (const l of lamps) { const dx = cx - l[0], dy = cy - (l[1] + 0.3), R = Math.max(l[2], l[6] || 0) * 1.15, d2 = dx * dx + dy * dy; if (d2 > R * R || d2 < (o.wide ? (o.wide * 0.9) ** 2 : 0.04)) continue; const v = l[3] * (1 - Math.sqrt(d2) / R); if (v > a) { e = b; b = a; B = A; a = v; A = l; } else if (v > b) { e = b; b = v; B = l; } else if (v > e) e = v; }
    // The two strongest lights each throw one. Each fades as a third comes level with it, so nothing jumps when they change places.
    for (const [l, v] of [[A, a], [fine ? B : null, b]]) { if (!l) continue; const f = waver(t, l[7] ?? l[0] * 1.7 + l[1] * 2.3), dx = cx - l[0], dy = (cy - l[1] - 0.3), d = Math.hypot(dx, dy), th = Math.atan2(dy * 0.62, dx) + f * 0.075, L = Math.min(o.wide ? 1.1 : 1.75, 0.5 + d * 0.42) * (1 + f * 0.13), C = Math.cos(th), N = Math.sin(th);
      const s = Math.min(1, (v - e * 0.85) * 2.1) * night * (0.76 + f * 0.1) * o.a; if (s < 0.03) continue; q.globalAlpha = Math.min(0.8, s); lay(o, cx, o.y, -N * 0.92, C * 0.55, -C * L, -N * 0.62 * L, -(o.wide || 0) / 2); }
  }
  const z = haze ||= document.createElement('canvas'), zw = Math.ceil(W / 2), zh = Math.ceil(H / 2); if (z.width !== zw || z.height !== zh) { z.width = zw; z.height = zh; } const y = z.getContext('2d'); y.clearRect(0, 0, zw, zh); y.drawImage(c, 0, 0, W / 2, H / 2); // drawn small, then large again: soft edges
  g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = Math.min(1, 0.5 + view.light * 0.5); g.imageSmoothingEnabled = true; g.drawImage(z, 0, 0, zw * 2 * u, zh * 2 * u); g.restore();
}
// What stands out from a wall (lanterns, signs, beams, shields, battlements) throws a shadow on that wall, which slides as the sun moves.
// j: those things alone, in the same frame as the building's picture p. The result is kept until the sun has moved a little.
let soft = null;
const STEPS = 60; export const HALF = 0.5;
export function facade(j, p, S, dusk) {
  const n = Math.round(dusk * STEPS); if (j.n === n) return j.out; j.n = n; const sun_ = sun(n / STEPS), c = j.out ||= { c: document.createElement('canvas') }, W = j.c.width, H = j.c.height, k = S * HALF; c.c.width = W; c.c.height = H; c.w = W / k; c.h = H / k; c.ax = j.ax; c.ay = j.ay;
  const q = c.c.getContext('2d'), dx = sun_.x * 0.12, dy = 0.05 + 0.09 * sun_.high; for (let m = 1; m <= 6; m++) q.drawImage(j.c, dx * m / 6 * k, dy * m / 6 * k); // joined to the thing that throws it
  const f = soft ||= document.createElement('canvas'), fw = Math.ceil(W / 3), fh = Math.ceil(H / 3); f.width = fw; f.height = fh; f.getContext('2d').drawImage(c.c, 0, 0, fw, fh); q.clearRect(0, 0, W, H); q.drawImage(f, 0, 0, fw * 3, fh * 3); // and with a soft edge
  q.globalAlpha = 1; q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(10,4,26,.6)'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-out'; q.drawImage(j.c, 0, 0);
  // one side of the building catches the sun, the other lies in shade
  q.globalCompositeOperation = 'source-over'; const v = q.createLinearGradient(0, 0, W, 0), low = Math.abs(sun_.side), warm = `rgba(255,186,104,${0.2 * low})`, cool = `rgba(16,10,44,${0.3 * low})`, l = sun_.side > 0; v.addColorStop(0, l ? cool : warm); v.addColorStop(0.5, 'rgba(60,30,40,0)'); v.addColorStop(1, l ? warm : cool); q.fillStyle = v; q.fillRect(0, 0, W, H);
  q.globalCompositeOperation = 'destination-in'; q.drawImage(p.c, (j.ax - p.ax) * k, (j.ay - p.ay) * k, p.w * k, p.h * k); q.globalCompositeOperation = 'source-over'; return c;
}
