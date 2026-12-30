// Looks for the keep and for the walls and towers: the stone in another colour with a trim along its upper edges, and then
// whatever the theme builds onto it (themes.js).
// tint and mix: the colour laid over it, and how strongly. dark: shade on top. rim: what lies along the top of everything, `deep` tiles thick.
import { decorate, ROOM } from './themes.js';
export const SKINS = {
  plain: { name: 'Plain stone' },
  sand: { name: 'Sandstone', tint: '#dba552', mix: 0.6, cost: 60 },
  moss: { name: 'Overgrown', tint: '#5f8f45', mix: 0.35, rim: '#6da447', deep: 0.075, cost: 80 },
  iron: { name: 'Black iron', tint: '#46506a', mix: 0.75, dark: 0.34, rim: '#8a96ac', deep: 0.03, cost: 120 },
  oak: { name: 'Warden\'s oak', tint: '#8a5526', mix: 0.72, dark: 0.08, rim: '#c9964f', deep: 0.035, from: 'Finish the tutorial' },
  snow: { name: 'First snow', tint: '#9fc0e0', mix: 0.42, rim: '#f6fbff', deep: 0.105, live: 'snow', from: 'Daily reward, day 7' },
  blood: { name: 'Blood moon', tint: '#a01f2c', mix: 0.62, dark: 0.2, rim: '#ff7a5c', deep: 0.03, live: 'ember', from: 'Daily reward, day 14' },
  gold: { name: 'Golden age', tint: '#ffc23c', mix: 0.68, rim: '#fff3b8', deep: 0.035, live: 'spark', from: 'Daily reward, day 21' },
  crystal: { name: 'Royal crystal', tint: '#a254ff', mix: 0.6, rim: '#f0d2ff', deep: 0.04, live: 'spark', from: 'Daily reward, day 28' },
  ghost: { name: 'Haunted', tint: '#35d6b0', mix: 0.62, dark: 0.16, rim: '#c2ffec', deep: 0.03, live: 'soul', from: 'Win 7 daily challenges in a row' },
};
export const PARTS = { keep: 'Keep', walls: 'Walls and towers' }, partOf = k => k === 'keep' ? 'keep' : ['wall', 'gate', 'tower', 'spire'].includes(k) ? 'walls' : '';
export const worn = { keep: 'plain', walls: 'plain' };
export const skinOf = (k, team) => { const p = partOf(k); return p && team !== -1 && worn[p] !== 'plain' ? worn[p] : ''; };
// A finished picture in one of these looks.
export function coat(s, id, k, lv = 0, v = 0) {
  const d = SKINS[id]; if (!d?.tint || !s) return s; const w = s.c.width, h = s.c.height, P = w / s.w, make = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [c, g] = make(); g.drawImage(s.c, 0, 0); g.globalAlpha = d.mix; g.globalCompositeOperation = 'color'; g.fillStyle = d.tint; g.fillRect(0, 0, w, h); if (d.dark) { g.globalAlpha = d.dark; g.globalCompositeOperation = 'multiply'; g.fillStyle = '#20222c'; g.fillRect(0, 0, w, h); }
  if (d.rim) { // whatever is left of the shape once it is taken away a little lower down is its upper edge
    const [r, q] = make(), n = Math.max(1, Math.round(d.deep * P)); q.drawImage(s.c, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(s.c, 0, n); if (n > 5) q.drawImage(s.c, 1, Math.round(n * 0.6)); q.globalCompositeOperation = 'source-in'; q.fillStyle = d.rim; q.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.92; g.drawImage(r, 0, 0);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(s.c, 0, 0); g.globalCompositeOperation = 'source-over';
  const [mx, mt, mb] = ROOM[k] || [0, 0, 0]; if (!mx) return { ...s, c };
  const b = document.createElement('canvas'), q = b.getContext('2d'), X = Math.round(mx * P), Y = Math.round(mt * P); b.width = w + X * 2; b.height = h + Y + Math.round(mb * P);
  const paint = layer => { q.save(); q.translate(X + s.ax * P, Y + s.ay * P); q.scale(P, P); decorate(q, id, k, lv, v, layer); q.restore(); }; paint('behind'); q.drawImage(c, X, Y); paint('front'); c.width = c.height = 1;
  return { ...s, c: b, w: b.width / P, h: b.height / P, ax: s.ax + X / P, ay: s.ay + Y / P };
}
// Falling snow, embers, sparkles or little souls about the keep and its towers.
export function flair(g, id, x, y, s, now, ph) {
  const kind = SKINS[id]?.live; if (!kind) return; const t = now / 1000 + ph * 5, n = s > 2 ? 10 : 2;
  for (let i = 0; i < n; i++) {
    const q = (t * (kind === 'snow' ? 0.22 : 0.3) + i * 0.618) % 1, a = i * 2.4 + ph, X = x + s * (0.5 + 0.52 * Math.sin(a * 3.1)) + Math.sin(t + a) * 0.12, f = Math.sin(q * 3.14); g.globalAlpha = f;
    if (kind === 'snow') { g.fillStyle = '#fff'; g.beginPath(); g.arc(X, y - s * 0.6 + q * s * 1.3, 0.035, 0, 7); g.fill(); }
    else if (kind === 'ember') { g.fillStyle = i % 2 ? '#ff8a4a' : '#ffcf6a'; g.beginPath(); g.arc(X, y + s * 0.7 - q * s * 1.4, 0.035 * (1.3 - q), 0, 7); g.fill(); }
    else if (kind === 'soul') { const Y = y + s * 0.6 - q * s * 1.3; g.fillStyle = '#c2ffec'; g.beginPath(); g.arc(X, Y, 0.06, Math.PI, 0); g.lineTo(X + 0.02, Y + 0.13); g.lineTo(X - 0.06, Y); g.fill(); }
    else { const Y = y + s * (0.5 + 0.5 * Math.cos(a * 1.7)) - s * 0.3, r = 0.11 * f; g.fillStyle = '#fffbe6'; g.beginPath(); g.moveTo(X, Y - r); g.lineTo(X + r * 0.2, Y - r * 0.2); g.lineTo(X + r, Y); g.lineTo(X + r * 0.2, Y + r * 0.2); g.lineTo(X, Y + r); g.lineTo(X - r * 0.2, Y + r * 0.2); g.lineTo(X - r, Y); g.lineTo(X - r * 0.2, Y - r * 0.2); g.fill(); }
  } g.globalAlpha = 1;
}
