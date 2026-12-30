// Campaign numbers: missions, silver and prices.
// Free play is endless. Every night survived pays silver at once: this much for the first, and `more` on top for each night after it.
export const PRIZE = { beginner: { first: 10, more: 4 }, easy: { first: 15, more: 5 }, normal: { first: 25, more: 8 }, hard: { first: 40, more: 12 }, brutal: { first: 55, more: 16 }, doom: { first: 75, more: 22 } };
// How often the test player (test/rates.js) lasts seven nights in free play with no upgrades bought, in percent.
export const ODDS = { beginner: 100, easy: 85, normal: 67, hard: 55, brutal: 45, doom: 30 };
export const nightly = (level, n) => PRIZE[level].first + PRIZE[level].more * (n - 1);
// Silver prices. The first two missions pay enough for either of the cheapest.
export const SHOP = { tent: 200, academy: 200, workshop: 260, sanctum: 320, altar: 320 };
// Lasting upgrades for the campaign: the same ones as in free play, for a third more silver, since they are never used up.
export const LASTING = { guards: 40, walls: 35, keep: 35, workers: 40, troops: 50, stores: 35, potions: 25, bombs: 40 };
export const REPLAY = 0.3; // a mission already won pays this share
// From the second mission on, one of the last two nights is a surprise (the one before last if a giant or the Lich King closes the mission).
// That night pays half as much again as a night's share of the reward.
export const surprises = i => i > 0;
export const worth = i => Math.round(MISSIONS[i].silver * (surprises(i) ? 1 + 0.5 / MISSIONS[i].nights : 1));
export function omenFor(i, rand = Math.random) {
  if (!surprises(i)) return null; const m = MISSIONS[i], has = k => m.pool?.filter(p => p[0] === k).length, kinds = ['fog', 'blood', ...(!has('hound') ? ['hound'] : !has('rider') ? ['rider'] : [])];
  return { night: m.nights - (m.boss || rand() < 0.5 ? 1 : 0), kind: kinds[Math.floor(rand() * kinds.length)] };
}
// Drawing another three bonuses in free play: the first time costs this much, and `more` on top each time after that.
export const SHUFFLE = { first: 15, more: 10 };
// Sides count clockwise: 0 north, 2 east, 4 south, 6 west, odd numbers between. `sides` lists them in order,
// spread over the nights. `turn`: they come one side after another, not together. `pool`: [monster, share, first night].
// `map` reshapes the land, `passes` are its only ways in, `keeps` and `posts` are what stands there at the start.
const ALL = [0, 1, 2, 3, 4, 5, 6, 7];
// An old fort: a square of worn walls, a south gate, two towers, and a hole where the north gate was.
const FORT = (() => { const l = [], a = 18, b = 37; for (let i = a; i <= b; i++) { if (i < 26 || i > 29) l.push([i === 25 || i === 30 ? 'tower' : 'wall', i, a, 0.7]); l.push([i === 28 ? 'gate' : 'wall', i, b, 0.7]); if (i > a && i < b) for (const x of [a, b]) l.push(['wall', x, i, 0.7]); } return l; })();
// Every mission lasts nine nights, about twenty minutes. The attack grows evenly over them, up to `peak` (see Sim.stage), and `sides`
// and the first nights in `pool` are spread out the same way.
export const LONG = 9;
export const MISSIONS = [
  { name: 'First watch', nights: LONG, peak: 3, from: 0, hard: 0.75, silver: 200, foe: 'ghoul', map: 'valley', passes: [2], sides: [[2]], pool: [['ghoul', 1]],
    text: 'One pass, to the east. Every ghoul comes through it, and there are a lot of them.' },
  { name: 'The old orchard', nights: LONG, peak: 4, from: 0, hard: 0.65, silver: 220, foe: 'bones', map: 'orchard', sides: [[6], [2], [2, 6]], pool: [['ghoul', 3], ['bones', 2]],
    text: 'Trees on every side. They come from the west, then the east, then both.' },
  { name: 'Hound country', nights: LONG, peak: 4, from: 1, hard: 0.6, silver: 240, foe: 'hound', map: 'open', sides: [ALL], pool: [['ghoul', 3], ['hound', 2]],
    text: 'Small packs from every direction at once. Guard all around the keep.' },
  { name: 'Riders at dusk', nights: LONG, peak: 4.5, from: 1, hard: 0.65, silver: 260, foe: 'rider', map: 'open', turn: true, sides: [[0, 4], [2, 6], [4, 0], [6, 2]], pool: [['ghoul', 3], ['rider', 2], ['bones', 1, 2]],
    text: 'Fast riders hit one side, then the opposite side. Be ready to move.' },
  { name: 'The broken gate', nights: LONG, peak: 4.5, from: 1, hard: 1, boss: 'behemoth', silver: 300, foe: 'behemoth', map: 'fort', posts: FORT, sides: [[0]], pool: [['ghoul', 4], ['bones', 2], ['hound', 1, 2], ['brute', 1, 3]],
    text: 'An old fort with a hole in its north wall. Everything comes that way, then a giant.' },
  { name: 'The crypt mouth', nights: LONG, peak: 5, from: 1, hard: 0.9, silver: 320, foe: 'brute', map: 'pockets', passes: [0, 6], sides: [[0], [6], [0, 6]], pool: [['ghoul', 5], ['bones', 2], ['brute', 1]],
    text: 'Little room by the keep, so build in the clearings around it. Two ways in.' },
  { name: 'Green fire', nights: LONG, peak: 5, from: 1, hard: 0.95, silver: 340, foe: 'acolyte', map: 'valley', passes: [1, 4, 6], sides: [[1], [4, 6], [1, 4, 6]], pool: [['ghoul', 4], ['bones', 1], ['acolyte', 2]],
    text: 'Three mountain passes. Acolytes throw grave fire that no shield can stop.' },
  { name: 'The long march', nights: LONG, peak: 6, from: 1, hard: 0.52, silver: 360, foe: 'hound', map: 'open', keeps: [[15, 28], [41, 28]], start: { gold: 400, wood: 320 }, sides: [[6], [2], [2, 6], [0, 4], [2, 6], [0, 2, 4, 6]],
    text: 'Two keeps, far apart. Lose either one and you lose, so split your army.' },
  { name: 'Bonefields', nights: LONG, peak: 6, from: 1, hard: 1.1, boss: 'behemoth', silver: 400, foe: 'behemoth', map: 'bare', shift: [-11, 11], keeps: [[17, 39]], start: { gold: 300, wood: 400 }, sides: [[0], [2], [0, 2], [1], [0, 1, 2]], pool: [['ghoul', 4], ['bones', 2], ['hound', 2], ['brute', 1, 3], ['behemoth', 1, 4]],
    text: 'Your keep is in a corner of bare land with little wood. Herds of beasts roam here.' },
  { name: 'The Lich King', nights: LONG, peak: 7, from: 0, hard: 1.15, boss: 'lich', silver: 600, foe: 'lich', map: 'open', sides: [[0], [2], [4], [6], [1, 5], [3, 7], ALL],
    text: 'The attack circles your keep, night by night. On the last, they come from everywhere.', won: 'The Lich King is dust, but his army is not. The road goes on.' },
  { name: 'The wild hunt', nights: LONG, peak: 5, from: 2, hard: 0.7, silver: 520, foe: 'rider', map: 'orchard', turn: true, sides: [[1, 5], [3, 7], [5, 1, 3], [7, 3, 5], [1, 3, 5, 7]], pool: [['rider', 3], ['hound', 3], ['ghoul', 1]],
    text: 'Riders and hounds race out of the woods, one corner after another.' },
  { name: 'Rain of arrows', nights: LONG, peak: 4.5, from: 2, hard: 0.85, silver: 560, foe: 'bones', map: 'valley', passes: [0, 4], sides: [[0], [4], [0, 4]], pool: [['bones', 4], ['acolyte', 1], ['brute', 1, 3]],
    text: 'Skeleton archers fill two mountain passes. Get in close, or bring more shields.' },
  { name: 'Three keeps', nights: LONG, peak: 5, from: 2, hard: 0.5, silver: 600, foe: 'ghoul', map: 'open', keeps: [[28, 14], [14, 39], [42, 39]], start: { gold: 600, wood: 500, elixir: 60 }, sides: [[0], [6], [2], [0, 4], [0, 2, 6]],
    text: 'Three small keeps to hold at once. Lose any of them and you lose.' },
  { name: 'Stampede', nights: LONG, peak: 6, from: 0, hard: 1, start: { gold: 400, wood: 380 }, boss: 'behemoth', guard: ['behemoth', 'behemoth'], silver: 660, foe: 'behemoth', map: 'valley', passes: [3, 7], sides: [[3], [7], [3, 7]], pool: [['ghoul', 3], ['hound', 3], ['brute', 1, 3], ['behemoth', 2, 4]],
    text: 'Herds of beasts squeeze through two passes. Three giants come last, so bring ballistas.' },
  { name: 'The hollow crown', nights: LONG, peak: 7, from: 1, hard: 1.1, boss: 'lich', guard: ['behemoth', 'behemoth'], silver: 900, foe: 'lich', map: 'bare', start: { gold: 350, wood: 450 }, sides: [[0, 4], [2, 6], [1, 5], [3, 7], [0, 2, 4], [2, 4, 6], ALL],
    text: 'The Lich King rises again on bare land, with two giants at his side. End it here.', won: 'The crown is broken for good. Nightwall stands.' },
];
