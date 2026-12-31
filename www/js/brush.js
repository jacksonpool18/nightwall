// Drawing tools shared by all the art. Shapes get soft shading and a fine ink edge as they are drawn,
// and finished sprites get an outline, a lit edge and a little surface grain. Everything is cached.
import { rng } from './sim.js';
import { lifting, lit, raise, crease, bump } from './relief.js';
export const S = 128, RES = S; // sprite pixels per tile
export const cache = new Map();

const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
let grainTile = null;
function grain() {
  if (grainTile) return grainTile; const c = grainTile = make(128, 128), g = c.getContext('2d'), im = g.createImageData(128, 128), r = rng(77);
  for (let i = 0; i < im.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = r() * 38; } g.putImageData(im, 0, 0); return c;
}
const tinted = (src, color, erase = 0) => { // the sprite's shape in one colour; with `erase`, only its upper left edge
  const c = make(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0);
  if (erase) { g.globalCompositeOperation = 'destination-out'; g.drawImage(src, erase, erase); }
  g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c;
};
function finish(src, tex) {
  const g = src.getContext('2d'), w = src.width, h = src.height, rim = tinted(src, 'rgba(255,240,205,.5)', 2.5), low = tinted(src, 'rgba(14,8,26,.5)', -4);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; g.drawImage(low, 0, 0); g.drawImage(rim, 0, 0);
  if (tex) { g.globalAlpha = tex; g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  const out = make(w, h), o = out.getContext('2d'), ink = tinted(src, '#120c10'), r = S * 0.02;
  for (let i = 0; i < 8; i++) o.drawImage(ink, Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r); o.drawImage(src, 0, 0); return out;
}
// Draws once, finishes it, trims the empty margins, and remembers it.
export function sprite(key, w, h, ax, ay, draw, tex = 0, plain = false, S = RES) {
  let s = cache.get(key); if (s) return s;
  let c = make(Math.ceil(w * S), Math.ceil(h * S)); const g = c.getContext('2d', { willReadFrequently: true }); g.scale(S, S); g.translate(ax, ay); g.lineJoin = g.lineCap = 'round'; draw(g); if (!plain) c = finish(c, tex);
  const W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) { x0 = y0 = 0; x1 = y1 = 1; }
  const t = make(x1 - x0 + 1, y1 - y0 + 1); t.getContext('2d').drawImage(c, -x0, -y0); c.width = c.height = 1; // phones are short of canvas memory
  s = { c: t, w: t.width / S, h: t.height / S, ax: ax - x0 / S, ay: ay - y0 / S }; cache.set(key, s); return s;
}

const flat = f => f[0] === 'r' && f[3] === 'a'; // rgba(...) is used for shadows and washes: left alone
function body(g, f, x0, y0, x1, y1) { // fill the current path, then light it from the upper left
  g.fillStyle = f; g.fill(); if (flat(f) || Math.max(x1 - x0, y1 - y0) < 0.07) return;
  const v = g.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.6, y1); v.addColorStop(0, `rgba(255,244,220,${0.24 * lit()})`); v.addColorStop(0.45, 'rgba(255,244,220,0)'); v.addColorStop(1, 'rgba(14,6,26,.3)'); g.fillStyle = v; g.fill();
  g.strokeStyle = 'rgba(18,10,16,.5)'; g.lineWidth = 0.013; g.stroke();
}
const poly_ = (g, f, ...p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; g.beginPath(); for (let i = 0; i < p.length; i += 2) { g.lineTo(p[i], p[i + 1]); a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } g.closePath(); body(g, f, a, b, c, d); };
const box_ = (g, f, x, y, w, h) => { g.beginPath(); g.rect(x, y, w, h); body(g, f, x, y, x + w, y + h); };
const dot_ = (g, f, x, y, r, ry = r) => {
  g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fillStyle = f; g.fill(); if (flat(f) || r < 0.05) return;
  const v = g.createRadialGradient(x - r * 0.4, y - ry * 0.45, 0, x, y, Math.max(r, ry) * 1.05); v.addColorStop(0, 'rgba(255,246,226,.38)'); v.addColorStop(0.5, 'rgba(255,246,226,0)'); v.addColorStop(1, 'rgba(14,6,26,.38)'); g.fillStyle = v; g.fill();
  g.strokeStyle = 'rgba(18,10,16,.5)'; g.lineWidth = 0.013; g.stroke();
};
// A solid block: front, top and right hand side.
export const cube = (g, c, x, y, w, h, d = 0.16) => { const u = d * 0.55; poly_(g, shade(c, 0.5), x + w, y, x + w + d, y - u, x + w + d, y + h - u, x + w, y + h); poly_(g, shade(c, 1.22), x, y, x + d, y - u, x + w + d, y - u, x + w, y); box_(g, c, x, y, w, h); line_(g, 'rgba(255,248,232,.4)', 0.013, x + 0.012, y + 0.014, x + w - 0.012, y + 0.014); };
const line_ = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
// A line with an ink edge and a highlight along it: shafts, limbs, blades.
const rod_ = (g, c, w, ...p) => { line_(g, 'rgba(18,10,16,.75)', w + 0.028, ...p); line_(g, c, w, ...p); if (w > 0.035) { g.save(); g.translate(-w * 0.2, -w * 0.12); line_(g, 'rgba(255,246,226,.28)', w * 0.3, ...p); g.restore(); } };
const arc_ = (g, c, w, x, y, r, a, b) => { for (const [k, l] of [['rgba(18,10,16,.75)', w + 0.028], [c, w]]) { g.strokeStyle = k; g.lineWidth = l; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); } };
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')).join(''); }

// --- softer tools for living things ------------------------------------------------
// A closed curve that passes through every point given.
export function flowPath(g, p) {
  const n = p.length / 2, X = i => p[((i + n) % n) * 2], Y = i => p[((i + n) % n) * 2 + 1]; g.beginPath(); g.moveTo(X(0), Y(0));
  for (let i = 0; i < n; i++) g.bezierCurveTo(X(i) + (X(i + 1) - X(i - 1)) / 6, Y(i) + (Y(i + 1) - Y(i - 1)) / 6, X(i + 1) - (X(i + 2) - X(i)) / 6, Y(i + 1) - (Y(i + 2) - Y(i)) / 6, X(i + 1), Y(i + 1)); g.closePath();
}
function model(g, f, x0, y0, x1, y1) { // fill the path and round it off: light from the upper left, shade gathering low on the right
  g.fillStyle = f; g.fill(); const w = x1 - x0, h = y1 - y0, m = Math.max(w, h); if (flat(f) || f.length > 7 || m < 0.05) return;
  const a = g.createRadialGradient(x0 + w * 0.32, y0 + h * 0.24, 0, x0 + w * 0.32, y0 + h * 0.24, m * 0.62); a.addColorStop(0, `rgba(255,244,220,${0.3 * lit()})`); a.addColorStop(1, 'rgba(255,244,220,0)'); g.fillStyle = a; g.fill();
  const b = g.createRadialGradient(x0 + w * 0.36, y0 + h * 0.3, m * 0.3, x0 + w * 0.36, y0 + h * 0.3, m * 0.92); b.addColorStop(0, 'rgba(18,8,28,0)'); b.addColorStop(1, `rgba(18,8,28,${0.46 * lit()})`); g.fillStyle = b; g.fill();
  g.strokeStyle = 'rgba(18,10,16,.26)'; g.lineWidth = 0.012; g.stroke();
}
const span = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
const flow_ = (g, f, ...p) => { flowPath(g, p); model(g, f, ...span(p)); };
// A many-sided shape with its corners worn round. Triangles stay sharp: they are teeth and claws.
const worn_ = (g, f, ...p) => {
  const n = p.length / 2; if (n < 4) { g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(p[i * 2], p[i * 2 + 1]); g.closePath(); return model(g, f, ...span(p)); }
  g.beginPath(); for (let i = 0; i < n; i++) { const [x, y, a, b, c, d] = [p[i * 2], p[i * 2 + 1], p[(i + n - 1) % n * 2], p[(i + n - 1) % n * 2 + 1], p[(i + 1) % n * 2], p[(i + 1) % n * 2 + 1]], A = Math.min(0.42, 0.13 / (Math.hypot(a - x, b - y) || 1)), C = Math.min(0.42, 0.13 / (Math.hypot(c - x, d - y) || 1)); g.lineTo(x + (a - x) * A, y + (b - y) * A); g.quadraticCurveTo(x, y, x + (c - x) * C, y + (d - y) * C); }
  g.closePath(); model(g, f, ...span(p));
};
const orbit_ = (g, f, x, y, r, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); model(g, f, x - r, y - ry, x + r, y + ry); };
const pill_ = (g, f, x, y, w, h) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, Math.min(w, h) * 0.3) : g.rect(x, y, w, h); model(g, f, x, y, x + w, y + h); };
const bough_ = (g, c, w, ...p) => { // a rounded rod: soft edge, light along the top, shade beneath
  g.save(); g.lineJoin = g.lineCap = 'round'; line_(g, 'rgba(18,10,16,.5)', w + 0.018, ...p); line_(g, c, w, ...p); if (w > 0.03) { g.translate(w * 0.16, w * 0.14); line_(g, 'rgba(18,8,28,.24)', w * 0.5, ...p); g.translate(-w * 0.36, -w * 0.3); line_(g, 'rgba(255,244,220,.3)', w * 0.28, ...p); } g.restore();
};
// Light or shade with no edge at all, for muscle and hollows.
const swell_ = (g, x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const c = a > 0 ? '255,244,224' : '16,8,24', v = g.createRadialGradient(0, 0, 0, 0, 0, rx); v.addColorStop(0, `rgba(${c},${Math.abs(a)})`); v.addColorStop(1, `rgba(${c},0)`); g.fillStyle = v; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
// A skull in one piece: brow, cheekbones and jaw run into each other. `turn` looks aside, from 0 to 1; `s` is half its width.
function skull_(g, c, x, y, s, eye, turn = 0.35, plain = 0) {
  g.save(); g.translate(x, y); g.scale(s, s); const t = turn * 0.22;
  flowPath(g, [-0.52 + t, 0.98, -0.6 + t, 0.62, -0.84, 0.36, -1.0, -0.12, -0.84, -0.66, -0.36, -0.98, 0.22, -0.99, 0.74, -0.72, 0.97, -0.2, 0.9, 0.24, 0.76 + t * 0.5, 0.52, 0.6 + t, 0.74, 0.54 + t, 1.04, 0.02 + t, 1.2]);
  if (plain) { g.fillStyle = c; g.fill(); } else { g.save(); model(g, c, -1, -1, 1, 1.2); g.clip(); swell_(g, -0.1 + t, 0.62, 0.62, 0.2, -0.3); swell_(g, -0.2, -0.55, 0.5, 0.34, 0.35); swell_(g, -0.78, 0.2, 0.3, 0.4, -0.3); g.restore(); }
  const E = 0.36 + turn * 0.02, hole = plain || '#170d0c'; for (const q of [-1, 1]) { const ex = turn + q * E * (q > 0 ? 0.92 : 1), w = q > 0 ? 0.25 - turn * 0.05 : 0.28; g.fillStyle = hole; flowPath(g, [ex - w, -0.02, ex - w * 0.5, -0.27, ex + w * 0.55, -0.25, ex + w, 0.02, ex + w * 0.5, 0.27, ex - w * 0.6, 0.25]); g.fill(); if (eye) { const v = g.createRadialGradient(ex, 0, 0, ex, 0, 0.26); v.addColorStop(0, '#fff2dc'); v.addColorStop(0.3, eye); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.beginPath(); g.arc(ex, 0, 0.24, 0, 7); g.fill(); } }
  g.fillStyle = hole; g.beginPath(); g.moveTo(turn - 0.01, 0.28); g.quadraticCurveTo(turn + 0.17, 0.5, turn + 0.03, 0.5); g.quadraticCurveTo(turn - 0.18, 0.52, turn - 0.01, 0.28); g.fill();
  if (!plain) { g.strokeStyle = 'rgba(40,26,18,.75)'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.36 + t * 1.6, 0.76); g.quadraticCurveTo(0.08 + t * 1.6, 0.88, 0.5 + t * 1.2, 0.74); g.stroke(); g.lineWidth = 0.045; g.beginPath(); for (let i = 0; i < 5; i++) { const X = -0.22 + i * 0.15 + t * 1.5; g.moveTo(X, 0.68); g.lineTo(X, 0.98); } g.stroke(); g.lineWidth = 0.035; g.strokeStyle = 'rgba(60,44,30,.5)'; g.beginPath(); g.moveTo(-0.5, -0.85); g.lineTo(-0.38, -0.6); g.lineTo(-0.48, -0.45); g.stroke(); }
  g.restore();
}

// Each of these also tells relief.js about its shape, while a figure is being given volume.
const plain = f => typeof f === 'string' && f[0] === '#' && f.length < 8;
const lift = (fn, at = 0) => (g, ...a) => { fn(g, ...a); if (lifting(g) && plain(a[at])) raise(m => fn(m, ...a)); };
export const poly = lift(poly_), box = lift(box_), dot = lift(dot_), flow = lift(flow_), worn = lift(worn_), orbit = lift(orbit_), pill = lift(pill_), rod = lift(rod_), bough = lift(bough_), arc = lift(arc_), skull = lift(skull_);
export const line = (g, c, w, ...p) => { line_(g, c, w, ...p); if (!lifting(g)) return; if (plain(c)) { if (w > 0.022) raise(m => line_(m, c, w, ...p), true); } else crease(m => line_(m, '#000', w, ...p), c.startsWith('rgba(255') ? -0.5 : 0.9); };
export const swell = (g, x, y, rx, ry, a) => { swell_(g, x, y, rx, ry, a * (lifting(g) ? 0.5 : 1)); if (lifting(g)) bump(x, y, rx, ry, a); };

// Some parts of a building are single objects: a window, a door, a gem, a skull. Wrapped in `whole`, they draw as usual,
// but while a building's parts are being told apart (`parts`) each one is noted down, or left out.
let split = null, deep = 0;
// Things that stand out from a wall are drawn a second time on a small sheet of their own, so that they can throw a shadow on it.
let out = null;
export const behind = f => { const o = out; out = null; try { f(); } finally { out = o; } }; // but not what stands behind the building
export const jut = (g, f, hide) => { if (!out || out.busy || out.g !== g) return; const m = g.getTransform(), F = out.F; out.busy = true; F.save(); F.setTransform(m.a / 2, m.b / 2, m.c / 2, m.d / 2, m.e / 2, m.f / 2); if (hide) F.globalCompositeOperation = 'destination-out'; try { f(F); } finally { F.restore(); out.busy = false; } };
export function jutting(g, f) { const c = make(Math.ceil(g.canvas.width / 2), Math.ceil(g.canvas.height / 2)); out = { g, F: c.getContext('2d') }; out.F.lineCap = out.F.lineJoin = 'round'; try { f(); } finally { out = null; } return c; }
export const whole = (fn, flush) => (g, ...a) => {
  if (out && !flush && !a.some(v => typeof v === 'function' && !v.length)) jut(g, F => fn(F, ...a));
  if (!split || deep) return fn(g, ...a); if (split.skip) return;
  split.note(0); deep++; try { fn(g, ...a); } finally { deep--; } split.note(++split.n);
};
export const bare = f => { split = { skip: true }; try { f(); } finally { split = null; } }; // draw without any of them
// Which pixels of a picture belong to which object. `loose` is drawn last: ornaments that are not wrapped, split up by where they touch.
export function parts(w, h, ax, ay, draw, loose) {
  const Q = 40, W = Math.ceil(w * Q), H = Math.ceil(h * Q), c = make(W, H), g = c.getContext('2d', { willReadFrequently: true }), own = new Int16Array(W * H); let old = new Uint8ClampedArray(W * H * 4), free = 0;
  g.scale(Q, Q); g.translate(ax, ay); g.lineJoin = g.lineCap = 'round';
  split = { n: 0, note(id) { const d = g.getImageData(0, 0, W, H).data; for (let i = 0, j = 0; i < own.length; i++, j += 4) if (Math.abs(d[j] - old[j]) + Math.abs(d[j + 1] - old[j + 1]) + Math.abs(d[j + 2] - old[j + 2]) + Math.abs(d[j + 3] - old[j + 3]) > 60) own[i] = id || free; old = d; } };
  try { draw(g); split.note(0); free = -1; loose?.(g); split.note(0); } finally { var n = split.n; split = null; }
  for (let i = 0; i < own.length; i++) if (own[i] === -1) { const q = [i]; own[i] = ++n; while (q.length) { const p = q.pop(), x = p % W, y = (p / W) | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Y = y + b, k = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && own[k] === -1) { own[k] = n; q.push(k); } } } }
  const box = Array.from({ length: n + 1 }, () => [W, H, -1, -1, 0]); for (let i = 0; i < own.length; i++) if (own[i] > 0) { const b = box[own[i]], x = i % W, y = (i / W) | 0; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); b[4]++; }
  c.width = c.height = 1; const out = [];
  for (let id = 1; id <= n; id++) { const [x0, y0, x1, y1, size] = box[id]; if (size < 5) continue; // a small stencil, one pixel wider all round to take in the ink edge
    const mw = x1 - x0 + 3, mh = y1 - y0 + 3, m = make(mw, mh), t = m.getContext('2d'), im = t.createImageData(mw, mh);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (own[y * W + x] === id) for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) im.data[((y - y0 + b) * mw + x - x0 + a) * 4 + 3] = 255;
    t.putImageData(im, 0, 0); out.push({ mask: m, x: (x0 - 1) / Q - ax, y: (y0 - 1) / Q - ay, w: mw / Q, h: mh / Q }); }
  return out;
}
