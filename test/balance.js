// node test/balance.js <seed> <players>: one bot match, one line of results
import { TECH_KEYS } from '../www/js/sim.js';
import { play } from './bot.js';
const [seed, n] = process.argv.slice(2).map(Number), s = play(seed, n || 1, true), c = {};
for (const e of s.ents.values()) if (e.o >= 0) c[e.k] = (c[e.k] || 0) + 1;
console.log(seed, n || 1, JSON.stringify(s.over), 'upgrades', TECH_KEYS.reduce((n, k) => n + s.players[0][k], 0), JSON.stringify(c));
