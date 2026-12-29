// The fire bomb: it falls, bursts, and leaves a round patch of flames that dies down.
export const FALL = 0.8; // seconds in the air; the damage starts when it lands
const ink = '#120c10', disc = (g, c, x, y, r, q = 1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(0, r), Math.max(0, r * q), 0, 0, 7); g.fill(); };
const tongue = (g, c, x, y, w, h, lean) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 1.25, y - h * 0.45, x - w * 0.1 + lean * 0.3, y - h * 0.5, x + lean, y - h); g.bezierCurveTo(x + w * 0.35 + lean * 0.4, y - h * 0.55, x + w * 1.3, y - h * 0.4, x + w, y); g.quadraticCurveTo(x, y + w * 0.6, x - w, y); g.fill(); };
export function bomb(g, now) { // an iron ball with hot cracks and a sputtering fuse, about half a tile wide
  disc(g, ink, 0, 0, 0.29); disc(g, '#34313a', 0, 0, 0.26); disc(g, '#57525f', -0.07, -0.08, 0.13); disc(g, 'rgba(255,255,255,.5)', -0.11, -0.13, 0.04);
  g.lineCap = 'round'; for (const [c, w] of [['#ff5a1c', 0.055], ['#ffd66a', 0.022]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-0.2, 0.09); g.lineTo(-0.07, 0.03); g.lineTo(0.02, 0.14); g.lineTo(0.15, 0.05); g.moveTo(0.02, 0.14); g.lineTo(0.01, 0.23); g.stroke(); }
  g.fillStyle = ink; g.fillRect(-0.1, -0.35, 0.2, 0.12); g.fillStyle = '#8d929b'; g.fillRect(-0.075, -0.33, 0.15, 0.08); g.strokeStyle = '#c9a066'; g.lineWidth = 0.045; g.beginPath(); g.moveTo(0, -0.33); g.quadraticCurveTo(0.03, -0.48, 0.15, -0.48); g.stroke();
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + now / 70, r = 0.07 + 0.06 * Math.abs(Math.sin(now / 45 + i * 2)); g.strokeStyle = i % 2 ? '#fff3c4' : '#ffa03c'; g.lineWidth = 0.025; g.beginPath(); g.moveTo(0.16, -0.48); g.lineTo(0.16 + Math.cos(a) * r, -0.48 + Math.sin(a) * r); g.stroke(); }
}
export function falling(g, x, y, q, now) { // q: 0 high up, 1 on the ground
  const up = (1 - q * q) * 6, Y = y - up; disc(g, `rgba(0,0,0,${0.45 * q})`, x, y + 0.05, 0.4 * q, 0.4);
  const v = g.createLinearGradient(0, Y - 2.6, 0, Y); v.addColorStop(0, 'rgba(90,70,60,0)'); v.addColorStop(0.6, 'rgba(255,110,40,.35)'); v.addColorStop(1, 'rgba(255,200,90,.75)'); g.fillStyle = v; g.beginPath(); g.moveTo(x + 0.1, Y - 2.6); g.lineTo(x + 0.24, Y); g.lineTo(x - 0.24, Y); g.fill();
  g.save(); g.translate(x, Y - 0.2); g.rotate((1 - q) * 5 - 0.3); g.scale(1.5, 1.5); bomb(g, now); g.restore();
}
export function burst(g, x, y, rad, p) { // p: 0 as it lands, 1 when the smoke is gone
  const f = 1 - p, R = rad * Math.min(1, Math.sqrt(p) * 1.5); 
  for (let i = 0; i < 12; i++) { const a = i * 2.4, d = R * (0.2 + i % 4 * 0.2), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.7 - p * (0.9 + i % 3 * 0.5), s = (0.45 + i % 3 * 0.16) * (0.6 + p * 1.1); disc(g, `rgba(58,50,50,${0.5 * f * Math.min(1, p * 4)})`, X, Y - 0.2, s); if (p < 0.55) disc(g, i % 3 ? `rgba(255,${i % 2 ? 120 : 170},50,${1 - p / 0.55})` : `rgba(255,240,190,${1 - p / 0.55})`, X, Y, s * (1 - p)); }
  for (let i = 0; i < 18; i++) { const a = i * 2.1, d = rad * 1.5 * p * (0.5 + i % 5 * 0.14); disc(g, i % 2 ? `rgba(255,190,80,${f})` : `rgba(40,34,36,${f})`, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.65 - Math.sin(p * 3.14) * (0.8 + i % 4 * 0.45), 0.05 + i % 3 * 0.02); }
}
export function flames(g, x, y, rad, left, now, born) { // left: seconds still to burn; born: 0 to 1 as it catches
  const low = Math.min(1, left / 1.6), k = Math.min(low, born); const R = rad * 1.15 * born, f = g.createRadialGradient(x, y, 0, x, y, Math.max(0.01, R)); f.addColorStop(0, `rgba(255,110,34,${0.4 * k})`); f.addColorStop(0.5, `rgba(190,60,18,${0.26 * k})`); f.addColorStop(1, 'rgba(120,30,10,0)'); disc(g, f, x, y, R); // only a soft glow under them, with no edge
  const l = []; for (let i = 0; i < 58; i++) { const u = Math.sin(i * 12.9) * 0.5, v = Math.sin(i * 78.2) * 0.5, a = i * 2.4 + u * 0.7, q = rad * (0.96 + u * 0.1) * Math.sqrt((i + 0.5) / 58) * born; l.push([x + Math.cos(a) * q + v * 0.35, y + Math.sin(a) * q + u * 0.35, i]); } l.sort((a, b) => a[1] - b[1]);
  for (const [X, Y, i] of l) { const n = now / 130 + i * 1.9, s = (i > 40 ? 0.72 : 1) * (0.62 + i * 7 % 6 * 0.14) * (0.3 + 0.7 * k), h = (0.66 + Math.sin(n) * 0.14 + Math.sin(n * 2.3) * 0.08) * s, lean = Math.sin(n * 0.8) * 0.09; g.globalAlpha = 0.35 + 0.65 * k; tongue(g, '#d8431a', X, Y, 0.29 * s, h, lean); tongue(g, '#ff8f2e', X, Y, 0.2 * s, h * 0.72, lean * 0.7); tongue(g, '#ffe08a', X, Y, 0.1 * s, h * 0.42, lean * 0.4); }
  for (let i = 0; i < 10; i++) { const t = (now / 1500 + i * 0.37) % 1, a = i * 2.4 + Math.floor(now / 1500 + i * 0.37); g.globalAlpha = (1 - t) * k; disc(g, '#ffc85a', x + Math.cos(a) * rad * 0.8 + Math.sin(t * 7 + i) * 0.12, y + Math.sin(a) * rad * 0.6 - t * 2.1, 0.035); } g.globalAlpha = 1;
}
