// node test/road.js <mission 1-10> <seed>: the test player on a campaign mission, buying buildings in price order as silver allows
import { MISSIONS, SHOP } from '../www/js/missions.js';
import { play } from './bot.js';
const [n, seed] = process.argv.slice(2).map(Number); let silver = 0; const own = [];
for (const m of MISSIONS.slice(0, n - 1)) { silver += m.silver; const k = Object.keys(SHOP).find(k => !own.includes(k)); if (k && silver >= SHOP[k]) { silver -= SHOP[k]; own.push(k); } }
const m = MISSIONS[n - 1], s = play(seed || 4000 + (n - 1) * 97, 1, true, { ...m, locked: Object.keys(SHOP).filter(k => !own.includes(k)) });
console.log(String(n).padStart(2), JSON.stringify(s.over), 'keep', Math.round(s.keep.hp / s.keep.max * 100) + '%', own.join());
