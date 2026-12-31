// The three kinds of auto collector. Which one stands there follows from the tile it was placed on:
// a drill on gold, a sawmill among trees, a pump on an elixir spring. `still` is painted once into a
// picture; `live` is the part that moves, drawn every frame on top of it.
import { GOLD, TREE, ELIXIR } from './sim.js';
import { roof } from './art.js';
import { cube, whole, bare, parts, sprite, poly, box, dot, line, rod } from './brush.js';
import { TEAM } from './figures.js';
import { footing, banner, ridge } from './stages.js';
import { lantern } from './homely.js';

const flag = whole((g, c, x, y) => { rod(g, '#4a3628', 0.035, x, y, x, y - 0.42); poly(g, c, x + 0.01, y - 0.42, x + 0.3, y - 0.34, x + 0.01, y - 0.22); });
const wheel = (g, x, y, r, a, spokes, rim, hub) => { g.strokeStyle = rim; g.lineWidth = r * 0.2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); for (let i = 0; i < spokes; i++) { const q = a + i * Math.PI / spokes; line(g, rim, r * 0.11, x - Math.cos(q) * r, y - Math.sin(q) * r, x + Math.cos(q) * r, y + Math.sin(q) * r); } dot(g, hub, x, y, r * 0.24); };
const pipe = whole((g, ...p) => { for (const [c, w] of [['#5a3220', 0.13], ['#b8703e', 0.085], ['#e8a878', 0.025]]) for (let i = 0; i + 3 < p.length; i += 2) line(g, c, w, p[i], p[i + 1], p[i + 2], p[i + 3]); });

// What each level is made of: rough wood, oiled wood with iron joints, a steel frame, steel with gold fittings.
const STEEL = { near: '#7d8694', far: '#474c57', mid: '#5f6774', beam: '#98a2b2' }, WOOD = { near: '#6f4e33', far: '#432d1f', mid: '#4d3525', beam: '#8a6443' }, OILED = { near: '#7a4f2c', far: '#3d2718', mid: '#4a3020', beam: '#9a6a3c' };
const made = lv => [WOOD, OILED, STEEL, STEEL][lv], SLATE = ['#4d5f78', '#38465c'], BRASS = '#e6c25a', fitting = lv => lv > 2 ? BRASS : '#8d929e';
const joint = (g, x, y, lv, r = 0.062) => { if (!lv) return; dot(g, '#1d1a20', x, y, r + 0.016); dot(g, fitting(lv), x, y, r); dot(g, lv > 2 ? '#fff0b0' : '#d5d9e2', x - r * 0.3, y - r * 0.3, r * 0.32); };
const collar = (g, x, y, w, lv) => { if (!lv) return; box(g, '#1d1a20', x - w / 2 - 0.012, y - 0.045, w + 0.024, 0.09); box(g, fitting(lv), x - w / 2, y - 0.033, w, 0.066); box(g, 'rgba(255,255,255,.4)', x - w / 2, y - 0.033, w, 0.016); };
const heap = whole((g, x, y, s = 1) => { const q = v => x + v * s, h = v => y + v * s; poly(g, '#ffcf4a', q(0), h(0), q(0.06), h(-0.16), q(0.19), h(-0.24), q(0.33), h(-0.2), q(0.46), h(-0.02)); dot(g, '#fff0a8', q(0.16), h(-0.14), 0.045 * s); dot(g, '#e09a28', q(0.31), h(-0.08), 0.05 * s); dot(g, '#fff0a8', q(0.34), h(-0.15), 0.025 * s); });
const spur = (g, x, y, s) => whole(g => { poly(g, '#d84fc4', x - 0.09 * s, y, x - 0.05 * s, y - 0.3 * s, x + 0.02 * s, y - 0.4 * s, x + 0.1 * s, y); poly(g, '#ffb0f2', x - 0.04 * s, y, x - 0.03 * s, y - 0.27 * s, x + 0.02 * s, y - 0.4 * s, x + 0.02 * s, y); })(g); // an elixir crystal

const RIGS = {
  [GOLD]: { lamp: '255,200,90', sound: 'pick',
    still(g, c, lv = 0) { // a tower over a shaft, and a cart of ore. Oiled wood, then steel under a slate roof, then gold fittings and a second heap
      const m = made(lv);
      cube(g, '#6b6668', -0.02, 0.68, 1.04, 0.28, 0.26); for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const x = i * 0.208 - 0.02; box(g, (i + j) % 2 ? '#7d7873' : '#8f8a83', x + 0.01, 0.69 + j * 0.13, 0.188, 0.12); line(g, 'rgba(255,248,232,.35)', 0.012, x + 0.02, 0.705 + j * 0.13, x + 0.19, 0.705 + j * 0.13); } box(g, 'rgba(12,8,14,.3)', -0.02, 0.86, 1.04, 0.1);
      dot(g, '#17100f', 0.52, 0.61, 0.24, 0.05);
      for (const [a, b] of [[0.26, 0.5], [1.06, 0.74]]) rod(g, m.far, 0.075, a, 0.6, b, -1.0); for (const [y, a, b] of [[0.18, 0.36, 0.95], [-0.42, 0.44, 0.84]]) rod(g, m.mid, 0.05, a, y, b, y); // the far legs
      for (const [a, b] of [[0.04, 0.32], [0.84, 0.56]]) rod(g, m.near, 0.1 + (lv > 2 ? 0.02 : 0), a, 0.74, b, -0.92);
      for (const [y, a, b] of [[0.3, 0.13, 0.75], [-0.3, 0.23, 0.65]]) { rod(g, m.mid, 0.045, b, y, b + 0.2, y - 0.11); rod(g, m.beam, 0.07, a, y, b, y); } line(g, m.mid, 0.045, 0.13, 0.3, 0.65, -0.3); line(g, m.mid, 0.045, 0.75, 0.3, 0.23, -0.3); if (lv) for (const [x, y] of [[0.08, 0.6], [0.8, 0.6]]) collar(g, x, y, 0.15, lv);
      cube(g, '#6a6b74', 0.22, -1.0, 0.44, 0.1, 0.18); if (lv < 2) flag(g, c, 0.24, -1.0);
      else { for (const x of [0.25, 0.63]) rod(g, m.near, 0.05, x, -1.0, x, -1.16); roof(g, 0.2, -1.14, 0.48, 0.36, ...SLATE); if (lv > 2) ridge(g, 0.2, -1.14, 0.48, 0.36); flag(g, c, 0.44, -1.46); }
      if (lv > 1) { rod(g, m.near, 0.035, 0.76, 0.05, 1.04, 0.0); lantern(g, 1.02, 0.12); } if (lv > 2) heap(g, -0.3, 1.04, 0.62);
      heap(g, 0.74 - lv * 0.015, 0.62 + (lv > 1 ? 0.01 : 0), 1 + lv * 0.13);
      whole(g => {
      poly(g, '#3f2b1d', 1.26, 0.58, 1.37, 0.52, 1.29, 0.83, 1.18, 0.9); line(g, '#4d4f55', 0.035, 1.26, 0.59, 1.37, 0.53); poly(g, lv > 1 ? '#6d7683' : lv ? '#7a4f2c' : '#6b4a30', 0.68, 0.58, 1.26, 0.58, 1.18, 0.9, 0.76, 0.9); line(g, lv > 2 ? BRASS : '#4d4f55', 0.045, 0.68, 0.59, 1.26, 0.59); line(g, '#3a2a20', 0.02, 0.73, 0.75, 1.21, 0.75); for (const x of [0.84, 1.1]) { dot(g, '#2a282c', x, 0.93, 0.085); dot(g, '#8b8d94', x, 0.93, 0.035); }
      })(g);
    },
    live(g, t, lv = 0) {
      const m = made(lv);
      const q = t * 0.9 % 1, drop = q < 0.7 ? q / 0.7 : 1 - Math.pow((q - 0.7) / 0.3, 2), y = 0.12 - drop * 0.34; // hauled up, then let fall
      g.save(); g.translate(0.1, 0); line(g, '#2f2a2c', 0.03, 0.44, -0.86, 0.44, y - 0.24); box(g, '#6a6d75', 0.36, y - 0.26, 0.16, 0.2); poly(g, lv > 2 ? '#f0cf6a' : '#b9bec8', 0.34, y - 0.06, 0.54, y - 0.06, 0.44, y + 0.46); for (let i = 0; i < 3; i++) line(g, '#5d6169', 0.028, 0.36 + i * 0.025, y + 0.04 + i * 0.12, 0.52 - i * 0.025, y - 0.01 + i * 0.12); g.restore();
      for (const [y, a, b] of [[0.3, 0.13, 0.75], [-0.3, 0.23, 0.65]]) rod(g, m.beam, 0.07, a, y, b, y); line(g, m.mid, 0.045, 0.13, 0.3, 0.65, -0.3); line(g, m.mid, 0.045, 0.75, 0.3, 0.23, -0.3); if (lv) for (const [x, y] of [[0.13, 0.3], [0.75, 0.3], [0.23, -0.3], [0.65, -0.3]]) joint(g, x, y, lv); // it hangs between the near legs and the far ones, behind the braces
      wheel(g, 0.54, -0.96, 0.16 + lv * 0.022, t * 4, 3 + (lv > 1 ? 1 : 0), lv > 2 ? BRASS : '#8f949e', '#3a3b42');
      if (q < 0.35) for (let i = 0; i < 5; i++) { const p = q / 0.35, a = -0.5 - i * 0.52; g.globalAlpha = 1 - p; dot(g, i % 2 ? '#ffd65a' : '#a8998a', 0.54 + Math.cos(a) * p * 0.42, 0.6 + Math.sin(a) * p * 0.4 + p * p * 0.25, 0.035); } g.globalAlpha = 1;
    } },
  [TREE]: { lamp: '255,190,110', sound: 'chop',
    still(g, c, lv = 0) { // an open shed with a log on the bench, sawn boards beside it. Oiled wood, then steel posts and slate, then a lantern roof with gold
      const m = made(lv), P = lv > 1 ? m.near : lv ? '#7a4f2c' : '#6f4e33';
      dot(g, 'rgba(214,170,104,.55)', 0.52, 0.92, 0.56, 0.13);
      poly(g, '#1c130f', 0.92, -0.3, 1.16, -0.43, 1.16, 0.62, 0.92, 0.75); rod(g, m.far, 0.065, 1.16, 0.7, 1.16, -0.42); rod(g, m.far, 0.05, 0.92, 0.2, 1.16, 0.07); box(g, '#2b1d15', 0.06, -0.3, 0.86, 0.8); for (const x of [0.04, 0.92]) { rod(g, P, 0.09 + (lv > 1 ? 0.015 : 0), x, 0.86, x, -0.42); collar(g, x, 0.42, 0.14, lv); collar(g, x, -0.16, 0.14, lv); }
      if (lv) { rod(g, m.mid, 0.05, 0.08, -0.02, 0.28, -0.24); rod(g, m.mid, 0.05, 0.88, -0.02, 0.68, -0.24); } // braces under the eaves
      roof(g, 0.0, -0.3, 0.98, 0.66, ...(lv > 1 ? SLATE : lv ? ['#a0623e', '#7e4a30'] : ['#946f4b', '#6b4c33'])); if (lv > 2) ridge(g, 0.0, -0.3, 0.98, 0.66);
      if (lv > 2) { cube(g, '#7a4f2c', 0.33, -0.94, 0.32, 0.22, 0.14); box(g, '#ffc35a', 0.4, -0.9, 0.18, 0.12); line(g, '#2a1a14', 0.02, 0.49, -0.9, 0.49, -0.78); roof(g, 0.28, -0.92, 0.42, 0.3, ...SLATE); ridge(g, 0.28, -0.92, 0.42, 0.3); flag(g, c, 0.49, -1.2); } else flag(g, c, 0.49, -0.93);
      if (lv > 1) lantern(g, 0.2, -0.14); if (lv > 2) banner(g, 0.98, -0.16, c, 0.4, 0.2);
      box(g, m.beam, -0.08, 0.5, 1.02, 0.1); line(g, lv > 2 ? BRASS : lv > 1 ? '#c5cad2' : '#b98f62', 0.025, -0.08, 0.51, 0.94, 0.51); for (const x of [0.0, 0.84]) rod(g, m.mid, 0.07, x, 0.9, x, 0.6);
      whole(g => { for (let i = 0; i < 4 + lv; i++) { cube(g, ['#d2a468', '#c0905a', '#dcb27a', '#c79a60'][i % 4], 0.74 + (i % 2) * 0.03, 0.88 - i * 0.08, 0.5, 0.075, 0.14); line(g, '#7a5638', 0.014, 0.74 + (i % 2) * 0.03, 0.95 - i * 0.08, 1.24 + (i % 2) * 0.03, 0.95 - i * 0.08); } })(g);
      whole(g => { for (const [x, y] of [[-0.16, 0.9], [0.06, 0.92], [-0.05, 0.75], [0.27, 0.93], [0.16, 0.76], [0.055, 0.59]].slice(0, [3, 3, 5, 6][lv])) { dot(g, '#5a3f2a', x, y, 0.115); dot(g, '#d2a468', x, y, 0.085); g.strokeStyle = '#a5744a'; g.lineWidth = 0.014; g.beginPath(); g.arc(x, y, 0.045, 0, 7); g.stroke(); } })(g);
    },
    live(g, t, lv = 0) {
      const m = made(lv), Z = 1 + lv * 0.07;
      const q = t * 0.28 % 1, x = -0.34 + q * 0.42; // the log creeps into the blade
      g.save(); g.translate(0.56, 0.4); g.rotate(t * 9); g.scale(Z, Z); g.fillStyle = '#c9ced6'; g.beginPath(); for (let i = 0; i < 28; i++) { const r = i % 2 ? 0.27 : 0.325, a = i / 28 * 6.283; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = '#4c4f57'; g.lineWidth = 0.02; g.stroke(); dot(g, lv > 2 ? '#d9ad48' : '#8b9099', 0, 0, 0.17); line(g, '#eef1f5', 0.02, 0.05, 0, 0.24, 0.03); line(g, '#eef1f5', 0.02, -0.05, 0, -0.24, -0.03); dot(g, '#4c4f57', 0, 0, 0.06); g.restore();
      g.globalAlpha = Math.min(1, q * 8, (1 - q) * 8); box(g, '#5a3f2a', x, 0.33, 0.5, 0.18); line(g, '#7d5a3c', 0.03, x + 0.04, 0.37, x + 0.46, 0.37); line(g, '#40291c', 0.016, x + 0.06, 0.45, x + 0.44, 0.45); dot(g, '#d2a468', x, 0.42, 0.05, 0.09); g.globalAlpha = 1;
      box(g, m.beam, -0.08, 0.5, 1.02, 0.1); line(g, lv > 2 ? BRASS : lv > 1 ? '#c5cad2' : '#b98f62', 0.025, -0.08, 0.51, 0.94, 0.51);
      for (let i = 0; i < 6; i++) { const p = (t * 1.6 + i / 6) % 1; g.globalAlpha = 1 - p; dot(g, '#f0cf94', 0.6 + p * (0.28 + i % 3 * 0.1), 0.36 - Math.sin(p * 2.6) * 0.3 + p * 0.35, 0.026); } g.globalAlpha = 1;
    } },
  [ELIXIR]: { lamp: '255,120,230', sound: 'crystal',
    still(g, c, lv = 0) { // a glass tank fed by copper pipes. More pipes, then a second tank, then gold hoops and a crystal on top
      dot(g, 'rgba(255,110,230,.3)', 0.5, 0.86, 0.66, 0.2);
      for (const [x, y, z] of [[-0.12, 0.92, 0.9 + lv * 0.12], [1.1, 0.94, 0.8], ...(lv > 1 ? [[-0.26, 0.98, 0.7]] : []), ...(lv > 2 ? [[1.27, 1.0, 0.75], [-0.02, 1.02, 0.6]] : [])]) spur(g, x, y, z);
      if (lv > 1) { // the second tank, behind
        pipe(g, 0.7, -0.3, 1.06, -0.3, 1.06, 0.0); whole(g => { g.fillStyle = '#6a2a72'; g.beginPath(); g.roundRect(0.86, -0.1, 0.4, 0.72, 0.14); g.fill(); const f = g.createLinearGradient(0, 0.05, 0, 0.6); f.addColorStop(0, '#f58be6'); f.addColorStop(1, '#a82a98'); g.fillStyle = f; g.beginPath(); g.roundRect(0.9, 0.06, 0.32, 0.54, 0.1); g.fill(); line(g, 'rgba(255,255,255,.55)', 0.03, 0.94, 0.1, 0.94, 0.4); for (const y of [0.08, 0.42]) line(g, '#1d1a20', 0.06, 0.86, y, 1.26, y); for (const y of [0.08, 0.42]) line(g, fitting(lv), 0.04, 0.86, y, 1.26, y); poly(g, lv > 2 ? '#b98a34' : '#9a5c34', 0.86, -0.04, 0.92, -0.18, 1.2, -0.18, 1.26, -0.04); dot(g, lv > 2 ? BRASS : '#c88452', 1.06, -0.18, 0.14, 0.035); })(g); cube(g, '#5a5460', 0.86, 0.58, 0.42, 0.34, 0.12);
      }
      cube(g, '#4b4650', 0.06, 0.62, 0.88, 0.3, 0.2); for (let i = 1; i < 4; i++) line(g, 'rgba(14,8,18,.6)', 0.016, 0.06 + i * 0.22, 0.67, 0.06 + i * 0.22, 0.92); cube(g, '#6d6674', 0.02, 0.54, 0.96, 0.13, 0.22); dot(g, 'rgba(14,6,20,.45)', 0.58, 0.52, 0.34, 0.06); for (const x of [0.12, 0.5, 0.86]) dot(g, '#c99a5c', x, 0.605, 0.025);
      pipe(g, 0.14, 0.6, -0.08, 0.6, -0.08, -0.3, 0.2, -0.3); pipe(g, 0.86, 0.72, 1.12, 0.72, 1.12, 0.95); if (lv === 1) pipe(g, 0.8, -0.16, 1.0, -0.16, 1.0, 0.5); for (const [x, y] of [[-0.08, 0.18], ...(lv === 1 ? [[1.0, 0.16]] : [])]) collar(g, x, y, 0.17, lv);
      whole(g => { g.fillStyle = 'rgba(58,26,66,.92)'; g.beginPath(); g.roundRect(0.2, -0.48, 0.6, 1.04, 0.2); g.fill();
      const v = g.createLinearGradient(0.2, 0, 0.8, 0); v.addColorStop(0, 'rgba(255,200,250,.3)'); v.addColorStop(0.3, 'rgba(255,200,250,0)'); v.addColorStop(1, 'rgba(10,2,18,.6)'); g.fillStyle = v; g.fill(); poly(g, lv > 2 ? '#b98a34' : '#9a5c34', 0.2, -0.42, 0.28, -0.62, 0.72, -0.62, 0.8, -0.42); poly(g, 'rgba(20,6,10,.36)', 0.56, -0.62, 0.72, -0.62, 0.8, -0.42, 0.62, -0.42); dot(g, lv > 2 ? BRASS : '#c88452', 0.5, -0.62, 0.22, 0.05); line(g, lv > 2 ? '#fff0b0' : '#e8a878', 0.02, 0.24, -0.44, 0.76, -0.44); })(g); flag(g, c, 0.7, -0.6);
      if (lv > 1) { rod(g, '#4a3526', 0.035, 0.08, 0.5, 0.08, 0.02); lantern(g, 0.08, 0.14); } if (lv > 2) banner(g, 0.4, 0.62, c, 0.32, 0.2);
    },
    live(g, t, lv = 0) {
      const p = Math.sin(t * 3.2), top = 0.42 - (0.25 + 0.6 * (0.5 - 0.5 * Math.cos(t * 0.7))) * 0.8; // fills up, then is drawn off
      box(g, '#6a6d75', 0.36, -0.78 + p * 0.07, 0.2, 0.17); rod(g, '#c5cad2', 0.05, 0.46, -0.62, 0.46, -0.9 + p * 0.07); rod(g, lv > 2 ? BRASS : '#9a5c34', 0.07, 0.32, -0.92 + p * 0.07, 0.6, -0.92 + p * 0.07);
      g.save(); g.beginPath(); g.roundRect(0.25, -0.42, 0.5, 0.94, 0.16); g.clip(); const f = g.createLinearGradient(0, top, 0, 0.55); f.addColorStop(0, '#ff9af0'); f.addColorStop(1, '#c02fae'); g.fillStyle = f; g.beginPath(); g.moveTo(0.2, 0.6); for (let i = 0; i <= 6; i++) g.lineTo(0.2 + i * 0.1, top + Math.sin(t * 4 + i * 1.3) * 0.022); g.lineTo(0.8, 0.6); g.fill();
      for (let i = 0; i < 6; i++) { const q = (t * (0.35 + i % 3 * 0.1) + i * 0.37) % 1, y = 0.52 - q * (0.52 - top); dot(g, 'rgba(255,232,252,.75)', 0.32 + i * 0.075 + Math.sin(t * 3 + i) * 0.02, y, 0.018 + i % 3 * 0.009); } g.restore();
      g.fillStyle = 'rgba(20,4,30,.22)'; g.beginPath(); g.roundRect(0.6, -0.42, 0.15, 0.94, 0.08); g.fill(); line(g, 'rgba(255,255,255,.6)', 0.035, 0.31, -0.26, 0.31, 0.2); line(g, 'rgba(255,255,255,.3)', 0.02, 0.7, -0.1, 0.7, 0.4); for (const y of lv > 1 ? [-0.24, 0.05, 0.34] : [-0.16, 0.26]) { if (lv) line(g, '#1d1a20', 0.075, 0.19, y, 0.81, y); line(g, lv ? fitting(lv) : '#a8683c', 0.045, 0.19, y, 0.81, y); if (lv) for (const x of [0.24, 0.76]) dot(g, '#2a2630', x, y, 0.014); }
    } },
};
export const rig = kind => RIGS[kind] || RIGS[GOLD];
const paint = (r, c, lv) => g => { footing(g, 'auto', lv); RIGS[r].still(g, c, lv); };
export const rigSprite = (kind, team, lv = 0) => { const r = RIGS[kind] ? kind : GOLD; return sprite('rig' + r + '.' + team + '+' + lv, 1.95, 3.3, 0.45, 2.0, paint(r, TEAM[team] || '#a93434', lv), 0.8); };
export const rigKit = (kind, team, lv = 0) => { const r = RIGS[kind] ? kind : GOLD, at = [1.95, 3.3, 0.45, 2.0], draw = paint(r, TEAM[team] || '#a93434', lv); return { walls: sprite('wrig' + r + '.' + team + '+' + lv, ...at, g => bare(() => draw(g)), 0.8), bits: parts(...at, draw, () => {}) }; };

const icons = new Map();
export function rigIcon(kind, lv) { // small picture for the upgrade panel
  const r = RIGS[kind] ? kind : GOLD, key = r + '+' + lv; if (icons.has(key)) return icons.get(key); const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'), C = TEAM[0]; g.scale(2, 2); g.translate(33, 60); g.scale(31, 31); g.lineCap = 'round'; paint(r, C, lv)(g); RIGS[r].live(g, 0.55, lv); const u = c.toDataURL(); icons.set(key, u); return u;
}
