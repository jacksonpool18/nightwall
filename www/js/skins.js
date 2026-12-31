// Looks for the keep and for the walls and towers: what they are called and what they cost. How they are built is in mason.js and themes.js.
export const SKINS = {
  plain: { name: 'Plain stone' },
  sand: { name: 'Sandstone', cost: 60 },
  moss: { name: 'Overgrown', cost: 80 },
  iron: { name: 'Black iron', cost: 120 },
  oak: { name: 'Warden\'s oak', from: 'Finish the tutorial' },
  snow: { name: 'First snow', live: 'snow', from: 'Daily reward, day 7' },
  blood: { name: 'Blood moon', live: 'ember', from: 'Daily reward, day 14' },
  gold: { name: 'Golden age', live: 'spark', from: 'Daily reward, day 21' },
  crystal: { name: 'Royal crystal', live: 'spark', from: 'Daily reward, day 28' },
  temple: { name: 'Blossom temple', live: 'petal', cost: 150 },
  viking: { name: 'Viking hall', live: 'snow', cost: 130 },
  roman: { name: 'Roman villa', cost: 130 },
  aztec: { name: 'Aztec pyramid', live: 'ember', cost: 140 },
  china: { name: 'Dragon palace', live: 'spark', cost: 150 },
  brutal: { name: 'Concrete block', cost: 90 },
  ghost: { name: 'Haunted', live: 'soul', from: 'Win 7 daily challenges in a row' },
};
export const PARTS = { keep: 'Keep', walls: 'Walls and towers' }, partOf = k => k === 'keep' ? 'keep' : ['wall', 'gate', 'tower', 'spire'].includes(k) ? 'walls' : '';
export const worn = { keep: 'plain', walls: 'plain' };
export const skinOf = (k, team) => { const p = partOf(k); return p && team !== -1 && worn[p] !== 'plain' ? worn[p] : ''; };
// Falling snow, embers, sparkles or little souls about the keep and its towers.
export function flair(g, id, x, y, s, now, ph) {
  const kind = SKINS[id]?.live; if (!kind) return; const t = now / 1000 + ph * 5, n = s > 2 ? 10 : 2;
  for (let i = 0; i < n; i++) {
    const q = (t * (kind === 'snow' ? 0.22 : 0.3) + i * 0.618) % 1, a = i * 2.4 + ph, X = x + s * (0.5 + 0.52 * Math.sin(a * 3.1)) + Math.sin(t + a) * 0.12, f = Math.sin(q * 3.14); g.globalAlpha = f;
    if (kind === 'petal') { const Y = y - s * 0.6 + q * s * 1.3; g.fillStyle = i % 2 ? '#ffc4d8' : '#ff9dbd'; g.save(); g.translate(X + Math.sin(t * 1.4 + a) * 0.2, Y); g.rotate(t * 2 + a); g.beginPath(); g.ellipse(0, 0, 0.055, 0.03, 0, 0, 7); g.fill(); g.restore(); }
    else if (kind === 'snow') { g.fillStyle = '#fff'; g.beginPath(); g.arc(X, y - s * 0.6 + q * s * 1.3, 0.035, 0, 7); g.fill(); }
    else if (kind === 'ember') { g.fillStyle = i % 2 ? '#ff8a4a' : '#ffcf6a'; g.beginPath(); g.arc(X, y + s * 0.7 - q * s * 1.4, 0.035 * (1.3 - q), 0, 7); g.fill(); }
    else if (kind === 'soul') { const Y = y + s * 0.6 - q * s * 1.3; g.fillStyle = '#c2ffec'; g.beginPath(); g.arc(X, Y, 0.06, Math.PI, 0); g.lineTo(X + 0.02, Y + 0.13); g.lineTo(X - 0.06, Y); g.fill(); }
    else { const Y = y + s * (0.5 + 0.5 * Math.cos(a * 1.7)) - s * 0.3, r = 0.11 * f; g.fillStyle = '#fffbe6'; g.beginPath(); g.moveTo(X, Y - r); g.lineTo(X + r * 0.2, Y - r * 0.2); g.lineTo(X + r, Y); g.lineTo(X + r * 0.2, Y + r * 0.2); g.lineTo(X, Y + r); g.lineTo(X - r * 0.2, Y + r * 0.2); g.lineTo(X - r, Y); g.lineTo(X - r * 0.2, Y - r * 0.2); g.fill(); }
  } g.globalAlpha = 1;
}
