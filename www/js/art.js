// All art is drawn in code and cached as sprites, so it stays sharp on any screen.
import { skinOf } from './skins.js';
import { decorate, ROOM } from './themes.js';
import { land, inLook, look, rock, mossy, timber, logs, ends, palisade, crownTooth, gemTooth, crowned, slates, horn, temple, panels, skirt, railing } from './mason.js';
import { homely } from './homely.js';
import { living, lively, still, record, recording } from './alive.js';
import { burn, shaft } from './fire.js';
import { STAGES, taller, footing, dress } from './stages.js';
import { UNITS, BUILDINGS, SPELLS, TRAPS, rng } from './sim.js';
import { trapIcon } from './traps.js';
import { cube, whole, behind, jut, jutting, bare, parts, skull, sprite, cache, poly, box, dot, line, rod, shade } from './brush.js';
import { TEAM, portrait, mine } from './figures.js';
export { TEAM };

const seeded = (x, y) => rng(Math.round(x * 371 + y * 911) + 5);
// Buildings are solid: you see the front, and past its right hand corner the side wall, running back and up.
// `side` sets up that wall: inside `paint`, u goes back from the corner and v goes down, as on a flat wall.
let solid = true;
export const upright = f => { solid = false; try { f(); } finally { solid = true; } }; // walls and gates stand shoulder to shoulder: no sides
export const deep = w => solid ? Math.min(0.36, 0.05 + w * 0.24) : 0, RISING = 0.55;
export function side(g, x, y, h, D, paint) { if (!D) return; g.save(); g.transform(1, -RISING, 0, 1, x, y); g.beginPath(); g.rect(0, 0, D, h); g.clip(); paint(D, h); const v = g.createLinearGradient(0, 0, D, 0); v.addColorStop(0, 'rgba(14,6,26,.42)'); v.addColorStop(1, 'rgba(14,6,26,.62)'); g.fillStyle = v; g.fillRect(0, 0, D, h); const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, 'rgba(14,6,26,0)'); b.addColorStop(1, 'rgba(14,6,26,.3)'); g.fillStyle = b; g.fillRect(0, 0, D, h); g.restore(); line(g, 'rgba(18,10,16,.8)', 0.022, x, y, x, y + h); line(g, 'rgba(255,246,226,.3)', 0.018, x - 0.02, y + 0.02, x - 0.02, y + h - 0.02); }
const fade = (g, x, y, w, h, a, up) => { const v = g.createLinearGradient(0, y, 0, y + h); v.addColorStop(up ? 1 : 0, `rgba(12,5,20,${a})`); v.addColorStop(up ? 0 : 1, 'rgba(12,5,20,0)'); g.fillStyle = v; g.fillRect(x, y, w, h); };
export const lit = whole((g, x, y, w = 0.12, h = 0.2) => { // a window set deep into the wall: stone surround, glowing panes, a sill that throws a shadow
  { const X = x + w / 2, Y = y + h / 2, R = Math.max(w, h) * 1.25, v = g.createRadialGradient(X, Y, 0, X, Y, R); v.addColorStop(0.2, 'rgba(255,170,80,.42)'); v.addColorStop(1, 'rgba(255,160,70,0)'); g.fillStyle = v; g.fillRect(X - R, Y - R, R * 2, R * 2); } box(g, rock('#8d8880'), x - 0.055, y - 0.06, w + 0.11, h + 0.1); line(g, 'rgba(255,248,232,.5)', 0.014, x - 0.045, y - 0.05, x + w + 0.045, y - 0.05); box(g, '#1d100e', x - 0.022, y - 0.022, w + 0.044, h + 0.044);
  g.fillStyle = '#ff9f45'; g.fillRect(x, y, w, h); g.fillStyle = '#ffe2a0'; g.fillRect(x + w * 0.24, y + h * 0.38, w * 0.62, h * 0.58); g.fillStyle = 'rgba(60,16,10,.6)'; g.fillRect(x, y, w, h * 0.13); g.fillRect(x, y, w * 0.13, h); // the wall's thickness, in shade
  line(g, '#2a1712', 0.022, x + w / 2, y, x + w / 2, y + h); line(g, '#2a1712', 0.018, x, y + h * 0.45, x + w, y + h * 0.45); fade(g, x - 0.05, y + h + 0.075, w + 0.1, 0.07, 0.5); box(g, look() === 'snow' ? '#ffffff' : rock('#b3aea4'), x - 0.075, y + h + 0.025, w + 0.15, 0.05); line(g, 'rgba(255,250,236,.6)', 0.012, x - 0.065, y + h + 0.032, x + w + 0.065, y + h + 0.032); jut(g, F => box(F, '#000', x - 0.075, y + h + 0.025, w + 0.15, 0.05));
}, true);
// Rows of separate stones, each with a lit upper edge and a shaded lower one.
function courses(g, w, h, r, base, big = 1) {
  const H = 0.19 * big; for (let n = 0, j = 0; j < h; j += H, n++) for (let i = -(n % 2) * 0.17; i < w;) {
    const l = (0.24 + r() * 0.2) * big, q = r(), e = 0.02; g.fillStyle = base; g.fillRect(i, j, l, H); g.fillStyle = q < 0.4 ? `rgba(255,248,232,${0.04 + q * 0.32})` : `rgba(16,10,22,${(q - 0.4) * 0.4})`; g.fillRect(i, j, l, H);
    const v = g.createLinearGradient(0, j, 0, j + H); v.addColorStop(0, 'rgba(255,248,232,.17)'); v.addColorStop(0.45, 'rgba(255,248,232,0)'); v.addColorStop(1, 'rgba(12,6,20,.3)'); g.fillStyle = v; g.fillRect(i, j, l, H);
    line(g, 'rgba(255,248,232,.3)', 0.013, i + e, j + H - e, i + e, j + e, i + l - e, j + e); line(g, 'rgba(12,6,18,.34)', 0.015, i + l - e, j + e, i + l - e, j + H - e, i + e, j + H - e); line(g, 'rgba(16,10,16,.8)', 0.02, i, j, i + l, j, i + l, j + H);
    if (r() < 0.1) line(g, 'rgba(20,14,20,.65)', 0.014, i + l * 0.4, j + 0.02, i + l * 0.55, j + H * 0.5, i + l * 0.45, j + H * 0.85); i += l; }
}
// A block of masonry: front, side wall, and the lighter course that runs round its top.
export function stone(g, x, y, w, h, top = 0.3, tone = 0) {
  const T = [['#a09c93', '#6c6968'], ['#87817a', '#585355']][tone] || ['#87817a', '#585355'], r = seeded(x, y), D = deep(w), Y = y - (top || 0), wood = timber(), snowy = look() === 'snow', fine = temple(), far = land(), lay = (g, w, h, r, c, big, dark) => far ? far.wall(g, w, h, r, dark) : fine ? panels(g, w, h, r, dark) : wood ? logs(g, w, h, r, dark) : courses(g, w, h, r, c, big); T[0] = rock(T[0]); T[1] = rock(T[1]);
  side(g, x + w, Y, h + (top || 0), D, (d, H) => { g.save(); g.translate(0, top || 0); lay(g, d, h, r, T[1], 0.9, 0.85); g.restore(); if (top) { g.fillStyle = T[0]; g.fillRect(0, 0, d, top); line(g, 'rgba(16,10,16,.7)', 0.025, 0, top, d, top); } });
  if (top) { const b = D || 0, u = D ? D * RISING : 0.1; poly(g, snowy ? '#dfeaf6' : shade(T[1], 0.62), x, Y + 0.01, x + b, Y - u, x + w + b, Y - u, x + w, Y + 0.01); line(g, 'rgba(255,248,232,.2)', 0.016, x + b + 0.02, Y - u + 0.02, x + w + b - 0.02, Y - u + 0.02); } // the flat top, seen from above
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); lay(g, w, h, r, T[1], 1, 1);
  if (!wood && !fine && !far && w > 0.5 && h > 0.6) for (let j = 0, n = 0; j < h; j += 0.19, n++) for (const e of [0, 1]) { const l = n % 2 ? 0.2 : 0.13, a = e ? w - l : 0; box(g, T[0], a, j + 0.008, l, 0.174); line(g, 'rgba(255,250,236,.45)', 0.013, a + 0.015, j + 0.024, a + l - 0.015, j + 0.024); } // squared cornerstones
  g.translate(-x, -y); const v = g.createLinearGradient(x, 0, x + w, 0); v.addColorStop(0, 'rgba(255,244,220,.13)'); v.addColorStop(0.35, 'rgba(255,244,220,0)'); v.addColorStop(1, 'rgba(14,6,26,.26)'); g.fillStyle = v; g.fillRect(x, y, w, h); fade(g, x, y + h * 0.5, w, h * 0.5, 0.34, true); if (top) fade(g, x, y, w, Math.min(0.15, h * 0.4), 0.55);
  if (mossy()) for (let i = 0; i < w * 9; i++) dot(g, `rgba(${r() < 0.5 ? '92,116,66' : '70,92,58'},.55)`, x + r() * w, y + h - r() * r() * 0.32, 0.02 + r() * 0.045, 0.02 + r() * 0.02); g.restore();
  jut(g, F => { box(F, '#000', x - 0.02, Y - 0.02, w + 0.04, h + (top || 0) + 0.02); if (D) poly(F, '#000', x + w, Y - 0.02, x + w + D + 0.02, Y - 0.02 - D * RISING, x + w + D + 0.02, y + h - D * RISING, x + w, y + h); }, true); // whatever it stands in front of throws no shadow here
  if (top) jut(g, F => box(F, '#000', x - 0.02, Y, w + 0.04, top + 0.03));
  if (far) { if (top > 0.1) far.top(g, x, y, w, top, D, D * RISING); else if (top) box(g, T[0], x - 0.015, Y, w + 0.03, top); return; }
  if (fine && top > 0.15) { skirt(g, x, y, w, top, D, D * RISING); return; }
  if (top) { box(g, T[0], x - 0.015, Y, w + 0.03, top); if (top > 0.16) for (let j = 1; j < top / 0.17; j++) line(g, 'rgba(20,14,20,.35)', 0.015, x, Y + j * 0.17, x + w, Y + j * 0.17); for (let i = 0; i < w / 0.3; i++) { const a = x + (i + 0.3 + r() * 0.4) * 0.3; if (a < x + w - 0.04) line(g, 'rgba(20,14,20,.32)', 0.014, a, Y + 0.01, a, Y + Math.min(top, 0.17)); } line(g, 'rgba(255,250,236,.6)', 0.022, x + 0.01, Y + 0.012, x + w - 0.01, Y + 0.012); line(g, 'rgba(14,8,16,.6)', 0.024, x, y, x + w, y); if (snowy) { const t = Math.min(0.13, top * 0.55), n = Math.max(2, Math.round(w / 0.16)), p = [x - 0.015, Y - 0.005, x + w + 0.015, Y - 0.005]; for (let i = n; i >= 0; i--) p.push(x - 0.015 + (w + 0.03) * i / n, Y + t * (0.62 + r() * 0.5)); poly(g, 'rgba(110,140,180,.55)', ...p.map((v, i) => i % 2 && i > 3 ? v + 0.018 : v)); poly(g, '#ffffff', ...p); } }
  if (wood && solid && w > 0.5 && h > 0.6) ends(g, x, y, w, h);
}
// Battlements. Every tooth is a block of its own, and a row of them runs back along the side.
export const teeth = (g, x, y, w, n, tone = '#aba79e') => {
  const far = land(); if (far) { const D = deep(w); if (D > 0.18) { g.save(); g.transform(1, -RISING, 0, 1, x + w, y); far.teeth(g, 0, 0, D, 1, 0.55); g.restore(); } far.teeth(g, x, y, w, n, 1); return; }
  if (temple()) { const D = deep(w); if (D > 0.18) { g.save(); g.transform(1, -RISING, 0, 1, x + w, y); railing(g, 0, 0, D, 1, 0.55); g.restore(); } railing(g, x, y, w, n); return; }
  tone = rock(tone); if (timber()) { const D = deep(w); if (D > 0.18) { g.save(); g.transform(1, -RISING, 0, 1, x + w, y); palisade(g, 0, 0, D, 1, 0.55); g.restore(); } palisade(g, x, y, w, n); return; } const gems = look() === 'crystal', snowy = look() === 'snow';
  const s = w / (n * 2 - 1), D = deep(w), t = solid ? Math.min(0.07, s * 0.4) : Math.min(0.05, s * 0.3), up = t * RISING, tooth = (a, b, l, dark) => { poly(g, shade(tone, dark ? 0.42 : 0.5), a + l, b - 0.23, a + l + t, b - 0.23 - up, a + l + t, b + 0.03 - up, a + l, b + 0.03); poly(g, shade(tone, dark ? 0.85 : 1.14), a, b - 0.23, a + t, b - 0.23 - up, a + l + t, b - 0.23 - up, a + l, b - 0.23); box(g, shade(tone, dark ? 0.5 : 0.8), a, b - 0.23, l, 0.26); if (!dark) { line(g, 'rgba(255,250,236,.55)', 0.016, a + 0.012, b - 0.215, a + l - 0.012, b - 0.215); line(g, 'rgba(16,10,16,.45)', 0.014, a, b - 0.1, a + l, b - 0.1); } };
  if (D > 0.18) for (const q of [0.92, 0.42]) { const a = x + w + D * q - 0.05, b = y - D * q * RISING; if (gems) gemTooth(g, a, b, 0.07, 1, true); else { tooth(a, b, 0.07, true); if (snowy) poly(g, '#dfeaf6', a, b - 0.17, a, b - 0.235, a + 0.07, b - 0.235, a + 0.07, b - 0.18); } } for (let i = 0; i < n; i++) if (gems) gemTooth(g, x + i * 2 * s, y, s, i); else if (look() === 'ghost' && i % 3 === 1) { const a = x + i * 2 * s; poly(g, shade(tone, 0.4), a + s, y + 0.03, a + s, y - 0.1, a + s + t, y - 0.1 - up, a + s + t, y - up + 0.03); poly(g, shade(tone, 0.8), a, y + 0.03, a, y - 0.2, a + s * 0.35, y - 0.17, a + s * 0.5, y - 0.09, a + s, y - 0.1, a + s, y + 0.03); line(g, 'rgba(230,255,246,.6)', 0.015, a, y - 0.2, a + s * 0.35, y - 0.17, a + s * 0.5, y - 0.09, a + s, y - 0.1); } else { tooth(x + i * 2 * s, y, s); if (snowy) poly(g, '#ffffff', x + i * 2 * s, y - 0.23, x + i * 2 * s + t, y - 0.23 - up, x + i * 2 * s + s + t, y - 0.23 - up, x + i * 2 * s + s, y - 0.23); crownTooth(g, x + i * 2 * s, y, s, i, n); }
};
const boards = (g, w, h, r, c, step) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < w - 0.02; i += step) { const l = Math.min(step, w - i); g.fillStyle = r() < 0.5 ? `rgba(255,235,200,${r() * 0.2})` : `rgba(14,8,14,${r() * 0.28})`; g.fillRect(i, 0, l, h); const v = g.createLinearGradient(i, 0, i + l, 0); v.addColorStop(0, 'rgba(255,238,206,.2)'); v.addColorStop(0.5, 'rgba(255,238,206,0)'); v.addColorStop(1, 'rgba(12,5,12,.32)'); g.fillStyle = v; g.fillRect(i, 0, l, h); line(g, 'rgba(20,11,10,.85)', 0.02, i, 0, i, h); for (let k = 0; k < 2; k++) { const a = i + l * (0.3 + r() * 0.4), b = r() * h * 0.6; line(g, 'rgba(24,14,12,.32)', 0.011, a, b, a + (r() - 0.5) * 0.03, b + h * (0.2 + r() * 0.2)); } if (r() < 0.3) dot(g, 'rgba(30,16,12,.6)', i + l / 2, h * (0.25 + r() * 0.5), 0.018, 0.026); dot(g, '#d3c3a6', i + l / 2, 0.05, 0.012); } };
export const planks = (g, c, x, y, w, h, step = 0.15) => {
  const r = seeded(x, y), big = w > 0.7 && h > 0.4; if (big) side(g, x + w, y, h, deep(w), (d, H) => { boards(g, d, H, r, c, step * 0.75); g.fillStyle = shade(c, 0.7); g.fillRect(0, H - 0.08, d, 0.08); });
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); boards(g, w, h, r, c, step); g.restore(); fade(g, x, y + h * 0.55, w, h * 0.45, 0.32, true); if (big) for (const a of [x, x + w - 0.08]) { box(g, shade(c, 1.12), a, y, 0.08, h); line(g, 'rgba(255,240,212,.35)', 0.014, a + 0.018, y + 0.02, a + 0.018, y + h - 0.02); } // corner posts
  box(g, shade(c, 0.72), x - 0.02, y + h - 0.08, w + 0.04, 0.08); line(g, 'rgba(255,240,212,.3)', 0.013, x, y + h - 0.068, x + w, y + h - 0.068);
};
export const door = whole((g, x, y, w, h, c = '#5e432e') => { // set back into a stone surround
  box(g, rock('#8f8b84'), x - 0.08, y - 0.1, w + 0.16, h + 0.1); for (let i = 1; i < h / 0.16; i++) for (const a of [x - 0.08, x + w + 0.005]) line(g, 'rgba(20,12,18,.5)', 0.014, a, y + i * 0.16, a + 0.075, y + i * 0.16); box(g, '#b3aea4', x - 0.11, y - 0.13, w + 0.22, 0.085); line(g, 'rgba(255,250,236,.6)', 0.014, x - 0.1, y - 0.118, x + w + 0.1, y - 0.118);
  planks(g, c, x, y, w, h, w / 4); fade(g, x, y, w, h * 0.3, 0.65); g.fillStyle = 'rgba(12,5,16,.42)'; g.fillRect(x, y, w * 0.1, h); for (const k of [0.2, 0.65]) { box(g, '#2c2a30', x, y + h * k, w, 0.05); line(g, 'rgba(220,222,235,.4)', 0.012, x + 0.01, y + h * k + 0.012, x + w - 0.01, y + h * k + 0.012); for (const q of [0.15, 0.5, 0.85]) dot(g, '#8f8e99', x + w * q, y + h * k + 0.027, 0.013); } dot(g, '#7a5a1c', x + w * 0.79, y + h * 0.5 + 0.008, 0.034); dot(g, '#e6bb52', x + w * 0.78, y + h * 0.5, 0.027);
}, true);
export const barrel = whole((g, x, y, r = 0.12) => { poly(g, '#8a6743', x - r * 0.8, y, x - r, y - r, x - r * 0.8, y - r * 2, x + r * 0.8, y - r * 2, x + r, y - r, x + r * 0.8, y); for (const k of [0.4, 1.6]) line(g, '#4d4f55', 0.03, x - r * 0.88, y - r * k, x + r * 0.88, y - r * k); dot(g, '#a57f55', x, y - r * 2, r * 0.8, r * 0.28); });
export const crate = whole((g, x, y, a = 0.22) => { box(g, '#97714a', x, y - a, a, a); box(g, '#b58a5c', x, y - a * 1.35, a, a * 0.35); line(g, '#5f432a', 0.028, x + 0.02, y - 0.02, x + a - 0.02, y - a + 0.02); g.strokeStyle = '#6f5136'; g.lineWidth = 0.03; g.strokeRect(x + 0.02, y - a + 0.02, a - 0.04, a - 0.04); });
export const sack = whole((g, x, y) => { poly(g, '#b8a078', x - 0.12, y, x - 0.13, y - 0.12, x - 0.04, y - 0.2, x + 0.04, y - 0.2, x + 0.13, y - 0.11, x + 0.12, y); line(g, '#6f5136', 0.025, x - 0.05, y - 0.19, x + 0.05, y - 0.19); });
export const torch = lively('torch', whole((g, x, y) => { shaft(g, x, y - 0.2, 0.26); if (!recording()) burn(g, x, y - 0.28, 0.85, 0.3, 0); }));
const grass = (g, s, n) => { const r = seeded(s, n); for (let i = 0; i < n; i++) { const x = 0.06 + r() * (s - 0.12), y = s - 0.02 - r() * 0.05, c = r() < 0.5 ? '#6d7a4c' : '#55643f'; for (const d of [-0.05, 0, 0.05]) line(g, c, 0.018, x, y, x + d, y - 0.08 - r() * 0.07); } };
const pole = whole((g, x, y) => { rod(g, '#4a3526', 0.04, x, y, x, y - 0.78); dot(g, '#e6c25a', x, y - 0.8, 0.04); }), cloth = living('flag', still('flag', 2));
export const flag = whole((g, x, y, c) => { pole(g, x, y); cloth(g, x, y, c); });
// Rows of round-ended shingles inside whatever is clipped, from (x, y) up.
function shingles(g, x, y, w, h, r, c) {
  const T = Math.max(0.13, h / Math.max(3, Math.round(h / 0.155))), W = 0.155; g.fillStyle = shade(c, 0.6); g.fillRect(x, y - h, w, h + 0.1);
  for (let n = Math.ceil(h / T); n >= 0; n--) for (let i = x - (n % 2) * W / 2, b = y - n * T; i < x + w; i += W) { const q = r(); g.beginPath(); g.moveTo(i, b - T * 1.25); g.lineTo(i, b - 0.045); g.quadraticCurveTo(i + W / 2, b + 0.05, i + W, b - 0.045); g.lineTo(i + W, b - T * 1.25); g.closePath(); const v = g.createLinearGradient(0, b - T, 0, b + 0.02), k = 0.86 + q * 0.3; v.addColorStop(0, shade(c, k * 0.55)); v.addColorStop(0.4, shade(c, k)); v.addColorStop(1, shade(c, k * 1.18)); g.fillStyle = v; g.fill(); g.strokeStyle = 'rgba(16,6,12,.62)'; g.lineWidth = 0.014; g.stroke(); line(g, 'rgba(255,236,208,.2)', 0.012, i + 0.03, b - 0.022, i + W - 0.03, b - 0.022); }
}
// A roof seen from the front corner: the wide near slope, the dark one running back, boards along the edges, and its shadow on the wall.
export const roof = (g, x, y, w, h, a = '#7d463e', b = '#55303a', air = false) => { // air: nothing under the eaves to cast a shadow on
  [a, b] = slates(a, b); const m = x + w / 2, r = seeded(x + w, y), D = deep(w), L = x - 0.14, R = x + w + 0.14, by = y - D * RISING; if (!air) fade(g, x, y, w, 0.24, 0.72); if (D && !air) { g.save(); g.transform(1, -RISING, 0, 1, x + w, y); fade(g, 0, 0, D, 0.26, 0.7); g.restore(); }
  if (!air) jut(g, F => box(F, '#000', x - 0.1, y - 0.04, w + 0.2, 0.1));
  if (crowned(g, x, y, w, h, D, D * RISING, r, air)) return;
  if (D) { const T = [R, y, m, y - h, R + D, by]; poly(g, b, ...T); g.save(); g.beginPath(); g.moveTo(R, y); g.lineTo(m, y - h); g.lineTo(R + D, by); g.clip(); g.transform(1, -RISING, 0, 1, R, y); shingles(g, -w, 0.02, w + D * 2, h * 2, r, shade(b, 0.92)); g.restore(); poly(g, 'rgba(14,5,24,.3)', ...T); }
  g.save(); g.beginPath(); g.moveTo(L, y); g.lineTo(m, y - h); g.lineTo(R, y); g.clip(); shingles(g, L - 0.05, y + 0.01, w + 0.4, h, r, a); const v = g.createLinearGradient(L, y - h, R, y); v.addColorStop(0, 'rgba(255,238,206,.26)'); v.addColorStop(0.5, 'rgba(255,238,206,0)'); v.addColorStop(1, 'rgba(14,5,24,.36)'); g.fillStyle = v; g.fillRect(L, y - h, R - L, h); if (mossy()) for (let i = 0; i < w * 4; i++) dot(g, 'rgba(96,120,66,.4)', x + r() * w, y - r() * h * 0.5, 0.03 + r() * 0.04, 0.02); g.restore();
  if (D) { poly(g, shade('#8a6846', 0.55), R, y - 0.01, R + D, by - 0.01, R + D, by + 0.06, R, y + 0.06); rod(g, '#6f543a', 0.034, m, y - h, R + D, by); } box(g, '#8a6846', L, y - 0.012, R - L, 0.072); line(g, 'rgba(255,240,212,.45)', 0.014, L + 0.01, y + 0.004, R - 0.01, y + 0.004); rod(g, '#a5825a', 0.045, L, y, m, y - h, R, y);
};

// The sign of the barracks: two swords crossed behind a shield.
export const crossed = whole((g, x, y, c) => {
  for (const s of [-1, 1]) { g.save(); g.translate(x, y); g.scale(s, 1); g.rotate(0.75); poly(g, '#d4d8dd', -0.045, 0.2, -0.045, -0.4, 0, -0.52, 0.045, -0.4, 0.045, 0.2); line(g, '#8d929b', 0.016, 0, 0.18, 0, -0.42); box(g, '#d9a93f', -0.13, 0.2, 0.26, 0.055); rod(g, '#5a3a24', 0.05, 0, 0.27, 0, 0.38); dot(g, '#d9a93f', 0, 0.42, 0.04); g.restore(); }
  poly(g, c, x - 0.17, y - 0.17, x, y - 0.21, x + 0.17, y - 0.17, x + 0.14, y + 0.08, x, y + 0.23, x - 0.14, y + 0.08); line(g, '#efe5cd', 0.03, x, y - 0.17, x, y + 0.17); line(g, '#efe5cd', 0.03, x - 0.13, y - 0.04, x + 0.13, y - 0.04);
});
const wheel = whole((g, x, y, r) => { dot(g, '#2b1d16', x, y, r); dot(g, '#8a6846', x, y, r * 0.84); dot(g, '#2b1d16', x, y, r * 0.62); for (let a = 0; a < 3; a++) line(g, '#8a6846', r * 0.18, x + Math.cos(a * 1.05) * r * 0.7, y + Math.sin(a * 1.05) * r * 0.7, x - Math.cos(a * 1.05) * r * 0.7, y - Math.sin(a * 1.05) * r * 0.7); dot(g, '#c9a24a', x, y, r * 0.24); });
const WARD = whole(g => { // the inside of the medical tent, always lamplit: a cot with a pillow, a shelf of bottles, a lamp on the ridge
  g.save(); g.beginPath(); g.moveTo(0.7, 1.85); g.lineTo(1, 0.95); g.lineTo(1.3, 1.85); g.closePath(); g.clip(); const v = g.createRadialGradient(1, 1.3, 0.02, 1, 1.4, 0.62); v.addColorStop(0, '#fff3c4'); v.addColorStop(0.35, '#ffd489'); v.addColorStop(1, '#c98343'); g.fillStyle = v; g.fillRect(0.6, 0.9, 0.8, 1); poly(g, '#b98a56', 0.6, 1.72, 1.4, 1.72, 1.4, 1.9, 0.6, 1.9);
  line(g, '#7a5234', 0.02, 1.02, 1.5, 1.3, 1.5); for (const [x, c] of [[1.06, '#d8574f'], [1.12, '#4f9a5c'], [1.18, '#4a8fb0']]) box(g, c, x, 1.43, 0.035, 0.065); for (const x of [0.8, 1.1]) line(g, '#5a3a24', 0.025, x, 1.7, x, 1.8); box(g, '#f4eedd', 0.77, 1.64, 0.36, 0.07); box(g, '#c23b36', 0.92, 1.64, 0.2, 0.07); dot(g, '#fffaf0', 0.82, 1.625, 0.05, 0.03);
  line(g, '#5a3a24', 0.014, 1, 0.95, 1, 1.17); dot(g, 'rgba(255,250,214,.75)', 1, 1.23, 0.13); box(g, '#5a3a24', 0.97, 1.165, 0.06, 0.02); box(g, '#fffbe0', 0.973, 1.185, 0.054, 0.075); box(g, '#5a3a24', 0.965, 1.26, 0.07, 0.018); g.restore();
});
const OBSERVATORY = whole(g => {
  const X = 1.08, Y = 0.36; stone(g, X - 0.36, Y + 0.06, 0.72, 0.3, 0.05, 1); box(g, '#a7a198', X - 0.4, Y + 0.33, 0.8, 0.06); for (const x of [X - 0.22, X + 0.22]) { box(g, '#17100e', x - 0.035, Y + 0.18, 0.07, 0.11); } // the drum it stands on
  dot(g, '#2c2830', X, Y + 0.035, 0.6, 0.15); dot(g, '#8d6a48', X, Y - 0.01, 0.58, 0.14); for (let i = -4; i < 5; i++) { const h = 0.125 * Math.sqrt(1 - (i / 5) ** 2); line(g, 'rgba(40,22,14,.55)', 0.014, X + i * 0.115, Y - 0.01 - h, X + i * 0.115, Y - 0.01 + h); } // plank floor
  // A whole dome turned to the right: its slit is seen from the side, and the front half of the telescope reaches out of it.
  const dome = (rx, ry) => { g.beginPath(); g.moveTo(X - rx, Y); g.ellipse(X, Y, rx, ry, 0, Math.PI, 0); g.closePath(); };
  dome(0.53, 0.68); g.fillStyle = '#17302f'; g.fill(); dome(0.505, 0.655); g.fillStyle = '#2f6b66'; g.fill(); g.save(); g.clip(); const v = g.createRadialGradient(X - 0.22, Y - 0.45, 0, X - 0.1, Y - 0.2, 0.75); v.addColorStop(0, 'rgba(214,255,242,.6)'); v.addColorStop(0.45, 'rgba(214,255,242,0)'); v.addColorStop(1, 'rgba(4,16,20,.7)'); g.fillStyle = v; g.fillRect(X - 0.6, Y - 0.8, 1.2, 0.9);
  for (const k of [-0.36, -0.14, 0.08]) { g.strokeStyle = 'rgba(8,30,30,.6)'; g.lineWidth = 0.018; g.beginPath(); g.ellipse(X, Y, Math.abs(k), 0.655, 0, k < 0 ? Math.PI : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : 0); g.stroke(); } line(g, '#1d4a47', 0.05, X - 0.55, Y - 0.03, X + 0.55, Y - 0.03); g.restore();
  const slit = d => { g.beginPath(); g.moveTo(X + 0.2 - d, Y + 0.02); g.quadraticCurveTo(X + 0.2 - d, Y - 0.42, X + 0.07 - d, Y - 0.625 - d * 0.6); g.quadraticCurveTo(X + 0.4 + d, Y - 0.56 - d, X + 0.47 + d * 0.7, Y + 0.02); g.closePath(); };
  slit(0.05); g.fillStyle = '#4a3512'; g.fill(); slit(0.03); g.fillStyle = '#e0ae46'; g.fill(); slit(0); g.fillStyle = '#1a1420'; g.fill(); g.save(); g.clip(); const u = g.createRadialGradient(X + 0.3, Y - 0.12, 0, X + 0.3, Y - 0.15, 0.42); u.addColorStop(0, 'rgba(255,196,110,.9)'); u.addColorStop(1, 'rgba(120,60,40,.1)'); g.fillStyle = u; g.fillRect(X, Y - 0.7, 0.6, 0.8); g.restore();
  g.save(); g.beginPath(); g.moveTo(X + 0.2, Y + 0.1); g.quadraticCurveTo(X + 0.2, Y - 0.42, X + 0.07, Y - 0.625); g.lineTo(X + 0.07, Y - 1.4); g.lineTo(X + 1.3, Y - 1.4); g.lineTo(X + 1.3, Y + 0.1); g.closePath(); g.clip(); // whatever is left of the slit stays hidden inside
  const tube = (w, c, a, b) => rod(g, c, w, X + 0.1 + a * 0.78, Y - 0.14 - a * 0.62, X + 0.1 + b * 0.78, Y - 0.14 - b * 0.62); rod(g, '#6b4a2e', 0.045, X + 0.32, Y - 0.3, X + 0.32, Y + 0.02); tube(0.12, '#c9973a', 0, 0.55); tube(0.13, '#5a4218', 0.3, 0.325); tube(0.155, '#e0ae46', 0.52, 0.8); tube(0.165, '#5a4218', 0.51, 0.535); tube(0.17, '#5a4218', 0.79, 0.815); g.save(); g.translate(X + 0.1 + 0.83 * 0.78, Y - 0.14 - 0.83 * 0.62); g.rotate(-0.67); dot(g, '#17302f', 0, 0, 0.045, 0.09); dot(g, '#bdeeff', 0.004, 0, 0.03, 0.07); g.restore(); g.restore();
  dot(g, '#5a4218', X, Y - 0.7, 0.06); dot(g, '#e6c25a', X, Y - 0.7, 0.044);
  // the railing round the front of the platform
  for (let i = 0; i < 9; i++) { const a = Math.PI * i / 8, x = X + Math.cos(a) * 0.57, y = Y - 0.01 + Math.sin(a) * 0.135; line(g, '#231a18', 0.046, x, y, x, y - 0.17); line(g, '#b3aea4', 0.026, x, y, x, y - 0.17); } for (const [f, w] of [['#231a18', 0.055], ['#d8d2c4', 0.032]]) { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.ellipse(X, Y - 0.18, 0.57, 0.135, 0, 0, Math.PI); g.stroke(); }
});
export const FORGE = g => { g.translate(2.52, 2.84); g.scale(0.58, 0.58); g.translate(-2.5, -2.84); }; // the forge is drawn large and set down at a little over half that
const B = {
  store(g, c) {
    planks(g, '#6b4f39', 0.15, 0.95, 1.7, 0.9);
    roof(g, 0.15, 1, 1.7, 0.75, '#625f56', '#474549'); box(g, '#18100e', 0.7, 1.2, 0.6, 0.65); lit(g, 0.92, 1.3, 0.16, 0.18);
    for (let i = 0; i < 3; i++) dot(g, ['#8a6743', '#6f5136', '#8a6743'][i], 0.22 + i * 0.17, 1.8 - (i === 1 ? 0.14 : 0), 0.1); dot(g, '#e0b04a', 1.6, 1.78, 0.14, 0.1); box(g, c, 0.7, 1.08, 0.6, 0.09);
  },
  sanctum(g, c) {
    stone(g, 0.45, 1.4, 2.1, 1.4, 0, 1); roof(g, 0.44, 1.45, 2.12, 1.95, '#4c3d66', '#352a49');
    for (const x of [0.2, 2.35]) { stone(g, x, 1.14, 0.45, 1.66, 0); roof(g, x + 0.03, 1.16, 0.39, 0.96, '#4c3d66', '#352a49'); }
    whole(g => { dot(g, '#170f1d', 1.5, 1.9, 0.4); dot(g, '#b45cff', 1.5, 1.9, 0.32); dot(g, '#f0d6ff', 1.5, 1.9, 0.15); line(g, '#170f1d', 0.05, 1.5, 1.5, 1.5, 2.3); line(g, '#170f1d', 0.05, 1.1, 1.9, 1.9, 1.9); })(g);
    whole(g => { box(g, '#120c14', 1.3, 2.42, 0.4, 0.4); })(g); box(g, c, 0.95, 1.42, 1.1, 0.08);
  },
  academy(g, c) { // a stone hall under a full slate roof, with an observatory on top: a railed platform and a dome, with a great telescope inside
    stone(g, 0.2, 1.05, 1.6, 0.8, 0.07); roof(g, 0.2, 1.08, 1.6, 0.72, '#6f7f86', '#4c5960'); for (const x of [0.28, 0.62, 1.22, 1.56]) whole(g => { box(g, '#a7a198', x, 1.12, 0.14, 0.73); box(g, '#6d6964', x + 0.09, 1.12, 0.05, 0.73); })(g);
    door(g, 0.84, 1.28, 0.32, 0.57, '#4a3a2e'); lit(g, 1.41, 1.36, 0.12, 0.22); box(g, c, 0.2, 1.1, 1.6, 0.07); OBSERVATORY(g);
  },
  workshop(g, c) { // a timber shed built onto a great stone forge. Its fire, smoke and sparks are drawn live.
    planks(g, '#70543b', 0.05, 1.35, 2.35, 1.45, 0.18); roof(g, 0.05, 1.4, 2.35, 1, '#6d6258', '#4b4342'); box(g, '#17100e', 0.63, 1.8, 0.9, 1); box(g, c, 0.61, 1.67, 0.94, 0.1); wheel(g, 0.24, 2.58, 0.25); flag(g, 1.22, 0.45, c); g.save(); FORGE(g);
    // the chimney
    poly(g, '#17131a', 2.02, 0.75, 2.18, -1.42, 2.82, -1.42, 2.98, 0.75); stone(g, 2.14, -0.55, 0.72, 1.4, 0.1); stone(g, 2.2, -1.32, 0.6, 0.85, 0.08); stone(g, 2.1, -1.58, 0.8, 0.26, 0.1); box(g, '#0e0a0c', 2.22, -1.62, 0.56, 0.08); for (const y of [-0.98, -0.3, 0.32]) { box(g, '#2b2a31', 2.12, y, 0.76, 0.1); box(g, '#6b6a76', 2.12, y, 0.76, 0.03); for (const x of [2.2, 2.5, 2.8]) dot(g, '#a3a2ad', x, y + 0.055, 0.022); }
    // its belly, wider than the shed door is tall
    poly(g, '#17131a', 1.78, 2.86, 1.8, 1.4, 2.06, 0.68, 2.94, 0.68, 3.2, 1.4, 3.22, 2.86); stone(g, 1.84, 1.35, 1.32, 1.47, 0.25); stone(g, 2, 0.74, 1, 0.68, 0.16);
    for (const y of [1.3, 2.62]) { box(g, '#2b2a31', 1.8, y, 1.4, 0.13); box(g, '#6b6a76', 1.8, y, 1.4, 0.035); for (let i = 0; i < 6; i++) dot(g, '#a3a2ad', 1.9 + i * 0.24, y + 0.075, 0.026); }
    // the mouth, under an arch of blocks
    whole(g => {
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 + i / 8), x = 2.5 + Math.cos(a) * 0.5, y = 2.05 + Math.sin(a) * 0.46; dot(g, '#17131a', x, y, 0.13); dot(g, i % 2 ? '#8d8991' : '#77737d', x, y, 0.105); } for (const x of [2, 2.89]) for (let i = 0; i < 3; i++) box(g, i % 2 ? '#8d8991' : '#77737d', x, 2.06 + i * 0.19, 0.12, 0.17);
    poly(g, '#1a0c08', 2.11, 2.6, 2.11, 2.05, 2.24, 1.76, 2.5, 1.65, 2.76, 1.76, 2.89, 2.05, 2.89, 2.6); poly(g, '#ff7a22', 2.17, 2.6, 2.17, 2.15, 2.32, 1.92, 2.5, 1.8, 2.68, 1.92, 2.83, 2.15, 2.83, 2.6); poly(g, '#ffd66a', 2.28, 2.6, 2.3, 2.3, 2.5, 2.06, 2.7, 2.3, 2.72, 2.6);
    })(g);
    line(g, '#2b2a31', 0.15, 1.86, 0.98, 1.6, 1.0, 1.55, 1.42); line(g, '#8a5a3c', 0.09, 1.86, 0.98, 1.6, 1.0, 1.55, 1.42); // the bellows pipe from the shed
    g.restore(); g.translate(0.36, 0.06); whole(g => { box(g, '#2b2a31', 1.5, 2.72, 0.3, 0.07); box(g, '#3a383f', 1.6, 2.6, 0.12, 0.2); poly(g, '#7d7c88', 1.42, 2.48, 1.88, 2.48, 1.84, 2.6, 1.56, 2.62); })(g); g.translate(-0.36, -0.06); // the anvil
  },
  tent(g, c) { // canvas over a ridge pole that runs back
    const D = 0.4, u = D * RISING; rod(g, '#6b4a2e', 0.06, 0.94, 0.22, 1.08 + D, 0.16 - u);
    poly(g, '#8d846f', 1, 0.2, 1 + D, 0.2 - u, 1.25 + D, 0.3 - u, 1.95 + D, 1.85 - u, 1.95, 1.85, 1.25, 0.3); for (let i = 1; i < 4; i++) { const q = i / 4; line(g, 'rgba(24,14,20,.38)', 0.03, 1 + D * q, 0.2 - u * q, 1.25 + D * q, 0.3 - u * q, 1.95 + D * q, 1.85 - u * q); line(g, 'rgba(255,248,230,.16)', 0.02, 1.03 + D * q, 0.22 - u * q, 1.28 + D * q, 0.32 - u * q, 1.98 + D * q, 1.85 - u * q); } poly(g, 'rgba(14,6,26,.26)', 1.6, 1.08, 1.6 + D, 1.08 - u, 1.95 + D, 1.85 - u, 1.95, 1.85);
    poly(g, '#e4dcc8', 0.05, 1.85, 0.75, 0.3, 1, 0.2, 1, 1.85); poly(g, '#c9bfa8', 1, 0.2, 1.25, 0.3, 1.95, 1.85, 1, 1.85);
    for (const [a, b] of [[0.86, 0.24], [0.92, 0.46], [1.1, 1.52], [1.17, 1.76]]) { line(g, 'rgba(40,24,30,.22)', 0.05, a, 0.42, b, 1.83); line(g, 'rgba(255,252,240,.4)', 0.022, a - 0.04, 0.42, b - 0.045, 1.83); } line(g, 'rgba(255,252,240,.6)', 0.025, 0.09, 1.81, 0.765, 0.33, 1, 0.23, 1.24, 0.325); line(g, '#a59a82', 0.035, 0.06, 1.835, 1.94, 1.835);
    WARD(g); whole(g => { poly(g, '#7d745f', 1, 0.93, 1.05, 1.0, 1.34, 1.85, 1.24, 1.85); poly(g, '#f4eedd', 1, 0.93, 0.95, 1.0, 0.62, 1.85, 0.75, 1.85); })(g); // the flaps are folded back
    for (const [a, b, x, y] of [[0.42, 1.04, -0.12, 1.92], [1.86, 0.98, 2.42, 1.72]]) { line(g, '#cbbf9f', 0.018, a, b, x, y); rod(g, '#6b4a2e', 0.035, x, y + 0.03, x + 0.02, y - 0.06); }
    whole(g => { box(g, '#c23b36', 0.42, 1.22, 0.3, 0.1); box(g, '#c23b36', 0.52, 1.12, 0.1, 0.3); })(g); flag(g, 1, 0.25, c); },
  altar(g, c) { stone(g, 0.15, 1.3, 1.7, 0.55, 0.35, 1); stone(g, 0.5, 0.95, 1, 0.45, 0.25); for (const x of [0.12, 1.62]) { stone(g, x, 0.3, 0.28, 1.35, 0.1); whole(g => { dot(g, '#7fe6ff', x + 0.14, 0.08, 0.1, 0.14); })(g); } whole(g => { poly(g, '#3f9fd0', 0.78, 0.35, 1, -0.2, 1, 0.75); poly(g, '#7fe6ff', 1, -0.2, 1.22, 0.35, 1, 0.75); })(g); box(g, c, 0.5, 1.02, 1, 0.09); },
  auto(g, c) { // a wooden derrick with a turning wheel
    poly(g, '#6b4a2e', 0.02, 1, 0.14, 1, 0.52, -0.55, 0.44, -0.55); poly(g, '#8a6440', 0.86, 1, 0.98, 1, 0.56, -0.55, 0.48, -0.55); line(g, '#7a5636', 0.06, 0.16, 0.6, 0.84, 0.6); line(g, '#7a5636', 0.05, 0.27, 0.15, 0.73, 0.15); line(g, '#5a3f28', 0.04, 0.14, 0.95, 0.74, 0.18);
    dot(g, '#4d4f55', 0.5, -0.45, 0.25); dot(g, '#a9adb3', 0.5, -0.45, 0.2); dot(g, '#4d4f55', 0.5, -0.45, 0.14); for (let i = 0; i < 4; i++) { const a = i * 0.785 + 0.3; line(g, '#a9adb3', 0.04, 0.5 - Math.cos(a) * 0.2, -0.45 - Math.sin(a) * 0.2, 0.5 + Math.cos(a) * 0.2, -0.45 + Math.sin(a) * 0.2); }
    line(g, '#d9d0b8', 0.03, 0.5, -0.4, 0.5, 0.6); box(g, '#7d8188', 0.38, 0.55, 0.24, 0.24); box(g, '#5a5f68', 0.5, 0.55, 0.12, 0.24); poly(g, c, 0.5, -0.95, 0.9, -0.84, 0.5, -0.72); line(g, '#5a3f28', 0.04, 0.5, -0.95, 0.5, -0.62);
  },
  scarecrow(g, c) { // the soul lantern: an iron crook over a heap of skulls, with a cage hanging from it. The spirit inside is drawn live.
    dot(g, '#17131a', 0.5, 0.95, 0.56, 0.18); dot(g, '#4b4653', 0.5, 0.93, 0.53, 0.16); for (let i = 0; i < 9; i++) line(g, 'rgba(14,8,16,.7)', 0.018, 0.03 + i * 0.118, 0.94 + Math.sin(i * 0.39) * 0.1, 0.03 + i * 0.118, 1.02 + Math.sin(i * 0.39) * 0.1); dot(g, '#77717f', 0.5, 0.85, 0.52, 0.155); dot(g, '#3a3540', 0.5, 0.85, 0.42, 0.115); // a round stone plinth
    const crook = (col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0.16, 0.88); g.lineTo(0.2, 0.2); g.lineTo(0.13, -0.5); g.quadraticCurveTo(0.08, -1.32, 0.44, -1.34); g.quadraticCurveTo(0.68, -1.33, 0.64, -1.12); g.stroke(); };
    crook('#151217', 0.15); crook('#4b4a55', 0.1); crook('#7d7c8a', 0.03); for (const [x, y, a] of [[0.19, 0.35, -1], [0.14, -0.35, -1], [0.12, -0.85, -1], [0.3, -1.3, 0]]) poly(g, '#33313b', x, y - 0.07, a ? x - 0.17 : x - 0.05, a ? y - 0.13 : y - 0.2, a ? x : x + 0.07, y + 0.05);
    const skull = (x, y, r) => whole(g => { dot(g, '#17131a', x, y, r * 1.18, r * 1.1); dot(g, '#cfc6ac', x, y, r, r * 0.92); box(g, '#cfc6ac', x - r * 0.55, y + r * 0.5, r * 1.1, r * 0.5); dot(g, '#efe8d2', x - r * 0.25, y - r * 0.35, r * 0.4); dot(g, '#1b1419', x - r * 0.38, y + r * 0.12, r * 0.27); dot(g, '#1b1419', x + r * 0.38, y + r * 0.12, r * 0.27); for (let i = -1; i < 2; i++) line(g, '#1b1419', r * 0.1, x + i * r * 0.3, y + r * 0.65, x + i * r * 0.3, y + r * 0.98); })(g);
    skull(0.42, 0.62, 0.14); skull(0.72, 0.64, 0.13); skull(0.3, 0.8, 0.13); skull(0.58, 0.8, 0.15); skull(0.85, 0.82, 0.12);
    for (const [x, y, h] of [[0.06, 0.9, 0.16], [0.98, 0.9, 0.12]]) whole(g => { box(g, '#17131a', x - 0.055, y - h - 0.02, 0.11, h + 0.04); box(g, '#ded2b4', x - 0.035, y - h, 0.07, h); poly(g, '#cfe0ff', x - 0.035, y - h, x, y - h - 0.13, x + 0.035, y - h); })(g);
    whole(g => { poly(g, c, 0.15, -0.12, 0.31, -0.06, 0.27, 0.36, 0.2, 0.24, 0.12, 0.38, 0.1, 0); line(g, '#1d1a20', 0.05, 0.08, -0.1, 0.32, -0.06); })(g);
    whole(g => {
    line(g, '#8b8a98', 0.035, 0.64, -1.12, 0.64, -0.92); poly(g, '#26242e', 0.64, -1.02, 0.98, -0.74, 1.16, -0.84); poly(g, 'rgba(24,28,48,.7)', 0.91, -0.74, 1.07, -0.83, 1.07, -0.21, 0.91, -0.12); for (const q of [0.5, 1]) line(g, '#24222a', 0.035, 0.91 + 0.16 * q, -0.74 - 0.09 * q, 0.91 + 0.16 * q, -0.13 - 0.09 * q); poly(g, '#24222a', 0.97, -0.15, 1.13, -0.24, 1.13, -0.11, 0.97, -0.02); poly(g, '#151217', 0.64, -1.02, 0.98, -0.74, 0.3, -0.74); poly(g, '#5b5a68', 0.64, -0.97, 0.9, -0.76, 0.38, -0.76); for (const a of [0.47, 0.81]) line(g, '#8b8a98', 0.018, 0.64, -0.97, a, -0.76); // the cage's roof and floor
    box(g, 'rgba(24,28,48,.55)', 0.37, -0.74, 0.54, 0.62); dot(g, '#8fb0f5', 0.64, -0.46, 0.17, 0.22); dot(g, '#e4edff', 0.64, -0.47, 0.12, 0.17); for (let i = 0; i < 4; i++) line(g, '#33313b', 0.035, 0.39 + i * 0.167, -0.74, 0.39 + i * 0.167, -0.15); box(g, '#151217', 0.31, -0.15, 0.66, 0.13); box(g, '#5d5c69', 0.34, -0.13, 0.6, 0.07); poly(g, '#33313b', 0.56, -0.02, 0.64, 0.14, 0.72, -0.02);
    })(g);
  },
};

// Small things that stand around each building and make it look lived in.
const PROPS = {
  store(g) { crate(g, 1.36, 1.95); crate(g, 1.42, 1.72, 0.17); sack(g, 0.6, 1.95); },
  sanctum(g) { for (const x of [0.9, 2.1]) { rod(g, '#4a4152', 0.05, x, 2.86, x, 2.5); dot(g, 'rgba(190,110,255,.3)', x, 2.42, 0.17); poly(g, '#d58bff', x - 0.06, 2.5, x, 2.28, x + 0.06, 2.5); } for (let i = 0; i < 4; i++) box(g, ['#7a3a4a', '#3a5a7a', '#6a6a3a', '#5a3a7a'][i], 0.62, 2.84 - i * 0.06, 0.24, 0.055); },
  academy(g) { for (let i = 0; i < 3; i++) box(g, ['#8c2f33', '#2f6b66', '#b58a3c'][i], 1.36, 1.86 - i * 0.055, 0.24, 0.05); rod(g, '#c9b79a', 0.03, 0.32, 1.92, 0.62, 1.86); torch(g, 1.78, 1.9); },
  tent(g) { crate(g, 0.02, 1.96, 0.2); for (let i = 0; i < 2; i++) { poly(g, '#8fe59a', 1.62 + i * 0.13, 1.92, 1.72 + i * 0.13, 1.92, 1.71 + i * 0.13, 1.8, 1.63 + i * 0.13, 1.8); box(g, '#c9a066', 1.645 + i * 0.13, 1.75, 0.045, 0.05); } for (const [a, b] of [[0.75, 0.05], [1.25, 1.95]]) line(g, 'rgba(60,44,36,.6)', 0.02, a, 0.32, b, 1.88); for (let i = 0; i < 5; i++) line(g, 'rgba(60,44,36,.3)', 0.018, 0.86 + i * 0.07, 0.4, 0.3 + i * 0.32, 1.82); },
  altar(g) { for (let i = 0; i < 5; i++) line(g, '#7fe6ff', 0.03, 0.56 + i * 0.2, 1.24, 0.64 + i * 0.2, 1.32, 0.58 + i * 0.2, 1.36); for (const x of [0.4, 1.6]) { box(g, '#e8e2cc', x - 0.03, 1.78, 0.06, 0.14); poly(g, '#ffd27a', x - 0.025, 1.78, x, 1.68, x + 0.025, 1.78); } },
};
// Iron spikes, one on each merlon of a battlement drawn with teeth(g, x, y, w, n). A riveted cap is folded over the stone, front and top, a round collar
// stands on it, and a four-sided blade swells out of the collar and draws in to a point, with its lit side to the left.
export const spikes = (g, x, y, w, n, tall = 1) => { if (['iron', 'crystal', 'oak', 'sand', 'gold', 'temple', 'viking', 'roman', 'aztec', 'china', 'brutal'].includes(look())) return; const s = w / (n * 2 - 1); for (let i = 0; i < n; i++) { // those six have battlements of their own instead
  if (look() === 'blood') { if (i && i < n - 1) horn(g, x + (i * 2 + 0.5) * s, y - 0.23, 0.3 * tall, i < (n - 1) / 2 ? -1 : i > (n - 1) / 2 ? 1 : 1, s); continue; }
  const a = x + (i * 2 + 0.5) * s, h = s * 0.52, b = y - 0.25, m = a + 0.02, H = 0.24 * tall, B = Math.min(0.043, s * 0.24);
  poly(g, '#5c5d69', a - h, y - 0.228, a - h + 0.05, y - 0.268, a + h + 0.05, y - 0.268, a + h, y - 0.228); poly(g, '#26252e', a + h, y - 0.228, a + h + 0.05, y - 0.268, a + h + 0.05, y - 0.215, a + h, y - 0.165);
  poly(g, '#3b3a45', a - h, y - 0.23, a + h, y - 0.23, a + h, y - 0.17, a + h * 0.35, y - 0.17, a, y - 0.13, a - h * 0.35, y - 0.17, a - h, y - 0.17); line(g, 'rgba(222,226,240,.55)', 0.012, a - h + 0.006, y - 0.225, a + h - 0.006, y - 0.225); line(g, 'rgba(10,8,14,.5)', 0.012, a - h, y - 0.166, a - h * 0.35, y - 0.166, a, y - 0.126, a + h * 0.35, y - 0.166, a + h, y - 0.166);
  for (const k of [-0.66, 0.66]) { dot(g, '#17161c', a + h * k, y - 0.196, 0.015); dot(g, '#b9bcc8', a + h * k - 0.002, y - 0.199, 0.01); }
  dot(g, '#1a1920', m, b + 0.004, B + 0.022, 0.024); dot(g, '#565763', m, b - 0.006, B + 0.012, 0.018); dot(g, '#23222a', m, b - 0.01, B, 0.012);
  const q = b - 0.012, k = q - H * 0.2; poly(g, '#17161c', m - B * 0.62, q, m - B - 0.012, k, m, q - H - 0.022, m + B + 0.012, k, m + B * 0.62, q);
  poly(g, '#a3a6b3', m - B * 0.5, q, m - B, k, m, q - H, m - B * 0.12, k + 0.012, m - B * 0.1, q); poly(g, '#53545f', m - B * 0.1, q, m - B * 0.12, k + 0.012, m, q - H, m + B, k, m + B * 0.5, q); line(g, 'rgba(244,247,255,.75)', 0.009, m - B * 0.8, k - 0.008, m - 0.004, q - H * 0.88);
} };

// What the upgrades add to walls, gates, towers and the keep: iron bands, then spikes and steel plates edged with gold.
export const band = (g, x, y, w) => { box(g, '#24222a', x, y, w, 0.12); box(g, '#5b5a66', x, y, w, 0.04); for (let i = 0; i < Math.max(2, Math.round(w / 0.22)); i++) dot(g, '#b4b3bf', x + 0.09 + i * (w - 0.18) / Math.max(1, Math.round(w / 0.22) - 1), y + 0.075, 0.024); };
export const plate = (g, x, y, w, h) => { box(g, '#24222a', x, y, w, h); box(g, '#6f7a8d', x + 0.025, y + 0.025, w - 0.05, h - 0.05); poly(g, '#93a0b5', x + 0.025, y + 0.025, x + w * 0.55, y + 0.025, x + w * 0.3, y + h - 0.025, x + 0.025, y + h - 0.025); for (const [a, b] of [[0.06, 0.06], [w - 0.06, 0.06], [0.06, h - 0.06], [w - 0.06, h - 0.06]]) dot(g, '#d9dde6', x + a, y + b, 0.02); };
// Buildings with levels draw themselves, stage by stage; the rest have one look. v tells neighbouring walls apart.
const build = (g, k, c, lv, v) => STAGES[k] ? k === 'wall' || k === 'gate' ? upright(() => STAGES[k].base(g, c, lv, v)) : STAGES[k].base(g, c, lv, v) : (footing(g, k, lv), B[k](g, c)), trim = (g, k, c, lv, v) => { if (STAGES[k]) return STAGES[k].more(g, c, lv, v); PROPS[k]?.(g); homely(g, k, c); dress(g, k, c, lv); };
const frameOf = k => { const s = BUILDINGS[k].size, up = STAGES[k] ? 3.1 : 1.9; return [s + 1, s + 0.38 + up, 0.4, up]; }, tag = (k, team, lv, v) => k + team + (lv ? '+' + lv : '') + (k === 'wall' && v ? '.' + v : ''), meadow = (g, k, lv) => { const s = BUILDINGS[k].size; if (s > 1) grass(g, s, STAGES[k] ? s * (2 + lv) : s * 4); };
const LIFE = new Map(), JUT = new Map(); // what moves on each building, and what stands out from its walls, by picture
const paintAll = (g, k, team, lv, v) => { const c = TEAM[team] || '#a93434'; build(g, k, c, lv, v); if (STAGES[k]) { meadow(g, k, lv); trim(g, k, c, lv, v); } else { PROPS[k]?.(g); meadow(g, k, lv); homely(g, k, c); dress(g, k, c, lv); } };
// In the look the player chose for the keep, or for walls and towers. The whole building is built in it: see mason.js for
// what its walls, battlements and roofs are made of, and themes.js for what stands behind and in front.
const whichever = (k, layer, g, lv, v, id) => { if (id) (k === 'wall' || k === 'gate' ? upright : f => f())(() => decorate(g, id, k, lv, v, layer)); };
const dressed = (g, k, team, lv, v, id) => inLook(id, () => { behind(() => whichever(k, 'behind', g, lv, v, id)); paintAll(g, k, team, lv, v); whichever(k, 'front', g, lv, v, id); });
const roomy = (k, id) => { const [w, h, x, y] = frameOf(k), [a, b, c] = id && ROOM[k] || [0, 0, 0]; return [w + a * 2, h + b + c, x + a, y + b]; };
const picture = (k, team, lv, v, id) => sprite('b' + id + tag(k, team, lv, v), ...roomy(k, id), g => dressed(g, k, team, lv, v, id), 0.8);
const LOOKED = /^[blw](sand|moss|iron|oak|snow|blood|gold|crystal|ghost|temple|viking|roman|aztec|china|brutal)/;
export function undress() { for (const k of [...cache.keys()]) if (LOOKED.test(k)) { cache.delete(k); LIFE.delete(k); JUT.delete(k); } }
export function buildingSprite(k, team, lv = 0, v = 0) { return picture(k, team, lv, v, skinOf(k, team)); }
export const skinned = (k, id, lv = 1, v = 1) => picture(k, 0, lv, v, id === 'plain' ? '' : id);
// The same picture without the parts that move, and the list of those.
export function livePicture(k, team, lv = 0, v = 0) { const id = skinOf(k, team), key = 'l' + id + tag(k, team, lv, v); return [sprite(key, ...roomy(k, id), g => { const [, , ax, ay] = roomy(k, id); JUT.set(key, { ax, ay, c: jutting(g, () => LIFE.set(key, record(g, () => dressed(g, k, team, lv, v, id)))) }); }, 0.8), LIFE.get(key), JUT.get(key)]; }
// The same building taken apart for the builders: the plain walls and roof, and every object that belongs on them.
export function kitOf(k, team, lv = 0, v = 0) {
  const c = TEAM[team] || '#a93434', id = skinOf(k, team), at = roomy(k, id), base = g => { whichever(k, 'behind', g, lv, v, id); build(g, k, c, lv, v); };
  return inLook(id, () => ({ walls: sprite('w' + id + tag(k, team, lv, v), ...at, g => { bare(() => base(g)); meadow(g, k, lv); }, 0.8), bits: parts(...at, base, g => { trim(g, k, c, lv, v); whichever(k, 'front', g, lv, v, id); }) }));
}
export function treeSprite(v) { // three pines, a dead tree, a broad oak
  return sprite('tree' + v, 2.4, 2.9, 1.2, 2.4, g => {
    dot(g, 'rgba(0,0,0,.35)', 0.1, 0.05, 0.55, 0.18); const r = rng(v * 31 + 7);
    for (const a of [-0.2, 0, 0.18]) line(g, '#2c211b', 0.06, 0, -0.06, a, 0.06);
    if (v < 3) {
      rod(g, '#4a3628', 0.15, 0, 0.03, 0, -0.5); const c = [['#36563f', '#24392b'], ['#436046', '#2c4030'], ['#304c4a', '#203435']][v];
      for (let i = 0; i < 6; i++) { const w = 0.68 - i * 0.098, y = -0.2 - i * 0.29, h = 0.58, L = [-w, y], R = [w, y], n = 5; for (let k = 1; k < n; k++) { const q = k / n; L.push(-w * (1 - q), y + (k % 2 ? 0.1 : 0) - 0.01); R.push(w * (1 - q), y + (k % 2 ? 0.1 : 0) - 0.01); }
        poly(g, c[0], ...L, 0, y + 0.07, 0, y - h); poly(g, c[1], ...R, 0, y + 0.07, 0, y - h); for (let k = 0; k < 9; k++) { const q = r() * 2 - 1, d = r(); line(g, q < 0 ? 'rgba(150,190,130,.4)' : 'rgba(6,16,12,.45)', 0.016, q * w * d, y - h * (1 - d) * 0.95, q * w * d + q * 0.07, y - h * (1 - d) * 0.95 + 0.08); } }
    } else if (v === 3) {
      rod(g, '#54453e', 0.17, 0, 0.03, 0.03, -0.45, 0.04, -0.85); for (const p of [[0.02, -0.5, -0.22, -0.8, -0.42, -1.05, -0.64, -1.08], [0.04, -0.7, 0.25, -1.0, 0.4, -1.2, 0.7, -1.2], [0.04, -0.8, -0.03, -1.2, -0.08, -1.45, 0.08, -1.84], [-0.24, -0.82, -0.26, -1.35, -0.38, -1.5], [0.28, -1.02, 0.3, -1.5, 0.42, -1.64], [-0.05, -1.35, -0.2, -1.6]]) rod(g, '#54453e', 0.06, ...p);
      for (let i = 0; i < 8; i++) line(g, 'rgba(20,12,10,.5)', 0.014, -0.05 + r() * 0.12, -r() * 0.7, -0.04 + r() * 0.12, -r() * 0.8); dot(g, '#17100e', 0.03, -0.52, 0.045, 0.06);
    } else {
      rod(g, '#54402f', 0.2, 0, 0.03, 0.02, -0.7); rod(g, '#54402f', 0.09, 0.02, -0.55, -0.3, -0.95); rod(g, '#54402f', 0.09, 0.02, -0.6, 0.32, -1.0);
      for (const [x, y, q, c] of [[-0.42, -0.95, 0.34, '#39492f'], [0.42, -0.98, 0.34, '#33422d'], [0, -0.92, 0.36, '#2f3d2a'], [-0.24, -1.3, 0.36, '#4a5a38'], [0.24, -1.34, 0.35, '#3f4f33'], [0, -1.6, 0.32, '#556640']]) { dot(g, c, x, y, q, q * 0.85); for (let k = 0; k < 16; k++) { const a = r() * 6.3, d = Math.sqrt(r()) * q; dot(g, r() < 0.55 ? 'rgba(170,185,110,.42)' : 'rgba(10,18,10,.4)', x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 0.035, 0.024); } }
    }
  }, 0.5);
}
export function goldSprite(v) {
  return sprite('gold' + v, 1.6, 1.7, 0.8, 1.2, g => {
    dot(g, 'rgba(0,0,0,.4)', 0.05, 0.2, 0.66, 0.22); poly(g, '#665d58', -0.6, 0.24, -0.54, -0.18, -0.36, -0.46, -0.04, -0.66, 0.14, -0.5, 0.12, 0.24); poly(g, '#4a4343', 0.12, 0.24, 0.14, -0.5, 0.4, -0.44, 0.58, -0.1, 0.62, 0.22); poly(g, '#7c716a', -0.36, -0.46, -0.04, -0.66, 0.14, -0.5, -0.14, -0.3); poly(g, '#5a5150', -0.72, 0.26, -0.66, 0.06, -0.46, 0.02, -0.36, 0.26); poly(g, '#574e4d', 0.36, 0.27, 0.42, 0.08, 0.6, 0.04, 0.72, 0.27);
    line(g, 'rgba(20,12,16,.55)', 0.02, -0.4, -0.3, -0.26, -0.06, -0.34, 0.14); line(g, 'rgba(20,12,16,.55)', 0.02, 0.2, -0.36, 0.34, -0.1, 0.28, 0.16); line(g, '#f0bb45', 0.03, -0.5, -0.04, -0.38, -0.1, -0.3, -0.24); line(g, '#f0bb45', 0.026, 0.3, 0.12, 0.42, 0, 0.46, -0.14);
    for (const [x, y, q] of [[-0.24, -0.1, 0.13], [0.1, -0.28, 0.12], [0.27, 0.02, 0.14], [-0.04, 0.08, 0.1], [-0.14, -0.42, 0.07], [0.5, 0.14, 0.07], [-0.52, 0.14, 0.06]]) { poly(g, '#e9ad35', x - q, y + q * 0.2, x - q * 0.5, y - q * 0.8, x + q * 0.5, y - q * 0.9, x + q, y, x + q * 0.4, y + q * 0.9, x - q * 0.5, y + q * 0.9); poly(g, '#ffe48a', x - q * 0.5, y - q * 0.8, x + q * 0.5, y - q * 0.9, x + q * 0.1, y - q * 0.1, x - q * 0.6, y); dot(g, '#ffffff', x - q * 0.2, y - q * 0.5, 0.016); }
  }, 0.6);
}
export function elixirSprite() {
  return sprite('elixir', 1.8, 1.9, 0.9, 1.4, g => {
    dot(g, 'rgba(0,0,0,.4)', 0.04, 0.2, 0.7, 0.27); for (let i = 0; i < 13; i++) { const a = i * 0.483; dot(g, i % 2 ? '#6d656b' : '#857c82', Math.cos(a) * 0.56, 0.1 + Math.sin(a) * 0.22, 0.125, 0.09); } dot(g, '#7d1f78', 0, 0.09, 0.47, 0.18); dot(g, '#e65fd2', 0, 0.1, 0.41, 0.145); for (const [x, y, w] of [[-0.14, 0.06, 0.14], [0.16, 0.13, 0.1], [0.02, 0.18, 0.07]]) dot(g, 'rgba(255,220,250,.75)', x, y, w, 0.022);
    for (const [x, y, h, w] of [[-0.33, 0.02, 0.66, 0.13], [0.34, 0.05, 0.54, 0.12], [-0.12, -0.04, 0.5, 0.09], [0.08, -0.02, 0.98, 0.16], [0.24, 0, 0.36, 0.07]]) { poly(g, '#f59be8', x - w, y - h * 0.6, x - w * 0.2, y - h, x, y - h * 0.55, x - w * 0.1, y + 0.04, x - w * 0.7, y); poly(g, '#a83a9c', x - w * 0.2, y - h, x + w, y - h * 0.62, x + w * 0.65, y, x - w * 0.1, y + 0.04, x, y - h * 0.55); line(g, 'rgba(255,240,255,.85)', 0.016, x - w * 0.8, y - h * 0.58, x - w * 0.25, y - h * 0.93); }
  }, 0.3);
}
export function rockSprite(v) {
  return sprite('rock' + v, 1.8, 1.9, 0.9, 1.4, g => {
    if (v === 0) { dot(g, 'rgba(0,0,0,.4)', 0.05, 0.25, 0.42, 0.14); poly(g, '#5a5653', -0.36, 0.3, -0.36, 0.18, 0.36, 0.18, 0.36, 0.3); poly(g, '#85807b', -0.27, 0.2, -0.27, -0.42, -0.16, -0.6, 0, -0.66, 0.16, -0.6, 0.27, -0.42, 0.27, 0.2); poly(g, '#625e5c', 0.1, 0.2, 0.1, -0.62, 0.16, -0.6, 0.27, -0.42, 0.27, 0.2); line(g, '#3a383a', 0.05, -0.02, -0.42, -0.02, -0.06); line(g, '#3a383a', 0.05, -0.14, -0.29, 0.1, -0.29); line(g, 'rgba(30,24,28,.6)', 0.016, 0.14, -0.5, 0.06, -0.3, 0.16, -0.12); for (const [x, y] of [[-0.2, 0.14], [-0.1, 0.17], [0.18, 0.12], [0.02, 0.18]]) dot(g, 'rgba(104,130,76,.7)', x, y, 0.06, 0.03); }
    else { dot(g, 'rgba(0,0,0,.4)', 0.05, 0.25, 0.68, 0.2); poly(g, '#7a756e', -0.64, 0.28, -0.56, -0.08, -0.36, -0.36, 0.02, -0.54, 0.1, -0.2, 0.04, 0.28); poly(g, '#575353', 0.04, 0.28, 0.1, -0.2, 0.02, -0.54, 0.4, -0.32, 0.58, 0, 0.64, 0.28); poly(g, '#948e86', -0.36, -0.36, 0.02, -0.54, 0.1, -0.2, -0.2, -0.16); line(g, 'rgba(24,16,20,.6)', 0.02, -0.4, -0.16, -0.24, 0.04, -0.3, 0.2); line(g, 'rgba(24,16,20,.6)', 0.02, 0.24, -0.26, 0.36, -0.02, 0.28, 0.16); poly(g, '#6a6562', 0.38, 0.32, 0.44, 0.12, 0.62, 0.1, 0.74, 0.32); for (const [x, y, q] of [[-0.46, 0.04, 0.09], [-0.3, -0.3, 0.1], [0.02, -0.44, 0.08], [0.2, 0.18, 0.08]]) dot(g, 'rgba(104,130,76,.55)', x, y, q, q * 0.5); }
  }, 0.6);
}
// A mountain crag, for the deep rock of the campaign maps.
export function cragSprite(v) {
  return sprite('crag' + v, 3.6, 3.6, 1.8, 2.9, g => {
    const h = [-2.3, -1.75, -2.6][v], a = [-0.15, 0.2, 0.1][v], m = h * 0.55;
    poly(g, '#6f6a68', -1.6, 0.55, -1.3, -0.15, -0.95, m * 0.75, -0.6, m, a, h, a + 0.16, m, a - 0.05, -0.2, a + 0.1, 0.55); poly(g, '#45424a', a, h, a + 0.5, m * 1.15, 0.85, m * 0.8, 1.25, -0.2, 1.6, 0.55, a + 0.1, 0.55, a - 0.05, -0.2, a + 0.16, m);
    poly(g, '#8c8682', a, h, -0.6, m, -0.45, m * 0.7, a - 0.16, m * 1.1); poly(g, '#7d7774', -1.3, -0.15, -0.95, m * 0.75, -0.7, -0.3, -1, 0.1); poly(g, '#57535a', a + 0.5, m * 1.15, 0.85, m * 0.8, 0.7, -0.1, a + 0.35, -0.3);
    line(g, 'rgba(20,16,24,.55)', 0.035, -0.55, m * 0.8, -0.4, -0.35, -0.6, 0.25); line(g, 'rgba(20,16,24,.55)', 0.03, 0.75, m * 0.5, 0.9, -0.1, 0.8, 0.3); line(g, 'rgba(255,255,255,.18)', 0.03, a, h + 0.05, -0.55, m);
  }, 0.6);
}
// Scatter for the ground: tufts, flowers, stones, twigs, bones, mushrooms.
export const DECALS = 12;
export function decalSprite(v) {
  return sprite('decal' + v, 0.9, 0.7, 0.45, 0.5, g => {
    const r = rng(v * 53 + 3), tuft = (x, y, c, n = 5) => { for (let i = 0; i < n; i++) { const d = (i - (n - 1) / 2) * 0.05; line(g, i % 2 ? c : shade(c, 1.25), 0.02, x + d * 0.4, y, x + d, y - 0.09, x + d * 1.9, y - 0.13 - r() * 0.08); } };
    if (v < 4) { tuft(-0.1, 0.05, ['#64724a', '#58683f', '#737a4c', '#4d5d42'][v]); tuft(0.13, 0.1, '#5d6b45', 4); if (v === 2) for (const [x, y, c] of [[-0.16, -0.12, '#d9d2ea'], [0.02, -0.07, '#c9bfe0'], [0.17, -0.05, '#d9d2ea']]) { dot(g, c, x, y, 0.032); dot(g, '#e6c25a', x, y, 0.012); } if (v === 3) for (const [x, y] of [[-0.12, -0.1], [0.12, -0.04]]) dot(g, '#a8453f', x, y, 0.03); }
    else if (v < 7) for (let i = 0; i < 3 + v % 3; i++) { const x = -0.24 + r() * 0.48, y = -0.06 + r() * 0.2, q = 0.035 + r() * 0.05; dot(g, ['#77726b', '#66615c', '#85807a'][i % 3], x, y, q, q * 0.72); }
    else if (v === 7) { rod(g, '#5a4838', 0.028, -0.24, 0.08, 0, 0, 0.22, 0.02); rod(g, '#5a4838', 0.02, -0.02, 0, 0.08, -0.1); }
    else if (v === 8) { for (const [x, y, q] of [[-0.08, 0.04, 0.06], [0.06, 0.07, 0.045], [0.14, 0.02, 0.035]]) { rod(g, '#e0d7bf', 0.03, x, y + 0.04, x, y - 0.02); dot(g, '#a34a3c', x, y - 0.03, q, q * 0.65); dot(g, '#f3e8d4', x - 0.015, y - 0.045, 0.01); } }
    else if (v === 9) { rod(g, '#cfc6ae', 0.032, -0.2, 0.06, 0.04, -0.02); dot(g, '#cfc6ae', -0.21, 0.04, 0.026); dot(g, '#cfc6ae', 0.05, -0.04, 0.026); skull(g, '#d9d0b8', 0.17, 0.03, 0.07, 0, 0.2); }
    else if (v === 10) for (let i = 0; i < 7; i++) { const x = -0.25 + r() * 0.5, y = -0.08 + r() * 0.2; poly(g, ['#7a5a36', '#8a4c34', '#6b6038'][i % 3], x, y, x + 0.045, y - 0.025, x + 0.08, y + 0.01, x + 0.035, y + 0.028); }
    else { tuft(-0.12, 0.08, '#5d6b45', 4); tuft(0.02, 0.04, '#6d7a4c', 5); }
  }, 0, true);
}
export function icon(k, lv = 0) { // small picture for a button, as a data URL
  const key = 'i' + k + (lv ? '+' + lv : ''); if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'); g.scale(2, 2);
  if (UNITS[k]) { const big = { lich: 42, knight: 50, catapult: 60, ballista: 54, golem: 53, pike: 66 }[k] || 72; g.translate(big < 72 ? 42 : 44, 90); g.scale(big, big); g.lineCap = 'round'; const was = mine.picks; mine.picks = lv || was; portrait(g, k, me.team); mine.picks = was; }
  else if (BUILDINGS[k]) { const s = BUILDINGS[k].size, up = STAGES[k] && lv > 1 ? 0.55 + taller(k, lv) : 0, z = 92 / (s + up + (s === 1 ? 0.95 : 0.75)); g.translate((96 - s * z) / 2, 95 - s * z); g.scale(z, z); g.lineCap = 'round'; build(g, k, TEAM[me.team], lv, 0); if (lv) trim(g, k, TEAM[me.team], lv, 1); }
  else if (SPELLS[k]) { g.scale(96, 96); g.lineCap = 'round'; SPELL_ART[k](g); }
  else if (TRAPS[k]) { g.scale(96, 96); trapIcon(g, k); }
  else { g.scale(96, 96); g.lineCap = 'round'; TECH_ART[k](g); }
  const url = c.toDataURL(); cache.set(key, url); return url;
}
const TECH_ART = {
  blade(g) { line(g, '#e3e6ea', 0.1, 0.25, 0.75, 0.8, 0.18); line(g, '#a57c4a', 0.09, 0.2, 0.55, 0.45, 0.8); line(g, '#7a5a34', 0.1, 0.14, 0.86, 0.26, 0.74); },
  plate(g) { poly(g, '#a9adb3', 0.16, 0.14, 0.84, 0.14, 0.8, 0.6, 0.5, 0.9, 0.2, 0.6); poly(g, '#7d8188', 0.5, 0.14, 0.84, 0.14, 0.8, 0.6, 0.5, 0.9); },
  shot(g) { dot(g, '#59564f', 0.58, 0.44, 0.27); dot(g, '#8a857e', 0.5, 0.35, 0.11); line(g, '#e9b23f', 0.05, 0.1, 0.72, 0.3, 0.58); line(g, '#e9b23f', 0.05, 0.14, 0.88, 0.42, 0.72); line(g, '#e9b23f', 0.05, 0.36, 0.94, 0.56, 0.78); },
  frame(g) { for (const x of [0.2, 0.5, 0.8]) line(g, '#8a6b48', 0.13, x, 0.16, x, 0.84); line(g, '#a9adb3', 0.09, 0.12, 0.34, 0.88, 0.34); line(g, '#a9adb3', 0.09, 0.12, 0.68, 0.88, 0.68); for (const x of [0.2, 0.5, 0.8]) for (const y of [0.34, 0.68]) dot(g, '#3a383a', x, y, 0.03); },
  power(g) { dot(g, '#7d1f78', 0.5, 0.5, 0.34); dot(g, '#e65fd2', 0.5, 0.5, 0.26); dot(g, '#ffd9f7', 0.44, 0.42, 0.1); for (let i = 0; i < 6; i++) { const a = i * 1.047; line(g, '#f59be8', 0.05, 0.5 + Math.cos(a) * 0.38, 0.5 + Math.sin(a) * 0.38, 0.5 + Math.cos(a) * 0.46, 0.5 + Math.sin(a) * 0.46); } },
  haste(g) { poly(g, '#f59be8', 0.58, 0.06, 0.24, 0.54, 0.46, 0.54, 0.36, 0.94, 0.76, 0.42, 0.53, 0.42); line(g, '#c06ab4', 0.05, 0.08, 0.3, 0.26, 0.3); line(g, '#c06ab4', 0.05, 0.04, 0.72, 0.24, 0.72); },
};
const SPELL_ART = {
  glow(g) { dot(g, 'rgba(90,255,120,.25)', 0.5, 0.58, 0.42); box(g, '#0f2415', 0.37, 0.1, 0.26, 0.34); dot(g, '#0f2415', 0.5, 0.62, 0.32); box(g, '#a8d8cc', 0.42, 0.2, 0.16, 0.24); dot(g, '#a8d8cc', 0.5, 0.62, 0.27); box(g, '#8a6a42', 0.4, 0.07, 0.2, 0.13); g.fillStyle = '#3fdc62'; g.beginPath(); g.arc(0.5, 0.62, 0.24, -0.2, 3.34); g.fill(); dot(g, '#d9ffdd', 0.43, 0.72, 0.035); dot(g, '#d9ffdd', 0.58, 0.68, 0.028); dot(g, '#ffffff', 0.38, 0.53, 0.04); },
  medipack(g) { box(g, '#8f5a3a', 0.14, 0.32, 0.72, 0.5); box(g, '#ece6d8', 0.14, 0.32, 0.72, 0.14); g.strokeStyle = '#8f5a3a'; g.lineWidth = 0.07; g.strokeRect(0.36, 0.18, 0.28, 0.16); box(g, '#ece6d8', 0.34, 0.42, 0.32, 0.34); box(g, '#c23b36', 0.46, 0.45, 0.09, 0.28); box(g, '#c23b36', 0.37, 0.545, 0.27, 0.09); },
  fire(g) { poly(g, '#d9431f', 0.16, 0.6, 0.2, 0.28, 0.32, 0.4, 0.44, 0.1, 0.58, 0.32, 0.72, 0.16, 0.78, 0.4, 0.88, 0.62, 0.7, 0.86, 0.3, 0.86); poly(g, '#ffb03a', 0.26, 0.6, 0.34, 0.46, 0.46, 0.26, 0.6, 0.44, 0.7, 0.36, 0.76, 0.64, 0.6, 0.82, 0.38, 0.82); dot(g, '#120c10', 0.5, 0.64, 0.27); dot(g, '#3d3944', 0.5, 0.64, 0.23); dot(g, '#6a6473', 0.43, 0.57, 0.09); line(g, '#ff6a24', 0.05, 0.34, 0.72, 0.46, 0.66, 0.54, 0.76, 0.66, 0.68); box(g, '#8d929b', 0.43, 0.36, 0.14, 0.08); line(g, '#c9a066', 0.045, 0.5, 0.36, 0.55, 0.24, 0.66, 0.22); dot(g, '#fff3c4', 0.68, 0.21, 0.055); },
  frost(g) { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.cos(a), y = Math.sin(a); line(g, '#9fe6ff', 0.07, 0.5, 0.5, 0.5 + x * 0.38, 0.5 + y * 0.38); line(g, '#9fe6ff', 0.05, 0.5 + x * 0.24 - y * 0.12 + x * 0.08, 0.5 + y * 0.24 + x * 0.12 + y * 0.08, 0.5 + x * 0.22, 0.5 + y * 0.22, 0.5 + x * 0.24 + y * 0.12 + x * 0.08, 0.5 + y * 0.24 - x * 0.12 + y * 0.08); } dot(g, '#fff', 0.5, 0.5, 0.07); },
  rage(g) { poly(g, '#e9b23f', 0.14, 0.42, 0.62, 0.2, 0.62, 0.78, 0.14, 0.58); dot(g, '#a87a24', 0.62, 0.49, 0.1, 0.29); line(g, '#ff7a4a', 0.07, 0.8, 0.3, 0.9, 0.22); line(g, '#ff7a4a', 0.07, 0.82, 0.5, 0.94, 0.5); line(g, '#ff7a4a', 0.07, 0.8, 0.7, 0.9, 0.78); },
  ward(g) { poly(g, '#8d99a8', 0.16, 0.14, 0.84, 0.14, 0.8, 0.6, 0.5, 0.92, 0.2, 0.6); poly(g, '#5f6b7a', 0.5, 0.14, 0.84, 0.14, 0.8, 0.6, 0.5, 0.92); line(g, '#d8e2ee', 0.05, 0.26, 0.24, 0.46, 0.44, 0.36, 0.62); },
};
export const me = { get team() { return mine.team; }, set team(v) { mine.team = v; } }; // this player's seat
export function resetIcons() { for (const k of [...cache.keys()]) if (k[0] === 'i') cache.delete(k); }
