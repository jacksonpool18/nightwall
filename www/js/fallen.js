// The dead, drawn as they lie: limbs bent, clothes rumpled, gear let go. Never the standing figure tipped over.
// Everything is seen from above at a slant, the head toward -x, and is only ever drawn once, into the ground.
import { shade, skull, bough } from './brush.js';
const INK = 'rgba(22,14,16,.8)';
const curve = (g, p, shut) => { // a soft line through the points, the way cloth and limbs bend
  g.beginPath(); const n = p.length; if (shut) { g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); } else { g.moveTo(...p[0]); for (let i = 1; i < n - 1; i++) { const a = p[i], b = p[i + 1]; g.quadraticCurveTo(a[0], a[1], i === n - 2 ? b[0] : (a[0] + b[0]) / 2, i === n - 2 ? b[1] : (a[1] + b[1]) / 2); } }
};
const limb = (g, c, w, ...p) => { g.lineCap = g.lineJoin = 'round'; for (const [k, l] of [[INK, w + 0.026], [c, w]]) { g.strokeStyle = k; g.lineWidth = l; curve(g, p); g.stroke(); } g.strokeStyle = 'rgba(255,244,220,.16)'; g.lineWidth = w * 0.3; g.save(); g.translate(-0.008, -w * 0.2); curve(g, p); g.stroke(); g.restore(); };
const ball = (g, c, x, y, a, b = a) => { g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, a + 0.013, b + 0.013, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
// A piece of cloth: uneven edge, creases running through it, a lighter side and a darker one.
function cloth0(g, r, c, pts, mess = 0.03, folds = 6) {
  const p = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (const t of [0, 0.5]) p.push([a[0] + (b[0] - a[0]) * t + (r() - 0.5) * mess * 2, a[1] + (b[1] - a[1]) * t + (r() - 0.5) * mess * 2]); });
  curve(g, p, true); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 0.026; g.stroke(); g.save(); g.clip();
  const x = pts.map(a => a[0]), y = pts.map(a => a[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
  g.fillStyle = 'rgba(14,6,20,.28)'; g.beginPath(); g.ellipse((x0 + x1) / 2, y1, (x1 - x0) * 0.6, (y1 - y0) * 0.36, 0, 0, 7); g.fill();
  for (let i = 0; i < folds; i++) { const X = x0 + r() * (x1 - x0), Y = y0 + r() * (y1 - y0), a = (r() - 0.5) * 1.7, L = 0.07 + r() * (x1 - x0) * 0.3, q = [[X, Y], [X + Math.cos(a) * L * 0.5 + (r() - 0.5) * 0.05, Y + Math.sin(a) * L * 0.4 + 0.02], [X + Math.cos(a) * L, Y + Math.sin(a) * L * 0.6]]; g.lineWidth = 0.022 + r() * 0.016; g.strokeStyle = shade(c, 0.6); curve(g, q); g.stroke(); g.save(); g.translate(0.004, -0.021); g.lineWidth = 0.013; g.strokeStyle = shade(c, 1.3); curve(g, q); g.stroke(); g.restore(); }
  g.restore();
}
const wound = (g, r, x, y, s = 1) => { g.fillStyle = 'rgba(104,14,18,.8)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * 0.1 * s, y + (r() - 0.5) * 0.07 * s, (0.02 + r() * 0.04) * s, (0.015 + r() * 0.025) * s, r() * 3, 0, 7); g.fill(); } };

const spike = (g, x, y, X, Y, c, w = 0.026) => { const a = Math.atan2(Y - y, X - x), p = -Math.sin(a) * w, q = Math.cos(a) * w; g.beginPath(); g.moveTo(x + p, y + q); g.lineTo(X, Y); g.lineTo(x - p, y - q); g.closePath(); g.strokeStyle = INK; g.lineWidth = 0.016; g.stroke(); g.fillStyle = c; g.fill(); };
const skullOn = (g, x, y, q) => { g.save(); g.translate(x, y); g.rotate(-1.57); skull(g, '#e6dec6', 0, 0, q * 1.1, 0, 0); g.restore(); };
// Three ways to lie: 0 sprawled anyhow, 1 curled up on one side, 2 flat on the back with the arms flung out past the head.
// One person. d: { coat, skin, hair, leg, robe, metal, cape, hood, bare, wide }
export function person(g, r, d, pose = 0) {
  const hug = pose === 1 ? r() < 0.5 ? -1 : 1 : 0, B = x => hug * 1.05 * (x + 0.1) ** 2, bend = p => hug ? p.map(([x, y]) => [x, y + B(x)]) : p, cloth = (g, r, c, p, ...o) => cloth0(g, r, c, bend(p), ...o), down = pose !== 2 && r() < (d.foe ? 0.2 : 0.38), w = d.wide || 1, dim = d.foe ? 0.94 : 0.82, coat = shade(d.coat, dim), sleeve = d.bare ? d.skin : d.metal || shade(d.coat, 0.7), skin = shade(d.skin, d.foe ? 0.95 : 0.86), R = (a, b) => a + r() * (b - a);
  if (d.cape) cloth(g, r, shade(d.cape, 0.7), [[-0.38, -0.2], [-0.1, -0.3], [0.3, R(-0.36, -0.2)], [0.42, 0.02], [0.2, R(0.12, 0.3)], [-0.36, 0.17]], 0.045, 7);
  // legs: one bent under, one flung out
  if (hug) for (const s of [hug, -hug]) { const o = s === hug ? 0 : 0.07, x = d.robe ? 0.26 : 0.03, y = B(0.1), k = R(0.17, 0.24) * w; limb(g, shade(d.leg, 0.95), (d.robe ? 0.07 : 0.085) * w, [x, y - hug * 0.02], [x + 0.2 * w - o, y + hug * (k * 0.75 + o * 0.4)], [x + 0.03 - o, y + hug * (k + 0.17)]); ball(g, d.bare ? skin : '#2c211c', x + 0.01 - o, y + hug * (k + 0.18), 0.05 * w, 0.042 * w); }
  else for (const s of r() < 0.5 ? [-1, 1] : [1, -1]) { const bent = pose === 2 ? R(0.1, 0.17) : s > 0 ? R(0.1, 0.24) : R(0.02, 0.12), kx = R(0.2, 0.27), fx = R(0.36, 0.5) - bent * 0.5, fy = s * (pose === 2 ? R(0.2, 0.27) : R(0.03, 0.2)) * (pose === 2 ? w : 1); if (!d.robe) limb(g, shade(d.leg, 0.95), 0.085 * w, [0.02, s * 0.06 * w], [kx, s * (0.07 + bent)], [fx, fy]); else limb(g, shade(d.leg, 0.95), 0.07, [0.24, s * 0.05], [0.33, s * 0.09], [R(0.4, 0.47), s * (pose === 2 ? 0.19 : R(0.05, 0.13))]); const e = d.robe ? 0.45 : fx; ball(g, d.bare ? skin : '#2c211c', e + 0.02, d.robe ? s * (pose === 2 ? 0.19 : 0.09) : fy, 0.055 * w, 0.04 * w); }
  const arm = s => {
    if (hug) { const o = s === hug ? 0.03 : -0.05, y = B(-0.29); limb(g, sleeve, 0.075 * w, [-0.29, y + hug * 0.05], [-0.13 + o, y + hug * (0.2 + o) * w], [-0.3 + o * 2, y + hug * (0.27 + o) * w]); ball(g, skin, -0.32 + o * 2, y + hug * (0.27 + o) * w, 0.034 * w); return; }
    if (pose === 2) { const q = R(0.2, 0.3) * w, hx = R(-0.72, -0.5) - (w - 1) * 0.1; limb(g, sleeve, 0.075 * w, [-0.3, s * 0.11 * w], [-0.4, s * q], [hx, s * (q + R(-0.02, 0.1))]); ball(g, skin, hx - 0.02, s * (q + 0.05), 0.034 * w); return; }
    const a = R(-0.5, 1.9), ex = -0.3 + Math.cos(a) * -0.16, ey = s * (0.13 * w + Math.abs(Math.sin(a)) * 0.13 + 0.04), hx = ex + R(-0.16, 0.14), hy = ey + s * R(-0.03, 0.13); limb(g, sleeve, 0.075 * w, [-0.29, s * 0.11 * w], [ex, ey], [hx, hy]); ball(g, skin, hx, hy, 0.034 * w); };
  if (!hug) { arm(-1); if (!down) arm(1); } else arm(-hug);
  // the coat has ridden up and twisted; a robe spreads out over the ground
  const hem = d.robe ? 0.36 : 0.14, tw = R(-0.05, 0.05); cloth(g, r, coat, [[-0.39, -0.1 * w], [-0.27, -0.165 * w], [-0.06, -0.115 * w + tw], [hem, (d.robe ? pose === 2 ? -0.33 : -0.25 : -0.17) * w + tw], [hem + R(-0.03, 0.06), tw], [hem - R(0, 0.06), (d.robe ? pose === 2 ? 0.33 : 0.25 : 0.17) * w + tw], [-0.06, 0.12 * w + tw], [-0.27, 0.165 * w], [-0.39, 0.1 * w]], d.bare ? 0.01 : 0.022, d.bare ? 3 : d.robe ? 10 : 7);
  if (d.kilt) cloth(g, r, d.kilt, [[-0.05, -0.14 * w], [0.18, -0.2 * w], [0.27, -0.06], [0.24, 0.08], [0.17, 0.2 * w], [-0.05, 0.14 * w]], 0.03, 6);
  if (d.kilt) { g.strokeStyle = 'rgba(30,16,26,.55)'; g.lineWidth = 0.018; for (const a of [-0.3, -0.24, -0.18]) { g.beginPath(); g.moveTo(a, -0.1 * w); g.quadraticCurveTo(a + 0.03, 0, a, 0.1 * w); g.stroke(); } limb(g, '#5a4030', 0.05, [-0.05, -0.14 * w], [-0.03, 0], [-0.05, 0.14 * w]); skullOn(g, -0.03, B(-0.03), 0.05); for (const y of [-0.2, -0.13, 0.13, 0.2]) spike(g, -0.36, y * w * 0.8 + B(-0.36), -0.47, y * w + B(-0.47), '#a5a2a0'); }
  else if (d.bare) { cloth(g, r, '#4a3a30', [[-0.03, -0.12], [0.14, -0.15], [0.19, 0.03], [0.1, 0.15], [-0.03, 0.12]], 0.03, 4); g.strokeStyle = 'rgba(20,14,14,.4)'; g.lineWidth = 0.016; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-0.3 + i * 0.06, -0.08); g.quadraticCurveTo(-0.27 + i * 0.06, 0, -0.3 + i * 0.06, 0.08); g.stroke(); } }
  else if (!d.kilt) limb(g, d.belt || '#4a3526', 0.032, ...bend([[-0.03, -0.115 * w + tw], [0, tw], [-0.04, 0.12 * w + tw]])); // the belt, pulled askew
  if (d.metal && !down) { cloth(g, r, shade(d.metal, 0.82), [[-0.37, -0.09], [-0.25, -0.12], [-0.13, -0.08], [-0.12, 0.07], [-0.26, 0.12], [-0.37, 0.08]], 0.008, 2); }
  if (hug) arm(hug); else if (down) arm(1);
  if (d.stripe && !down) { cloth(g, r, d.stripe, [[-0.36, -0.045], [0, -0.055], [0.3, -0.075], [0.33, 0], [0.3, 0.075], [0, 0.055], [-0.36, 0.045]], 0.012, 4); if (d.trim) { g.strokeStyle = d.trim; g.lineWidth = 0.013; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-0.26 + i * 0.11, -0.035); g.lineTo(-0.22 + i * 0.11, 0); g.lineTo(-0.26 + i * 0.11, 0.035); g.stroke(); } } }
  if (d.pauldron) for (const q of [-1, 1]) { ball(g, d.pauldron, -0.32, q * 0.17, 0.075, 0.07); spike(g, -0.33, q * 0.2, -0.39, q * 0.33, shade(d.pauldron, 1.3)); }
  if (d.quills && !down) for (const q of [-1, 1]) for (let i = 0; i < 3; i++) spike(g, -0.3 + i * 0.09, q * 0.13, -0.36 + i * 0.1, q * (0.25 - i * 0.02), '#d9cfae');
  const hy = hug ? B(-0.5) + hug * 0.05 : R(-0.07, 0.07); if (d.hood) cloth0(g, r, shade(d.hood, d.foe ? 0.85 : 0.72), [[-0.37, -0.12 + hy * 0.5], [-0.52, -0.17 + hy], [-0.66, hy], [-0.52, 0.16 + hy], [-0.37, 0.12 + hy * 0.5]], 0.016, 3);
  ball(g, down ? shade(d.hood || d.hair, 0.85) : d.void ? '#12100f' : skin, -0.5, hy, 0.112 * (d.foe ? 1.08 : 1), 0.1 * (d.foe ? 1.08 : 1)); // the head: face up, or face down in the dirt
  if (!down && d.skull) { g.save(); g.translate(-0.5, hy); g.rotate(-1.57); skull(g, skin, 0, -0.01, 0.112, 0, 0.05); g.restore(); }
  else if (!down) {
    const eye = (y, big) => { g.strokeStyle = g.fillStyle = d.void || '#1c1012'; if (big) { g.fillStyle = '#150d0c'; g.beginPath(); g.arc(-0.5, y, 0.034, 0, 7); g.fill(); return; } g.lineWidth = 0.017; g.beginPath(); g.moveTo(-0.52, y - 0.018); g.lineTo(-0.486, y + 0.018); g.moveTo(-0.486, y - 0.018); g.lineTo(-0.52, y + 0.018); g.stroke(); };
    if (!d.skull && !d.void && !d.bald) { g.fillStyle = shade(d.hair, 0.85); g.beginPath(); g.moveTo(-0.545, hy - 0.092); g.quadraticCurveTo(-0.52, hy, -0.545, hy + 0.092); g.quadraticCurveTo(-0.65, hy, -0.545, hy - 0.092); g.fill(); }
    eye(hy - 0.04, d.skull); eye(hy + 0.04, d.skull); g.strokeStyle = '#2a1214'; g.lineWidth = 0.018;
    if (d.fangs) { g.fillStyle = '#28150f'; g.beginPath(); g.ellipse(-0.43, hy, 0.026, 0.055, 0, 0, 7); g.fill(); for (const q of [-0.035, 0, 0.035]) spike(g, -0.447, hy + q, -0.415, hy + q, '#efe6cc', 0.013); }
    else if (d.tusks) { g.fillStyle = '#2a1418'; g.beginPath(); g.ellipse(-0.435, hy, 0.02, 0.055, 0, 0, 7); g.fill(); for (const q of [-1, 1]) spike(g, -0.425, hy + q * 0.042, -0.485, hy + q * 0.055, '#efe6cc', 0.017); }
    else if (d.skull) { g.beginPath(); for (const q of [-0.03, -0.01, 0.01, 0.03]) { g.moveTo(-0.44, hy + q); g.lineTo(-0.405, hy + q); } g.stroke(); }
    else if (!d.void) { g.beginPath(); g.arc(-0.436, hy, 0.016, 0, 7); g.stroke(); if (d.beard) { g.fillStyle = shade(d.hair, 0.9); g.beginPath(); g.moveTo(-0.44, hy - 0.06); g.quadraticCurveTo(-0.24, hy + R(-0.03, 0.03), -0.44, hy + 0.06); g.quadraticCurveTo(-0.41, hy, -0.44, hy - 0.06); g.fill(); } }
    if (d.ears) for (const q of [-1, 1]) spike(g, -0.54, hy + q * 0.08, -0.6, hy + q * 0.17, skin, 0.035);
  }
  if (d.crown) { g.save(); g.translate(-0.72, hy + R(-0.12, 0.12)); g.rotate(R(-1, 1)); g.beginPath(); for (const [a, b] of [[-0.1, 0.05], [-0.13, -0.09], [-0.06, -0.03], [0, -0.13], [0.06, -0.03], [0.13, -0.09], [0.1, 0.05]]) g.lineTo(a, b); g.closePath(); g.strokeStyle = INK; g.lineWidth = 0.03; g.stroke(); g.fillStyle = '#d9b04a'; g.fill(); g.restore(); }
  if (!d.dry) wound(g, r, R(-0.28, -0.05), R(-0.05, 0.06));
}
// A great beast on its side, or (flat) sunk down on its belly with its legs slid out before and behind. It keeps its own hide, plates and jaws; only the life has gone out of it:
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
