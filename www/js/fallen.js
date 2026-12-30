// The dead, drawn as they lie: limbs bent, clothes rumpled, gear let go. Never the standing figure tipped over.
// Everything is seen from above at a slant, the head toward -x, and is only ever drawn once, into the ground.
import { shade, bough } from './brush.js';
const INK = 'rgba(22,14,16,.8)';
const curve = (g, p, shut) => { // a soft line through the points, the way cloth and limbs bend
  g.beginPath(); const n = p.length; if (shut) { g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); } else { g.moveTo(...p[0]); for (let i = 1; i < n - 1; i++) { const a = p[i], b = p[i + 1]; g.quadraticCurveTo(a[0], a[1], i === n - 2 ? b[0] : (a[0] + b[0]) / 2, i === n - 2 ? b[1] : (a[1] + b[1]) / 2); } }
};
const limb = (g, c, w, ...p) => { g.lineCap = g.lineJoin = 'round'; for (const [k, l] of [[INK, w + 0.026], [c, w]]) { g.strokeStyle = k; g.lineWidth = l; curve(g, p); g.stroke(); } g.strokeStyle = 'rgba(255,244,220,.16)'; g.lineWidth = w * 0.3; g.save(); g.translate(-0.008, -w * 0.2); curve(g, p); g.stroke(); g.restore(); };
const ball = (g, c, x, y, a, b = a) => { g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, a + 0.013, b + 0.013, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
const wound = (g, r, x, y, s = 1) => { g.fillStyle = 'rgba(104,14,18,.8)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * 0.1 * s, y + (r() - 0.5) * 0.07 * s, (0.02 + r() * 0.04) * s, (0.015 + r() * 0.025) * s, r() * 3, 0, 7); g.fill(); } };

// Lays a standing figure's own picture down limp: it is cut into thin slices from the feet up, and each is set along a bent line,
// so the clothes, the armour and every wound stay, but nothing about it is straight. o: { top, bend, neck, twist, curl, clip }
export function slump(g, s, o) {
  const n = 26, P = s.c.width / s.w, low = s.low ?? s.h - s.ay, H = o.top, h = (H + low) / n, F = []; let x = 0, y = 0, a = Math.PI; // from the feet, the head toward -x
  for (let i = 0; i < n; i++) { const up = -low + i * h, t = Math.max(0, up) / H, d = o.bend * Math.sin(t * 4.2 + o.twist) * 0.55 + (t > o.neckAt ? o.neck : 0) + (o.curl || 0) * (t - 0.35); a = Math.PI + d; F.push([x, y, a + Math.PI / 2, up]); x += Math.cos(a) * h; y += Math.sin(a) * h; }
  const [mx, my] = F[Math.floor(n * 0.45)], at = (up, f) => { const [X, Y, A, u] = F[Math.max(0, Math.min(n - 1, Math.floor((up + low) / h)))]; g.save(); g.translate(X - mx, Y - my); g.rotate(A); g.translate(0, u); f(); g.restore(); };
  const [l, r] = o.clip || [-s.ax, s.w - s.ax], sx = (l + s.ax) * P, sw = (r - l) * P;
  const paint = () => { for (const [X, Y, A, up] of F) { const b = up + h * 1.55, y0 = Math.max(0, s.ay - b), y1 = Math.min(s.h, s.ay - up + 0.004); if (y1 <= y0) continue; g.save(); g.translate(X - mx, Y - my); g.rotate(A); g.drawImage(s.c, sx, y0 * P, sw, (y1 - y0) * P, l, y0 - s.ay + up, r - l, y1 - y0); g.restore(); } };
  return { at, paint };
}
// One person. Three ways to lie: 0 sprawled anyhow, 1 curled up on one side, 2 flat on the back, limbs flung out. s: the pictures of the body, arm and shield. d: { leg, skin, robe, bare, wide, dry }. A: where the arm turns.
export function person(g, r, s, d, A, pose = 0) {
  const R = (a, b) => a + r() * (b - a), w = d.wide || 1, H = s.body.ay, side = r() < 0.5 ? -1 : 1, doll = slump(g, s.body, { top: H, bend: side * (pose ? 0.12 : R(0.3, 0.62)), twist: R(-0.6, 0.6), curl: pose === 1 ? side * 1.5 : 0, neckAt: d.neckAt || 0.66, neck: pose === 1 ? side * 0.25 : side * R(-0.5, 0.35), clip: s.clip });
  if (d.leg) doll.at(d.hip || 0.16, () => { for (const q of [-1, 1]) { const x = q * (d.robe ? 0.06 : 0.085) * w, L = d.robe ? 0.7 : 1; if (pose === 1) { const K = side * (0.2 + q * 0.03) * w, F = side * (0.05 + q * 0.05) * w; limb(g, d.leg, 0.09 * w, [x, -0.06], [x + K, 0.05 * L * w], [x + F, 0.21 * L * w]); ball(g, d.bare ? d.leg : '#2c211c', x + F + side * 0.03, 0.22 * L * w, 0.06 * w, 0.045 * w); continue; } const k = q * (pose === 2 ? R(0.12, 0.2) : R(0.02, 0.17)) * w; limb(g, d.leg, 0.09 * w, [x, -0.06], [x + k, 0.13 * L * w], [x + k * R(-0.2, 1.1), 0.29 * L * w]); ball(g, d.bare ? d.leg : '#2c211c', x + k * 0.6, 0.3 * L * w, 0.06 * w, 0.045 * w); } });
  const under = r() < 0.4, arm = () => s.arm && doll.at(-A[1], () => { g.translate(A[0], 0); g.rotate(pose === 2 ? R(-1.5, -0.9) : pose === 1 ? R(0.3, 0.8) : R(0.35, 1.75) * (r() < 0.5 ? 1 : -0.7)); g.translate(-A[0], -A[1]); put(g, s.arm); });
  if (under) arm(); if (d.sleeve) doll.at(-A[1], () => { const q = R(0.1, 0.24); if (pose === 2) { limb(g, d.sleeve, 0.078 * w, [-0.1 * w, 0], [(-0.14 - q * 0.8) * w, -0.08], [(-0.16 - q) * w, -0.26]); ball(g, d.skin, (-0.16 - q) * w, -0.28, 0.036 * w); return; } limb(g, d.sleeve, 0.078 * w, [-0.1 * w, 0], [(-0.16 - q) * w, 0.06], [(-0.17 - q * 1.2) * w, R(0.1, 0.26)]); ball(g, d.skin, (-0.17 - q * 1.2) * w, 0.2, 0.036 * w); });
  doll.paint(); if (!under) arm();
}
const put = (g, s) => g.drawImage(s.c, -s.ax, -s.ay, s.w, s.h);
// A great beast on its side. It keeps its own hide, plates and jaws; only the life has gone out of it:
// the legs fall anyhow, the head hangs from the neck, the eye is shut.
// o: { body, head, neck: [x, y], legs: [xs, y, width, colour, hoof, length], mid: [x, y], eyes: [[x, y, r]], lid, tongue }
export function hulk(g, r, o) {
  const R = (a, b) => a + r() * (b - a), [xs, y, w, c, hoof, len] = o.legs; g.translate(-o.mid[0], -o.mid[1]);
  if (o.flat) xs.forEach((x, i) => { const s = i > 1 ? 1 : -1, near = i % 2, e = x + s * len * R(1.05, 1.35), Y = y + len * (near ? 0.62 : 0.42); limb(g, near ? c : shade(c, 0.8), w, [x, y], [x + s * len * 0.5, Y - len * 0.12], [e, Y + len * R(0, 0.12)]); ball(g, hoof, e + s * w * 0.3, Y + len * 0.06, w * 0.66, w * 0.46); });
  else xs.forEach((x, i) => { const k = x + R(-0.5, 0.5) * len, e = k + R(-0.7, 0.7) * len, ky = y + len * 0.55, ey = y + len * R(0.75, 1.15); limb(g, i % 2 ? c : shade(c, 0.8), w, [x, y - 0.08], [k, ky], [e, ey]); ball(g, hoof, e, ey, w * 0.62, w * 0.5); });
  o.body(); const shut = () => { for (const [x, Y, q] of o.eyes) { g.fillStyle = '#1a0f0e'; g.beginPath(); g.arc(x, Y, q, 0, 7); g.fill(); g.fillStyle = '#6b2a24'; g.beginPath(); g.arc(x + q * 0.1, Y + q * 0.25, q * 0.42, 0, 7); g.fill(); g.strokeStyle = o.lid; g.lineWidth = q * 0.7; g.beginPath(); g.moveTo(x - q, Y - q * 0.45); g.lineTo(x + q, Y - q * 0.3); g.stroke(); } }; // the same eye, its light gone and the lid half down
  if (o.head) { g.save(); g.translate(...o.neck); g.rotate(o.flat ? R(0.34, 0.5) : R(0.08, 0.32)); g.translate(-o.neck[0], -o.neck[1]); if (o.tongue) limb(g, '#a8453f', 0.07, [o.tongue[0], o.tongue[1]], [o.tongue[0] + 0.1, o.tongue[1] + 0.1], [o.tongue[0] + 0.08, o.tongue[1] + 0.24]); o.head(); shut(); g.restore(); } else shut();
  if (!o.dry) wound(g, r, o.mid[0] + R(-0.2, 0.2), o.mid[1] + R(-0.1, 0.1), w * 14);
}

// What was left sticking out of them. Never a sword: somebody would have come back for it.
// (x, y) is where it went in; it stands up from there, leaning by `a`, with the business end out of sight.
export function lodged(g, r, k, x, y, a, dry, dark) { // dark: one of the enemy's arrows, black and grey feathers
  const L = { arrow: 0.42, spear: 0.95, javelin: 0.7, fork: 0.72, axe: 0.46, bolt: 0.62 }[k] * (0.88 + r() * 0.24), snapped = (k === 'spear' || k === 'javelin') && r() < 0.35, l = snapped ? L * 0.5 : L;
  g.save(); g.translate(x, y); g.fillStyle = dry ? 'rgba(20,14,12,.7)' : 'rgba(70,10,14,.9)'; g.beginPath(); g.ellipse(0, 0, 0.06, 0.035, 0, 0, 7); g.fill(); g.rotate(a);
  const ink = (w, X, Y, Z, W) => { g.strokeStyle = '#120c10'; g.lineWidth = w; g.beginPath(); g.moveTo(X, Y); g.lineTo(Z, W); g.stroke(); }, leaf = (c, ...q) => { g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); g.strokeStyle = '#120c10'; g.lineWidth = 0.025; g.stroke(); g.fillStyle = c; g.fill(); };
  const w = { arrow: 0.026, bolt: 0.045, axe: 0.05 }[k] || 0.042, wood = k === 'arrow' || k === 'bolt' ? '#cbb58a' : '#8a6b48'; ink(w + 0.03, 0, 0, 0, -l); bough(g, wood, w, 0, 0, 0, -l);
  if (k === 'arrow' || k === 'bolt') { const c = k === 'bolt' ? '#b3463c' : (dark ? ['#35343a', '#77767c', '#4c4a50', '#928f92'] : ['#e8e0cc', '#4a83c9', '#b3463c', '#d9b04a'])[Math.floor(r() * 4)], q = k === 'bolt' ? 0.075 : 0.055; for (const s of [-1, 1]) leaf(c, 0, -l + 0.13, s * q, -l + 0.08, s * q, -l - 0.05, 0, -l); }
  else if (k === 'axe') { leaf('#c3c7cc', -0.03, -0.1, 0.13, -0.16, 0.16, -0.02, 0.1, 0.03, -0.03, 0.01); }
  else if (k === 'fork') { for (const s of [-1, 0, 1]) { ink(0.05, s * 0.08, 0.02, s * 0.08, -0.13); bough(g, '#a9adb3', 0.028, s * 0.08, 0.02, s * 0.08, -0.13); } bough(g, '#a9adb3', 0.032, -0.08, -0.13, 0.08, -0.13); }
  else { leaf('#c3c7cc', -0.045, -0.02, 0, 0.01, 0.045, -0.02, 0.025, -0.13, -0.025, -0.13); bough(g, '#b3463c', 0.05, 0, -0.17, 0, -0.21); if (snapped) leaf('#e0c79a', -0.022, -l, -0.012, -l - 0.07, 0.002, -l - 0.02, 0.014, -l - 0.09, 0.024, -l); }
  g.restore();
}
