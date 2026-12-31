// How a building looks at each of its levels: bare at 0, then bigger, better built and more lived in, up to 3.
// `base` is walls and roofs, `more` is what people have added since. Doors, posts and the building's own tiles never move.
import { whole, poly, box, dot, line, rod, shade } from './brush.js';
import { rng, BUILDINGS } from './sim.js';
import { rock, look, crest, special } from './mason.js';
import { side, deep, stone, teeth, roof, planks, door, lit, flag, torch, barrel, crate, sack, crossed, band, spikes, plate } from './art.js';
import { living, lively, still } from './alive.js';
import { rat, lantern, ivy, washing, flowers, bucket, logs, axe, bench, shield, hay, broom, sign, hen, cat, crow, moss, patch, ladder, steps, dummy, barrow, garden } from './homely.js';

// How much taller each level stands, in tiles.
export const LIFT = { wall: [0, 0.07, 0.15, 0.25], gate: [0, 0.07, 0.15, 0.25], tower: [0, 0.1, 0.22, 0.36], spire: [0, 0.1, 0.22, 0.36] };
const RISE = { keep: [0, 0, 0.35, 0.45], hovel: [0, 0, 0.35, 0.65], barracks: [0, 0.2, 0.55, 1.15], hut: [0, 0, 0.3, 0.55] };
export const taller = (k, lv) => (LIFT[k] || RISE[k])?.[lv] || 0;
const SLATE = ['#4d5f78', '#38465c'], THATCH = ['#9a834c', '#76633a'], GOLD = '#e6c25a';

const crack = (g, x, y, s = 1) => { // a jagged split, wide in the middle, with one short branch
  const P = [[0.06, 0], [0.02, 0.07], [0.08, 0.12], [0.04, 0.2], [0.1, 0.26], [0.07, 0.36]], at = ([a, b], d = 0) => [x + (a + d) * s, y + b * s]; poly(g, '#1f181e', ...at(P[0]), ...at(P[1], -0.012), ...at(P[2], -0.02), ...at(P[3], -0.022), ...at(P[4], -0.014), ...at(P[5]), ...at(P[4], 0.014), ...at(P[3], 0.022), ...at(P[2], 0.02), ...at(P[1], 0.012));
  line(g, '#1f181e', 0.014, ...at(P[2]), x + 0.15 * s, y + 0.16 * s); line(g, 'rgba(255,246,226,.28)', 0.012, ...P.slice(1).flatMap(p => at(p, 0.034))); };
const missing = whole((g, x, y, w = 0.2) => { box(g, '#1f181e', x, y, w, 0.12); box(g, '#3a3338', x + 0.015, y + 0.05, w - 0.03, 0.07); line(g, 'rgba(255,246,226,.35)', 0.016, x, y + 0.13, x + w, y + 0.13); }, true); // a brick has fallen out
const fresh = (g, x, y, n = 3) => { if (look() === 'brutal') return; for (let i = 0; i < n; i++) { const a = x + (i % 2) * 0.13 + Math.floor(i / 2) * 0.05, b = y + Math.floor(i / 2) * 0.1; box(g, '#1f181e', a - 0.01, b - 0.01, 0.14, 0.1); box(g, ['#a8785c', '#b98a6a', '#9a6a52'][i % 3], a, b, 0.12, 0.08); } }; // mended with new brick
const gild = (g, x, y, w) => { box(g, '#24222a', x, y - 0.02, w, 0.1); box(g, GOLD, x, y, w, 0.055); box(g, '#fff0b0', x, y, w, 0.018); };
const ridge = (g, x, y, w, h) => { const m = x + w / 2; if (special() || look() === 'snow') return; line(g, '#5a4218', 0.075, x - 0.14, y, m, y - h, x + w + 0.14, y); line(g, GOLD, 0.045, x - 0.14, y, m, y - h, x + w + 0.14, y); dot(g, '#5a4218', m, y - h - 0.04, 0.075); dot(g, GOLD, m, y - h - 0.04, 0.055); };
// An upper floor: pale plaster between dark beams.
function framed(g, x, y, w, h, n = 3) {
  const r = rng(Math.round(x * 91 + y * 57 + w * 13) + 9); side(g, x + w, y, h, deep(w), (d, H) => { g.fillStyle = '#cdbd9b'; g.fillRect(0, 0, d, H); for (const p of [[0.03, 0, 0.03, H], [d - 0.03, 0, d - 0.03, H], [0, 0.03, d, 0.03], [0, H - 0.03, d, H - 0.03], [0.04, H - 0.05, d - 0.04, 0.06]]) { line(g, '#2a1a14', 0.085, ...p); line(g, '#6b4a32', 0.058, ...p); } });
  box(g, '#cdbd9b', x, y, w, h); for (let i = 0; i < w * h * 22; i++) dot(g, r() < 0.5 ? 'rgba(255,250,232,.22)' : 'rgba(110,84,60,.16)', x + r() * w, y + r() * h, 0.03 + r() * 0.06, 0.02 + r() * 0.03);
  box(g, 'rgba(16,8,28,.2)', x + w * 0.74, y, w * 0.26, h); const beam = (...p) => { line(g, '#2a1a14', 0.095, ...p); line(g, '#6b4a32', 0.065, ...p); g.save(); g.translate(-0.014, -0.012); line(g, 'rgba(255,232,196,.3)', 0.014, ...p); g.restore(); };
  for (let i = 0; i <= n; i++) beam(x + 0.03 + i * (w - 0.06) / n, y, x + 0.03 + i * (w - 0.06) / n, y + h); beam(x, y + 0.03, x + w, y + 0.03); beam(x, y + h - 0.02, x + w, y + h - 0.02); beam(x + 0.05, y + h - 0.04, x + w / n - 0.02, y + 0.06); beam(x + w - 0.05, y + h - 0.04, x + w - w / n + 0.02, y + 0.06);
}
// A small arched door out onto a walkway.
const postern = whole((g, x, y, w = 0.2, h = 0.4) => { // x: middle, y: foot
  const arch = (f, a, t) => { g.fillStyle = f; g.beginPath(); g.moveTo(x - a, y); g.lineTo(x - a, y - h + a); g.arc(x, y - h + a - t, a, Math.PI, 0); g.lineTo(x + a, y); g.closePath(); g.fill(); };
  arch('#1d181f', w / 2 + 0.065, 0); arch(rock('#a7a299'), w / 2 + 0.048, 0); arch('#17100f', w / 2, 0); arch('#7a5638', w / 2 - 0.018, -0.012); for (const k of [-1, 0, 1]) line(g, 'rgba(24,12,10,.75)', 0.014, x + k * w * 0.2, y, x + k * w * 0.2, y - h + (k ? 0.07 : 0.04)); for (const k of [0.25, 0.62]) line(g, '#2c2a30', 0.028, x - w / 2 + 0.02, y - h * k, x + w / 2 - 0.02, y - h * k); dot(g, '#e6bb52', x + w * 0.27, y - h * 0.42, 0.016); box(g, rock('#b3aea4'), x - w / 2 - 0.06, y - 0.01, w + 0.12, 0.04); });
// A wooden drawbridge, pulled up into its arch: heavy planks, iron straps, and chains running up into the wall.
export const leaf = (g, W, H, sh, lv) => { // hinge in the middle at (0, 0); W: half width, sh: how far the shoulders sit below the point
  g.beginPath(); g.moveTo(-W, 0); g.lineTo(-W, -H + sh); g.lineTo(0, -H); g.lineTo(W, -H + sh); g.lineTo(W, 0); g.closePath(); g.save(); g.clip(); planks(g, lv > 2 ? '#7a4a34' : lv ? '#7d5a3c' : '#6f5238', -W, -H, W * 2, H, W * 2 / 6); for (const k of [0.14, 0.46, 0.72]) { box(g, '#2a282e', -W, -H * k - 0.05, W * 2, 0.09); line(g, 'rgba(214,216,230,.45)', 0.014, -W, -H * k - 0.04, W, -H * k - 0.04); for (let i = 0; i < 6; i++) dot(g, '#a3a2ad', -W + (i + 0.5) * W / 3, -H * k - 0.006, 0.018); } g.restore();
};
export const chain = (g, x0, y0, x1, y1, r = 0.034) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / (r * 1.7))); for (let i = 0; i <= n; i++) { const q = i / n; g.strokeStyle = '#17131a'; g.lineWidth = r * 0.95; g.beginPath(); g.ellipse(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, r * (i % 2 ? 0.45 : 0.8), r, 0, 0, 7); g.stroke(); g.strokeStyle = '#9b9aa6'; g.lineWidth = r * 0.45; g.stroke(); } };
const hung = (g, x, y, W, H, sh, lv, r) => whole(g => { g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-W - 0.06, 0.01); g.lineTo(-W - 0.06, -H + sh - 0.03); g.lineTo(0, -H - 0.07); g.lineTo(W + 0.06, -H + sh - 0.03); g.lineTo(W + 0.06, 0.01); g.fillStyle = '#17100f'; g.fill(); leaf(g, W, H, sh, lv); const v = g.createLinearGradient(0, -H, 0, -H * 0.45); v.addColorStop(0, 'rgba(10,4,14,.6)'); v.addColorStop(1, 'rgba(10,4,14,0)'); g.fillStyle = v; g.beginPath(); g.moveTo(-W, -H * 0.4); g.lineTo(-W, -H + sh); g.lineTo(0, -H); g.lineTo(W, -H + sh); g.lineTo(W, -H * 0.4); g.fill();
  for (const s of [-1, 1]) { const a = s * (W + r * 3.2), b = -H + sh - r * 6; dot(g, '#17131a', a, b, r * 2.1); dot(g, '#6b6a76', a, b, r * 1.5); chain(g, a, b, s * W * 0.72, -H * 0.74, r); dot(g, '#c9c8d2', s * W * 0.72, -H * 0.74, r * 1.1); } g.restore(); })(g);
const chimney = (g, x, y, h, w = 0.22) => { stone(g, x, y, w, h, 0.04, 1); box(g, '#1d1819', x + 0.04, y - 0.05, w - 0.08, 0.04); };
const sling = living('load', whole((g, x, y) => still('load')(g, x, y)));
const crane = whole((g, x, y, load) => { line(g, '#2a1a14', 0.1, x, y + 0.5, x, y - 0.32); line(g, '#8a6440', 0.065, x, y + 0.5, x, y - 0.32); line(g, '#2a1a14', 0.1, x, y - 0.3, x + 0.56, y - 0.3); line(g, '#a57a4e', 0.065, x, y - 0.3, x + 0.56, y - 0.3); line(g, '#6b4a2e', 0.05, x, y, x + 0.3, y - 0.3); dot(g, '#4d4f55', x + 0.5, y - 0.28, 0.06); if (load) sling(g, x + 0.5, y - 0.26); else line(g, '#d9d0b8', 0.02, x + 0.5, y - 0.26, x + 0.5, y + 0.1); });
const banner = living('banner', whole((g, x, y, c, h = 0.55, w = 0.24) => { box(g, '#4a3526', x - 0.03, y - 0.04, w + 0.06, 0.045); poly(g, c, x, y, x + w, y, x + w, y + h, x + w / 2, y + h - 0.12, x, y + h); line(g, 'rgba(255,246,226,.45)', 0.02, x + 0.03, y + 0.02, x + 0.03, y + h - 0.06); dot(g, GOLD, x + w / 2, y + h * 0.38, w * 0.24); }));
const rack = whole(g => { rod(g, '#6f5136', 0.05, 2.0, 2.86, 2.72, 2.86); rod(g, '#6f5136', 0.05, 2.0, 2.52, 2.72, 2.52); for (let i = 0; i < 4; i++) { rod(g, '#8a6b48', 0.028, 2.1 + i * 0.17, 2.92, 2.1 + i * 0.17, 2.3); poly(g, '#d4d8dd', 2.06 + i * 0.17, 2.32, 2.1 + i * 0.17, 2.16, 2.14 + i * 0.17, 2.32); } });
const target = whole((g, x, y) => { for (const s of [-1, 1]) rod(g, '#6b4a2e', 0.035, x, y - 0.35, x + s * 0.13, y); dot(g, '#a9423a', x, y - 0.32, 0.16); dot(g, '#efe5cd', x, y - 0.32, 0.105); dot(g, '#a9423a', x, y - 0.32, 0.05); line(g, '#c9b79a', 0.018, x + 0.03, y - 0.34, x + 0.24, y - 0.42); });

// The mage tower's top: four pillars and a slate roof over the platform. The front of it is drawn again over the mages, so they stand inside.
const pillar = (g, x, y0, y1, w, lv, dim = 1) => { const c = shade(rock(lv > 1 && !look() ? '#8494ae' : '#8f8a86'), dim); box(g, shade(c, 0.35), x - w / 2 - 0.014, y1, w + 0.028, y0 - y1); box(g, c, x - w / 2, y1, w, y0 - y1); box(g, 'rgba(255,248,232,.35)', x - w / 2, y1, w * 0.28, y0 - y1); box(g, 'rgba(14,6,26,.35)', x + w * 0.2, y1, w * 0.3, y0 - y1); for (const y of [y0 - 0.05, y1]) { box(g, shade(c, 0.4), x - w * 0.8, y - 0.01, w * 1.6, 0.07); box(g, shade(c, 1.15), x - w * 0.8 + 0.012, y, w * 1.6 - 0.024, 0.045); } };
const back = (g, lv, d) => { poly(g, '#5a4130', 0.06, -1.53 + d, 0.98, -1.53 + d, 1.16, -1.62 + d, 1.16, -1.585 + d, 0.98, -1.495 + d, 0.06, -1.495 + d); for (const x of [0.3, 1.0]) pillar(g, x, -0.92 + d, -1.52 + d, 0.06, lv, 0.6); };
const gem = lively('gem', whole((g, x, y, r) => { dot(g, '#1a2233', x, y, r * 1.25); dot(g, '#5fb6de', x, y, r); dot(g, '#8fe0ff', x - r * 0.12, y - r * 0.14, r * 0.8); dot(g, '#fff', x - r * 0.3, y - r * 0.32, r * 0.26); }));
const lattice = whole((g, x, y, r) => { dot(g, '#241009', x, y, r); dot(g, '#ffb75e', x, y, r * 0.88); dot(g, '#ffe0a0', x, y, r * 0.5); g.save(); g.beginPath(); g.arc(x, y, r * 0.9, 0, 7); g.clip(); for (const k of [-0.42, 0, 0.42]) { line(g, '#5a1610', r * 0.13, x + k * r, y - r, x + k * r, y + r); line(g, '#5a1610', r * 0.13, x - r, y + k * r, x + r, y + k * r); } g.restore(); }); // a round window with bars of red wood
export const canopy = (g, lv, d) => { for (const x of [0.12, 0.88]) pillar(g, x, -0.84 + d, -1.52 + d, 0.085, lv); const e = 0.5 + lv * 0.05, h = crest(e), C = lv ? ['#41639a', '#2b4468'] : SLATE; box(g, '#2a1a14', 0.02, -1.55 + d, 0.96, 0.09); box(g, '#6b4a32', 0.03, -1.535 + d, 0.94, 0.05); roof(g, 0.02, -1.5 + d, 0.96, e, ...C, true); if (look() === 'crystal' || look() === 'china') return; if (lv > 2) ridge(g, 0.02, -1.5 + d, 0.96, e); poly(g, '#24222a', 0.44, -1.47 - h + d, 0.56, -1.47 - h + d, 0.54, -1.58 - h + d, 0.46, -1.58 - h + d); gem(g, 0.5, -1.62 - h + d, 0.075 + lv * 0.012); };

export const STAGES = {
  // Four sorts of wall stand side by side (v), so a long one does not repeat itself.
  wall: {
    base(g, c, lv) { const l = LIFT.wall[lv]; stone(g, 0, 0.3 - l, 1, 0.7 + l, 0.42); teeth(g, 0, -0.08 - l, 1, 3); if (lv) stone(g, -0.01, 0.86, 1.02, 0.14, 0.05, lv > 1 ? 0 : 1); },
    more(g, c, lv, v) {
      const l = LIFT.wall[lv]; if (!lv) return;
      if (v === 0) { crack(g, 0.6, 0.36, 0.9); if (lv > 1) fresh(g, 0.14, 0.52, 4); } if (v === 1) { ivy(g, 0.06, 0.3 - l, 0.34, 0.62, 10 + lv * 9); moss(g, 0.8, 0.12 - l); }
      if (v === 2) { missing(g, 0.2, 0.5); crack(g, 0.72, 0.48, 0.7); moss(g, 0.3, 0.1 - l); } if (v === 3) { ivy(g, 0.62, 0.4 - l, 0.3, 0.5, 6 + lv * 7); if (lv < 2) missing(g, 0.14, 0.66, 0.17); else fresh(g, 0.12, 0.42 - l, 3); }
      if (lv > 2) for (const x of v === 1 ? [0.67] : v === 3 ? [0.03, 0.35] : [0.03, 0.35, 0.67]) plate(g, x, 0.42, 0.3, 0.32);
      if (lv > 1) { band(g, 0, 0.3 - l, 1); band(g, 0, 0.78, 1); } if (lv > 2) { spikes(g, 0, -0.08 - l, 1, 3); gild(g, 0, 0.21 - l, 1); if (v === 0) banner(g, 0.38, 0.3 - l, c, 0.5); }
    },
  },
  gate: {
    base(g, c, lv) { const l = LIFT.gate[lv]; stone(g, 0, -0.05 - l, 1, 1.05 + l, 0.32); teeth(g, 0, -0.35 - l, 1, 3); hung(g, 0.5, 1, 0.27, 0.76, 0.2, lv, 0.02); box(g, c, 0.2, 0.03 - l, 0.6, 0.1); },
    more(g, c, lv) {
      const l = LIFT.gate[lv]; if (!lv) return; crack(g, 0.84, 0.0, 0.7); ivy(g, 0.01, 0.0 - l, 0.18, 0.8, 6 + lv * 6); lantern(g, 0.1, 0.42); if (lv > 1) { lantern(g, 1, 0.42); for (const x of [0, 0.8]) { band(g, x, 0.3, 0.2); band(g, x, 0.86, 0.2); } }
      if (lv > 2) { for (const x of [0.01, 0.82]) plate(g, x, 0.48, 0.17, 0.34); spikes(g, 0, -0.35 - l, 1, 3); gild(g, 0, -0.07 - l, 1); shield(g, 0.5, 0.06 - l, c, 0.13); }
    },
  },
  tower: {
    base(g, c, lv) { const l = LIFT.tower[lv]; stone(g, 0.18, -0.35 - l, 0.64, 1.3 + l, 0.1); if (lv) stone(g, 0.1, 0.72, 0.8, 0.23, 0.06, 1); if (lv > 2) stone(g, 0.05, 0.84, 0.9, 0.13, 0.05); stone(g, 0.06, -0.7 - l, 0.88, 0.4, 0.22); flag(g, 0.78, -0.92 - l, c); teeth(g, 0.06, -0.88 - l, 0.88, 4); lit(g, 0.43, -0.12 - l, 0.14, 0.28); if (lv > 1) lit(g, 0.45, 0.32 - l, 0.1, 0.18); postern(g, 0.5, 0.95, 0.2, 0.34); },
    more(g, c, lv) {
      const l = LIFT.tower[lv]; if (!lv) return; ivy(g, 0.2, 0.2 - l, 0.22, 0.7 + l, 8 + lv * 5); crack(g, 0.68, 0.02, 0.7); ladder(g, 0.72, 1.1, 0.75 + l); for (let i = 0; i < 4; i++) line(g, i % 2 ? '#d8574f' : '#efe5cd', 0.022, 0.03 + i * 0.045, 0.98, 0.02 + i * 0.05, 0.76); poly(g, '#7a5636', -0.02, 1.1, 0.0, 0.86, 0.2, 0.86, 0.2, 1.1);
      if (lv > 1) { for (const [a, b] of [[0.2, 0.08], [0.8, 0.92]]) line(g, '#5a3f2a', 0.06, a, -0.06 - l, b, -0.3 - l); band(g, 0.16, -0.24 - l, 0.68); band(g, 0.16, 0.55, 0.68); lantern(g, 0.12, 0.3); }
      shield(g, 0.5, 0.48, c, 0.08); if (lv > 2) { for (const x of [0.2, 0.66]) plate(g, x, 0.18 - l, 0.15, 0.4); gild(g, 0.05, -0.4 - l, 0.9); banner(g, 0.38, 0.12 - l, c, 0.36); }
    },
  },
  spire: {
    base(g, c, lv) {
      const l = LIFT.spire[lv]; stone(g, 0.2, -0.3 - l, 0.6, 1.25 + l, 0.1, 1); if (lv) stone(g, 0.12, 0.74, 0.76, 0.21, 0.06); if (lv > 2) stone(g, 0.06, 0.85, 0.88, 0.12, 0.05, 1); stone(g, 0.06, -0.62 - l, 0.88, 0.36, 0.22, 1); back(g, lv, -l); teeth(g, 0.06, -0.8 - l, 0.88, 4, '#a19d97'); canopy(g, lv, -l);
      whole(g => { dot(g, '#1d181f', 0.5, 0.1 - l, 0.2); dot(g, rock('#a7a299'), 0.5, 0.1 - l, 0.18); dot(g, '#4d494b', 0.5, 0.1 - l, 0.145); })(g); look() === 'china' ? lattice(g, 0.5, 0.1 - l, 0.145) : gem(g, 0.5, 0.1 - l, 0.11); box(g, c, 0.2, 0.42, 0.6, 0.1); postern(g, 0.5, 0.95, 0.2, 0.34);
    },
    more(g, c, lv) {
      const l = LIFT.spire[lv]; if (!lv) return; ivy(g, 0.22, 0.3, 0.24, 0.6, 5 + lv * 5); crack(g, 0.66, 0.0, 0.7); box(g, '#e8e2cc', 0.06, 0.99, 0.045, 0.12); poly(g, '#a8ecff', 0.06, 0.99, 0.083, 0.91, 0.105, 0.99); if (lv > 1) { band(g, 0.18, -0.2 - l, 0.64); band(g, 0.18, 0.55, 0.64); lantern(g, 0.88, 0.3, '#8fe0ff'); for (let i = 0; i < 4; i++) box(g, ['#7a3a4a', '#3a5a7a', '#6a6a3a', '#5a3a7a'][i], 0.74, 1.07 - i * 0.05, 0.19, 0.045); }
      if (lv > 2) { gild(g, 0.05, -0.36 - l, 0.9); for (const x of [0.28, 0.72]) whole(g => { poly(g, '#1a2233', x - 0.08, 0.74, x, 0.5, x + 0.08, 0.74); poly(g, '#8fe0ff', x - 0.05, 0.73, x, 0.56, x + 0.05, 0.73); })(g); for (const a of [-1, 1]) line(g, '#8fe0ff', 0.022, 0.5 + a * 0.2, 0.1 - l, 0.5 + a * 0.27, 0.02 - l, 0.5 + a * 0.24, 0.24 - l); }
    },
  },
  hovel: { // one room under thatch, then stone, then a second floor, then a fine town house
    base(g, c, lv) {
      if (!lv) { planks(g, '#7c6248', 0.42, 1.32, 1.16, 0.53); roof(g, 0.4, 1.36, 1.2, 0.62, ...THATCH); door(g, 0.85, 1.42, 0.3, 0.43, '#54402f'); lit(g, 0.55, 1.5, 0.14, 0.14); return; }
      if (lv === 1) { chimney(g, 1.35, 0.32, 0.5); stone(g, 0.25, 1.05, 1.5, 0.8, 0, 1); roof(g, 0.25, 1.1, 1.5, 0.95); door(g, 0.85, 1.38, 0.32, 0.47); for (const x of [0.42, 1.38]) lit(g, x, 1.35, 0.2, 0.2); box(g, c, 0.8, 1.2, 0.42, 0.1); return; }
      const top = lv > 2 ? 0.42 : 0.55, h = lv > 2 ? 1.02 : 0.85; chimney(g, 1.42, top - 0.72, 0.6); if (lv > 2) chimney(g, 0.3, top - 0.62, 0.5, 0.2);
      stone(g, 0.18, 1.2, 1.64, 0.65, 0.05, lv > 2 ? 0 : 1); framed(g, 0.1, top, 1.8, 1.2 - top, 4); roof(g, 0.12, top + 0.05, 1.76, h, ...(lv > 2 ? SLATE : [])); door(g, 0.84, 1.36, 0.32, 0.49, lv > 2 ? '#7a3a34' : '#5e432e');
      for (const x of [0.36, 1.42]) lit(g, x, 1.42, 0.2, 0.2); for (const x of [0.24, 0.69, 1.14, 1.59]) lit(g, x, (top + 1.2) / 2 - 0.1, 0.15, 0.22);
      if (lv > 2) { framed(g, 0.76, top - 0.42, 0.48, 0.34, 1); lit(g, 0.92, top - 0.36, 0.16, 0.2); roof(g, 0.74, top - 0.4, 0.52, 0.3, ...SLATE); ridge(g, 0.12, top + 0.05, 1.76, h); }
      box(g, c, 0.78, 1.21, 0.44, 0.09);
    },
    more(g, c, lv) {
      if (!lv) return; const top = lv > 2 ? 0.42 : 0.55; flowers(g, 0.4, 1.62 + (lv > 1 ? 0.05 : 0), 0.25); broom(g, 1.27, 1.9); barrel(g, 0.36, 1.92, 0.1); steps(g, 1.01, 1.87, 0.36);
      if (lv === 1) { patch(g, 0.72, 0.72, -0.6); moss(g, 1.3, 0.75); crack(g, 1.62, 1.3, 0.8); return; }
      flowers(g, 1.4, 1.67, 0.25); ivy(g, 1.62, 1.0, 0.18, 0.85, 20); garden(g, 0.12, 2.12, 0.5); hen(g, 1.42, 2.14); washing(g, 1.32, 1.28, 0.54, '#efe5cd', c, '#b8905a'); for (let i = 0; i < 3; i++) dot(g, '#a07a50', 1.56 + i * 0.1, 1.92 - (i === 1 ? 0.08 : 0), 0.055);
      if (lv === 2) { patch(g, 0.66, 0.22, -0.7); moss(g, 1.3, 0.3); cat(g, 0.72, top + 0.02, '#a8703c'); return; }
      whole(g => { box(g, '#3a2620', 0.6, 1.13, 0.8, 0.07); for (let i = 0; i < 8; i++) line(g, '#8a6440', 0.028, 0.63 + i * 0.105, 1.14, 0.63 + i * 0.105, 0.98); line(g, '#a57a4e', 0.04, 0.6, 0.97, 1.4, 0.97); })(g); flowers(g, 0.66, 0.96, 0.24); flowers(g, 1.1, 0.96, 0.24); // the balcony
      lantern(g, 0.76, 1.46); lantern(g, 1.32, 1.46); hen(g, 1.72, 2.1, -1, '#b5793f'); bucket(g, 0.7, 1.98); cat(g, 1.2, 2.08, '#a8703c'); crow(g, 0.5, top - 0.36, -1); dot(g, GOLD, 1, 1.255, 0.035);
    },
  },
  barracks: { // a plank hall, then stone with a watchtower, then a second floor, then two towers under slate. The towers stand behind the hall, clear of its front
    base(g, c, lv) {
      if (!lv) { planks(g, '#745a42', 0.4, 1.8, 2.25, 1); roof(g, 0.4, 1.84, 2.25, 0.85, '#6b5745', '#4f4038'); door(g, 1.25, 2.08, 0.55, 0.72); lit(g, 2.1, 2.1, 0.18, 0.2); crossed(g, 1.525, 1.5, c); return; }
      if (lv === 1) { stone(g, 0.12, 0.42, 0.62, 1.4, 0.05); flag(g, 0.42, 0.2, c); teeth(g, 0.12, 0.42, 0.62, 3); lit(g, 0.35, 0.62, 0.15, 0.28); stone(g, 0.2, 1.5, 2.6, 1.3, 0, 1); roof(g, 0.2, 1.5, 2.6, 1.1); door(g, 1.25, 2.08, 0.55, 0.72); lit(g, 2.1, 1.95, 0.2, 0.26); lit(g, 0.6, 1.95, 0.2, 0.26); crossed(g, 1.52, 1.12, c); return; }
      const top = lv > 2 ? 1.0 : 1.1, h = lv > 2 ? 1.3 : 1.12, t = lv > 2 ? -0.28 : 0; for (const x of lv > 2 ? [0.06, 2.3] : [0.06]) { stone(g, x, t, 0.62, 1.4 - t, 0.05); lit(g, x + 0.235, t + 0.14, 0.15, 0.3); if (lv > 2) { roof(g, x, t + 0.03, 0.62, 0.85, ...SLATE); ridge(g, x, t + 0.03, 0.62, 0.85); } else { flag(g, x + 0.3, t - 0.22, c); teeth(g, x, t, 0.62, 3); } }
      stone(g, 0.12, 1.8, 2.76, 1, 0.05, lv > 2 ? 0 : 1); framed(g, 0.12, top, 2.76, 1.8 - top, 6); roof(g, 0.14, top + 0.04, 2.72, h, ...(lv > 2 ? SLATE : [])); if (lv > 2) ridge(g, 0.14, top + 0.04, 2.72, h);
      for (const x of [0.42, 0.93, 1.4, 1.87, 2.38]) lit(g, x, top + 0.24, 0.2, 0.3); door(g, 1.25, 2.08, 0.55, 0.72, lv > 2 ? '#6e2f2b' : '#5e432e'); lit(g, 0.78, 2.1, 0.18, 0.28); lit(g, 2.08, 2.1, 0.18, 0.28); crossed(g, 1.5, top - 0.36, c);
    },
    more(g, c, lv) {
      if (!lv) return; g.save(); g.translate(0.1, 0.16); rack(g); g.restore(); steps(g, 1.525, 2.82, 0.6); ivy(g, 0.08, 1.9, 0.3, 0.95, 8 + lv * 8); if (lv === 1) { moss(g, 1, 1.36); patch(g, 2.24, 1.3, 0.5); crack(g, 0.86, 1.8); target(g, 0.42, 3.08); return; }
      target(g, 0.4, 3.08); dummy(g, 0.8, 3.16); lantern(g, 1.18, 2.2); lantern(g, 1.98, 2.2); bench(g, 1.86, 3.2, 0.36); hay(g, 2.66, 3.2, 0.32); shield(g, 0.45, 2.2, c, 0.14);
      if (lv > 2) { shield(g, 2.6, 2.1, c, 0.14); gild(g, 0.12, 1.79, 2.76); torch(g, 0.63, 2.84); } else { patch(g, 2.2, 0.8, 0.6); moss(g, 1.1, 0.86); crow(g, 0.56, -0.2, -1); }
    },
  },
  hut: { // a shack, then a workshop, then an upper floor with a crane, then stone and slate
    base(g, c, lv) {
      const hammer = (x, y, m = '#c3c7cc') => whole(g => { line(g, '#8a6b48', 0.07, x - 0.2, y + 0.22, x + 0.18, y - 0.2); box(g, m, x, y - 0.3, 0.34, 0.15); })(g);
      if (!lv) { planks(g, '#7c6248', 0.42, 1.28, 1.16, 0.62); roof(g, 0.4, 1.32, 1.2, 0.55, ...THATCH); door(g, 0.62, 1.42, 0.32, 0.48, '#54402f'); hammer(1.2, 1.62); return; }
      if (lv === 1) { planks(g, '#8a6a48', 0.25, 0.95, 1.5, 0.95); roof(g, 0.19, 1.05, 1.62, 0.8, '#b8904e', '#94713a'); door(g, 0.45, 1.38, 0.34, 0.52); lit(g, 1.02, 1.3, 0.22, 0.22); hammer(1.02, 0.7); for (let i = 0; i < 3; i++) box(g, i % 2 ? '#c9a066' : '#b58a52', 1.4, 1.78 - i * 0.1, 0.5, 0.09); flag(g, 0.35, 0.8, c); return; }
      const top = lv > 2 ? 0.5 : 0.65; if (lv > 2) chimney(g, 0.36, top - 0.66, 0.5); stone(g, 0.16, 1.25, 1.68, 0.65, 0.05, lv > 2 ? 0 : 1); if (lv > 2) framed(g, 0.1, top, 1.8, 1.25 - top, 4); else planks(g, '#94714c', 0.12, top, 1.76, 0.6); roof(g, 0.12, top + 0.04, 1.76, lv > 2 ? 0.95 : 0.78, ...(lv > 2 ? SLATE : ['#a0623e', '#7e4a30'])); if (lv > 2) ridge(g, 0.12, top + 0.04, 1.76, 0.95);
      door(g, 0.42, 1.4, 0.36, 0.5); lit(g, 1.04, 1.44, 0.24, 0.22); lit(g, 0.3, top + 0.24, 0.17, 0.22); lit(g, 1.5, top + 0.24, 0.17, 0.22); box(g, '#17100e', 0.8, top + 0.2, 0.4, lv > 2 ? 0.52 : 0.38); hammer(1.0, top - 0.24, lv > 2 ? GOLD : '#c3c7cc'); crane(g, 1.3, top + 0.42, lv > 2); box(g, c, 0.16, 1.26, 1.68, 0.07); if (lv < 3) flag(g, 0.3, top - 0.1, c);
    },
    more(g, c, lv) {
      if (!lv) return; broom(g, 0.26, 1.96); bucket(g, -0.02, 2.02, '#b8b2a6'); logs(g, 0.92, 2.14, lv > 1 ? 4 : 3); if (lv === 1) { ladder(g, 1.76, 2.04, 0.95); patch(g, 0.66, 0.72, -0.6); moss(g, 1.36, 0.78); return; }
      ladder(g, 1.72, 2.06, lv > 2 ? 1.35 : 1.2); barrow(g, 0.32, 2.2); lantern(g, 0.34, 1.42); flowers(g, 1.03, 1.71, 0.26); ivy(g, 0.12, 1.2, 0.2, 0.7, 14); poly(g, '#efe5cd', 1.42, 1.42, 1.6, 1.4, 1.61, 1.64, 1.44, 1.66); line(g, '#4d7f96', 0.014, 1.47, 1.59, 1.52, 1.47, 1.57, 1.58);
      for (let i = 0; i < 6; i++) { const x = 1.5 + (i % 3) * 0.17 + (i > 2 ? 0.08 : 0), y = 2.12 - (i > 2 ? 0.11 : 0); if (i === 5) break; box(g, '#24222a', x - 0.01, y - 0.11, 0.17, 0.12); box(g, i % 2 ? '#a19d95' : '#8d8991', x, y - 0.1, 0.15, 0.1); } if (lv > 2) { gild(g, 0.16, 1.2, 1.68); lantern(g, 0.94, 1.42); axe(g, 0.76, 2.2); cat(g, 1.42, 2.26); } else patch(g, 0.6, 0.36, -0.7);
    },
  },
  keep: { // the gate, the roof and the guards' posts stay put; what rises behind and hangs in front does not
    base(g, c, lv) {
      if (lv > 1) { const y = lv > 2 ? -1.3 : -0.94; stone(g, 1.32, y, 1.36, 0.9 - y - 0.6, lv > 2 ? 0 : 0.2); if (lv > 2) { roof(g, 1.32, y + 0.04, 1.36, 1.05, ...SLATE); ridge(g, 1.32, y + 0.04, 1.36, 1.05); lit(g, 1.6, y + 0.2, 0.16, 0.26); lit(g, 2.24, y + 0.2, 0.16, 0.26); } else { teeth(g, 1.32, y - 0.16, 1.36, 4); lit(g, 1.92, y + 0.12, 0.16, 0.24); } for (const x of [1.52, 2.48]) postern(g, x, -0.36, 0.2, 0.4); }
      if (lv > 2) for (const x of [-0.02, 3.56]) { stone(g, x, 0.12, 0.46, 0.9, 0, 1); postern(g, x + 0.23, 0.66, 0.18, 0.4); roof(g, x + 0.05, 0.16, 0.36, 0.72, ...SLATE); ridge(g, x + 0.05, 0.16, 0.36, 0.72); }
      stone(g, 0.3, 1.5, 3.4, 2.2, 0.9); teeth(g, 0.3, 0.62, 3.4, 8); stone(g, 1.05, 0.1, 1.9, 1.9, 0.4); teeth(g, 1.05, -0.28, 1.9, 5);
      for (const x of [0, 3.1]) { stone(g, x, 1, 0.9, 2.8, 0.35); teeth(g, x, 0.67, 0.9, 3); lit(g, x + 0.38, 1.7); if (lv > 1) lit(g, x + 0.38, 2.5); } if (lv > 1) for (const x of [0.94, 2.86]) { poly(g, '#24222a', x - 0.02, 3.74, x + 0.02, 2.3, x + 0.18, 2.3, x + 0.24, 3.74); stone(g, x, 2.6, 0.2, 1.1, 0.12, 1); } // buttresses
      if (lv < 3) { postern(g, 1.27, 0.5, 0.18, 0.4); whole(g => { poly(g, rock('#a7a299'), 2.99, 0.5, 2.99, 0.16, 3.1, 0.02, 3.23, 0.04, 3.23, 0.37); poly(g, '#17100f', 3.02, 0.48, 3.02, 0.19, 3.1, 0.07, 3.2, 0.08, 3.2, 0.38); poly(g, '#59402c', 3.035, 0.47, 3.035, 0.21, 3.1, 0.1, 3.185, 0.11, 3.185, 0.385); })(g); } // out onto the side towers
      hung(g, 2, 3.7, 0.45, 1.28, 0.4, lv, 0.034); if (lv > 2) line(g, GOLD, 0.055, 1.52, 3.7, 1.52, 2.78, 2, 2.36, 2.48, 2.78, 2.48, 3.7);
      lit(g, 1.9, 0.75, 0.2, 0.42); if (lv) { lit(g, 1.35, 0.9, 0.18, 0.34); lit(g, 2.46, 0.9, 0.18, 0.34); }
      const top = special(); if (lv < 3 && look() === 'china') { const y = (lv > 1 ? -2.735 : -1.905); flag(g, 2.065, y, c); whole(g => { poly(g, '#5a3a10', 1.985, y + 0.03, 2.02, y - 0.12, 2.11, y - 0.12, 2.145, y + 0.03); poly(g, '#e6b84a', 2.005, y + 0.015, 2.035, y - 0.1, 2.095, y - 0.1, 2.125, y + 0.015); })(g); } // a mast set in the ridge, between the dragons
      else if (lv < 3) flag(g, top ? lv > 1 ? 2.62 : 2.86 : 2, -0.4 - (lv > 1 ? 0.8 : 0), c); if (lv && lv < 3 && !top) { flag(g, 0.45, 0.5, c); flag(g, 3.55, 0.5, c); } // a dome or a gable has the middle to itself
    },
    more(g, c, lv) {
      if (!lv) return; torch(g, 1.36, 3.5); torch(g, 2.64, 3.5); barrel(g, 1.2, 3.92, 0.1); crate(g, 2.86, 3.92); logs(g, 0.14, 3.92, 4); steps(g, 2, 3.74, 0.86); shield(g, 2, 2.12, c, 0.17); for (const x of [1.18, 2.62]) banner(g, x, 2.02, lv > 1 ? c : '#8c2f33', 0.6); ivy(g, 0.02, 2.5, 0.5, 1.25, 10 + lv * 14);
      if (lv === 1) { crack(g, 3.3, 2.2, 1.4); crack(g, 0.6, 1.7, 1.2); missing(g, 1.06, 3.1, 0.22); moss(g, 3.4, 3.6); fresh(g, 2.74, 3.0, 4); return; }
      band(g, 0, 1.42, 0.9); band(g, 3.1, 1.42, 0.9); band(g, 0, 3.4, 0.9); band(g, 3.1, 3.4, 0.9); ivy(g, 3.55, 2.1, 0.4, 1.65, 40); ivy(g, 1.08, 1.0, 0.24, 0.9, 16); flowers(g, 1.31, 1.3, 0.26); flowers(g, 2.42, 1.3, 0.26); lantern(g, 0.72, 2.35); lantern(g, 3.34, 2.35); hay(g, 3.18, 3.92, 0.34); bucket(g, 3.62, 3.92); axe(g, 0.72, 3.94); hen(g, 1.42, 4.06); hen(g, 2.72, 4.08, -1, '#b5793f'); cat(g, 2.95, 3.63); rat(g, 0.86, 4.12, 1.1); fresh(g, 0.2, 2.0, 4);
      if (lv === 2) { washing(g, 1.12, 2.98, 0.4, '#efe5cd', '#a9635a'); return; } for (const x of [0.16, 3.26]) plate(g, x, 2.82, 0.58, 0.46); gild(g, 0.95, 1.55, 2.1); gild(g, 0, 0.98, 0.9); gild(g, 3.1, 0.98, 0.9);
    },
  },
};
// The buildings that keep one shape: a footing under them that gets broader and better cut, then lamps, beds of flowers and tall banners.
export function footing(g, k, lv) { // behind the walls, so the building stands on it
  if (!lv) return; const s = BUILDINGS[k].size, o = 0.05 + lv * 0.05, y = s - 0.42, b = s + 0.06 + lv * 0.03, R = rng(s * 7 + lv);
  poly(g, 'rgba(16,8,28,.3)', -o, b + 0.03, s + o + 0.14, b + 0.03, s + o + 0.14, y + 0.12, s + o, y); poly(g, lv > 1 ? '#a19d95' : '#8b8378', -o + 0.14, y, s + o - 0.14, y, s + o, b - 0.12, -o, b - 0.12);
  box(g, '#24222a', -o - 0.015, b - 0.135, s + o * 2 + 0.03, 0.155); const n = Math.round(s * (lv > 1 ? 4 : 5)), w = (s + o * 2) / n; for (let i = 0; i < n; i++) { const c = 118 + R() * 26 + lv * 6; box(g, `rgb(${c | 0},${c - 5 | 0},${c - 12 | 0})`, -o + i * w + 0.01, b - 0.12, w - 0.02, 0.125); box(g, 'rgba(255,246,226,.28)', -o + i * w + 0.01, b - 0.12, w - 0.02, 0.022); }
  if (lv > 2) { box(g, '#5a4218', -o, b - 0.15, s + o * 2, 0.05); box(g, GOLD, -o, b - 0.15, s + o * 2, 0.034); }
}
const lamp = whole((g, x, y) => { rod(g, '#4a3526', 0.045, x, y, x, y - 0.62); rod(g, '#4a3526', 0.032, x, y - 0.6, x + 0.13, y - 0.6); }), mast = whole((g, x, y) => { rod(g, '#4a3526', 0.045, x, y, x, y - 1.02); dot(g, GOLD, x, y - 1.05, 0.045); });
export function dress(g, k, c, lv) {
  if (!lv) return; const s = BUILDINGS[k].size, b = s + 0.1 + lv * 0.03; if (s < 2) { if (lv > 1) flowers(g, 0.02, b + 0.02, 0.24); if (lv > 2) flowers(g, 0.74, b + 0.02, 0.24); return; }
  barrel(g, 0.02, b + 0.02, 0.1); crate(g, s - 0.2, b + 0.03, 0.2); if (lv < 2) { moss(g, s - 0.5, b - 0.12); return; }
  flowers(g, 0.2, b - 0.08, 0.3); flowers(g, s - 0.54, b - 0.08, 0.3); for (const x of [-0.12, s + 0.02]) { lamp(g, x, b); lantern(g, x + 0.13, b - 0.5); }
  if (lv > 2) for (const x of [-0.22, s + 0.26]) { mast(g, x, b + 0.05); banner(g, x - 0.1, b - 0.93, c, 0.5, 0.2); }
}
// What the upgrades add around an auto collector.
export function rigged(g, c, lv) {
  if (!lv) return; const f = [0, 1.02]; line(g, '#3a2620', 0.07, -0.1, f[1], 1.1, f[1]); line(g, '#a57a4e', 0.04, -0.1, f[1], 1.1, f[1]); bucket(g, -0.12, 1.12); moss(g, 0.9, 0.94);
  if (lv > 1) { lantern(g, 1.12, 0.5); rod(g, '#6b4a2e', 0.04, 1.02, 1.0, 1.02, 0.32); band(g, -0.04, 0.9, 1.08); }
  if (lv > 2) { gild(g, -0.06, 0.82, 1.12); banner(g, -0.22, 0.42, c, 0.4, 0.18); rod(g, '#6b4a2e', 0.04, -0.13, 1.0, -0.13, 0.4); }
}
