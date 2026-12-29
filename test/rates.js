// node test/rates.js <level, or a number of monsters where 1 is the old Medium> <first seed> <how many>: how often the test player survives seven nights of free play (the first Lich King), starting without Prepare upgrades
import { Sim, NIGHTS } from '../www/js/sim.js';
import { bot } from './bot.js';
const [level, from, n] = process.argv.slice(2), out = [];
for (let k = 0; k < +n; k++) { const s = new Sim(+from + k, 1, +level ? 'normal' : level, null, true); if (+level) s.hard = +level; for (let i = 0; !s.over && !(s.night >= NIGHTS && s.phase === 'day'); i++) { if (i % 20 === 0) bot(s, 0); s.step(); if (i % 2) s.snapshot(); } out.push(s.over ? s.over.nights : NIGHTS); }
console.log(level, out.join(' '));
