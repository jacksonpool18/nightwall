// node test/endless.js <seed> <level> <upgrades, 0 to 3>: how long the test player lasts in endless free play
import { play } from './bot.js';
import { BOONS } from '../www/js/sim.js';
const [seed, level, n] = process.argv.slice(2), boons = Object.fromEntries(Object.keys(BOONS).map(k => [k, +n || 0])), t = Date.now(), s = play(+seed, 1, true, null, true, level || 'normal', 60, boons);
console.log(seed, level || 'normal', s.over ? `held ${s.over.nights} nights` : `still standing on night ${s.night}`, `${Math.round(s.time / 60)} min`, `gold ${Math.round(s.players[0].gold)}`, `sim ${Math.round((Date.now() - t) / 1000)}s`);
