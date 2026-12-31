// How the villagers look: thin, plain people in undyed cloth. Every step is a ready-made picture, so a crowd of them costs little.
import { sprite, poly, flow, line, bough as rod, orbit as dot } from './brush.js';
import { solid } from './relief.js';
import { limb, face, SKIN, HAIR } from './figures.js';
import { person } from './fallen.js';
import { rng } from './sim.js';
export const THIN = 0.55; // against a tile; a soldier is 0.68, and twice as broad
const CLOTH = ['#8c7d66', '#7d7f70', '#8a7168', '#77787f', '#93886f', '#6f7466'], LEGS = ['#4f4438', '#564b41', '#45413c'], FACES = 6;
const skin = v => SKIN[[1, 0, 3, 1, 2, 0][v]], hair = v => HAIR[v % 4];
// Clothes and head, without arms or legs, standing at the origin.
function torso(g, v) {
  const c = CLOTH[v], dress = v % 3 === 1; rod(g, skin(v), 0.05, 0, -0.62, 0.01, -0.7);
  flow(g, c, -0.03, -0.645, -0.085, -0.6, -0.08, -0.42, dress ? -0.14 : -0.1, dress ? -0.1 : -0.24, 0, dress ? -0.08 : -0.22, dress ? 0.14 : 0.1, dress ? -0.1 : -0.24, 0.08, -0.42, 0.085, -0.6, 0.03, -0.645);
  line(g, 'rgba(40,28,20,.75)', 0.026, -0.08, -0.4, 0.08, -0.4); line(g, 'rgba(20,12,18,.28)', 0.014, -0.02, -0.38, -0.035, -0.27);
  g.save(); g.translate(0.012, -0.8); g.scale(0.84, 0.92); g.translate(0, 0.0); face(g, skin(v), 0, 0, { hair: hair(v) });
  if (v % 3 === 1) { flow(g, '#a59c88', -0.13, 0.06, -0.15, -0.06, -0.08, -0.16, 0.04, -0.17, 0.12, -0.09, 0.02, -0.07, -0.05, 0.0, -0.07, 0.1); } // a headscarf
  else if (v % 3 === 2) { flow(g, '#5f5140', -0.13, -0.05, -0.1, -0.16, 0.02, -0.19, 0.12, -0.13, 0.14, -0.06, 0, -0.08); } // a cap
  g.restore();
}
const bend = (g, c, w, x0, y0, x1, y1, x2, y2) => rod(g, c, w, x0, y0, x1, y1, x2, y2);
// pose: 0 standing, 1 to 6 walking, 7 to 12 running for their life with both arms up, 13 and 14 bent over a body.
export const folkSprite = (v, pose) => sprite(`folk${v}/${pose}`, 1.4, 1.5, 0.65, 1.25, g => solid(g, () => {
  const run = pose > 6 && pose < 13, bow = pose > 12, t = pose && !bow ? (pose - 1) % 6 / 6 * 6.2832 : 0, s = Math.sin(t) * (run ? 1.5 : 1) * (pose ? 1 : 0), leg = LEGS[v % 3], c = CLOTH[v], sk = skin(v);
  const boot = (x, y) => dot(g, '#33281f', x + 0.015, y - 0.018, 0.034), step = (k, b) => { const x = k * 0.1, up = Math.max(0, k * b) * 0.05; bend(g, leg, 0.05, b * 0.03, -0.28, b * 0.025 + x * 0.6 + 0.02, -0.15 - up, x + b * 0.03, -0.03 - up); boot(x + b * 0.03, -0.01 - up); };
  if (bow) { bend(g, leg, 0.05, -0.12, -0.24, 0.0, -0.17, -0.07, -0.03); boot(-0.06, -0.01); bend(g, leg, 0.05, -0.1, -0.24, 0.07, -0.16, 0.04, -0.03); boot(0.05, -0.01); const d = pose === 14 ? 0.05 : 0;
    g.save(); g.translate(-0.12, -0.24); g.rotate(1.0); g.translate(0, 0.28); torso(g, v); g.restore(); limb(g, c, sk, 0.12, -0.4, 0.24, -0.24, 0.3 - d, -0.07 - d); limb(g, c, sk, 0.09, -0.36, 0.17, -0.22, 0.22 + d, -0.06); return; }
  step(-s, -1); step(s, 1);
  const thin = (...p) => { const n = p.length; rod(g, c, 0.052, ...p); dot(g, sk, p[n - 2], p[n - 1], 0.032); };
  if (run) { g.save(); g.translate(0, -0.3); g.rotate(0.13); g.translate(0, 0.3); thin(-0.06, -0.59, -0.16, -0.72, -0.13 + s * 0.03, -0.92); torso(g, v); thin(0.06, -0.59, 0.17, -0.7, 0.15 - s * 0.03, -0.9); g.restore(); return; }
  thin(-0.06, -0.59, -0.1 + s * 0.03, -0.46, -0.08 + s * 0.09, -0.34); torso(g, v); thin(0.06, -0.59, 0.095 - s * 0.03, -0.46, 0.09 - s * 0.09, -0.34);
}), 0.16);
const drop = v => v % 3 === 1 ? 0.03 : 0.19, bodyOnly = v => sprite('folkbody' + v, 1.4, 1.5, 0.65, 1.25, g => solid(g, () => { g.translate(0, drop(v)); const arm = (...p) => { const n = p.length; rod(g, CLOTH[v], 0.052, ...p); dot(g, skin(v), p[n - 2], p[n - 1], 0.032); }; arm(-0.06, -0.59, -0.17, -0.52, -0.21, [-0.38, -0.66, -0.44][v % 3]); torso(g, v); arm(0.06, -0.59, 0.17, -0.5, 0.2, [-0.64, -0.36, -0.4][v % 3]); }), 0.16); // the hem at the ground, where `person` hangs the legs
export const looks = id => id % FACES;
export const crew = () => { const l = []; for (let v = 0; v < FACES; v++) for (let p = 0; p < 15; p++) l.push(() => folkSprite(v, p)); return l; };
// Lying where they fell, in one of three ways. The canvas is already set to that spot, one unit to a tile.
export function lie(g, id, way) {
  const r = rng(id * 131 + 7), v = looks(id), a = r() * 6.283; g.lineCap = g.lineJoin = 'round'; g.fillStyle = '#701516';
  g.globalAlpha = 0.6; for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse((r() - 0.5) * 0.26, (r() - 0.5) * 0.14, 0.09 + r() * 0.11, 0.05 + r() * 0.06, r() * 3, 0, 7); g.fill(); }
  for (let j = 0; j < 11; j++) { const b = r() * 6.28, d = 0.2 + r() * r() * 0.5, w = 0.012 + r() * 0.03; g.globalAlpha = 0.45 + r() * 0.35; g.beginPath(); g.ellipse(Math.cos(b) * d, Math.sin(b) * d * 0.62, w * (1 + r()), w * 0.8, b, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.save(); g.shadowColor = 'rgba(8,4,6,.5)'; g.scale(THIN, THIN * 0.88); g.rotate(a); person(g, r, { body: bodyOnly(v) }, { leg: LEGS[v % 3], skin: skin(v), wide: 0.68, hip: 0.1, neckAt: v % 3 === 1 ? 0.7 : 0.62 }, [0, -0.59 + drop(v)], way % 3); g.restore();
}
