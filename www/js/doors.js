// The doors troops come out of. They open a second early, light pours out, the troops walk through it, and they close again.
import { leaf, chain } from './stages.js';
import { sprite } from './brush.js';
const WARM = '255,196,96', VIOLET = '206,140,255';
// x: middle, top, base, w: half width, all in tiles from the building's corner.
const DOORS = {
  keep: { x: 2, top: 2.42, base: 3.7, w: 0.45, how: 'bridge', c: WARM }, barracks: { x: 1.525, top: 2.08, base: 2.8, w: 0.275, how: 'leaves', c: WARM, wood: '#6b4c33' },
  workshop: { x: 1.08, top: 1.8, base: 2.8, w: 0.45, how: 'leaves', c: '255,150,60', wood: '#70543b' }, sanctum: { x: 1.5, top: 2.42, base: 2.82, w: 0.2, how: 'leaves', c: VIOLET, wood: '#3b2c50' }, tent: { x: 1, top: 0.95, base: 1.85, w: 0.28, how: 'flaps', c: '255,226,160' },
};
export const doorOf = k => DOORS[k];
const OPENING = 280, CLOSING = 380, LIMIT = 2600; // if nobody comes after all, it shuts by itself
// Returns when and where a drawbridge hits the ground, if this call sets one falling.
export function openDoor(e, now) { const a = ajar(e, now), d = DOORS[e.k]; e.open = now - a * OPENING; e.shut = now + LIMIT; return d?.how === 'bridge' && a < 0.6 ? { x: e.x + d.x, y: e.y + d.base + (d.base - d.top) * 0.62, w: d.w * 1.12, t0: now + (1 - a) * OPENING - 30 } : null; }
// Dust knocked up when the bridge lands: it rolls out from the front edge and both sides, rises a little and thins away.
export function puff(g, f, p) {
  const out = 1 - (1 - p) ** 3;
  for (let i = 0; i < 26; i++) {
    const r = i * 0.618 % 1, u = i / 25 * 2 - 1, side = Math.abs(u) > 0.72, s = Math.sign(u), sx = side ? s * f.w : u / 0.72 * f.w, sy = side ? -(Math.abs(u) - 0.72) / 0.28 * 0.62 : 0;
    const x = f.x + sx + (side ? s * (0.22 + r * 0.42) : u * 0.55) * out, y = f.y + sy + (side ? 0.05 : 0.1 + r * 0.24) * out - (0.1 + r * 0.3) * p, R = (0.13 + r * 0.12) * (0.7 + out * 1.5), q = Math.min(1, p * 9) * (1 - p) ** 1.1 * (0.5 + r * 0.16);
    const b = g.createRadialGradient(x, y, 0, x, y, R); b.addColorStop(0, `rgba(226,210,182,${q})`); b.addColorStop(0.55, `rgba(204,184,152,${q * 0.62})`); b.addColorStop(1, 'rgba(180,160,130,0)'); g.fillStyle = b; g.fillRect(x - R, y - R, R * 2, R * 2);
  }
  for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1, h = 0.22 + i * 0.37 % 1 * 0.3; g.fillStyle = `rgba(104,84,60,${1 - p * p})`; g.beginPath(); g.arc(f.x + u * (f.w + out * 0.5), f.y + out * (0.08 + i * 0.29 % 1 * 0.3) - Math.sin(Math.min(1, p * 1.7) * 3.14) * h, 0.022 + i % 3 * 0.01, 0, 7); g.fill(); } // grit
}
export const shutDoor = (e, at) => { if (e.open) e.shut = at; };
// How far open it is, 0 to 1.
export function ajar(e, now) { if (!e.open) return 0; const a = Math.min(1, (now - e.open) / OPENING) * (1 - Math.max(0, Math.min(1, (now - e.shut) / CLOSING))); if (now > e.shut + CLOSING) e.open = 0; return Math.max(0, a * a * (3 - 2 * a)); }
export const doorLight = (e, now) => { const d = DOORS[e.k], a = d ? ajar(e, now) : 0; return a > 0.02 ? [e.x + d.x, e.y + d.base + 0.35, (1.6 + d.w * 3.4) * (0.5 + a * 0.5), a, d.c, (d.how === 'flaps' ? 0.1 : 0.17) * a] : null; };
export function drawDoor(g, e, now, lv = 0) {
  const d = DOORS[e.k], a = d ? ajar(e, now) : 0; if (a <= 0.01) return; const H = d.base - d.top, W = d.w; g.save(); g.translate(e.x + d.x, e.y + d.base);
  // light across the ground, widening away from the door
  const L = 0.9 + W * 1.7, far = W + 0.3 + W * 0.7, f = g.createLinearGradient(0, -0.05, 0, L); f.addColorStop(0, `rgba(${d.c},${0.55 * a})`); f.addColorStop(0.45, `rgba(${d.c},${0.22 * a})`); f.addColorStop(1, `rgba(${d.c},0)`);
  g.fillStyle = f; for (const k of [1, 0.72]) { g.beginPath(); g.moveTo(-W * a * k, -0.04); g.lineTo(W * a * k, -0.04); g.lineTo(far * k, L); g.lineTo(-far * k, L); g.fill(); }
  const shape = () => { g.beginPath(); if (d.how === 'bridge') { g.moveTo(-W, 0); g.lineTo(-W, -H + 0.4); g.lineTo(0, -H); g.lineTo(W, -H + 0.4); g.lineTo(W, 0); } else if (d.how === 'flaps') { const w = W * (0.9 + a * 0.4); g.moveTo(-w, 0); g.quadraticCurveTo(-w * 0.55, -H * 0.55, 0, -H); g.quadraticCurveTo(w * 0.55, -H * 0.55, w, 0); } else g.rect(-W, -H, W * 2, H); g.closePath(); };
  g.save(); shape(); g.clip(); const b = g.createRadialGradient(0, -H * 0.35, 0.02, 0, -H * 0.35, H * 1.05), q = d.how === 'leaves' ? 1 : a; if (d.how === 'bridge') { g.fillStyle = '#17100f'; g.fillRect(-W, -H, W * 2, H); } b.addColorStop(0, `rgba(255,250,228,${q})`); b.addColorStop(0.45, `rgba(${d.c},${q})`); b.addColorStop(1, `rgba(${d.c},${0.6 * q})`); g.fillStyle = b; g.fillRect(-W * 1.4, -H, W * 2.8, H);
  if (d.how === 'leaves') for (const s of [-1, 1]) { const w = W * (1 - a * 0.8); g.fillStyle = '#17100e'; g.fillRect(s < 0 ? -W : W - w - 0.02, -H, w + 0.02, H); g.fillStyle = d.wood; g.fillRect(s < 0 ? -W : W - w, -H, w, H); g.fillStyle = 'rgba(14,6,8,.4)'; for (let i = 1; i < 3; i++) g.fillRect(s < 0 ? -W + w * i / 3 : W - w * i / 3, -H, 0.02, H); g.fillStyle = '#3a383c'; for (const k of [0.2, 0.68]) g.fillRect(s < 0 ? -W : W - w, -H * (1 - k), w, 0.045); }
  g.restore();
  if (d.how === 'bridge') { // it swings down on its chains and lies in front of the arch
    const q = a * Math.PI / 2, up = Math.cos(q), out = Math.sin(q), p = sprite('leaf' + lv, W * 2 + 0.2, H + 0.2, W + 0.1, H + 0.1, g => leaf(g, W, H, 0.4, lv), 0.5), k = -up + out * 0.62, wide = 1 + out * 0.12;
    if (out > 0.3) { g.fillStyle = `rgba(8,4,14,${0.45 * out})`; g.fillRect(-W * 1.1 + 0.06, 0, W * 2.2, Math.max(0, H * k) + 0.07); }
    g.save(); g.scale(wide, -k || 0.001); g.drawImage(p.c, -p.ax, -p.ay, p.w, p.h); g.restore(); if (k > 0) { const f = g.createLinearGradient(0, 0, 0, H * k); f.addColorStop(0, `rgba(${d.c},${0.5 * a})`); f.addColorStop(1, `rgba(${d.c},0)`); g.fillStyle = f; g.fillRect(-W, 0, W * 2, (H - 0.4) * k); }
    for (const s of [-1, 1]) chain(g, s * (W + 0.11), -H + 0.2, s * W * 0.8 * wide, H * 0.74 * k, 0.032);
  }
  for (let i = 0; i < 6; i++) { const t = (now / 1700 + i * 0.37) % 1; g.fillStyle = `rgba(255,244,210,${0.75 * a * Math.sin(t * 3.14)})`; g.beginPath(); g.arc(Math.sin(i * 2.4 + now / 900) * (W + t * 0.25), -H * 0.55 + t * (H * 0.4 + 0.5), 0.017, 0, 7); g.fill(); } // dust in the light
  g.restore();
}
