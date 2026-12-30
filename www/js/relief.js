// Gives figures real volume. While a figure is painted, every shape in it also leaves its roundness in a map of the surface:
// which way each point faces, and what lies under what. Then one light, high on the left, is cast over the whole of it:
// curved sides fall into shade, steel shines, and arms, belts and helmets throw soft shadows on what is behind them.
let on = null, soft = 0;
export const softly = f => { soft = 1; try { f(); } finally { soft = 0; } }; // faces: gentler shade, so they stay easy to read
export const lifting = g => on && on.g === g;
export const lit = () => on ? 0.35 : 1; // the shapes' own painted light is turned down while the real one is on
const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const blur = (a, w, h, r) => { // two quick passes of a running average each way
  if (r < 1) return a; const b = new Float32Array(a.length), n = 2 * r + 1;
  for (let p = 0; p < 2; p++) {
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += x >= 0 && x < w ? a[o + x] : 0; for (let x = 0; x < w; x++) { b[o + x] = s / n; s += (x + r + 1 < w ? a[o + x + r + 1] : 0) - (x - r >= 0 ? a[o + x - r] : 0); } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += y >= 0 && y < h ? b[y * w + x] : 0; for (let y = 0; y < h; y++) { a[y * w + x] = s / n; s += (y + r + 1 < h ? b[(y + r + 1) * w + x] : 0) - (y - r >= 0 ? b[(y - r) * w + x] : 0); } }
  }
  return a;
};
// The shape alone, cut to its own box with a margin. A quarter size sketch finds the box, so only that part is drawn and read in full.
const Z = 4;
function mask(draw, pad) {
  const { m, q, W, H } = on, w4 = q.canvas.width, h4 = q.canvas.height, T = on.g.getTransform(), was = on; on = null;
  const into = c => { c.lineCap = was.g.lineCap; c.lineJoin = was.g.lineJoin; draw(c); };
  try {
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w4, h4); q.setTransform(T.a / Z, T.b / Z, T.c / Z, T.d / Z, T.e / Z, T.f / Z); into(q);
    const e = new Uint32Array(q.getImageData(0, 0, w4, h4).data.buffer); let a0 = w4, b0 = h4, a1 = -1, b1 = -1; for (let y = 0, i = 0; y < h4; y++) for (let x = 0; x < w4; x++, i++) if (e[i]) { if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; }
    if (a1 < 0) return null; const X0 = Math.max(0, (a0 - 1) * Z), Y0 = Math.max(0, (b0 - 1) * Z), BW = Math.min(W, (a1 + 2) * Z) - X0, BH = Math.min(H, (b1 + 2) * Z) - Y0; if (BW < 1 || BH < 1) return null;
    m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(X0, Y0, BW, BH); m.save(); m.beginPath(); m.rect(X0, Y0, BW, BH); m.clip(); m.setTransform(T); into(m); m.restore();
    const d = m.getImageData(X0, Y0, BW, BH).data; let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0, i = 3; y < BH; y++) for (let x = 0; x < BW; x++, i += 4) if (d[i] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad; const w = x1 - x0 + 1, h = y1 - y0 + 1, a = new Float32Array(w * h);
    for (let y = Math.max(0, -y0); y < h && y + y0 < BH; y++) for (let x = Math.max(0, -x0); x < w && x + x0 < BW; x++) a[y * w + x] = d[((y + y0) * BW + x + x0) * 4 + 3] / 255; return { a, w, h, x0: x0 + X0, y0: y0 + Y0 };
  } finally { on = was; }
}
export function raise(draw, thin) { // a new shape lies on top of the others
  const K = mask(draw, 9); if (!K) return; const { a, w, h, x0, y0 } = K, { W, H, nx, ny, sh, has } = on, d = new Float32Array(w * h); let R = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; d[i] = a[i] > 0.4 ? Math.min(d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.41, d[i - w + 1] + 1.41) : 0; }
  for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; if (d[i]) { d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.41, d[i + w - 1] + 1.41); if (d[i] > R) R = d[i]; } }
  const u = new Float32Array(w * h), v = new Float32Array(w * h), k = Math.max(R, 2); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!d[i]) continue; const gx = d[i - 1] - d[i + 1], gy = d[i - w] - d[i + w], l = Math.hypot(gx, gy) || 1, q = Math.min(0.96, 1 - (d[i] - 0.5) / k); u[i] = gx / l * q; v[i] = gy / l * q; }
  const r = Math.min(9, Math.round(R * 0.3)); blur(u, w, h, r); blur(v, w, h, r);
  const s = thin ? null : blur(a.slice(), w, h, 3), ox = 3, oy = 5; // what it throws below and to the right
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x + x0, Y = y + y0; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const i = y * w + x, j = Y * W + X, f = a[i];
    if (s && has[j] && f < 0.5 && x >= ox && y >= oy) { const q = s[i - ox - oy * w] * 0.62; if (q > sh[j]) sh[j] = q; }
    if (f > 0.02) { const g = has[j] ? f : 1, z = thin ? 0.8 : 1; nx[j] += (u[i] * z - nx[j]) * g; ny[j] += (v[i] * z - ny[j]) * g; sh[j] *= 1 - f; has[j] = 1; if (f > 0.5) on.sf[j] = soft; } }
}
export function crease(draw, deep) { const K = mask(draw, 4); if (!K) return; const { a, w, h, x0, y0 } = K, { W, H, nx, ny } = on; blur(a, w, h, 1); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const X = x + x0, Y = y + y0; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const i = y * w + x, j = Y * W + X; nx[j] += (a[i + 1] - a[i - 1]) * deep; ny[j] += (a[i + w] - a[i - w]) * deep; } } // a fold or a seam cut into the surface
export function bump(x, y, rx, ry, a) { const t = on.g.getTransform(), { W, H, nx, ny } = on, X = t.a * x + t.c * y + t.e, Y = t.b * x + t.d * y + t.f, A = Math.max(2, Math.abs(rx * t.a)), B = Math.max(2, Math.abs(ry * t.d)); for (let j = Math.max(0, Math.ceil(Y - B)); j < Math.min(H, Y + B); j++) for (let i = Math.max(0, Math.ceil(X - A)); i < Math.min(W, X + A); i++) { const p = (i - X) / A, q = (j - Y) / B, r = p * p + q * q; if (r >= 1) continue; const k = a * 2.6 * (1 - r); nx[j * W + i] += p * k; ny[j * W + i] += q * k; } }
export function shadeOf(draw, k = 0.5) { const K = mask(draw, 8); if (!K) return; const { a, w, h, x0, y0 } = K, { W, H, sh, has } = on; blur(a, w, h, 3); for (let y = 6; y < h; y++) for (let x = 4; x < w; x++) { const X = x + x0, Y = y + y0; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, q = a[(y - 6) * w + x - 4] * k; if (has[j] && q > sh[j]) sh[j] = q; } } // the shadow of something that is drawn separately
const L = [-0.5, -0.62, 0.6], HL = (() => { const v = [L[0], L[1], L[2] + 1], l = Math.hypot(...v); return v.map(a => a / l); })(), Q = Math.hypot(...L);
export function solid(g, draw, after, hide) { // hide: a beast's skin, which never gleams
  const W = g.canvas.width, H = g.canvas.height, mc = make(W, H), qc = make(Math.ceil(W / Z), Math.ceil(H / Z)), n = W * H; on = { g, W, H, q: qc.getContext('2d', { willReadFrequently: true }), m: mc.getContext('2d', { willReadFrequently: true }), nx: new Float32Array(n), ny: new Float32Array(n), sh: new Float32Array(n), has: new Uint8Array(n), sf: new Uint8Array(n) }; const R = on;
  try { draw(g); if (after) after(); } finally { on = null; mc.width = mc.height = qc.width = qc.height = 1; }
  const im = g.getImageData(0, 0, W, H), d = im.data, { nx, ny, sh, sf } = R;
  for (let i = 0, j = 0; i < n; i++, j += 4) { if (!d[j + 3]) continue; let x = nx[i], y = ny[i], l = Math.hypot(x, y); if (l > 0.98) { x *= 0.98 / l; y *= 0.98 / l; l = 0.98; } const z = Math.sqrt(1 - l * l), c = (x * L[0] + y * L[1] + z * L[2]) / Q, f = Math.max(0, c), r = d[j], a = d[j + 1], b = d[j + 2], hi = Math.max(r, a, b), lo = Math.min(r, a, b), steel = !hide && !sf[i] && hi > 95 && lo < 226 && b >= r - 4 && hi - lo < hi * 0.16;
    let k = 0.56 + f * (hide ? 0.56 : 0.62); k *= 1 - sh[i] * 0.85; if (sf[i]) k = 0.5 + k * 0.52; const cool = Math.max(0, 1 - k), sp = Math.max(0, x * HL[0] + y * HL[1] + z * HL[2]), s = steel ? sp ** 12 * 34 : hide || sf[i] ? 0 : sp ** 8 * 6, back = Math.max(0, x * 0.75 + y * 0.5 - 0.62) * (1 - sh[i]) * (hide ? 22 : 34); // light thrown back from the ground
    d[j] = r * k + s + back * 0.55; d[j + 1] = a * k * (1 - cool * 0.05) + s * 0.96 + back * 0.6; d[j + 2] = b * k * (1 + cool * 0.16) + s * 0.88 + back + cool * 7; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(im, 0, 0); g.restore();
}
