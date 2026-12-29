// How many squads does each monster (or pack) take to beat? node test/duel.js
import { Sim } from '../www/js/sim.js';
const fight = (foe, k, n, seed) => { const s = new Sim(seed, 1); s.left = 9999; s.phase = 'night'; const us = Array.from({ length: n }, (_, i) => s.addUnit(k, 0, 27 + i, 14)), b = s.addUnit(foe, -1, 28, 10); for (let i = 0; i < 900 && s.ents.has(b.id); i++) s.step(); return !s.ents.has(b.id) && us.some(u => s.ents.has(u.id)); };
for (const foe of ['ghoul', 'bones', 'acolyte', 'rider', 'hound', 'brute', 'behemoth']) console.log(foe.padEnd(9), ['recruit', 'footman', 'archer', 'knight'].map(k => { for (let n = 1; n < 9; n++) { let w = 0; for (let s = 1; s < 6; s++) w += fight(foe, k, n, s); if (w >= 3) return `${k} ${n}`; } return `${k} 9+`; }).join('  '));
