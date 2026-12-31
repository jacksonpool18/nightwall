// Nightwall rules engine. No DOM and no network: it runs in the browser for solo
// games and on the server for online games. Positions are in tiles.
import { FOLK, foundFolk, stepFolk, folkSnap, scatter, soil } from './folk.js';

export const N = 56;            // map is N x N tiles
export const DT = 1 / 20;       // seconds per simulation step
export const DAY = 85, NIGHT = 50, NIGHTS = 7;
export const GROUND = 0, TREE = 1, GOLD = 2, ROCK = 3, ROAD = 4, ELIXIR = 5;
export const LEVELS = { beginner: 0.35, easy: 0.8, normal: 0.98, hard: 1.17, brutal: 1.29, doom: 1.52 }; // set from test/rates.js so each wins about as often as ODDS says
const CHIEF = 900; // health of a mission's lesser boss
const CARRY = 8, GATHER_TIME = 3.6, QUEUE_MAX = 5;

// cost is [gold, wood]; time in seconds
// cost is [gold, wood, elixir]
// shot: what flies (0 arrow, 1 dark bolt, 2 grave bolt, 3 frost bolt, 4 boulder, 5 heavy bolt)
// How many figures stand together as one unit. They share its health: as it drops, they fall one by one.
export const SQUAD = { recruit: 8, footman: 5, archer: 5, knight: 3, mage: 3, warlock: 3, nurse: 2, pike: 5, ghoul: 4, bones: 4, rider: 2, acolyte: 2, hound: 2, spear: 4 };
export const UNITS = {
  worker:   { name: 'Collector', hp: 45, speed: 2.6, dmg: 3, range: 0.9, cd: 1.2, cost: [25, 0], supply: 1, time: 4.5 },
  recruit:  { name: 'Recruit', hp: 38, speed: 2.5, dmg: 3, range: 0.95, cd: 1.1, cost: [15, 0], supply: 1, time: 1.5, parry: 0.1, info: 'Very cheap and very weak. Buys time for the others' },
  footman:  { name: 'Knight', hp: 110, speed: 2.3, dmg: 10, range: 0.95, cd: 1, armor: 2, cost: [40, 0], supply: 1, time: 4, parry: 0.25, info: 'Holds the line' },
  archer:   { name: 'Archer', hp: 50, speed: 2.4, dmg: 8, range: 5.5, cd: 1.2, cost: [30, 15], supply: 1, time: 4, info: 'Shoots from behind the line' },
  knight:   { name: 'Cavalry', many: 'Cavalry', hp: 190, speed: 3.7, dmg: 18, range: 1.05, cd: 1.1, armor: 3, cost: [80, 10], supply: 2, time: 6.5, parry: 0.25, info: 'Fast, tough rider' },
  mage:     { name: 'Mage', hp: 50, speed: 2.2, dmg: 13, range: 5.5, cd: 1.5, slow: 2.5, shot: 3, cost: [40, 0, 25], supply: 1, time: 5.5, info: 'Frost bolts slow monsters' },
  warlock:  { name: 'Warlock', hp: 60, speed: 2.1, dmg: 18, range: 5, cd: 2.2, splash: 1.5, shot: 1, cost: [55, 0, 45], supply: 2, time: 6.5, info: 'Blasts groups' },
  nurse:    { name: 'Nurse', hp: 55, speed: 2.6, dmg: 0, range: 2.4, cd: 1, heal: 10, cost: [40, 10], supply: 1, time: 4.5, info: 'Heals hurt units on her own' },
  catapult: { name: 'Catapult', hp: 130, speed: 1.35, dmg: 42, range: 8.5, cd: 4, splash: 1.9, shot: 4, fly: 5.2, miss: [0.08, 0.4], cost: [80, 80], supply: 3, time: 9, info: 'Long range, wide blast' },
  ballista: { name: 'Ballista', hp: 110, speed: 1.6, dmg: 34, range: 8, cd: 2.4, giant: 2.2, shot: 5, fly: 24, miss: [0.12, 0.04], cost: [60, 60], supply: 2, time: 7, info: 'Deadly against the largest monsters' },
  pike:     { name: 'Pikeman', many: 'Pikemen', short: 'Pikes', hp: 120, speed: 1.9, dmg: 9, range: 1.5, cd: 1.2, armor: 1, cost: [45, 15], supply: 1, time: 4.5, brace: ['hound', 'rider'], info: 'Double damage to hounds and riders, and stops them. Weak to arrows' },
  engineer: { name: 'Engineer', hp: 80, speed: 2.4, dmg: 0, range: 1.3, cd: 1, armor: 1, fix: 22, cost: [50, 30], supply: 1, time: 6, info: 'Repairs buildings, siege machines and golems, and lays strong traps for free' },
  golem:    { name: 'Stone golem', short: 'Golem', hp: 640, speed: 1.15, dmg: 26, range: 1.2, cd: 1.9, armor: 3, bait: 3, cost: [60, 0, 80], supply: 4, time: 11, info: 'Huge and slow. Monsters go for it first' },
  ghoul:    { name: 'Ghoul', hp: 38, speed: 3.15, dmg: 5, range: 0.9, cd: 0.9, foe: 1 },
  bones:    { name: 'Bone archer', hp: 32, speed: 1.7, dmg: 6, range: 4.5, cd: 1.6, foe: 1 },
  spear:    { name: 'Bone guard', hp: 48, speed: 1.9, dmg: 9, range: 1.35, cd: 1.3, armor: 1, parry: 0.08, foe: 1 }, // they only come with the Lich King
  rider:    { name: 'Grave rider', hp: 85, speed: 3.1, dmg: 10, range: 1, cd: 1, armor: 1, parry: 0.08, foe: 1 },
  acolyte:  { name: 'Acolyte', hp: 45, speed: 1.6, dmg: 11, range: 5, cd: 2.3, splash: 1.2, shot: 2, foe: 1 },
  brute:    { name: 'Crypt brute', hp: 280, speed: 1.15, dmg: 26, range: 1.1, cd: 1.8, armor: 3, parry: 0.08, foe: 1, siege: 2 },
  hound:    { name: 'Grave hound', hp: 150, speed: 2, dmg: 12, range: 1, cd: 1.6, foe: 1 },
  behemoth: { name: 'Bone behemoth', hp: 440, speed: 1.3, dmg: 19, range: 1.25, cd: 2.2, armor: 1, foe: 1 },
  lich:     { name: 'The Lich King', hp: 1630, speed: 0.72, dmg: 32, range: 5, cd: 2.2, armor: 3, splash: 1.6, shot: 2, foe: 1, boss: 1 },
};
for (const k in SQUAD) if (!UNITS[k].foe) UNITS[k].info = `Squad of ${SQUAD[k]}. ${UNITS[k].info}`;
export const BUILDINGS = {
  keep:     { name: 'Keep', size: 4, hp: 2000, cost: [0, 0], time: 1, trains: ['worker', 'recruit'], supply: 14, drop: 1, light: 9, info: 'The heart of your base: if it falls, you lose. Guards on its roof shoot monsters that come close.' },
  hovel:    { name: 'Hovel', size: 2, hp: 280, cost: [0, 45], time: 9, supply: 10, light: 4, info: 'A small home for your people. Makes room for 10 more units.' },
  store:    { name: 'Storehouse', short: 'Store', size: 2, hp: 320, cost: [0, 50], time: 9, drop: 1, light: 4, info: 'A drop-off point for materials. Build it near a resource to save walking.' },
  auto:     { name: 'Auto collector', short: 'Auto', size: 1, hp: 250, cost: [30, 40], time: 8, light: 3, auto: 1, info: 'Becomes a gold drill, sawmill or elixir pump, depending on where you place it. Gathers 250, then wears out. Upgrades make it last longer.' },
  barracks: { name: 'Barracks', size: 3, hp: 650, cost: [40, 90], time: 16, trains: ['footman', 'archer', 'knight', 'pike'], light: 5, info: 'Trains knights, archers, cavalry and pikemen.' },
  workshop: { name: 'Siege workshop', short: 'Siege', size: 3, hp: 600, cost: [50, 90], time: 16, trains: ['catapult', 'ballista', 'engineer'], light: 5, info: 'Builds catapults and ballistas and trains engineers. Unlocks archer and mage towers.' },
  tent:     { name: 'Medical tent', short: 'Medic', size: 2, hp: 320, cost: [50, 50], time: 12, trains: ['nurse'], light: 5, info: 'Trains nurses and unlocks medipacks. Heals units standing nearby.' },
  sanctum:  { name: 'Sanctum', size: 3, hp: 500, cost: [100, 90], time: 18, trains: ['mage', 'warlock', 'golem'], needs: 'barracks', light: 5, info: 'Trains mages and warlocks and wakes stone golems. All cost elixir.' },
  altar:    { name: 'Spell altar', short: 'Altar', size: 2, hp: 360, cost: [90, 70], time: 16, light: 6, info: 'Gathers mana over time. Unlocks five spells.' },
  academy:  { name: 'Academy', size: 2, hp: 420, cost: [40, 40], time: 10, research: ['blade', 'plate', 'shot', 'frame', 'power', 'haste'], queue: 18, light: 5, info: 'Quick, cheap upgrades. Soldiers use gold, siege uses wood, mages use elixir.' },
  wall:     { name: 'Wall', size: 1, hp: 450, cost: [0, 7], time: 3, light: 0, def: 1, info: 'Blocks monsters. Drag to draw a line.' },
  gate:     { name: 'Gate', size: 1, hp: 450, cost: [5, 12], time: 5, light: 3, def: 1, info: 'Lets your side through and keeps monsters out.' },
  hut:      { name: 'Builder hut', short: 'Builders', size: 2, hp: 320, cost: [20, 50], time: 10, light: 5, tab: 'def', mend: 8, info: 'Slowly repairs every damaged building its circle touches.' },
  scarecrow: { name: 'Lure lantern', short: 'Lure', size: 1, hp: 400, cost: [10, 25], time: 3, self: 1, light: 4, def: 1, lure: 1, info: 'A trapped soul that the dead come for, unless they are already fighting your troops. Rises by itself in 3 seconds.' },
  tower:    { name: 'Archer tower', short: 'Archers', size: 1, hp: 420, cost: [25, 50], time: 12, dmg: 13, range: 7, cd: 1, needs: 'workshop', light: 7, def: 1, info: 'Shoots quick arrows at monsters from long range.' },
  spire:    { name: 'Mage tower', short: 'Mages', size: 1, hp: 380, cost: [60, 50], time: 14, dmg: 17, range: 6, cd: 1.9, splash: 1.4, slow: 1.5, shot: 3, needs: 'workshop', light: 7, def: 1, info: 'Fires frost blasts that hurt and slow groups.' },
};
// Dropped on the map. mana spells need an altar; the medipack costs gold and needs a medical tent.
export const SPELLS = {
  medipack: { name: 'Medipack', gold: 25, r: 3, dur: 9, needs: 'tent', side: 'ally', brief: 'Heals troops', info: 'Heals everyone standing in it' },
  fire:     { name: 'Fire bomb', mana: 45, r: 2.8, fall: 0.8, dur: 6, needs: 'altar', side: 'foe', brief: 'Explodes and burns', info: 'Blasts monsters, then burns for 6 seconds. Singes your troops too' },
  frost:    { name: 'Blizzard', mana: 35, r: 3.4, dur: 6, needs: 'altar', side: 'foe', brief: 'Freezes monsters', info: 'Freezes monsters, who thaw slowly. Slows your troops a little' },
  rage:     { name: 'War cry', mana: 30, r: 3.6, dur: 10, needs: 'altar', side: 'ally', brief: 'Troops hit harder', info: 'Your units hit harder and move faster' },
  ward:     { name: 'Stone skin', mana: 30, r: 3.6, dur: 10, needs: 'altar', side: 'ally', brief: 'Troops take half damage', info: 'Your units take half damage' },
  glow:     { name: 'Glow potion', mana: 10, r: 4, dur: 1e6, max: 12, needs: 'altar', side: 'ally', brief: 'Lights up the dark', info: 'Lights this spot for the rest of the match' },
};
// Traps lie flat on the ground, so nothing walks around them. Anyone can lay the ones with a cost, but an engineer lays every kind
// for nothing, and his are better: `hand` is how much of the harm, and how many uses, one laid by hand has.
export const TRAPS = {
  spikes: { name: 'Spike trap', short: 'Spikes', cost: [0, 25], uses: 5, r: 0.95, dmg: 26, info: 'Stabs monsters that step on it.' },
  snare:  { name: 'Snare', short: 'Snare', cost: [10, 15], uses: 4, r: 1.1, dmg: 5, hold: 3, info: 'Holds monsters in place for a moment.' },
  pot:    { name: 'Fire pot', short: 'Fire pot', uses: 2, r: 1.7, dmg: 34, burn: 1, info: 'Bursts and sets monsters on fire. Only engineers can make it.' },
};
export const TRAP_KEYS = Object.keys(TRAPS), HAND = 0.6, TRAP_MAX = 16, LAID_MAX = 6; // most laid by hand per player, and by each engineer
// Beginner is for people new to games: far fewer monsters, who also hit softer, longer days and fuller stores.
export const GENTLE = { foes: 0.5, hits: 0.6, day: 1.4, stores: 150 };
// Free play: after every third night the player picks one of three of these, for the rest of the run. `each` is what one gives.
export const GIFT_EVERY = 3;
export const GIFTS = {
  bows:   { name: 'Quick fletching', icon: 'archer', max: 3, each: 'Archers, archer towers and the roof guards shoot 25% faster' },
  steel:  { name: 'Sharper steel', icon: 'footman', max: 3, each: 'Soldiers and siege machines deal 20% more damage' },
  spark:  { name: 'Wild magic', icon: 'mage', max: 3, each: 'Mages, warlocks and mage towers deal 25% more damage' },
  hide:   { name: 'Tough hides', icon: 'ward', max: 3, each: 'All your troops take 15% less damage' },
  boots:  { name: 'Light boots', icon: 'knight', max: 3, each: 'All your troops move 12% faster' },
  drill:  { name: 'Drill sergeant', icon: 'barracks', max: 3, each: 'Everyone trains 30% faster' },
  picks:  { name: 'Better picks', icon: 'worker', max: 3, each: 'Collectors and auto collectors gather 25% faster' },
  mason:  { name: 'Cheap stone', icon: 'wall', max: 1, each: 'Walls, gates and towers cost half' },
  well:   { name: 'Deep well', icon: 'altar', max: 3, each: 'Mana refills 50% faster. Needs a spell altar' },
  wagon:  { name: 'Supply wagon', icon: 'store', max: 99, each: '300 gold, 300 wood and 100 elixir, right now' },
};
const HALVED = new Set(['wall', 'gate', 'tower', 'spire']);
export const priceOf = (k, half) => half && HALVED.has(k) ? BUILDINGS[k].cost.map(v => Math.ceil(v / 2)) : BUILDINGS[k].cost;
// Campaign: one late night of a mission is out of the ordinary. It is chosen as the mission starts.
export const OMENS = { fog: 'A fog night. You cannot see far.', blood: 'A blood moon. Many more monsters come.', hound: 'A night of hounds. Nothing else comes.', rider: 'A night of riders. Nothing else comes.' }, OMEN_KEYS = Object.keys(OMENS);
// Bought with silver before a free play run, and only good for that run. `icon` borrows a picture, `each` is what one level gives.
export const BOONS = {
  guards:  { name: 'Keener roof guards', icon: 'tower', cost: 30, max: 3, each: '+25% damage from the keep\'s roof' },
  walls:   { name: 'Stronger walls', icon: 'wall', cost: 25, max: 3, each: '+30% health for walls, gates and towers' },
  keep:    { name: 'Thicker keep', icon: 'keep', cost: 25, max: 3, each: '+20% keep health' },
  workers: { name: 'More collectors', icon: 'worker', cost: 30, max: 3, each: '+2 collectors at the start' },
  troops:  { name: 'Standing guard', icon: 'footman', cost: 40, max: 3, each: 'Start with a squad of knights and one of archers' },
  stores:  { name: 'Full stores', icon: 'store', cost: 25, max: 3, each: '+80 gold, +80 wood and +30 elixir' },
  potions: { name: 'Potion belt', icon: 'glow', cost: 20, max: 3, each: '2 free medipacks and 2 free glow potions' },
  bombs:   { name: 'Bomb crate', icon: 'fire', cost: 30, max: 3, each: '2 free fire bombs and 1 free blizzard' },
};
const STOCK = { potions: { medipack: 2, glow: 2 }, bombs: { fire: 2, frost: 1 } }, SPAN = 5;
// Who stands on the keep's roof, level by level. Each post picks its own target and shoots by itself.
// Who stands on top of a tower, level by level. Each level changes only what it names.
export const BURN = { secs: 4, dps: 4 }; // what a fire arrow does to whoever it sticks in, after the hit itself
export const CREWS = {
  tower: [{ men: 1, note: '1 archer' },
    { name: 'Second archer', short: '2 archers', men: 2, note: '2 archers', cd: 0.55, cost: [30, 30], info: 'Another archer climbs up, so the tower shoots almost twice as often.' },
    { name: 'Fire arrows', short: 'Fire', men: 2, note: 'fire arrows', cd: 0.55, dmg: 15, range: 8, splash: 1.1, burn: 1, cost: [50, 70], info: 'Arrows set monsters on fire for 4 seconds and hurt others close by. They reach further too.' }],
  spire: [{ men: 1, note: '1 mage' },
    { name: 'Second mage', short: '2 mages', men: 2, note: '2 mages', cd: 1.05, cost: [40, 20, 20], info: 'Another mage climbs up, so the tower casts almost twice as often.' },
    { name: 'Deep frost', short: 'Frost', men: 2, note: 'deep frost', cd: 1.05, dmg: 23, range: 7, splash: 1.9, slow: 3, cost: [60, 30, 40], info: 'Bigger, harder blasts that slow monsters for twice as long. They reach further too.' }],
};
export const crewed = (k, level = 0) => CREWS[k] ? { ...BUILDINGS[k], ...CREWS[k].slice(0, level + 1).reduce((a, { cd, dmg, range, splash, slow, burn }) => { for (const [n, v] of Object.entries({ cd, dmg, range, splash, slow, burn })) if (v) a[n] = v; return a; }, {}) } : BUILDINGS[k];
export const nextCrew = (k, level = 0) => (k === 'keep' ? GUARDS : CREWS[k] || [])[level + 1];
// What silver buys before a match: every building of that kind goes up at this level. Only sharper picks are for the whole team and can also be bought in a match.
export const WORK_MAX = 3, WORK_TIME = 10;
const steps = (g, w, e = 0) => [1, 1.5, 2].map(m => [g, w, e].map(v => Math.round(v * m / 5) * 5));
export const WORKS = {
  keep:   { silver: 30, name: 'Stronger keep', short: 'Keep', icon: 'keep', costs: steps(50, 50), gain: 0.25, stat: 'keep health', info: 'Thicker stone for your keep.' },
  walls:  { silver: 30, name: 'Stronger walls', short: 'Walls', icon: 'wall', costs: steps(30, 50), gain: 0.35, stat: 'wall and gate health', info: 'Iron bands, then spikes, steel plates and gold trim, on every wall and gate.' },
  towers: { silver: 35, name: 'Stronger towers', short: 'Towers', icon: 'tower', costs: steps(50, 40), gain: 0.2, stat: 'tower damage and health', info: 'For every archer and mage tower.' },
  picks:  { silver: 30, name: 'Sharper picks', short: 'Picks', icon: 'worker', costs: steps(35, 35), gain: 0.2, stat: 'gathering speed', info: 'Better tools for every collector.' },
  hut:    { silver: 15, name: 'Master builders', short: 'Builders', icon: 'hut', costs: steps(25, 40), gain: 0.5, stat: 'repair speed', info: 'Builder huts mend faster. Needs a builder hut.' },
  drill:  { silver: 25, name: 'Drill yard', short: 'Training', icon: 'barracks', costs: steps(40, 30), gain: 0.2, stat: 'training speed', info: 'Everyone trains faster.' },
  beds:   { silver: 25, name: 'Bunk beds', short: 'Beds', icon: 'hovel', costs: steps(25, 45), add: 2, stat: 'room in every hovel', info: 'More troops fit in each hovel.' },
}, WORK_KEYS = Object.keys(WORKS);
// Bought with silver before a game: every building of that kind goes up at this level from the start. `lasting` is the campaign's price.
export const wallRun = level => 5 + 2 * level; // the gate and its walls together
export const headStart = (k, level, lasting) => Math.round(WORKS[k].silver * (1 + level / 2) * (lasting ? 4 / 3 : 1) / 5) * 5;
// Every building has a level of its own, 0 to 3, bought by tapping it. `from` is the silver upgrade that sets the level it goes up at.
// Per level: `hp` and `dmg` are shares of the plain building, `pace` is how much faster it works, `room` more beds, `life` more to gather.
export const UPTIME = 6; // seconds an upgrade takes; the building keeps working
export const GROW = {
  keep:      { from: 'keep', costs: steps(50, 50), hp: 0.25, says: 'Thicker stone' },
  wall:      { from: 'walls', costs: [[0, 2], [1, 3], [2, 4]], hp: 0.35, says: 'Iron bands, then spikes, then steel plates' },
  gate:      { from: 'walls', costs: [[2, 4], [4, 6], [6, 8]], hp: 0.35, says: 'Iron bands, then spikes, then steel plates' },
  tower:     { from: 'towers', costs: [[15, 20], [20, 30], [30, 40]], hp: 0.2, dmg: 0.2, says: 'A taller, stronger tower' },
  spire:     { from: 'towers', costs: [[20, 15], [30, 20], [40, 30]], hp: 0.2, dmg: 0.2, says: 'A taller, stronger tower' },
  hovel:     { from: 'beds', costs: [[0, 12], [5, 15], [10, 20]], room: 2, says: 'Another floor of beds' },
  barracks:  { from: 'drill', costs: steps(30, 25), pace: 0.2, what: 'training speed', says: 'A bigger yard to train in' },
  workshop:  { costs: steps(25, 35), pace: 0.2, what: 'building speed', says: 'Better tools for the siege crews' },
  sanctum:   { costs: steps(30, 20, 10), pace: 0.2, what: 'training speed', says: 'Stronger wards to study under' },
  tent:      { costs: steps(25, 25), pace: 0.25, what: 'healing and training speed', says: 'Cleaner beds and more bandages' },
  altar:     { costs: steps(30, 20, 10), pace: 0.2, what: 'mana', says: 'The stone draws in more magic' },
  academy:   { costs: steps(25, 25), pace: 0.25, what: 'research speed', says: 'More books and more scholars' },
  store:     { costs: steps(15, 20), pace: 0.1, what: 'from every load dropped here', says: 'Less goes to waste' },
  hut:       { from: 'hut', costs: steps(20, 30), pace: 0.5, what: 'repair speed', says: 'Faster builders' },
  scarecrow: { costs: [[5, 12], [5, 18], [10, 25]], hp: 0.4, says: 'A brighter flame in a stronger frame' },
  auto:      { from: 'picks', costs: [[15, 20], [25, 30], [35, 40]], life: 150, pace: 0.1, what: 'speed', says: 'Oiled gears, then a steel frame, then gold fittings' },
};
// What a level gives, in words, and the most health a building has at it, against a plain one.
export const growth = (k, lv) => { const d = GROW[k], pc = v => `+${Math.round(v * lv * 100)}%`; return [d.life && `+${d.life * lv} to gather`, d.hp && pc(d.hp) + (d.dmg ? ' health and damage' : ' health'), d.room && `room for ${d.room * lv} more`, d.pace && `${pc(d.pace)} ${d.what}`].filter(Boolean).join(', '); };
const tough = (k, lv) => 1 + (GROW[k].hp || 0) * lv, brisk = b => 1 + (GROW[b.k].pace || 0) * (b.lv || 0);
export const ROOF = [[1.5, 0.02], [2.5, 0.02], [0.68, 0.94], [3.32, 0.94]], FIT = 8; // posts, in tiles from the keep's corner; seconds to fit an upgrade
export const GUARDS = [
  { name: 'Roof archers', posts: [0, 1, 2, 3], dmg: 6, range: 7.5, cd: 1.4, shot: 0, fly: 15, miss: [0.05, 0.12] },
  { name: 'Roof ballistas', short: 'Ballistas', posts: [0, 2, 3], dmg: 24, range: 8.5, cd: 2.4, giant: 2, shot: 5, fly: 24, miss: [0.12, 0.05], cost: [60, 80], info: 'Three ballistas replace the archers. They hit much harder, reach further and do double damage to large monsters.' },
  { name: 'Fire ballistas', short: 'Fire bolts', posts: [0, 2, 3], dmg: 28, range: 8.5, cd: 2.4, giant: 2, shot: 5, fly: 24, splash: 1.3, miss: [0.12, 0.05], cost: [90, 110], info: 'The bolts burst into flame where they land and hurt every monster close by.' },
];
export const THAW = 4; // seconds a monster takes to thaw after a blizzard
const DOOR = 1; // seconds the door stands open before anyone comes out
const RUNUP = 1, BREATH = 0.5;
const SINGE = 0.2; // how much of a fire bomb your own troops feel
export const SPELL_KEYS = Object.keys(SPELLS);
// Three levels each. A line is paid for in one material only: soldiers gold, siege wood, magic elixir.
// All 18 steps take about four minutes in one academy, so a full set fits well inside a match.
const STEP = { gold: [[40, 0], [55, 0], [70, 0]], wood: [[0, 40], [0, 55], [0, 70]], elixir: [[0, 0, 20], [0, 0, 30], [0, 0, 40]] };
export const TECH = {
  blade: { name: 'Keener blades', short: 'Blades', costs: STEP.gold, stat: 'Damage', units: ['recruit', 'footman', 'archer', 'knight', 'pike'], info: 'Soldiers deal 15% more damage per level.' },
  plate: { name: 'Thicker plate', short: 'Plate', costs: STEP.gold, stat: 'Armor', units: ['recruit', 'footman', 'archer', 'knight', 'pike'], info: 'Soldiers gain 1 armor per level. Each point blocks 1 damage from every hit.' },
  shot:  { name: 'Heavier shot', short: 'Shot', costs: STEP.wood, stat: 'Damage', units: ['catapult', 'ballista', 'tower'], info: 'Siege machines and archer towers deal 15% more damage per level.' },
  frame: { name: 'Stronger frames', short: 'Frames', costs: STEP.wood, stat: 'Damage taken', units: ['catapult', 'ballista'], info: 'Siege machines take 15% less damage per level.' },
  power: { name: 'Deeper magic', short: 'Magic', costs: STEP.elixir, stat: 'Damage', units: ['mage', 'warlock', 'golem', 'spire'], info: 'Mages, warlocks, golems and mage towers deal 15% more damage per level.' },
  haste: { name: 'Swift casting', short: 'Casting', costs: STEP.elixir, stat: 'Seconds per attack', units: ['mage', 'warlock', 'golem', 'spire'], info: 'Mages, warlocks, golems and mage towers wait 10% less between attacks per level.' },
};
export const TECH_KEYS = Object.keys(TECH), TECH_MAX = 3;
const TECH_TIME = 13;
const HIT = 0.15, ARMOR = 1, TOUGH = 0.15, FAST = 0.1; // gain per level
// The stat a unit or tower has at a given upgrade level. The engine and the Academy panel both use these gains.
export function techStat(k, unit, level) {
  const d = UNITS[unit] || BUILDINGS[unit], n = v => String(Math.round(v * 100) / 100);
  if (k === 'plate') return n((d.armor || 0) + ARMOR * level);
  if (k === 'frame') return n(100 * (1 - TOUGH * level)) + '%';
  if (k === 'haste') return n(d.cd * (1 - FAST * level));
  return n(d.dmg * (1 + HIT * level));
}
const LINE = { recruit: 'arms', footman: 'arms', archer: 'arms', knight: 'arms', pike: 'arms', golem: 'magic', catapult: 'siege', ballista: 'siege', tower: 'siege', mage: 'magic', warlock: 'magic', spire: 'magic' };
const MACHINES = new Set(['catapult', 'ballista', 'golem']); // what an engineer can mend
const HARDER = { arms: 'blade', siege: 'shot', magic: 'power' };
export const KINDS = [...Object.keys(UNITS), ...Object.keys(BUILDINGS)];
const FOE = -1;
const SUPPLY_CAP = [100, 75, 60, 50];
// Attacks come from a general direction: a wide stretch of the map's edge, centred on one of these.
export const SIDES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const sideAngle = d => (d - 2) * Math.PI / 4;
export const FRONT = 0.55; // how far a front reaches to each side, in radians
const MEND = 0.008;        // share of its health a building near a builder hut regains each second
export const LURE = 11;    // how far away a lure lantern ("scarecrow" in the code) is noticed, in tiles: a fifth of the map
// The point on a square, `r` out from the middle of the map, in the direction of angle `a`.
export const edgePoint = (a, r) => { const x = Math.cos(a), y = Math.sin(a), k = r / Math.max(Math.abs(x), Math.abs(y)); return [N / 2 + x * k, N / 2 + y * k]; };

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.at = v => v === undefined ? a : (a = v); return next; // where it has got to, for a saved match
}

export function makeMap(seed) {
  const r = rng(seed), t = new Uint8Array(N * N), amt = new Uint16Array(N * N), c = N / 2;
  const put = (x, y, k, a) => {
    if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) return;
    t[y * N + x] = k; amt[y * N + x] = a;
  };
  const blob = (cx, cy, rad, k, a, clear) => {
    for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
      if (Math.hypot(x - c, y - c) < clear) continue;
      if (Math.hypot(x - cx, y - cy) < rad * (0.6 + r() * 0.5)) put(x, y, k, a);
    }
  };
  for (let i = 0; i < 46; i++) blob(r() * N, r() * N, 2 + r() * 2.6, TREE, 90, 12);
  for (let i = 0; i < 12; i++) blob(r() * N, r() * N, 1 + r() * 1.6, ROCK, 0, 13);
  // Starting woods and gold sit on the diagonals, so the roads stay open.
  const turn = r() < 0.5 ? 0 : 1;
  for (let q = 0; q < 4; q++) {
    const a = Math.PI / 4 + q * Math.PI / 2 + (r() - 0.5) * 0.35;
    if (q % 2 === turn) {
      const gx = Math.round(c + Math.cos(a) * 8), gy = Math.round(c + Math.sin(a) * 8);
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(gx + dx, gy + dy, GOLD, 700);
    } else blob(c + Math.cos(a) * 9, c + Math.sin(a) * 9, 2.8, TREE, 90, 6);
    const b = a + 0.25, fx = Math.round(c + Math.cos(b) * 19), fy = Math.round(c + Math.sin(b) * 19);
    for (let y = -2; y <= 3; y++) for (let x = -2; x <= 3; x++) put(fx + x, fy + y, GROUND, 0);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(fx + dx, fy + dy, GOLD, 1000);
    // a trail from the far vein back to the clearing
    for (let s = 9; s < 19; s += 0.4) {
      const x = Math.round(c + Math.cos(b) * s), y = Math.round(c + Math.sin(b) * s);
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) if (t[(y + dy) * N + x + dx] !== GOLD) put(x + dx, y + dy, GROUND, 0);
    }
  }
  for (let q = 0; q < 4; q++) {
    let wob = 0;
    for (let s = 2; s < c; s++) {
      if (s > 4) wob = Math.max(-3, Math.min(3, wob + (r() - 0.5) * 1.6));
      for (let w = -1; w <= 1; w++) {
        const lat = Math.round(c + wob * Math.min(1, s / 12) + w);
        const [x, y] = q === 0 ? [lat, c - s] : q === 1 ? [c + s, lat] : q === 2 ? [lat, c + s] : [c - s, lat];
        if (x >= 0 && y >= 0 && x < N && y < N && t[y * N + x] !== GOLD) { t[y * N + x] = ROAD; amt[y * N + x] = 0; }
      }
    }
  }
  // Elixir springs: two near the clearing, two richer ones further out. They have their own
  // random stream, so the rest of the map does not depend on them.
  const e = rng(seed ^ 0x3c6ef372), spin = e() * 6.28;
  for (let q = 0; q < 4; q++) for (let tries = 0; tries < 60; tries++) {
    const a = spin + q * Math.PI / 2 + tries * 0.21, d = q % 2 ? 19 + e() * 3 : 11.5 + e() * 1.5, cx = Math.round(c + Math.cos(a) * d), cy = Math.round(c + Math.sin(a) * d);
    let ok = true; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if ([GOLD, ROAD, ELIXIR].includes(t[(cy + y) * N + cx + x])) ok = false;
    if (!ok) continue;
    const open = (x, y) => { const k = t[y * N + x]; if (k === TREE || k === ROCK) put(x, y, GROUND, 0); };
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) open(cx + x, cy + y);
    for (let s = 6; s < d; s += 0.4) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) open(Math.round(c + Math.cos(a) * s) + dx, Math.round(c + Math.sin(a) * s) + dy);
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) put(cx + dx, cy + dy, ELIXIR, q % 2 ? 800 : 450);
    break;
  }
  return { t, amt };
}

// Campaign maps start as an ordinary map and are then reshaped. Mountains are solid rock.
function shapeMap(m, plan, seed) {
  const { t, amt } = m, c = N / 2, r = rng(seed ^ 0x2f6e2b1), set = (i, k, a = 0) => { t[i] = k; amt[i] = a; }, precious = k => k === GOLD || k === ELIXIR;
  const each = f => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) f(x, y, y * N + x, Math.hypot(x + 0.5 - c, y + 0.5 - c)); };
  const inPass = (x, y, w) => plan.passes.some(d => { const a = sideAngle(d), dx = x + 0.5 - c, dy = y + 0.5 - c, along = dx * Math.cos(a) + dy * Math.sin(a), off = Math.abs(dy * Math.cos(a) - dx * Math.sin(a)); return along > 0 && off < w + Math.max(0, along - 20) * 0.7; });
  if (plan.map === 'valley') { // mountains all round, open only at the passes
    each((x, y, i, d) => { if (d > 16.5 + r() * 1.6 && !inPass(x, y, 3.2)) set(i, ROCK); else if (inPass(x, y, 3.2) && d > 14 && !precious(t[i])) set(i, Math.abs(t[i] - ROAD) && d > 20 && r() < 0.3 ? GROUND : ROAD); else if (t[i] === ROCK) set(i, GROUND); else if (precious(t[i])) amt[i] = 1500; });
  } else if (plan.map === 'pockets') { // small clearings in the mountains, joined by short tracks
    const open = new Uint8Array(N * N), dig = (cx, cy, rad) => each((x, y, i) => { if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < rad) open[i] = 1; }), spots = [];
    dig(c, c, 6.2); for (let q = 0; q < 4; q++) { const a = Math.PI / 4 + q * Math.PI / 2; dig(c + Math.cos(a) * 12, c + Math.sin(a) * 12, 5.6); }
    each((x, y, i, d) => { if (precious(t[i]) && d < 17) spots.push([x, y, d]); }); for (const [x, y, d] of spots) for (let s = 4; s <= d + 1; s += 1.5) dig(c + (x - c) * s / d, c + (y - c) * s / d, 1.9);
    each((x, y, i) => { if (!open[i] && !inPass(x, y, 2.2)) set(i, ROCK); else if (inPass(x, y, 2.2) && !precious(t[i])) set(i, ROAD); else if (t[i] === ROCK) set(i, GROUND); else if (precious(t[i])) amt[i] = 1500; });
  } else if (plan.map === 'orchard') each((x, y, i, d) => { if (t[i] === ROCK) set(i, GROUND); if (t[i] === GROUND && d > 6.5 && r() < 0.72) set(i, TREE, 90); });
  else if (plan.map === 'bare') each((x, y, i) => { if ((t[i] === TREE && r() < 0.8) || (t[i] === ROCK && r() < 0.6)) set(i, GROUND); });
  if (plan.shift) { const [sx, sy] = plan.shift, a = t.slice(), b = amt.slice(); each((x, y, i) => { const j = ((y - sy + N) % N) * N + (x - sx + N) % N; t[i] = a[j]; amt[i] = b[j]; }); }
  if (plan.keeps?.length > 1) each((x, y, i) => { if (Math.max(Math.abs(x + 0.5 - c), Math.abs(y + 0.5 - c)) < 2.6 && t[i] === GROUND) set(i, ROAD); }); // the roads meet where a keep would stand
  for (const [kx, ky] of plan.keeps || []) each((x, y, i) => { if (Math.hypot(x + 0.5 - kx, y + 0.5 - ky) < 6 && (t[i] === TREE || t[i] === ROCK)) set(i, GROUND); });
}
const pick = (pool, r) => { let n = r * pool.reduce((s, p) => s + p[1], 0); for (const p of pool) if ((n -= p[1]) < 0) return p[0]; return pool[0][0]; };

// Trees block nobody, and building on one clears it.
const solid = k => k === GOLD || k === ROCK || k === ELIXIR;
export const isResource = k => k === TREE || k === GOLD || k === ELIXIR;

// Shared by the engine and by the placement preview. `taken(x, y)` reports a building on a tile.
export function canPlace(kind, x, y, tiles, taken) {
  const s = BUILDINGS[kind].size;
  if (BUILDINGS[kind].auto) return x >= 1 && y >= 1 && x < N - 1 && y < N - 1 && isResource(tiles[y * N + x]) && !taken(x, y);
  if (!(x >= 2 && y >= 2 && x + s <= N - 2 && y + s <= N - 2)) return false;
  for (let j = y; j < y + s; j++) for (let i = x; i < x + s; i++) if ((!BUILDINGS[kind].def && solid(tiles[j * N + i])) || taken(i, j)) return false; // walls and towers go over anything
  return true;
}

// Auto collectors work every tile of their kind within REACH, so only one fits on each spot. Their health is what they can
// still gather: it goes down with every load and nothing brings it back. Monsters ignore them and walk past.
// What an auto collector becomes on each material.
export const RIG = {
  [GOLD]: { name: 'Gold drill', info: 'Drills gold by itself until it wears out. Monsters leave it alone.' },
  [TREE]: { name: 'Sawmill', info: 'Cuts wood by itself until it wears out. Monsters leave it alone.' },
  [ELIXIR]: { name: 'Elixir pump', info: 'Pumps elixir by itself until it wears out. Monsters leave it alone.' },
};
const REACH = 3, AUTO_LOAD = 2, AUTO_TIME = 2;
export const crowded = (k, x, y, tiles, ents) => { if (!BUILDINGS[k].auto) return false; for (const e of ents) if (e.k === 'auto' && Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) <= REACH && tiles[e.y * N + e.x] === tiles[y * N + x]) return true; return false; };
// What is left over when a tree, ore or spring is broken: [gold, wood, elixir] per tile, never more than it held.
const SCRAP = { [TREE]: [0, 3, 0], [GOLD]: [20, 0, 0], [ELIXIR]: [0, 0, 8] };
export const scrap = k => SCRAP[k] || [0, 0, 0];
export const breakable = k => k === TREE || k === GOLD || k === ROCK || k === ELIXIR;
// Tearing down your own building returns its cost, less any damage.
export const salvage = (k, done, hp, max, half) => [0, 1, 2].map(i => Math.floor((priceOf(k, half)[i] || 0) * (done ? Math.min(1, hp / max) : 1)));

// Gates and towers may be built straight into your own wall.
export const overWall = (k, e, p) => e.k === 'wall' && e.o === p && BUILDINGS[k].size === 1 && k !== 'wall';

const room = u => u.o === FOE ? 0.8 : 0.95;
// Everyone in a squad has health of their own, kept in `m`: the leader first, who has twice a trooper's, then the troopers.
// The squad's `hp` is always the sum. `cap` is how many are left in a squad that has lost its leader.
export const PLACES = [[[0.4, 0.12], [0.1, 0.36], [-0.36, 0.26], [0.2, -0.28], [-0.34, -0.2], [0.52, -0.14], [-0.16, 0.46]], [[0.34, 0.26], [-0.36, 0.16]]]; // where the troopers stand
const share = (u, i) => u.max * (i ? 1 : 2) / (SQUAD[u.k] + 1);
export const alive = u => u.m.reduce((n, h) => n + (h > 0), 0);
export const chiefCost = k => Math.ceil(UNITS[k].cost[0] / 2); // a new commander, in gold
// The Lich King fights in three moods: calm, angry below two thirds of his health, furious below one third.
export const mood = u => u.hp < u.max / 3 ? 2 : u.hp < u.max * 2 / 3 ? 1 : 0;
const RAISE = [9, 8, 7], SNUFF = { every: 13, r: 6.5, dur: 4 }, HORDE = 8, CALL = 9; // seconds between risings; the wave of cold that puts torches out; most skeletons that follow him at once
export class Sim {
  // A campaign mission may set: nights, from (how far along the monsters start), hard, boss, and locked buildings.
  // `endless` (free play): no last night. The Lich King comes every seventh night, and it goes on until the keep falls.
  constructor(seed, playerCount, level = 'normal', mission = null, endless = false, boons = null) {
    const boon = this.boons = Object.fromEntries(Object.keys(BOONS).map(k => [k, Math.max(0, Math.min(BOONS[k].max, Math.floor(boons?.[k]) || 0))]));
    this.endless = endless; this.might = 1; this.soft = level === 'beginner'; this.day = DAY * (this.soft ? GENTLE.day : 1); this.gifts = Object.fromEntries(Object.keys(GIFTS).map(k => [k, 0])); this.owed = 0; this.works = Object.fromEntries(WORK_KEYS.map(k => [k, Math.max(0, Math.min(WORK_MAX, Math.floor(boons?.built?.[k]) || 0))])); this.rigs = this.works.picks; this.jobs = {}; this.omen = mission?.omen || null;
    this.hard = mission?.hard ? mission.hard * (this.soft ? GENTLE.foes : 1) : LEVELS[level] || 1; this.nights = mission?.nights || NIGHTS; this.from = mission?.from || 0; this.boss = mission ? mission.boss : 'lich'; this.locked = new Set(mission?.locked);
    this.seed = seed; this.rand = rng(seed ^ 0x5bd1e995);
    const m = makeMap(seed); if (mission?.map) shapeMap(m, mission, seed); this.t = m.t; this.amt = m.amt; this.plan = mission; if (endless || mission) this.veins = [...m.t].flatMap((k, i) => isResource(k) ? [[i, k, m.amt[i]]] : []);
    this.ents = new Map(); this.nextId = 1; this.at = new Int32Array(N * N); // building id per tile
    this.time = 0; this.night = 0; this.phase = 'day'; this.left = this.day + 20;
    this.low = 1; this.lost = 0; this.traps = []; this.trapId = 0; this.graves = []; this.over = null; this.events = []; this.tileChanges = []; this.kills = 0;
    this.players = Array.from({ length: playerCount }, () => ({ gold: 220, wood: 180, elixir: 0, used: 0, cap: 0, blade: 0, plate: 0, shot: 0, frame: 0, power: 0, haste: 0, mana: 0, altars: 0, tents: 0, medCd: 0, flag: null, stock: {} }));
    for (const p of this.players) { p.gold += 80 * boon.stores; p.wood += 80 * boon.stores; p.elixir += 30 * boon.stores; for (const b in STOCK) for (const k in STOCK[b]) if (boon[b]) p.stock[k] = STOCK[b][k] * boon[b]; }
    foundFolk(this, seed); this.air = []; this.zones = []; this.queue = []; this.dirty = true; this.flow = new Float32Array(N * N); this.lure = new Float32Array(N * N).fill(1e9);
    this.keeps = (mission?.keeps || [[N / 2, N / 2]]).map(([x, y]) => this.addBuilding('keep', -2, x - 2, y - 2, true)); this.keep = this.keeps[0];
    this.players.forEach((_, p) => {
      for (let i = 0; i < 4 + 2 * boon.workers; i++) {
        const k = this.keep, u = this.addUnit('worker', p, k.x - 0.6 + i % SPAN * 1.5 + p * 0.3, k.y + 4.6 + p * 0.5 + Math.floor(i / SPAN) * 0.8);
        const spot = this.nearTile(u.x, u.y, i % 2 ? TREE : GOLD, 20);
        if (spot >= 0) u.ord = { t: 'gather', i: spot, k: this.t[spot] };
      }
    });
    // Buildings that already stand when the mission starts, then the stores it gives you.
    if (this.soft) for (const p of this.players) { p.gold += GENTLE.stores; p.wood += GENTLE.stores; }
    const own = { ...this.players[0] };
    for (const [k, x, y, hp = 1] of mission?.posts || []) { const b = this.addBuilding(k, 0, x, y, true); b.hp = Math.round(b.max * hp); }
    this.founded(boons?.spot ?? seed, boons?.spots, boon.troops);
    if (mission) for (const [k, n] of [['gold', 220], ['wood', 180], ['elixir', 0]]) this.players[0][k] = own[k] + (mission.start?.[k] ?? n) - n;
    this.tileChanges = []; this.pickSides(); this.countSupply();
  }

  addUnit(k, o, x, y) {
    const d = UNITS[k], u = { id: this.nextId++, k, o, x, y, hp: d.hp, max: d.hp, ord: { t: 'idle' }, path: null, cd: 0, load: 0, loadK: 0, ct: 0, think: this.rand() * 0.5, still: 0, act: 0, u: 1 };
    this.ents.set(u.id, u); return u;
  }
  // The first level bought for a kind of building also means one of them stands from the start: somewhere by the main keep,
  // clear of its door, of the roads and of each other, or where the player put it (`spots`: work -> [x, y, turned]).
  // Walls come as a gate with the same number of pieces on either side, more of them at each level. `gifted` lists them; until time starts they can still be moved.
  // Squads that come along can be moved too (`unit`).
  // None of it stands yet (`out`): you place it before time starts, and what is not placed by then stays behind.
  founded(spot, spots, troops) {
    this.spot = spot; this.gifted = [];
    const add = (work, kind, n, unit) => { const last = spots?.[work]; this.gifted.push({ work, kind, unit, n, full: n, up: 0, ids: [], under: [], x: 0, y: 0, out: true, last: Array.isArray(last) ? last : null }); };
    for (const [work, kind] of [['drill', 'barracks'], ['beds', 'hovel'], ['hut', 'hut'], ['walls', 'wall'], ['towers', 'tower'], ['picks', 'auto']]) if (this.works[work]) add(work, kind, kind === 'wall' ? wallRun(this.works.walls) : 1, 0);
    for (let i = 0; i < troops; i++) { add('footman' + i, 'footman', 1, 1); add('archer' + i, 'archer', 1, 1); }
  }
  placeRest() { // everything still waiting: where it stood last time, or else somewhere near the main keep
    const dice = rng(Math.imul(++this.spot, 0x9e3779b1));
    for (const g of this.gifted) if (g.out) {
      const l = g.last; if (l && this.fits(g, l[0], l[1], l[2] ? 1 : 0)) { this.putDown(g, l[0], l[1], l[2] ? 1 : 0); g.own = true; continue; }
      let at = this.nook(g, dice); while (!at && g.n > 3) { g.n -= 2; at = this.nook(g, dice); } if (at) this.putDown(g, ...at, 0); // a shorter wall, if the land has no room
    }
  }
  fits(b, x, y, up) { // room for all of it, off the ore, and nobody standing there
    if (!Number.isInteger(x) || !Number.isInteger(y)) return false; const taken = (i, j) => this.at[j * N + i];
    if (b.unit) return x > 0 && y > 0 && x < N - 1 && y < N - 1 && !taken(x, y) && [GROUND, ROAD].includes(this.t[y * N + x]) && !this.gifted.some(g => g.unit && !g.out && g !== b && g.x === x && g.y === y);
    const s = BUILDINGS[b.kind].size, w = up ? s : s * b.n, h = up ? s * b.n : s;
    if (b.kind === 'auto') return canPlace('auto', x, y, this.t, taken) && !crowded('auto', x, y, this.t, this.ents.values());
    if (x < 2 || y < 2 || x + w > N - 2 || y + h > N - 2) return false;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (taken(i, j) || ![GROUND, ROAD, TREE].includes(this.t[j * N + i])) return false;
    for (const u of this.ents.values()) if (u.u && u.x > x - 0.3 && u.x < x + w + 0.3 && u.y > y - 0.3 && u.y < y + h + 0.3) return false; return true;
  }
  nook(b, dice) {
    if (b.unit) { let best = null, bd = 99; const X = this.keep.x + 2, Y = this.keep.y - 2; for (let y = Y - 8; y <= Y + 14; y++) for (let x = X - 9; x <= X + 9; x++) { const d = Math.hypot(x - X, y - Y); if (d < bd && this.fits(b, x, y, 0)) { bd = d; best = [x, y]; } } return best; }
    const K = this.keep, cx = K.x + 2, cy = K.y + 2, l = [], pick = () => l[Math.floor(dice() * l.length)], s = BUILDINGS[b.kind].size, w = s * b.n, h = s;
    if (b.kind === 'auto') { for (const reach of [10, 16, 24]) { for (let y = 1; y < N; y++) for (let x = 1; x < N; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= reach && this.fits(b, x, y, 0)) l.push([x, y]); if (l.length) return pick(); } return null; }
    const clear = (x, y, woods) => { // open ground (in deep woods, where trees can be felled), with a free tile all round
      if (x - 1 < K.x + 9 && x + w + 1 > K.x - 2 && y - 1 < K.y + 8 && y + h + 1 > K.y - 3) return false; // where your people start
      for (let j = y - 1; j <= y + h; j++) for (let i = x - 1; i <= x + w; i++) { if (i < 2 || j < 2 || i >= N - 2 || j >= N - 2 || this.at[j * N + i]) return false; if (i >= x && j >= y && i < x + w && j < y + h && this.t[j * N + i] !== GROUND && !(woods && this.t[j * N + i] === TREE)) return false; }
      return true;
    };
    for (const [reach, woods] of [[11], [11, 1], [15, 1]]) { for (let y = Math.floor(cy - reach); y <= cy + reach; y++) for (let x = Math.floor(cx - reach); x <= cx + reach; x++) if (Math.hypot(x + w / 2 - cx, y + h / 2 - cy) <= reach && clear(x, y, woods)) l.push([x, y]); if (l.length) return pick(); }
    return null;
  }
  pickUp(b) { if (b.unit) return; for (const id of b.ids) { const e = this.ents.get(id); for (let j = e.y; j < e.y + e.s; j++) for (let i = e.x; i < e.x + e.s; i++) this.at[j * N + i] = 0; } for (const [i, k, n] of b.under) { this.t[i] = k; this.amt[i] = n; this.tileChanges.push([i, k]); } b.under = []; this.dirty = true; }
  putDown(b, x, y, up) { // trees make way without paying, and come back if it is moved again
    b.out = false;
    if (b.unit) { const u = this.ents.get(b.ids[0]) || this.addUnit(b.kind, 0, x, y); b.ids = [u.id]; b.x = x; b.y = y; u.x = x + 0.5; u.y = y + 0.5; return; }
    const s = BUILDINGS[b.kind].size; b.x = x; b.y = y; b.up = up;
    for (let n = 0; n < b.n; n++) {
      const X = x + (up ? 0 : n * s), Y = y + (up ? n * s : 0);
      if (b.kind !== 'auto') for (let j = Y; j < Y + s; j++) for (let i = X; i < X + s; i++) { const q = j * N + i; if (this.t[q] === TREE) { b.under.push([q, TREE, this.amt[q]]); this.t[q] = GROUND; this.amt[q] = 0; this.tileChanges.push([q, GROUND]); } }
      const e = this.ents.get(b.ids[n]); if (!e) { b.ids.push(this.addBuilding(b.kind === 'wall' && n === (b.n - 1) / 2 ? 'gate' : b.kind, 0, X, Y, true).id); continue; }
      e.x = X; e.y = Y; for (let j = Y; j < Y + s; j++) for (let i = X; i < X + s; i++) this.at[j * N + i] = e.id;
    } this.dirty = true;
  }
  addBuilding(k, o, x, y, done, lv = k === 'auto' ? this.rigs : this.works[GROW[k].from] || 0) {
    for (let j = y; j < y + BUILDINGS[k].size; j++) for (let i = x; i < x + BUILDINGS[k].size; i++) if (!BUILDINGS[k].auto) this.breakTile(j * N + i, o);
    const d = BUILDINGS[k], hp = Math.round(d.hp * (k === 'keep' ? 1 + 0.2 * this.boons.keep : ['wall', 'gate', 'tower', 'spire'].includes(k) ? 1 + 0.3 * this.boons.walls : 1) * tough(k, lv) + (GROW[k].life || 0) * lv), b = { lv, rise: 0, id: this.nextId++, k, o, x, y, s: d.size, hp: done ? hp : hp * 0.1, max: hp, done: !!done, prog: done ? 1 : 0, q: [], cd: 0, rally: null, think: 0 };
    this.ents.set(b.id, b);
    for (let j = y; j < y + b.s; j++) for (let i = x; i < x + b.s; i++) this.at[j * N + i] = b.id;
    this.dirty = true; return b;
  }
  // How much sharper picks give by now: 1 is nothing.
  more(k) { return k ? 1 + (WORKS[k].gain || 0) * this.works[k] : 1; }
  finishWork(k) {
    this.works[k]++; delete this.jobs[k]; for (const p of this.players.keys()) this.say(p, `${WORKS[k].name} ready`);
  }
  // One more level for one building. Damage keeps its share; an auto collector gets the extra on top of what it had left.
  grow(b) {
    const f = tough(b.k, b.lv + 1) / tough(b.k, b.lv), more = GROW[b.k].life || 0; b.lv++; b.rise = 0;
    b.max = Math.round(b.max * f) + more; b.hp = Math.min(b.max, b.hp * f + more); this.dirty = true; this.events.push(['built', r2(b.x + b.s / 2), r2(b.y + b.s / 2), KINDS.indexOf(b.k)]);
  }
  breakTile(i, p) {
    const k = this.t[i]; if (!breakable(k)) return;
    const got = scrap(k).map(v => Math.min(v, this.amt[i])), pl = this.players[p]; if (pl) { pl.gold += got[0]; pl.wood += got[1]; pl.elixir += got[2]; }
    this.t[i] = GROUND; this.amt[i] = 0; this.tileChanges.push([i, GROUND]); this.dirty = true;
  }
  tearDown(b, p) { const got = salvage(b.k, b.done, b.hp, b.max, this.gifts.mason), pl = this.players[p]; pl.gold += got[0]; pl.wood += got[1]; pl.elixir += got[2]; this.kill(b); }
  say(p, text) { this.events.push(['msg', p, text]); }

  // --- terrain queries -------------------------------------------------------
  blocked(x, y, foe) {
    if (x < 0 || y < 0 || x >= N || y >= N) return true;
    const i = y * N + x;
    if (solid(this.t[i])) return true;
    const b = this.at[i];
    return b !== 0 && this.ents.get(b)?.k !== (foe ? 'auto' : 'gate');
  }
  // Two buildings side by side leave a seam that your own side can slip along, in single file. A run of plain wall has none: that is what gates are for.
  seam(a, b) { // tile numbers, or -1 off the map
    if (a < 0 || b < 0) return false; const p = this.at[a], q = this.at[b]; if (!p || !q || p === q) return false;
    const m = this.ents.get(p)?.k, n = this.ents.get(q)?.k; return m !== 'gate' && n !== 'gate' && !(m === 'wall' && n === 'wall');
  }
  clear(x0, y0, x1, y1, foe, okId = 0) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4);
    for (let i = 1; i <= n; i++) {
      const x = Math.floor(x0 + (x1 - x0) * i / n), y = Math.floor(y0 + (y1 - y0) * i / n);
      if (this.blocked(x, y, foe) && !(okId && this.at[y * N + x] === okId)) return false;
    }
    return true;
  }
  dist(u, e) {
    if (e.u) return Math.hypot(u.x - e.x, u.y - e.y);
    const dx = Math.max(e.x - u.x, 0, u.x - e.x - e.s), dy = Math.max(e.y - u.y, 0, u.y - e.y - e.s);
    return Math.hypot(dx, dy) + 0.35;
  }
  mid(e) { return e.u ? [e.x, e.y] : [e.x + e.s / 2, e.y + e.s / 2]; }
  nearTile(x, y, kind, rad) {
    let best = -1, bd = rad;
    for (let j = Math.max(0, Math.floor(y - rad)); j < Math.min(N, y + rad); j++) for (let i = Math.max(0, Math.floor(x - rad)); i < Math.min(N, x + rad); i++) {
      if (this.t[j * N + i] !== kind) continue;
      const d = Math.hypot(i + 0.5 - x, j + 0.5 - y);
      if (d < bd && (!this.blocked(i + 1, j) || !this.blocked(i - 1, j) || !this.blocked(i, j + 1) || !this.blocked(i, j - 1))) { bd = d; best = j * N + i; }
    }
    return best;
  }

  // A* for player units. A blocked goal is allowed: the path ends beside it.
  findPath(x0, y0, x1, y1) {
    const sx = Math.floor(x0), sy = Math.floor(y0);
    const gx = Math.max(0, Math.min(N - 1, Math.floor(x1))), gy = Math.max(0, Math.min(N - 1, Math.floor(y1)));
    const goal = gy * N + gx, start = sy * N + sx;
    // Tiles come first, then the points where four tiles meet: seams between buildings run from point to point.
    const T = N * N, C = N + 1, all = T + C * C, g = new Float32Array(all).fill(1e9), from = new Int16Array(all).fill(-1), shut = new Uint8Array(all), heap = new Heap();
    const tile = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x, at = i => i < T ? [i % N + 0.5, Math.floor(i / N) + 0.5] : [(i - T) % C, Math.floor((i - T) / C)];
    const reach = (i, j, c) => { if (g[i] + c < g[j]) { g[j] = g[i] + c; from[j] = i; heap.push(j, g[j] + h(j)); } };
    const h = i => { const [px, py] = at(i), dx = Math.abs(px - gx - 0.5), dy = Math.abs(py - gy - 0.5); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
    g[start] = 0; heap.push(start, h(start));
    let best = start, bh = h(start);
    while (heap.n) {
      const i = heap.pop(); if (shut[i]) continue; shut[i] = 1;
      if (i >= T) { // on a seam: along it, or out into the open
        const [x, y] = at(i), nw = tile(x - 1, y - 1), ne = tile(x, y - 1), sw = tile(x - 1, y), se = tile(x, y);
        if (this.seam(nw, ne)) reach(i, i - C, 1.1); if (this.seam(sw, se)) reach(i, i + C, 1.1); if (this.seam(nw, sw)) reach(i, i - 1, 1.1); if (this.seam(ne, se)) reach(i, i + 1, 1.1);
        for (const [a, b] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) if (!this.blocked(a, b)) reach(i, b * N + a, 0.8);
        continue;
      }
      const hi = h(i); if (hi < bh) { bh = hi; best = i; }
      if (i === goal) { best = i; break; }
      const x = i % N, y = Math.floor(i / N);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy; if (this.blocked(nx, ny)) continue;
        if (dx && dy && (this.blocked(nx, y) || this.blocked(x, ny))) continue;
        reach(i, ny * N + nx, dx && dy ? 1.414 : 1);
      }
      for (const X of [x, x + 1]) for (const Y of [y, y + 1]) { // into a seam that opens at a corner of this tile
        const nw = tile(X - 1, Y - 1), ne = tile(X, Y - 1), sw = tile(X - 1, Y), se = tile(X, Y);
        if (this.seam(nw, ne) || this.seam(sw, se) || this.seam(nw, sw) || this.seam(ne, se) || this.seam(nw, se) || this.seam(ne, sw)) reach(i, T + Y * C + X, 0.8);
      }
    }
    const path = [];
    for (let i = best; i !== start && i >= 0; i = from[i]) path.push([...at(i), i >= T]);
    path.reverse();
    if (best === goal && path.length) path[path.length - 1] = [x1, y1];
    // Already on the nearest tile: step to its middle, which is always within reach of the job.
    if (!path.length) path.push(best === goal ? [x1, y1] : [sx + 0.5, sy + 0.5]);
    return path;
  }

  // Distance-to-keep field for monsters. Buildings can be crossed at a price: they get smashed.
  buildFlow() {
    this.flowNo = (this.flowNo || 0) + 1; this.spread(this.flow, this.keeps);
    // The same again toward the scarecrows, which monsters prefer while one is close enough.
    this.crows = [...this.ents.values()].filter(e => !e.u && e.done && e.hp > 0 && BUILDINGS[e.k].lure); this.spread(this.lure, this.crows);
    this.dirty = false;
  }
  spread(f, goals) {
    f.fill(1e9); const heap = new Heap();
    for (const k of goals) for (let j = k.y; j < k.y + k.s; j++) for (let i = k.x; i < k.x + k.s; i++) { f[j * N + i] = 0; heap.push(j * N + i, 0); }
    const done = new Uint8Array(N * N);
    while (heap.n) {
      const i = heap.pop(); if (done[i]) continue; done[i] = 1;
      const x = i % N, y = Math.floor(i / N);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const j = ny * N + nx; if (solid(this.t[j])) continue;
        if (dx && dy && (this.blocked(nx, y, 1) || this.blocked(x, ny, 1))) continue;
        const c = f[i] + (dx && dy ? 1.414 : 1) + (this.at[j] && this.ents.get(this.at[j])?.k !== 'auto' ? 9 : 0);
        if (c < f[j]) { f[j] = c; heap.push(j, c); }
      }
    }
  }

  // --- movement --------------------------------------------------------------
  // How far the cold slows someone. Monsters thaw little by little once they are out of a blizzard; your troops recover at once.
  cold(u) {
    const slow = u.slowT > this.time ? u.slowBy : 1; if (u.o !== FOE || !u.iceT) return slow; const q = Math.max(0, (this.time - u.iceT) / THAW); if (q >= 1) return slow;
    const low = UNITS[u.k].boss ? 0.5 : 0.08; return Math.min(slow, low + (1 - low) * q * q);
  }
  pace(u) { return UNITS[u.k].speed * this.cold(u) * (u.rageT > this.time ? 1.3 : 1) * (u.o >= 0 && u.k !== 'worker' ? 1 + 0.12 * this.gifts.boots : 1) * (u.lone ? 1.5 : 1) * (u.feast && this.time < u.feast + FOLK.full ? FOLK.slow : 1); }
  // Nobody starts at a sprint: from standing it takes RUNUP seconds to reach full speed. Changing targets on the run costs
  // nothing, and neither does a short pause; only standing still for longer than BREATH uses the momentum up.
  speed(u) { const r = u.k === 'worker' ? 1 : u.run || 0; return this.pace(u) * (0.25 + 0.75 * r * r * (3 - 2 * r)); }
  momentum(u, dt) {
    if (u.ran) { if (!u.brake) u.run = Math.min(1, (u.run || 0) + dt / RUNUP); u.rest = 0; } else { u.rest = (u.rest || 0) + dt; if (u.rest > BREATH) u.run = Math.max(0, (u.run || 0) - dt / 0.3); }
    u.ran = false;
  }
  chill(u, secs, by) { if (!u.u || u.hp <= 0) return; if (UNITS[u.k].boss) { by = Math.max(by, 0.5); } if (!(u.slowT > this.time && u.slowBy < by)) u.slowBy = by; u.slowT = Math.max(u.slowT || 0, this.time + secs); }
  // Someone running cannot turn on the spot. A gentle turn is a curve. A sharp one costs speed. To turn right round they first
  // brake, still sliding the old way, and only then set off again. Returns the direction to move in, and moves momentum to match.
  steer(u, dx, dy, d, dt) {
    const want = Math.atan2(dy, dx); if (u.k === 'worker' || u.hd == null || !((u.run || 0) > 0.12)) { u.hd = want; u.brake = false; return want; }
    const gap = a => Math.atan2(Math.sin(a), Math.cos(a)), off = gap(want - u.hd), wide = Math.abs(off);
    if (wide > 1.75) u.brake = true; else if (wide < 0.9) u.brake = false;
    if (u.brake) { u.run = Math.max(0, u.run - dt * 4.5); return u.hd; } // when the run is gone, the test above lets them face the new way
    if (wide > 0.8) u.run = Math.max(u.run - dt * 4, Math.min(u.run, 1.15 - (wide - 0.8) * 0.9));
    u.hd += Math.sign(off) * Math.min(wide, 7 * dt); return d > 1 ? u.hd : want; // close to the goal, straight at it
  }
  step1(u, tx, ty, dt) {
    const foe = u.o === FOE, d = Math.hypot(tx - u.x, ty - u.y); if (d < 1e-4) return 0;
    u.ran = true; const way = this.steer(u, tx - u.x, ty - u.y, d, dt), s = Math.min(u.brake ? 9 : d, this.speed(u) * dt); let nx = u.x + Math.cos(way) * s, ny = u.y + Math.sin(way) * s;
    if (this.blocked(Math.floor(nx), Math.floor(ny), foe)) { if (u.brake) { u.run = 0; u.brake = false; } nx = u.x + (tx - u.x) / d * Math.min(s, d); ny = u.y + (ty - u.y) / d * Math.min(s, d); } // no room to swing wide
    const ox = u.x, oy = u.y;
    if (!this.blocked(Math.floor(nx), Math.floor(ny), foe)) { u.x = nx; u.y = ny; }
    else if (!this.blocked(Math.floor(nx), Math.floor(u.y), foe)) u.x = nx;
    else if (!this.blocked(Math.floor(u.x), Math.floor(ny), foe)) u.y = ny;
    return Math.hypot(u.x - ox, u.y - oy);
  }
  // Between two buildings a unit thinks of nothing but coming out at the other end, so nobody stops, or hides, in there.
  squeeze(u, dt) {
    let s = this.speed(u) * dt; u.still = 0; u.ran = true;
    while (s > 0 && u.slip.length) { const [x, y] = u.slip[0], d = Math.hypot(x - u.x, y - u.y); if (d <= s) { u.x = x; u.y = y; s -= d; u.slip.shift(); } else { u.x += (x - u.x) / d * s; u.y += (y - u.y) / d * s; s = 0; } }
    if (!u.slip.length) u.slip = null;
  }
  // Walk toward a point. Returns true once within `rad` of it, or as close as the crowd allows.
  go(u, x, y, rad, dt) {
    const d = Math.hypot(x - u.x, y - u.y); if (d <= rad) { u.path = null; return true; }
    u.rp = (u.rp || 0) - dt;
    if (!u.path || Math.hypot(u.gx - x, u.gy - y) > 0.8 && u.rp <= 0 || u.still > 1.2) {
      if (u.path && u.path.length === 0 && u.rp > 0) return d < rad + 1.2;
      if (u.still > 1.2 && d < rad + 2) { u.still = 0; u.path = null; return true; }
      u.path = this.findPath(u.x, u.y, x, y); u.pi = 0; u.gx = x; u.gy = y; u.rp = 0.6; u.still = 0;
    }
    const p = u.path;
    const mouth = q => q[2] && Math.hypot(q[0] - u.x, q[1] - u.y) < 0.95 && this.clear(u.x, u.y, u.x + (q[0] - u.x) * 0.95, u.y + (q[1] - u.y) * 0.95); // close enough to step into a seam
    while (u.pi < p.length - 1 && !p[u.pi][2] && (p[u.pi + 1][2] ? mouth(p[u.pi + 1]) : this.clear(u.x, u.y, p[u.pi + 1][0], p[u.pi + 1][1]))) u.pi++;
    if (u.pi < p.length && p[u.pi][2]) { if (mouth(p[u.pi])) { u.slip = []; while (p[u.pi]?.[2]) u.slip.push(p[u.pi++]); const q = p[u.pi]; u.slip.push(q && this.at[Math.floor(q[1]) * N + Math.floor(q[0])] === 0 ? [Math.floor(q[0]) + 0.5, Math.floor(q[1]) + 0.5] : q); u.still = 0; } else u.path = null; return false; }
    if (u.pi >= p.length) { u.still += dt; return false; }
    const want = this.speed(u) * dt, moved = this.step1(u, p[u.pi][0], p[u.pi][1], dt);
    u.still = moved < want * 0.3 ? u.still + dt : Math.max(0, u.still - dt);
    if (Math.hypot(p[u.pi][0] - u.x, p[u.pi][1] - u.y) < 0.12) u.pi++;
    return false;
  }

  // --- combat ----------------------------------------------------------------
  strike(a, e) {
    const d = UNITS[a.k] || crewed(a.k, a.guard), [ex, ey] = this.mid(e), [mx, ay] = this.mid(a), crew = CREWS[a.k]?.[a.guard || 0].men; let ax = mx;
    if (crew) { a.turn = ((a.turn || 0) + 1) % crew; if (crew > 1) ax += a.turn ? 0.21 : -0.21; this.events.push(['crew', a.id, a.turn, ex > ax ? 1 : 0]); }
    const line = a.o >= 0 && LINE[a.k], up = line && this.players[a.o];
    if (a.u) a.aim = Math.round(Math.atan2(ey - ay, ex - ax) / Math.PI * 16) + 17;
    a.cd = d.cd * (line === 'magic' ? 1 - FAST * up.haste : 1) * (a.o >= 0 && (a.k === 'archer' || a.k === 'tower') ? 0.8 ** this.gifts.bows : 1); a.act = 0.35;
    let dmg = d.dmg * (a.rageT > this.time ? 1.5 : 1);
    if (line) dmg *= (1 + HIT * up[HARDER[line]]) * (line === 'magic' ? 1 + 0.25 * this.gifts.spark : a.u ? 1 + 0.2 * this.gifts.steel : 1) * (a.u ? 1 : 1 + (GROW[a.k].dmg || 0) * (a.lv || 0));
    if (a.o === FOE) dmg *= this.might * (this.soft ? GENTLE.hits : 1);
    if (d.giant && e.u && e.max > 200 * (e.o === FOE ? this.might : 1)) dmg *= d.giant;
    if (d.brace?.includes(e.k)) { dmg *= 2; this.chill(e, 1.2, 0.25); } if (e.k === 'pike' && d.range > 2) dmg *= 1.6; // a line of pikes stops a charge, but makes an easy mark for archers
    if (d.fly) { this.launch(a, e, d, dmg, ax, ay, ex, ey); return; }
    if (d.range > 2) this.events.push(['shot', r2(ax), r2(ay - (a.u ? 0.5 : crew ? 1.5 : 1.3)), r2(ex), r2(ey - 0.4), d.shot || 0, d.splash ? 1 : 0]);
    else this.events.push(['hit', r2(ex), r2(ey)]);
    // A shield may stop a blade or an arrow. Magic, boulders and ballista bolts always get through.
    if (e.u && UNITS[e.k].parry && !d.shot && !d.splash && this.rand() < UNITS[e.k].parry) { this.events.push(['parry', r2(ex), r2(ey), e.id, this.even(e) ? this.reach(e, ax, ay)[0] : 0]); if (a.o === FOE && this.time > (this.nextHelp || 0)) this.callHelp(ax, ay); return; }
    if (d.splash) this.blast(ex, ey, d.splash, a.o === FOE, o => { this.hurt(o, (o === e ? dmg : dmg * 0.6) * (o.u ? 1 : d.siege || 1), o === e ? ax : ex, o === e ? ay : ey, true); if (d.slow) this.chill(o, d.slow, 0.6); });
    else { this.hurt(e, dmg * (e.u ? 1 : d.siege || 1), ax, ay); if (d.slow) this.chill(e, d.slow, 0.55); }
    if (d.burn && e.u && e.hp > 0) e.fireT = this.time + BURN.secs; // another arrow keeps the fire going; it does not make it hotter
    if (a.o === FOE && this.time > (this.nextHelp || 0)) this.callHelp(ax, ay);
  }
  // The guards on the keep's roof.
  watch(b, dt) {
    if (b.fit > 0 && (b.fit -= dt) <= 0) { b.fit = 0; b.guard = (b.guard || 0) + 1; this.events.push(['built', b.x + 2, b.y + 1, KINDS.indexOf('keep')]); }
    const d = GUARDS[b.guard || 0], cx = b.x + 2, cy = b.y + 2; b.posts ||= ROOF.map((_, i) => i * 0.3); for (const i of d.posts) b.posts[i] -= dt;
    b.think -= dt; if (b.think > 0 || !d.posts.some(i => b.posts[i] <= 0)) return; b.think = 0.15;
    const near = this.bad.filter(e => e.u && e.hp > 0).map(e => [Math.hypot(e.x - cx, e.y - cy), e]).filter(v => v[0] <= d.range).sort((a, c) => a[0] - c[0] || a[1].id - c[1].id); if (!near.length) return;
    d.posts.forEach((i, n) => {
      if (b.posts[i] > 0) return; const e = near[n % Math.min(near.length, d.posts.length)][1]; b.posts[i] = d.cd * (0.9 + this.rand() * 0.2) * 0.8 ** this.gifts.bows; const x = b.x + (i || !b.guard ? ROOF[i][0] : 2), y = b.y + ROOF[i][1];
      this.events.push(['guard', b.id, i, e.x > x ? 1 : 0]); this.launch(b, e, d, d.dmg * (1 + 0.25 * this.boons.guards) * (d.giant && e.max > 200 * this.might ? d.giant : 1), x, y + 0.15, e.x, e.y);
    });
  }
  // Boulders and ballista bolts take time to arrive. `miss` is the chance to miss a target that stands still, and one that moves:
  // a slow boulder is easy to walk out from under; a bolt is made for running monsters.
  launch(a, e, d, dmg, ax, ay, ex, ey) {
    const vx = e.u ? e.vx || 0 : 0, vy = e.u ? e.vy || 0 : 0, off = this.rand() < d.miss[Math.hypot(vx, vy) > 0.3 ? 1 : 0]; let t = Math.max(d.splash && d.shot === 4 ? 0.7 : 0.12, Math.hypot(ex - ax, ey - ay) / d.fly), x = ex + vx * t, y = ey + vy * t;
    if (off) { const w = Math.atan2(y - ay, x - ax) + (this.rand() < 0.5 ? 1 : -1) * (0.9 + this.rand() * 0.9), r = d.splash ? d.splash + 0.4 + this.rand() * 0.7 : 1 + this.rand() * 0.5; x += Math.cos(w) * r; y += Math.sin(w) * r; }
    x = Math.max(0.6, Math.min(N - 0.6, x)); y = Math.max(0.6, Math.min(N - 0.6, y));
    this.events.push(['shot', r2(ax), r2(ay - 0.5), r2(x), r2(y - (d.splash ? 0 : 0.35)), d.shot, d.splash ? 1 : 0, r2(t)]); this.air.push({ at: this.time + t, d, dmg, x, y, ax, ay, id: e.id, off, foe: a.o === FOE });
  }
  arrive() {
    const now = this.air.filter(b => b.at <= this.time); if (!now.length) return; this.air = this.air.filter(b => b.at > this.time);
    for (const b of now) {
      let e = this.ents.get(b.id); if (e && e.hp <= 0) e = null; let hit = null;
      if (b.d.splash) this.blast(b.x, b.y, b.d.splash, b.foe, o => { hit = o; const near = Math.hypot(o.x - b.x, o.y - b.y) < 0.8; this.hurt(o, b.dmg * (near ? 1 : 0.6), b.x, b.y, true); });
      else { if (e && !b.off) hit = e; else for (const o of b.foe ? this.good : this.bad) if (o.u && o.hp > 0 && Math.hypot(o.x - b.x, o.y - b.y) < 0.5) { hit = o; break; } if (hit) this.hurt(hit, b.dmg, b.ax, b.ay); }
      if (b.d.splash && b.d.shot === 5) this.events.push(['boom', r2(b.x), r2(b.y), 5]);
      const [x, y] = hit && !b.d.splash ? this.mid(hit) : [b.x, b.y]; this.events.push(['land', r2(x), r2(y), b.d.shot, hit ? 1 : 0, r2(Math.atan2(b.y - b.ay, b.x - b.ax))]);
    }
  }
  // Run `hit` on every enemy of `byFoe`'s side in a circle.
  blast(x, y, rad, byFoe, hit) {
    for (const o of [...this.ents.values()]) if ((o.o === FOE) !== byFoe) { const [ox, oy] = this.mid(o); if (Math.hypot(ox - x, oy - y) < rad + (o.u ? 0 : o.s / 2)) hit(o); }
  }
  // Idle soldiers near an attack go and help, then walk back to their post.
  callHelp(x, y) {
    this.nextHelp = this.time + 1;
    for (const u of this.good) if (u.u && u.k !== 'worker' && u.ord.t === 'idle' && !u.tg && u.hp > 0 && Math.hypot(u.x - x, u.y - y) < 12) { u.home ||= [u.x, u.y]; u.ord = { t: 'amove', x, y, back: 1 }; u.path = null; }
  }
  top(u) { this.even(u); return u.cap ? u.m.reduce((n, h, i) => n + (h > 0 ? share(u, i) : 0), 0) : u.max; } // as healthy as healing can make it
  // Makes the members agree with the squad's health when that was set directly.
  even(u) {
    if (!u.u || u.lone || !SQUAD[u.k]) return false;
    if (u.m && Math.abs(u.m.reduce((n, h) => n + h, 0) - u.hp) < 1e-6 && !(u.cap && u.m[0] > 0)) return true;
    let left = Math.max(0, u.hp); u.m = Array.from({ length: SQUAD[u.k] }, (_, i) => { if (u.cap && !i) return 0; const h = Math.min(left, share(u, i)); left -= h; return h; }); return true;
  }
  // Which members a blow from (x, y) reaches, nearest first. The leader stands behind the others, so is reached first only from the back.
  reach(u, x, y) {
    let dx = x - u.x, dy = y - u.y; const l = Math.hypot(dx, dy) || 1, way = u.aim && u.cd > -1.5 ? (u.aim - 17) / 16 * Math.PI : Math.atan2(dy, dx), fx = Math.cos(way), fy = Math.sin(way), side = fx < 0 ? -1 : 1, P = PLACES[SQUAD[u.k] < 4 ? 1 : 0]; dx /= l; dy /= l;
    const near = i => i ? (P[i - 1][0] * side + fx * 0.3) * dx + (P[i - 1][1] + fy * 0.3) * dy + (u.m[i] < share(u, i) - 1e-6 ? 0.15 : 0) : -0.45 * (fx * dx + fy * dy);
    return u.m.map((h, i) => [i, near(i)]).filter(([i]) => u.m[i] > 0).sort((a, b) => b[1] - a[1]).map(a => a[0]);
  }
  // Takes health from those a blow reaches; everyone else in the squad is untouched. Blasts and fire (`wide`) catch the nearest half at once.
  wound(u, amt, x, y, wide) {
    if (!this.even(u)) { u.hp -= amt; return; }
    const stood = u.o >= 0 && this.phase === 'night' ? alive(u) : 0;
    let who = this.reach(u, x, y);
    while (amt > 1e-9 && who.length) { const n = wide ? Math.ceil(who.length / 2) : 1, part = amt / n; for (const i of who.slice(0, n)) { const d = Math.min(part, u.m[i]); u.m[i] = u.m[i] - d < 1e-6 ? 0 : u.m[i] - d; amt -= d; } who = who.filter(i => u.m[i] > 0); }
    u.hp = u.m.reduce((n, h) => n + h, 0); for (let i = stood - alive(u); i > 0; i--) this.body(u); if (this.even(u)) soil(this, u.x, u.y); if (u.hp > 0 && !(u.m[0] > 0)) u.cap = alive(u); // no leader left to rally them: the dead stay dead
  }
  // Heals the wounded first, worst first; then, while the leader lives, brings the fallen back one by one.
  heal(u, amt) {
    if (!this.even(u)) { u.hp = Math.min(u.max, u.hp + amt); return; }
    const f = i => u.m[i] / share(u, i), who = u.m.map((_, i) => i).filter(i => u.m[i] > 0 || !u.cap).sort((a, b) => (u.m[b] > 0) - (u.m[a] > 0) || f(a) - f(b));
    for (const i of who) { const d = Math.min(amt, share(u, i) - u.m[i]); u.m[i] += d; amt -= d; if (amt <= 0) break; }
    u.hp = who.every(i => share(u, i) - u.m[i] < 1e-6) && !u.cap ? u.max : u.m.reduce((n, h) => n + h, 0);
    if (u.hp === u.max) u.m = u.m.map((_, i) => share(u, i));
  }
  hurt(e, dmg, x = e.x + 1, y = e.y, wide = false) {
    if (e.hp <= 0 || e.k === 'auto') return;
    if (e.wardT > this.time) dmg *= 0.5; if (e.u && e.o >= 0) dmg *= 0.85 ** this.gifts.hide;
    const arm = e.u ? (UNITS[e.k].armor || 0) + (e.o >= 0 && LINE[e.k] === 'arms' ? this.players[e.o].plate * ARMOR : 0) : 0;
    if (e.u && e.o >= 0 && LINE[e.k] === 'siege') dmg *= 1 - TOUGH * this.players[e.o].frame;
    this.wound(e, Math.max(1, dmg - arm), x, y, wide);
    if (e.o !== FOE && this.time - (this.lastAlert || -99) > 9) { this.lastAlert = this.time; const [x, y] = this.mid(e); this.events.push(['alert', r2(x), r2(y)]); }
    if (e.hp <= 0) this.kill(e);
  }
  kill(e) {
    const [x, y] = this.mid(e); this.ents.delete(e.id); this.events.push(['die', r2(x), r2(y), KINDS.indexOf(e.k)]);
    if (e.o === FOE) this.kills++; if (e.u) soil(this, e.x, e.y);
    if (e.u && e.o >= 0 && this.phase === 'night' && (e.k === 'worker' || e.k === 'engineer' || e.lone)) this.body(e);
    if (!e.u && e.done && !['wall', 'gate', 'scarecrow', 'auto'].includes(e.k)) this.lost++;
    if (!e.u) {
      for (let j = e.y; j < e.y + e.s; j++) for (let i = e.x; i < e.x + e.s; i++) this.at[j * N + i] = 0;
      this.dirty = true; scatter(this, e);
      for (const it of e.q) this.refund(it);
      if (e.k === 'keep') this.finish(false);
    }
  }
  // One of your own fell here tonight. The Lich King can use it.
  body(u) { this.graves.push([u.x + this.rand() * 0.8 - 0.4, u.y + this.rand() * 0.6 - 0.3]); if (this.graves.length > 80) this.graves.shift(); }
  refund(it) { const c = it.cost || UNITS[it.k].cost, p = this.players[it.p]; p.gold += c[0]; p.wood += c[1]; p.elixir += c[2] || 0; }
  finish(won) { if (!this.over) this.over = { won, nights: won ? this.nights : Math.max(0, this.night - (this.phase === 'night' ? 1 : 0)), kills: this.kills, time: Math.round(this.time), low: this.low, lost: this.lost }; }

  acquire(u, rad, foe) {
    let best = null, bd = rad;
    const cx = u.u ? u.x : u.x + u.s / 2, cy = u.u ? u.y : u.y + u.s / 2;
    for (const e of (foe ? this.good : this.bad)) {
      if (e.hp <= 0) continue;
      let d = e.u ? Math.hypot(cx - e.x, cy - e.y) : this.dist(u, e);
      if (foe && e.u && UNITS[e.k].bait) d -= UNITS[e.k].bait; // the golem draws the eye from further away
      if (d > rad) continue;
      if (foe && (e.k === 'wall' || e.k === 'gate' || e.k === 'auto')) continue;     // only smashed when in the way
      if (foe && UNITS[u.k].siege ? e.u : !e.u) d += 1.5;
      if (d < bd && (!foe || this.clear(u.x, u.y, ...this.mid(e), 1, e.id))) { bd = d; best = e; }
    }
    return best;
  }
  // Sticks with the enemy already chosen, unless the new one is clearly closer or can be hit right now.
  settle(u, old, now) {
    if (!old || !now || old === now || old.hp <= 0 || !old.u || old.o === u.o) return now; const a = this.dist(u, old), b = this.dist(u, now), reach = UNITS[u.k].range;
    return b <= reach && a > reach || a > b + 1.2 || a > 9 ? now : old;
  }
  engage(u, e, dt) {
    const d = UNITS[u.k];
    if (this.dist(u, e) <= d.range) { u.path = null; u.still = 0; if (u.cd <= 0) this.strike(u, e); return; }
    const [x, y] = this.mid(e);
    if (u.o === FOE) { this.step1(u, x, y, dt); return; }
    if (this.clear(u.x, u.y, x, y, 0, e.id)) { u.path = null; this.step1(u, x, y, dt); } else this.go(u, x, y, 0.3, dt);
  }

  // --- unit brains -----------------------------------------------------------
  // Inside a scarecrow's circle, and able to walk to it without a long way round.
  lured(u) { return this.lure[Math.floor(u.y) * N + Math.floor(u.x)] < LURE * 1.6 && this.crows.some(e => Math.hypot(e.x + 0.5 - u.x, e.y + 0.5 - u.y) < LURE); }
  scarecrow(u, rad) {
    let best = null, bd = rad;
    for (const e of this.good) if (!e.u && e.done && e.hp > 0 && BUILDINGS[e.k].lure) { const d = this.dist(u, e); if (d < bd && this.clear(u.x, u.y, ...this.mid(e), 1, e.id)) { bd = d; best = e; } }
    return best;
  }
  thinkFoe(u, dt) {
    if (u.feast > this.time) { u.still = 0; return; } // busy eating
    u.think -= dt;
    let e = u.tg && this.ents.get(u.tg);
    if (u.think <= 0) {
      u.think = 0.5 + this.rand() * 0.2;
      const near = UNITS[u.k].range > 2 ? UNITS[u.k].range + 1 : 4;
      // Lured monsters go for the scarecrow, and only fight those standing right in their way.
      // A scarecrow does not pull anyone out of a fight they are already in.
      const busy = e && e.u && e.hp > 0 && this.dist(u, e) <= UNITS[u.k].range + 1;
      e = busy ? this.settle(u, e, this.acquire(u, near, true)) || e : this.lured(u) ? this.scarecrow(u, near) || this.acquire(u, 1.4, true) : this.settle(u, e, this.acquire(u, near, true)); u.tg = e ? e.id : 0;
    }
    if (u.k === 'lich') { this.reign(u, dt); if (e && !(e.k === 'keep' || e.k === 'wall' || e.k === 'gate') && this.dist(u, e) <= UNITS.lich.range) { if (u.cd <= 0) this.strike(u, e); e = null; } } // he never breaks his stride for soldiers
    if (e) return this.engage(u, e, dt);
    const x = Math.floor(u.x), y = Math.floor(u.y); const flow = this.lured(u) ? this.lure : this.flow; let best = -1, bf = flow[y * N + x];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      if (dx && dy && (this.blocked(nx, y, 1) || this.blocked(x, ny, 1))) continue;
      const f = flow[ny * N + nx]; if (f < bf) { bf = f; best = ny * N + nx; }
    }
    if (best < 0) return;
    const b = this.at[best] && this.ents.get(this.at[best]);
    if (b && b.k !== 'auto') return this.engage(u, b, dt);
    this.step1(u, best % N + 0.5, Math.floor(best / N) + 0.5, dt);
  }
  // The Lich King makes no army of his own: he raises your dead. Every body near him stands up as one Bone guard, up to four to a pack,
  // so the more of your people fall around him, the more he has. When angry his cold also puts torches out.
  reign(u, dt) {
    const m = mood(u); if (m > (u.mood || 0)) { u.mood = m; u.sum = Math.min(u.sum ?? 5, 1); this.events.push(['rage', r2(u.x), r2(u.y), m]); }
    u.sum = (u.sum ?? 5) - dt;
    if (u.sum <= 0) {
      u.sum = RAISE[m]; let packs = Math.min(HORDE - this.bad.filter(e => e.risen && e.hp > 0).length, 2 + m + this.players.length - 1);
      let near = this.graves.filter(([x, y]) => Math.hypot(x - u.x, y - u.y) < CALL).sort((a, b) => Math.hypot(a[0] - u.x, a[1] - u.y) - Math.hypot(b[0] - u.x, b[1] - u.y));
      while (packs-- > 0 && near.length) {
        const [x, y] = near[0], pack = near.filter(b => Math.hypot(b[0] - x, b[1] - y) < 2.5).slice(0, SQUAD.spear), gone = new Set(pack); near = near.filter(b => !gone.has(b)); this.graves = this.graves.filter(b => !gone.has(b));
        const s = this.addUnit('spear', FOE, ...this.freeSpot(x, y)); if (this.might > 1) s.max = Math.round(s.max * this.might);
        s.m = Array.from({ length: SQUAD.spear }, (_, i) => i < pack.length ? share(s, i) : 0); s.hp = s.m.reduce((n, h) => n + h, 0); s.risen = true; this.events.push(['rise', r2(s.x), r2(s.y), s.id, r2(u.x), r2(u.y)]);
      }
      if (!near.length) u.sum = Math.min(u.sum, 4); // nobody left to call: he listens again soon
    }
    if (!m) return; u.snuff = (u.snuff ?? 4) - dt;
    if (u.snuff <= 0) { u.snuff = SNUFF.every - m * 2; this.events.push(['snuff', r2(u.x), r2(u.y), SNUFF.r, SNUFF.dur]); for (const o of this.good) if (o.u && o.hp > 0 && Math.hypot(o.x - u.x, o.y - u.y) < SNUFF.r) this.chill(o, 2.5, 0.65); }
  }
  // Nothing left to fight tonight, so the sun may be called up early.
  quiet() { return this.phase === 'night' && !this.queue.length && ![...this.ents.values()].some(e => e.o === FOE && e.hp > 0); }
  dropFor(u) {
    let best = null, bd = 1e9;
    for (const b of this.good) if (!b.u && b.done && b.hp > 0 && BUILDINGS[b.k].drop) { const d = this.dist(u, b); if (d < bd) { bd = d; best = b; } }
    return best;
  }
  // --- engineers and traps ----------------------------------------------------
  // Mends whatever is most broken close by; with nothing to mend he lays traps: around his post if that is out in the field,
  // or by day on the side the next attack comes from.
  tinker(u, dt) {
    u.think -= dt; let e = u.tg && this.ents.get(u.tg); const worn = e => e.hp > 0 && (e.u ? (MACHINES.has(e.k) && e.hp < e.max) : e.done && e.k !== 'auto' && e.hp < e.max);
    if (u.think <= 0 || !e || !worn(e)) { u.think = 0.6; e = null; let worst = 1; for (const a of this.good) if (a !== u && worn(a) && this.dist(u, a) < 9 && a.hp / a.max < worst) { worst = a.hp / a.max; e = a; } u.tg = e ? e.id : 0; }
    if (e) {
      u.spot = null; if (this.dist(u, e) > UNITS.engineer.range) this.go(u, ...this.mid(e), 0.4, dt); else { u.path = null; u.still = 0; u.act = 0.2; e.hp = Math.min(e.max, e.hp + UNITS.engineer.fix * (e.u ? 0.6 : 1) * dt); e.healT = this.time + 0.3; }
      return true;
    }
    if (u.ord.t !== 'idle') return false; u.lay = (u.lay ?? 2) - dt; const home = u.home || [u.x, u.y], K = this.keeps.reduce((a, k) => Math.hypot(k.x + 2 - home[0], k.y + 2 - home[1]) < Math.hypot(a.x + 2 - home[0], a.y + 2 - home[1]) ? k : a, this.keeps[0]), out = Math.hypot(K.x + 2 - home[0], K.y + 2 - home[1]) > 9;
    const safe = (this.phase === 'day' && (out || this.left > 12)) || out && !this.bad.some(b => b.hp > 0 && Math.hypot(b.x - u.x, b.y - u.y) < 7);
    if (!safe) { u.spot = null; return false; }
    if (!u.spot) {
      if (u.lay > 0 || this.traps.filter(t => t.by === u.id).length >= LAID_MAX) return false; u.lay = 1.5;
      const a = sideAngle(this.sides[u.id % this.sides.length]), [cx, cy] = out ? home : [K.x + 2 + Math.cos(a) * 10, K.y + 2 + Math.sin(a) * 10], w = this.rand() * 6.283, r = 0.6 + this.rand() * 3.2, x = Math.floor(cx + Math.cos(w) * r), y = Math.floor(cy + Math.sin(w) * r);
      if (!this.trapFits(x, y)) return false; u.spot = [x + 0.5, y + 0.5]; u.dig = 0; u.path = null;
    }
    const [x, y] = u.spot; if (Math.hypot(x - u.x, y - u.y) > 0.9) { if (this.go(u, x, y, 0.8, dt) && Math.hypot(x - u.x, y - u.y) > 1.6 || u.still > 1) { u.spot = null; u.lay = 4; } return true; }
    u.path = null; u.still = 0; u.act = 0.2; u.dig += dt; if (u.dig < 2) return true;
    const mine = k => this.traps.filter(t => t.by === u.id && t.k === k).length; if (this.trapFits(Math.floor(x), Math.floor(y))) this.layTrap(TRAP_KEYS.reduce((a, k) => mine(k) < mine(a) ? k : a), u.o, Math.floor(x), Math.floor(y), u.id); u.spot = null; u.lay = 3; return true;
  }
  trapFits(x, y) { return x > 0 && y > 0 && x < N - 1 && y < N - 1 && !this.blocked(x, y) && !this.at[y * N + x] && (this.t[y * N + x] === GROUND || this.t[y * N + x] === ROAD) && !this.traps.some(t => t.x === x && t.y === y); }
  layTrap(k, p, x, y, by) { const good = by > 0, d = TRAPS[k]; this.traps.push({ id: ++this.trapId, k, p, x, y, by, n: good ? d.uses : Math.ceil(d.uses * HAND), pow: good ? 1 : HAND, at: this.time + (good ? 0 : 2), cd: 0 }); this.events.push(['trap', x + 0.5, y + 0.5, TRAP_KEYS.indexOf(k), 0]); }
  springTraps() {
    for (const t of this.traps) {
      if (t.at > this.time || t.cd > this.time) continue; const x = t.x + 0.5, y = t.y + 0.5, d = TRAPS[t.k]; if (!this.bad.some(e => e.u && e.hp > 0 && Math.hypot(e.x - x, e.y - y) < 0.6)) continue;
      t.n--; t.cd = this.time + (d.hold ? d.hold + 1 : 1.4); this.events.push(['trap', x, y, TRAP_KEYS.indexOf(t.k), 1]);
      this.blast(x, y, d.r, false, o => { if (!o.u) return; if (d.hold) this.chill(o, d.hold * t.pow, UNITS[o.k].boss || o.chief ? 0.6 : 0.05); if (d.burn) o.fireT = this.time + BURN.secs; this.hurt(o, d.dmg * t.pow, x, y, true); });
    }
    if (this.traps.some(t => t.n <= 0)) this.traps = this.traps.filter(t => t.n > 0);
  }
  thinkUnit(u, dt) {
    const o = u.ord, soldier = u.k !== 'worker', care = UNITS[u.k].heal || UNITS[u.k].fix;
    if (UNITS[u.k].fix) { if ((o.t === 'idle' || o.t === 'amove') && this.tinker(u, dt)) return; } else
    if (care && (o.t === 'idle' || o.t === 'amove')) {
      u.think -= dt; let e = u.tg && this.ents.get(u.tg);
      if (u.think <= 0 || !e || e.hp >= this.top(e) - 1e-6) {
        u.think = 0.5; e = null; let worst = 1;
        for (const a of this.good) if (a.u && a !== u && a.hp > 0 && a.hp < this.top(a) - 1e-6 && Math.hypot(a.x - u.x, a.y - u.y) < 7) { const f = a.hp / a.max; if (f < worst) { worst = f; e = a; } }
        u.tg = e ? e.id : 0;
      }
      if (e) {
        if (this.dist(u, e) > UNITS[u.k].range) this.go(u, e.x, e.y, 0.5, dt);
        else { u.path = null; u.still = 0; u.act = 0.2; this.heal(e, care * dt); e.healT = this.time + 0.3; }
        return;
      }
    }
    if (o.t === 'idle' || o.t === 'amove') {
      if (soldier && !care) {
        if (o.t === 'idle' && u.home && Math.hypot(u.x - u.home[0], u.y - u.home[1]) > 11) { u.ord = { t: 'move', x: u.home[0], y: u.home[1] }; u.tg = 0; return; }
        u.think -= dt; let e = u.tg && this.ents.get(u.tg);
        if (u.think <= 0) { u.think = 0.35; e = this.settle(u, e, this.acquire(u, Math.max(6.5, UNITS[u.k].range + 1), false)); u.tg = e ? e.id : 0; }
        if (e) return this.engage(u, e, dt);
      }
      if (o.t === 'amove') { if (this.go(u, o.x, o.y, o.back ? 1.5 : 0.2, dt)) { u.ord = { t: 'idle' }; if (!o.back) u.home = [u.x, u.y]; } }
      else if (soldier && u.home && Math.hypot(u.x - u.home[0], u.y - u.home[1]) > 1.6) { if (this.go(u, ...u.home, 1, dt)) u.home = [u.x, u.y]; }
      return;
    }
    if (o.t === 'move') { if (this.go(u, o.x, o.y, 0.2, dt)) { u.ord = { t: 'idle' }; u.home = [u.x, u.y]; } return; }
    if (o.t === 'attack') { const e = this.ents.get(o.id); if (!e) { u.ord = { t: 'idle' }; return; } return this.engage(u, e, dt); }
    if (o.t === 'gather') {
      if (u.load >= CARRY || (u.load && u.loadK !== o.k)) {
        const b = this.dropFor(u); if (!b) return;
        if (this.dist(u, b) < 1.15) {
          const p = this.players[u.o], k = u.loadK === GOLD ? 'gold' : u.loadK === ELIXIR ? 'elixir' : 'wood'; b.spare = b.k === 'store' ? (b.spare || 0) + u.load * (brisk(b) - 1) : 0; const extra = Math.floor(b.spare + 1e-6); b.spare -= extra; p[k] += u.load + extra;
          u.load = 0; u.path = null;
        } else this.go(u, ...this.mid(b), 0.5, dt);
        return;
      }
      if (this.t[o.i] !== o.k) {
        const i = this.nearTile(o.i % N + 0.5, Math.floor(o.i / N) + 0.5, o.k, 9); u.ct = 0; u.path = null;
        if (i < 0) { u.ord = u.load ? { t: 'gather', i: o.i, k: 0 } : { t: 'idle' }; return; }
        o.i = i;
      }
      const x = o.i % N + 0.5, y = Math.floor(o.i / N) + 0.5;
      if (Math.hypot(x - u.x, y - u.y) > 1.5) {
        // a buried tile: switch to one that can be reached
        if (u.path && u.pi >= u.path.length && u.still > 0.8) { const j = this.nearTile(u.x, u.y, o.k, 6); u.still = 0; u.path = null; if (j >= 0) o.i = j; }
        this.go(u, x, y, 0.3, dt); return;
      }
      u.path = null; u.still = 0; u.ct += dt * (1 + 0.25 * this.gifts.picks) * this.more('picks'); u.act = 0.2;
      if (u.ct >= GATHER_TIME) {
        u.ct = 0; const got = Math.min(CARRY, this.amt[o.i]); u.load = got; u.loadK = o.k; this.amt[o.i] -= got;
        if (!this.amt[o.i]) { this.t[o.i] = GROUND; this.tileChanges.push([o.i, GROUND]); this.dirty = true; }
      }
      return;
    }
    if (o.t === 'build') {
      const b = this.ents.get(o.id);
      if (!b || (b.done && (b.hp >= b.max || b.k === 'auto'))) {
        let next = null, nd = 10;
        for (const e of this.good) if (!e.u && !e.done && !BUILDINGS[e.k].self && e.o === u.o && e.hp > 0) { const d = this.dist(u, e); if (d < nd) { nd = d; next = e; } }
        u.path = null; u.ord = next ? { t: 'build', id: next.id, was: o.was } : o.was || { t: 'idle' };
        return;
      }
      if (this.dist(u, b) > 1.25) {
        if (u.path && u.pi >= u.path.length && u.still > 1) { u.still = 0; u.ord = o.was || { t: 'idle' }; }
        this.go(u, ...this.mid(b), 0.3, dt); return;
      }
      u.path = null; u.still = 0; u.act = 0.2;
      const time = BUILDINGS[b.k].time;
      if (!b.done) {
        this.raiseUp(b, dt);
      } else b.hp = Math.min(b.max, b.hp + 14 * dt);
    }
  }
  // It takes from the tiles around it first and its own last. It wears out after its 250, or more with upgrades; if the material is gone sooner, it packs up and returns part of its cost.
  // An upgraded one wastes less: it draws the same from the ground over its whole life, so the ground lasts as much longer as it does.
  gatherAuto(b, dt) {
    const own = b.y * N + b.x; b.res = b.res || this.t[own]; b.think += dt * (1 + 0.25 * this.gifts.picks) * brisk(b); if (b.think < AUTO_TIME) return; b.think = 0;
    let i = -1; for (let y = Math.max(0, b.y - REACH); y <= Math.min(N - 1, b.y + REACH); y++) for (let x = Math.max(0, b.x - REACH); x <= Math.min(N - 1, b.x + REACH); x++) { const j = y * N + x; if (j !== own && this.t[j] === b.res && this.amt[j] > 0) i = j; }
    if (i < 0 && this.t[own] === b.res && this.amt[own] > 0) i = own;
    const spent = () => { this.say(b.o, `${RIG[b.res]?.name || 'An auto collector'} ran out and packed up`); this.tearDown(b, b.o); };
    if (i < 0) return spent();
    const first = BUILDINGS.auto.hp, got = b.lv ? Math.min(AUTO_LOAD, b.hp) : Math.min(AUTO_LOAD, this.amt[i], b.hp); b.dug = (b.dug || 0) + got * first / (first + GROW.auto.life * b.lv); const dig = Math.min(this.amt[i], Math.floor(b.dug + 1e-6)); b.dug -= dig; this.amt[i] -= dig; this.players[b.o][b.res === GOLD ? 'gold' : b.res === ELIXIR ? 'elixir' : 'wood'] += got; b.hp -= got;
    if (!this.amt[i]) { this.t[i] = GROUND; this.tileChanges.push([i, GROUND]); this.dirty = true; }
    if (b.hp <= 0) { this.say(b.o, `${RIG[b.res].name} wore out`); this.kill(b); } else if (i === own && !this.amt[i]) spent();
  }
  raiseUp(b, dt) {
    const time = BUILDINGS[b.k].time; b.prog += dt / time; b.hp = Math.min(b.max, b.hp + b.max * 0.9 * dt / time);
    if (b.prog >= 1 - 1e-9) { b.done = true; b.prog = 1; if (b.k === 'auto') b.hp = b.max; this.dirty = true; this.events.push(['built', r2(b.x + b.s / 2), r2(b.y + b.s / 2), KINDS.indexOf(b.k)]); }
  }
  thinkBuilding(b, dt) {
    const d = crewed(b.k, b.guard);
    if (!b.done) { if (d.self) this.raiseUp(b, dt); return; }
    if (b.rise > 0 && (b.rise -= dt) <= 0) this.grow(b);
    if (d.auto) return this.gatherAuto(b, dt);
    if (b.fit > 0 && CREWS[b.k] && (b.fit -= dt) <= 0) { b.fit = 0; b.guard = (b.guard || 0) + 1; this.events.push(['built', b.x + 0.5, b.y, KINDS.indexOf(b.k)]); }
    if (d.dmg) {
      b.cd -= dt; b.think -= dt;
      if (b.cd <= 0 && b.think <= 0) { b.think = 0.2; const e = this.acquire(b, d.range, false); if (e) this.strike(b, e); }
    }
    if (b.k === 'keep') this.watch(b, dt);
    const it = b.q[0]; if (!it) return;
    const def = UNITS[it.k] || TECH[it.k]; const quick = (it.to ? 0.6 : 1) / (UNITS[it.k] ? (1 + 0.3 * this.gifts.drill) * brisk(b) : brisk(b)); it.at += dt / ((def.time || TECH_TIME) * quick);
    if (UNITS[it.k] && !it.door && (1 - it.at) * def.time * quick <= DOOR) { it.door = true; this.events.push(['door', b.id, it.p]); }
    if (it.at < 1) return;
    b.q.shift();
    if (it.to) { const [x, y] = this.freeSpot(b.x + b.s / 2 + (this.rand() - 0.5) * b.s, b.y + b.s + 0.5), u = this.addUnit(it.k, it.p, x, y); u.lone = true; u.join = it.to; u.paid = it.cost; u.max = u.hp = Math.round(u.max * 0.6); this.events.push(['ready', r2(x), r2(y), it.p]); return; }
    if (TECH[it.k]) { this.players[it.p][it.k]++; this.say(it.p, def.name + ' ready'); return; }
    // Soldiers gather at the building's own point, or else at the keep's. Collectors only follow a point set on a resource.
    const to = b.rally || this.players[it.p].flag, go = to && (it.k !== 'worker' || to.i >= 0) ? to : null;
    const [rx, ry] = go ? [go.x, go.y] : [b.x + b.s / 2, b.y + b.s + 1.5];
    const spot = this.freeSpot(b.x + b.s / 2 + (this.rand() - 0.5) * b.s, b.y + b.s + 0.5);
    const u = this.addUnit(it.k, it.p, spot[0], spot[1]);
    this.events.push(['ready', r2(u.x), r2(u.y), it.p]);
    if (go && it.k === 'worker') u.ord = { t: 'gather', i: go.i, k: go.k };
    else u.ord = { t: 'amove', x: rx, y: ry };
  }
  // A new commander walks out to the squad that lost one. Once there, the fallen can be healed back again.
  rejoin(u, dt) {
    let s = this.ents.get(u.join);
    if (!s || s.hp <= 0 || !s.cap) { // that squad is gone: another in need, or else the gold comes back
      s = null; for (const e of this.good) if (e.u && e.o === u.o && e.k === u.k && e.cap && e.hp > 0 && !this.due.has(e.id) && (!s || this.dist(u, e) < this.dist(u, s))) s = e;
      if (!s) { this.ents.delete(u.id); this.events.push(['join', u.id, 0]); this.refund({ k: u.k, p: u.o, cost: u.paid }); return this.say(u.o, 'That squad is gone. The commander was paid back'); }
      u.join = s.id; this.due.add(s.id); u.path = null;
    }
    const near = this.dist(u, s); if (near > 0.8 && !(this.go(u, s.x, s.y, 0.6, dt) && near < 2.5)) return;
    this.even(s); s.cap = 0; s.m[0] = share(s, 0); s.hp = s.m.reduce((n, h) => n + h, 0); this.ents.delete(u.id); this.events.push(['join', u.id, s.id]);
  }
  freeSpot(x, y) {
    for (let r = 0; r < 14; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
      const tx = Math.floor(x) + i, ty = Math.floor(y) + j; if (!this.blocked(tx, ty)) return [tx + 0.5, ty + 0.5];
    }
    return [x, y];
  }

  // --- nights ----------------------------------------------------------------
  // How far the monsters have come by tonight. A long mission climbs in small steps: the last of its nights is as hard as
  // the `peak`th night of an ordinary match.
  stage() { const p = this.plan?.peak; return p ? 1 + (p - 1) * (this.night - 1) / (this.nights - 1) : this.night; }
  bossNight() { return !!this.boss && (this.endless ? this.night % this.nights === 0 : this.night === this.nights); }
  // Endless matches would run the map dry, so every dawn some of what was gathered comes back, where nothing stands in the way.
  regrow() {
    const us = [...this.ents.values()].filter(e => e.u), gone = this.veins.filter(([i, k]) => this.t[i] === GROUND || this.t[i] === k && k !== TREE);
    for (const [i, k, full] of gone) {
      if (this.t[i] === k) { this.amt[i] = Math.min(full, this.amt[i] + full * 0.3); continue; }
      const x = i % N, y = Math.floor(i / N); if (this.rand() > 0.35 || us.some(u => Math.abs(u.x - x - 0.5) < 1.3 && Math.abs(u.y - y - 0.5) < 1.3)) continue;
      let near = false; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (this.at[(y + b) * N + x + a]) near = true; if (near) continue;
      this.t[i] = k; this.amt[i] = full; this.tileChanges.push([i, k]); this.dirty = true;
    }
  }
  pickSides() {
    if (this.plan?.sides) { const l = this.plan.sides; this.sides = l[Math.min(l.length - 1, this.plan.peak ? Math.floor(this.night * l.length / this.nights) : this.night)]; return; }
    const n = this.night + 1, count = n < 3 ? 1 : n < 5 ? 2 : n < 7 ? 3 : 4, turn = this.rand() < 0.5 ? 0 : 1, all = [0, 2, 4, 6].map(d => d + turn); // never two fronts side by side
    for (let i = 3; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
    this.sides = all.slice(0, count);
  }
  // Open tiles near the map's edge, along one front, from which the keep can be reached.
  frontTiles(d) {
    if (this.dirty) this.buildFlow();
    const a = sideAngle(d), out = [];
    for (let deep = 1; deep < N / 2 - 12 && (deep < 3 || out.length < 12); deep++) for (let y = deep - 1; y <= N - deep; y++) for (let x = deep - 1; x <= N - deep; x++) {
      if (Math.min(x, y, N - 1 - x, N - 1 - y) !== deep - 1) continue;
      const off = Math.atan2(y + 0.5 - N / 2, x + 0.5 - N / 2) - a; if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > FRONT) continue;
      if (!this.blocked(x, y, 1) && this.flow[y * N + x] < 1e9) out.push([x + 0.5, y + 0.5]);
    }
    return out;
  }
  spawnAt(k, x, y) {
    if (this.blocked(Math.floor(x), Math.floor(y), 1)) return;
    const u = this.addUnit(k, FOE, x, y); return u;
  }
  // What is odd about tonight: 0, or one more than its place in OMENS.
  tonight() { return this.phase === 'night' && this.omen && (this.omen.night === this.night || this.omen.night === 0) ? OMEN_KEYS.indexOf(this.omen.kind) + 1 : 0; }
  startNight() {
    this.phase = 'night'; this.night++; this.graves = []; this.left = NIGHT; const odd = OMEN_KEYS[this.tonight() - 1]; this.events.push(['night', this.night, this.tonight()]);
    // Past the seventh night an endless wave keeps growing by a tenth each night. A phone can only show so many
    // monsters, so from there most of the growth goes into how tough they are (`might`).
    const n = this.stage() + this.from, most = this.endless ? this.nights : n, m = Math.min(n, most), past = n - m; this.might = 1.08 ** past;
    let budget = (5 + 5 * m + 4.6 * m * m) * (0.55 + 0.45 * this.players.length) * this.hard * (1 + 0.02 * Math.min(10, past)) * (odd === 'blood' ? 1.4 : 1); const list = [];
    while (budget > 0) {
      const r = this.rand(), own = this.plan?.pool;
      const k = UNITS[odd] ? odd : own ? pick(own.filter(p => this.stage() + 1e-6 >= (p[2] || 1)), r) : n >= 5 && r < 0.06 ? 'behemoth' : n >= 3 && r < 0.12 ? 'brute' : n >= 4 && r < 0.19 ? 'acolyte' : n >= 3 && r < 0.29 ? 'rider' : n >= 3 && r < 0.4 ? 'hound' : n >= 2 && r < 0.58 ? 'bones' : 'ghoul';
      budget -= { behemoth: 4.5, brute: 5, hound: 2.6, acolyte: 2.2, rider: 2.2, bones: 1.2 }[k] || 1; list.push(k);
    }
    this.fronts = this.sides.map(d => this.frontTiles(d));
    this.queue = list.map((k, i) => ({ k, at: i / list.length * NIGHT * 0.6, side: this.sides[this.plan?.turn ? Math.floor(i / list.length * this.sides.length) : i % this.sides.length] }));
    if (this.bossNight()) { this.queue.push({ k: this.boss, chief: true, at: 8, side: this.sides[0] }); (this.plan?.guard || []).forEach((k, i) => this.queue.push({ k, chief: true, at: 11 + i * 3, side: this.sides[(i + 1) % this.sides.length] })); }
  }
  spawnDue() {
    const el = NIGHT - this.left;
    this.queue = this.queue.filter(q => {
      if (q.at > el) return true;
      const tiles = this.fronts[this.sides.indexOf(q.side)], [x, y] = tiles?.length ? tiles[Math.floor(this.rand() * tiles.length)] : this.freeSpot(...edgePoint(sideAngle(q.side), N / 2 - 1));
      const u = this.addUnit(q.k, FOE, x, y); if (this.might > 1) u.max = u.hp = Math.round(u.max * this.might);
      if (q.chief && q.k !== 'lich') { u.chief = true; u.max = u.hp = CHIEF; this.events.push(['boss']); }
      if (q.k === 'lich') { u.chief = true; u.max = u.hp = Math.round(u.max * (0.5 + 0.5 * this.players.length) * this.hard); this.events.push(['boss']); }
      return false;
    });
  }

  countSupply() {
    const cap = SUPPLY_CAP[this.players.length - 1];
    this.due = new Set(); // squads with a commander on the way
    for (const p of this.players) { p.used = 0; p.cap = 0; p.altars = 0; p.draw = 0; p.tents = 0; }
    for (const e of this.ents.values()) {
      if (e.lone) { this.due.add(e.join); continue; }
      if (e.u) { if (e.o >= 0) this.players[e.o].used += UNITS[e.k].supply; continue; }
      if (e.done && e.o >= 0) { if (e.k === 'altar') { this.players[e.o].altars++; this.players[e.o].draw += brisk(e); } if (e.k === 'tent') this.players[e.o].tents++; }
      const s = e.done && BUILDINGS[e.k].supply && BUILDINGS[e.k].supply + (GROW[e.k].room || 0) * e.lv;
      if (s) { if (e.o < 0) for (const p of this.players) p.cap += s; else this.players[e.o].cap += s; }
      for (const it of e.q) if (it.to) this.due.add(it.to); else if (UNITS[it.k]) this.players[it.p].used += UNITS[it.k].supply;
    }
    for (const p of this.players) p.cap = Math.min(cap, p.cap);
  }

  step() {
    if (this.over) return;
    if (this.time === 0) this.gifted = this.gifted.filter(g => !g.out);
    const dt = DT; this.time += dt; this.left -= dt; for (const k in this.jobs) if ((this.jobs[k] -= dt) <= 0) this.finishWork(k);
    for (const k of this.keeps) this.low = Math.min(this.low, Math.max(0, k.hp / k.max));
    this.good = []; this.bad = [];
    for (const e of this.ents.values()) (e.o === FOE ? this.bad : this.good).push(e);
    if (this.phase === 'night') {
      this.spawnDue();
      const boss = this.bossNight() && (this.queue.length || this.bad.some(e => e.chief));
      if (this.left <= 0) {
        if (boss) this.left = 0;
        else if (this.night >= this.nights && !this.endless) return this.finish(true);
        else { this.phase = 'day'; this.left = this.day; this.pickSides(); if (this.veins) this.regrow(); if (this.endless) { if (this.players.length === 1 && this.night % GIFT_EVERY === 0) this.owed++; } this.events.push(['dawn', this.night]); }
      }
    } else if (this.left <= 0) this.startNight();
    if (this.dirty) this.buildFlow();
    for (const p of this.players) { p.medCd = Math.max(0, p.medCd - dt); if (p.altars) p.mana = Math.min(100, p.mana + dt * ((1 + 0.6 * p.altars) * p.draw / p.altars) * (1 + 0.5 * this.gifts.well)); }
    this.runZones(dt); this.arrive(); this.springTraps();
    for (const e of [...this.good, ...this.bad]) {
      if (e.hp <= 0) continue;
      if (!e.u) { this.thinkBuilding(e, dt); continue; }
      e.vx = (e.x - (e.qx ?? e.x)) / dt; e.vy = (e.y - (e.qy ?? e.y)) / dt; e.qx = e.x; e.qy = e.y;
      e.cd -= dt * Math.max(0.25, this.cold(e)); e.act = Math.max(0, e.act - dt); this.momentum(e, dt);
      if (e.fireT > this.time) { if (e.iceT > this.time) e.fireT = 0; else { this.wound(e, BURN.dps * dt, e.x + 1, e.y, true); if (e.hp <= 0) { this.kill(e); continue; } } } // a blizzard puts it out
      if (e.slip) { this.squeeze(e, dt); continue; }
      if (this.blocked(Math.floor(e.x), Math.floor(e.y), e.o === FOE)) { const s = this.freeSpot(e.x, e.y); e.x = s[0]; e.y = s[1]; e.path = null; }
      if (e.o === FOE) {
        if (this.phase === 'day' && !UNITS[e.k].boss) { this.wound(e, e.max * 0.07 * dt, e.x + 1, e.y, true); if (e.hp <= 0) { this.kill(e); continue; } } // dawn burns them
        this.thinkFoe(e, dt);
      } else if (e.lone) this.rejoin(e, dt); else this.thinkUnit(e, dt);
      if (this.over) return;
    }
    stepFolk(this, dt, N); this.separate(); this.countSupply();
  }
  // Dropped spells and medipacks that are still working.
  runZones(dt) {
    this.zones = this.zones.filter(z => z.end > this.time);
    for (const z of this.zones) {
      if (z.at > this.time) continue; // still falling
      if (z.k === 'fire') { const now = z.hit ? 0 : 36; z.hit = 1; this.blast(z.x, z.y, z.r, false, o => { const n = (now + 13 * dt) * (o.u && UNITS[o.k].boss ? 4 / 3 : 1); if (o.u) this.wound(o, n, z.x, z.y, true); else o.hp -= n; if (o.hp <= 0 && this.ents.has(o.id)) this.kill(o); });
        for (const o of [...this.good]) if (o.u && o.hp > 0 && Math.hypot(o.x - z.x, o.y - z.y) < z.r) { this.wound(o, (now + 13 * dt) * SINGE * (o.wardT > this.time ? 0.5 : 1), z.x, z.y, true); if (o.hp <= 0 && this.ents.has(o.id)) this.kill(o); } } // the blast, then the flames; your own troops are only singed
      else if (z.k === 'frost') for (const o of this.ents.values()) { if (o.u && Math.hypot(o.x - z.x, o.y - z.y) < z.r) { this.chill(o, 0.3, o.o === FOE ? 0.08 : 0.75); o.iceT = this.time + 0.3; } }
      else if (z.k === 'medipack') for (const o of this.good) if (o.u && o.hp > 0 && o.hp < this.top(o) - 1e-6 && Math.hypot(o.x - z.x, o.y - z.y) < z.r) { this.heal(o, 14 * dt); o.healT = this.time + 0.3; }
    }
    this.tentT = (this.tentT || 0) - dt;
    if (this.tentT <= 0) {
      const huts = this.good.filter(e => !e.u && e.done && e.hp > 0 && BUILDINGS[e.k].mend); // several huts do not add up
      if (huts.length) for (const b of this.good) if (!b.u && b.done && b.hp > 0 && b.hp < b.max && b.k !== 'auto') { const best = Math.max(0, ...huts.filter(h => { const [x, y] = this.mid(h); return this.dist({ x, y }, b) - 0.35 < BUILDINGS[h.k].mend; }).map(brisk)); if (best) { b.hp = Math.min(b.max, b.hp + b.max * MEND * 0.5 * best); b.healT = this.time + 0.6; } }
      this.tentT = 0.5; for (const b of this.good) if (b.k === 'tent' && b.done) for (const o of this.good) if (o.u && o.hp > 0 && o.hp < this.top(o) - 1e-6 && this.dist(o, b) < 4.5) { this.heal(o, 2 * brisk(b)); o.healT = this.time + 0.5; } }
  }
  cast(p, k, x, y) {
    const d = SPELLS[k], pl = this.players[p];
    if (pl.stock[k] > 0) { if (k === 'medipack' && pl.medCd > 0) return this.say(p, 'The next medipack is not ready'); pl.stock[k]--; if (d.gold) pl.medCd = 5; } // brought along: free
    else if (!(d.needs === 'tent' ? pl.tents : pl.altars)) return this.say(p, 'Needs a ' + BUILDINGS[d.needs].name.toLowerCase());
    else if (d.gold) { if (pl.medCd > 0) return this.say(p, 'The next medipack is not ready'); if (pl.gold < d.gold) return this.say(p, 'Not enough gold'); pl.gold -= d.gold; pl.medCd = 5; }
    else { if (pl.mana < d.mana) return this.say(p, 'Not enough mana'); pl.mana -= d.mana; }
    this.events.push(['cast', r2(x), r2(y), SPELL_KEYS.indexOf(k)]);
    if (k === 'rage' || k === 'ward') { for (const o of this.ents.values()) if (o.u && o.o !== FOE && Math.hypot(o.x - x, o.y - y) < d.r) o[k + 'T'] = this.time + d.dur; }
    else { if (d.max) { const l = this.zones.filter(z => z.k === k && z.p === p); if (l.length >= d.max) l[0].end = 0; } this.zones.push({ k, p, x, y, r: d.r, at: this.time + (d.fall || 0), end: this.time + (d.fall || 0) + d.dur }); } // only so many lights each: the oldest goes out
  }
  // Swap a finished or half-built wall for a gate or tower, with no gap in the line.
  swapWall(p, old, k) {
    const keep = old.hp / old.max; this.ents.delete(old.id);
    const b = this.addBuilding(k, p, old.x, old.y, k === 'gate' && old.done, Math.max(old.lv, this.works.walls)); if (b.done) b.rise = old.rise; b.hp = Math.max(b.done ? 1 : b.hp, b.max * keep * (b.done ? 1 : 0.7));
    if (b.done) this.events.push(['built', r2(b.x + 0.5), r2(b.y + 0.5), KINDS.indexOf(k)]);
    return b;
  }
  separate() {
    const cells = new Map(), us = [];
    for (const e of this.ents.values()) if (e.u) { us.push(e); const k = Math.floor(e.y) * N + Math.floor(e.x); const c = cells.get(k); if (c) c.push(e); else cells.set(k, [e]); }
    for (const a of us) {
      const cx = Math.floor(a.x), cy = Math.floor(a.y);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const b of cells.get((cy + j) * N + cx + i) || []) {
        if (b.id <= a.id || a.slip || b.slip) continue;
        // workers on a job slip past each other, so they never jam at a mine
        if (a.ord.t === 'gather' && b.ord.t === 'gather') continue;
        const min = a.o === b.o && SQUAD[a.k] && SQUAD[b.k] ? (room(a) + room(b)) / 2 : (big(a) + big(b)) / 2; // squads on one side keep apart; enemies close right in
         let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= min) continue;
        if (d < 0.01) { dx = this.rand() - 0.5; dy = this.rand() - 0.5; d = Math.hypot(dx, dy) + 0.01; }
        const p = (min - d) * 0.22; this.nudge(a, -dx / d * p, -dy / d * p); this.nudge(b, dx / d * p, dy / d * p);
      }
    }
  }
  nudge(u, dx, dy) { if (!this.blocked(Math.floor(u.x + dx), Math.floor(u.y + dy), u.o === FOE)) { u.x += dx; u.y += dy; } }

  // --- player commands: everything here is untrusted input -------------------
  cmd(p, c) {
    const pl = this.players[p]; if (!pl || this.over || !c || typeof c !== 'object') return;
    const mine = (Array.isArray(c.ids) ? c.ids.slice(0, 120) : []).map(i => this.ents.get(i)).filter(u => u && u.u && u.o === p && !u.lone);
    const num = v => Number.isFinite(v) && v >= 0 && v < N;
    const give = (u, ord) => { u.ord = ord; u.path = null; u.still = 0; u.tg = 0; u.ct = 0; u.home = null; };
    const pay = cost => {
      if (pl.gold < cost[0]) { this.say(p, 'Not enough gold'); return false; }
      if (pl.wood < cost[1]) { this.say(p, 'Not enough wood'); return false; }
      if (pl.elixir < (cost[2] || 0)) { this.say(p, 'Not enough elixir. Send collectors to a pink spring'); return false; }
      pl.gold -= cost[0]; pl.wood -= cost[1]; pl.elixir -= cost[2] || 0; return true;
    };
    const job = u => u.ord.t === 'gather' ? u.ord : u.ord.was;
    const b = this.ents.get(c.id);
    const usable = b && !b.u && b.done && (b.o === p || b.o === -2);
    switch (c.t) {
      case 'move': case 'amove':
        if (!num(c.x) || !num(c.y)) return;
        mine.forEach((u, i) => { const r = 0.92 * Math.sqrt(i), a = i * 2.4; give(u, { t: c.t, x: Math.max(0.5, Math.min(N - 0.5, c.x + Math.cos(a) * r)), y: Math.max(0.5, Math.min(N - 0.5, c.y + Math.sin(a) * r)) }); });
        return;
      case 'shift': { // moving a free building, before time starts
        const g = this.time === 0 && this.gifted.find(q => q.work === c.w); if (!g || !Number.isInteger(c.x) || !Number.isInteger(c.y)) return; const old = [g.x, g.y, g.up], out = g.out;
        this.pickUp(g); const ok = this.fits(g, c.x, c.y, c.up ? 1 : 0); if (ok || !out) this.putDown(g, ...(ok ? [c.x, c.y, c.up ? 1 : 0] : old)); if (ok) g.own = true; this.countSupply(); return;
      }
      case 'place': if (this.time === 0) { this.placeRest(); this.countSupply(); } return;
      case 'unplace': if (this.time === 0) { for (const g of this.gifted) if (!g.out) { this.pickUp(g); for (const id of g.ids) this.ents.delete(id); Object.assign(g, { ids: [], n: g.full || g.n, up: 0, own: false, out: true, last: null }); } this.countSupply(); } return;
      case 'stop': mine.forEach(u => give(u, { t: 'idle' })); return;
      case 'attack': if (b && b.o === FOE) mine.forEach(u => give(u, UNITS[u.k].heal || UNITS[u.k].fix ? { t: 'amove', x: b.x, y: b.y } : { t: 'attack', id: b.id })); return;
      case 'gather': {
        if (!Number.isInteger(c.i) || !isResource(this.t[c.i])) return;
        mine.forEach(u => { if (u.k === 'worker') give(u, { t: 'gather', i: c.i, k: this.t[c.i] }); });
        return;
      }
      case 'collect': { // collectors only: `gold` and `elixir` of them go to the closest of each, the rest to wood
        const want = c.gold, magic = c.elixir ?? 0; if (!Number.isInteger(want) || !Number.isInteger(magic)) return;
        let ws = [...new Set(mine)].filter(u => u.k === 'worker').map(u => {
          const spot = k => { const i = this.nearTile(u.x, u.y, k, N * 1.5); return { i, d: i < 0 ? 1e6 : Math.hypot(i % N + 0.5 - u.x, Math.floor(i / N) + 0.5 - u.y) }; };
          return { u, g: spot(GOLD), w: spot(TREE), e: spot(ELIXIR) };
        });
        const send = (list, key, k, what) => { for (const s of list) if (s[key].i >= 0) give(s.u, { t: 'gather', i: s[key].i, k }); else this.say(p, `No ${what} left on the map`); };
        // whoever is best placed for a job takes it, so nobody crosses the map without need
        ws.sort((a, b) => (a.e.d - Math.min(a.g.d, a.w.d)) - (b.e.d - Math.min(b.g.d, b.w.d)));
        send(ws.slice(0, Math.max(0, magic)), 'e', ELIXIR, 'elixir'); ws = ws.slice(Math.max(0, magic));
        ws.sort((a, b) => (a.g.d - a.w.d) - (b.g.d - b.w.d));
        send(ws.slice(0, Math.max(0, want)), 'g', GOLD, 'gold'); send(ws.slice(Math.max(0, want)), 'w', TREE, 'wood');
        return;
      }
      case 'help': if (b && !b.u && b.o !== FOE) mine.forEach(u => { if (u.k === 'worker') { const was = job(u); give(u, { t: 'build', id: b.id, was }); } }); return;
      case 'build': {
        const d = Object.hasOwn(BUILDINGS, c.k) && c.k !== 'keep' && BUILDINGS[c.k], ws = mine.filter(u => u.k === 'worker');
        if (!d || (!ws.length && !d.self) || !Array.isArray(c.at)) return; // `self`: it goes up without any hands
        if (this.locked.has(c.k) || this.locked.has(d.needs)) return this.say(p, 'Not unlocked yet');
        if (d.needs && ![...this.ents.values()].some(e => e.k === d.needs && e.done)) return this.say(p, 'Needs a ' + BUILDINGS[d.needs].name.toLowerCase());
        let first = null, bad = false;
        for (const s of c.at.slice(0, d.size === 1 ? 24 : 1)) {
          if (!Array.isArray(s) || !Number.isInteger(s[0]) || !Number.isInteger(s[1])) continue;
          if (!canPlace(c.k, s[0], s[1], this.t, (x, y) => { const e = this.ents.get(this.at[y * N + x]); return e && !overWall(c.k, e, p); }) || crowded(c.k, s[0], s[1], this.t, this.ents.values())) { bad = true; continue; }
          if (!pay(priceOf(c.k, this.gifts.mason))) break;
          const old = this.ents.get(this.at[s[1] * N + s[0]]), nb = old ? this.swapWall(p, old, c.k) : this.addBuilding(c.k, p, s[0], s[1], false);
          if (nb.done || d.self) continue; first = first || nb;
        }
        if (first) ws.forEach(u => { const was = job(u); give(u, { t: 'build', id: first.id, was }); });
        else if (bad) this.say(p, 'Cannot build there');
        return;
      }
      case 'gate': if (b && b.k === 'wall' && b.o === p && pay(priceOf('gate', this.gifts.mason))) this.swapWall(p, b, 'gate'); return;
      case 'raise': { // the next level for each building named, in that order, for as long as the money lasts
        const l = [...new Set(Array.isArray(c.ids) ? c.ids.slice(0, 900) : [])].map(i => this.ents.get(i)).filter(b => b && !b.u && b.done && (b.o === p || b.o === -2) && !b.rise && b.lv < WORK_MAX); let n = 0;
        for (const b of l) { const [g, w, e = 0] = GROW[b.k].costs[b.lv]; if (n && (pl.gold < g || pl.wood < w || pl.elixir < e)) continue; if (!pay([g, w, e])) return; b.rise = UPTIME; n++; }
        if (n) this.say(p, n > 1 ? `${n} upgrades on the way` : `${BUILDINGS[l[0].k].name} upgrade on the way`); return;
      }
      case 'work': { // sharper picks
        const w = c.k === 'picks' && WORKS.picks; if (!w || this.jobs[c.k] || this.works[c.k] >= WORK_MAX) return;
        if (pay(w.costs[this.works[c.k]])) { this.jobs[c.k] = WORK_TIME; this.say(p, `${w.name} on the way`); } return;
      }
      case 'gift': { // the bonus picked after every third night of free play
        const d = Object.hasOwn(GIFTS, c.k) && GIFTS[c.k]; if (!d || !this.owed || this.gifts[c.k] >= d.max) return;
        this.owed--; this.gifts[c.k]++; if (c.k === 'wagon') { pl.gold += 300; pl.wood += 300; pl.elixir += 100; } return;
      }
      case 'trap': { // laid by hand: weaker than an engineer's
        const d = Object.hasOwn(TRAPS, c.k) && TRAPS[c.k]; if (!d?.cost || !Number.isInteger(c.x) || !Number.isInteger(c.y)) return;
        if (!this.trapFits(c.x, c.y)) return this.say(p, 'No room for a trap there'); if (this.traps.filter(t => t.p === p && !t.by).length >= TRAP_MAX) return this.say(p, `You can have ${TRAP_MAX} traps of your own at a time`);
        if (pay(d.cost)) this.layTrap(c.k, p, c.x, c.y, 0); return;
      }
      case 'cast': if (Object.hasOwn(SPELLS, c.k) && num(c.x) && num(c.y)) this.cast(p, c.k, c.x, c.y); return;
      case 'train': {
        if (!usable || !BUILDINGS[b.k].trains?.includes(c.k)) return;
        const d = UNITS[c.k];
        if (b.q.length >= QUEUE_MAX) return this.say(p, 'Queue is full');
        this.countSupply();
        if (pl.used + d.supply > pl.cap) return this.say(p, pl.cap >= SUPPLY_CAP[this.players.length - 1] ? 'Your army is at its limit' : 'Build a hovel for more room');
        if (pay(d.cost)) { b.q.push({ k: c.k, p, at: 0 }); pl.used += d.supply; }
        return;
      }
      case 'chief': { // one new commander for each picked squad that has lost theirs
        this.countSupply(); const need = [...new Set(mine)].filter(u => u.cap && !this.due.has(u.id)); if (!need.length) return;
        for (const u of need) {
          let at = null, any = false; for (const e of this.ents.values()) if (!e.u && e.done && (e.o === p || e.o === -2) && BUILDINGS[e.k].trains?.includes(u.k)) { any = true; if (e.q.length < QUEUE_MAX && (!at || e.q.length - at.q.length + (this.dist(u, e) - this.dist(u, at)) / 12 < 0)) at = e; }
          if (!at) return this.say(p, any ? 'Queue is full' : `Build a ${BUILDINGS[Object.keys(BUILDINGS).find(k => BUILDINGS[k].trains?.includes(u.k))].name.toLowerCase()} first`);
          const cost = [chiefCost(u.k), 0, 0]; if (!pay(cost)) return; at.q.push({ k: u.k, p, at: 0, cost, to: u.id }); this.due.add(u.id);
        }
        return;
      }
      case 'dusk': // skip the rest of the day; only when nobody else is playing
        if (this.phase === 'day' && this.players.length === 1) this.left = 0;
        break;
      case 'dawn': // call up the sun once every monster is dead
        if (this.players.length === 1 && this.quiet()) this.left = 0;
        break;
      case 'guard': { // better guards for the keep's roof, or a tower's crew
        if (!usable || !b.done || b.fit > 0) return; const g = nextCrew(b.k, b.guard); if (g && pay(g.cost)) { b.fit = FIT; this.say(p, `${g.name} on the way`); } return;
      }
      case 'research': {
        if (!usable || !BUILDINGS[b.k].research?.includes(c.k)) return;
        // levels can be lined up ahead of time, each at its own price
        let next = pl[c.k]; for (const e of this.ents.values()) if (e.q) for (const q of e.q) if (q.k === c.k && q.p === p) next++;
        if (next >= TECH_MAX) return this.say(p, pl[c.k] >= TECH_MAX ? 'Fully upgraded' : 'All levels are already lined up');
        if (b.q.length >= BUILDINGS[b.k].queue) return this.say(p, 'Queue is full');
        const cost = TECH[c.k].costs[next]; if (pay(cost)) b.q.push({ k: c.k, p, at: 0, cost });
        return;
      }
      case 'cancel': {
        if (!usable) return;
        for (let i = b.q.length - 1; i >= 0; i--) if (b.q[i].p === p) { this.refund(b.q[i]); b.q.splice(i, 1); return; }
        return;
      }
      case 'rally': {
        if (!usable || !num(c.x) || !num(c.y)) return;
        const i = Math.floor(c.y) * N + Math.floor(c.x); const r = { x: c.x, y: c.y, i: isResource(this.t[i]) ? i : -1, k: this.t[i] }; if (b.k === 'keep') this.players[p].flag = r; else b.rally = r; // the keep's is each player's own army flag
        return;
      }
      case 'demolish': if (b && !b.u && b.o === p) this.tearDown(b, p); return;
      case 'raze': // the demolish tool: any number of map tiles and your own buildings
        if (Array.isArray(c.tiles)) for (const i of c.tiles.slice(0, N * N)) if (Number.isInteger(i) && i >= 0 && i < N * N && !this.at[i]) this.breakTile(i, p); // not from under an auto collector
        if (Array.isArray(c.b)) for (const id of new Set(c.b.slice(0, 400))) { const e = this.ents.get(id); if (e && !e.u && e.o === p) this.tearDown(e, p); }
        return;
    }
  }

  // --- what clients see ------------------------------------------------------
  map() { return { keeps: this.keeps.map(k => [k.x + 2, k.y + 2]), seed: this.seed, t: Array.from(this.t).join('') }; }
  snapshot() {
    const e = [];
    for (const x of this.ents.values()) {
      const k = KINDS.indexOf(x.k);
      if (x.u) e.push([x.id, k, x.o, Math.round(x.x * 100), Math.round(x.y * 100), Math.ceil(x.hp), x.max, x.act > 0 ? 1 : 0, x.load ? x.loadK : 0, x.ord.t === 'idle' ? 1 : 0, (x.slowT > this.time ? 1 : 0) | (x.rageT > this.time ? 2 : 0) | (x.wardT > this.time ? 4 : 0) | (x.healT > this.time ? 8 : 0) | (x.iceT > this.time ? 16 : 0) | (x.fireT > this.time ? 32 : 0), x.lone ? -1 : x.cap || 0, x.aim || 0, this.due.has(x.id) ? 1 : 0, this.even(x) ? x.m.map((h, i) => Math.ceil(h / share(x, i) * 35 - 1e-6).toString(36)).join('') : 0]);
      else e.push([x.id, k, x.o, x.x, x.y, Math.ceil(x.hp), x.max, x.done ? 100 : Math.floor(x.prog * 100), x.q.map(q => [q.k, q.p]), x.q[0] ? Math.floor(x.q[0].at * 100) : 0, x.rally ? [r2(x.rally.x), r2(x.rally.y)] : 0, x.healT > this.time ? 1 : 0, x.guard || 0, x.fit ? r2(x.fit) : 0, x.lv, x.rise ? r2(x.rise) : 0]);
    }
    const s = { time: r2(this.time), ph: this.phase, n: this.night, of: this.endless ? 0 : this.nights, left: Math.ceil(this.left), day: this.day, om: this.tonight(), cl: this.players.length === 1 && this.quiet() ? 1 : 0, ow: this.owed, wk: WORK_KEYS.map(k => [this.works[k], this.jobs[k] ? r2(this.jobs[k]) : 0]), tr: this.traps.map(t => [t.id, TRAP_KEYS.indexOf(t.k), t.x, t.y, t.n, t.by ? 1 : 0, t.at > this.time ? 1 : 0]), half: this.gifts.mason, sides: this.sides, pl: this.players.map(p => [p.gold, p.wood, p.used, p.cap, p.blade, p.plate, Math.floor(p.mana), p.altars, p.tents, Math.ceil(p.medCd), p.elixir, TECH_KEYS.map(k => p[k]), p.flag ? [r2(p.flag.x), r2(p.flag.y)] : 0, SPELL_KEYS.map(k => p.stock[k] || 0)]), z: this.zones.map(z => [SPELL_KEYS.indexOf(z.k), r2(z.x), r2(z.y), z.r, r2(z.end - this.time)]), vl: folkSnap(this), e, ev: this.events, tc: this.tileChanges, over: this.over };
    this.events = []; this.tileChanges = [];
    return s;
  }
}
const r2 = v => Math.round(v * 100) / 100;
const SIZE = { golem: 1.1, lich: 1.3, brute: 0.95, catapult: 1.05, ballista: 0.95, behemoth: 1.2, hound: 0.8, knight: 0.72, rider: 0.72 };
const big = u => SIZE[u.k] || 0.52;

class Heap {
  constructor() { this.v = []; this.p = []; }
  get n() { return this.v.length; }
  push(v, p) {
    const V = this.v, P = this.p; let i = V.length; V.push(v); P.push(p);
    while (i) { const j = (i - 1) >> 1; if (P[j] <= p) break; V[i] = V[j]; P[i] = P[j]; i = j; }
    V[i] = v; P[i] = p;
  }
  pop() {
    const V = this.v, P = this.p, top = V[0], v = V.pop(), p = P.pop(), n = V.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && P[c + 1] < P[c]) c++; if (P[c] >= p) break; V[i] = V[c]; P[i] = P[c]; i = c; } V[i] = v; P[i] = p; }
    return top;
  }
}
