// What a new day brings: a login reward, a challenge with three stars, and the streak. All of it is kept on this device.
import { rng } from './sim.js';
import { MISSIONS } from './missions.js';
import { SKINS, PARTS, worn } from './skins.js';
import * as road from './campaign.js';
import { award, holds } from './wardrobe.js';

const pad = n => String(n).padStart(2, '0');
export const day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, before = s => { const [y, m, d] = s.split('-').map(Number); return day(new Date(y, m - 1, d - 1, 12)); };
// taken: how many login rewards so far, and the day of the last. stars: today's best. won: the last day the challenge was won.
export const save = { taken: 0, last: '', stars: { day: '', n: 0 }, won: '', streak: 0, best: 0, skins: ['plain'], lessons: [] };
let keepIt = () => {};
const DAY = /^\d{4}-\d\d-\d\d$/, whole = v => Math.max(0, Math.floor(+v) || 0);
export function load(store) {
  keepIt = () => { store.set('daily', JSON.stringify(save)); store.set('skins', JSON.stringify(worn)); };
  try { const s = JSON.parse(store.get('daily', '{}')) || {}; for (const k of ['taken', 'streak', 'best']) save[k] = whole(s[k]); for (const k of ['last', 'won']) if (DAY.test(s[k])) save[k] = s[k]; if (DAY.test(s.stars?.day)) save.stars = { day: s.stars.day, n: Math.min(3, whole(s.stars.n)) }; save.skins = Object.keys(SKINS).filter(k => k === 'plain' || s.skins?.includes?.(k)); save.lessons = Array.isArray(s.lessons) ? s.lessons.filter(x => typeof x === 'string' && x.length < 20).slice(0, 20) : []; } catch { /* a fresh start */ }
  try { const w = JSON.parse(store.get('skins', '{}')) || {}; for (const p in PARTS) if (save.skins.includes(w[p])) worn[p] = w[p]; } catch { /* plain */ }
}

// --- rewards ---------------------------------------------------------------------
// silver, picks (free upgrades when preparing for free play), boosts (every upgrade one level higher for one mission), a building skin, or wardrobe pieces.
const S = n => ({ silver: n }), P = n => ({ picks: n }), B = n => ({ boosts: n }), K = skin => ({ skin }), W = (name, on, ...ids) => ({ piece: name, on, ids });
export const GIFTS = [S(40), P(1), S(60), W('Pumpkin head', 'recruit', 'recruit:hat:pumpkin'), B(1), S(80), K('snow'),
  S(60), W('Collector\'s crown', 'worker', 'worker:lid:crown'), P(3), S(90), W('Moon bow', 'archer', 'archer:bow:moon'), B(1), K('blood'),
  S(100), W('Moon tiara', 'nurse', 'nurse:top:tiara'), P(3), W('Sunburst shield', 'footman', 'footman:sh:sun', 'knight:sh:sun'), S(120), B(2), K('gold'),
  S(120), W('Sunstar staff', 'mage', 'mage:staff:sun', 'warlock:staff:sun'), P(3), W('Fallen king banner', 'archer', 'sign:king'), B(2), W('Golden lion helmet', 'footman', 'footman:helm:lion', 'knight:helm:lion'), { ...K('crystal'), silver: 300 }];
export const STAR_PAY = 40, MILES = { 3: P(3), 7: K('ghost'), 14: { ...B(3), silver: 200 }, 30: { ...P(3), ...B(3), silver: 600 } };
export const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
export const words = r => [r.skin && `${SKINS[r.skin].name} look`, r.piece, r.picks && plural(r.picks, 'free upgrade'), r.boosts && plural(r.boosts, 'campaign boost'), r.silver && `${r.silver} silver`].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1');
// Hands it over. Something already owned turns into silver.
export function give(r) {
  let got = { ...r }; if (r.skin && save.skins.includes(r.skin) || r.ids && r.ids.every(holds)) got = { silver: (r.silver || 0) + 100 };
  if (got.skin) save.skins.push(got.skin); if (got.ids) award(got.ids); if (got.silver) road.refund(got.silver); if (got.picks || got.boosts) road.stockUp(got.picks || 0, got.boosts || 0); keepIt(); return got;
}
export const waiting = (now = day()) => now > save.last; // a clock turned back earns nothing
export const next = () => save.taken % GIFTS.length;
export function claim(now = day()) { if (!waiting(now)) return null; const r = GIFTS[next()]; save.taken++; save.last = now; return give(r); }
export function buySkin(id) { const d = SKINS[id]; if (!d?.cost || save.skins.includes(id) || !road.spend(d.cost)) return false; save.skins.push(id); keepIt(); return true; }
export function wear(part, id) { if (!(part in PARTS) || !save.skins.includes(id)) return false; worn[part] = id; keepIt(); return true; }

// --- the challenge: the same for everyone who plays on the same date ---------------
const TWISTS = [
  { name: 'Blood moon', text: 'A blood moon rises every night. More monsters come.', omen: { night: 0, kind: 'blood' }, ease: 0.85 },
  { name: 'Blind watch', text: 'Fog covers every night. You will not see them coming.', omen: { night: 0, kind: 'fog' }, ease: 1.05 },
  { name: 'No towers', text: 'Archer and mage towers cannot be built.', locked: ['tower', 'spire'], ease: 0.8 },
  { name: 'No magic', text: 'No sanctum, no spells and no mage towers.', locked: ['sanctum', 'altar', 'spire'], ease: 0.95 },
  { name: 'Empty stores', text: 'You start with very little gold and wood.', start: { gold: 90, wood: 90 }, ease: 0.8 },
  { name: 'Rich and hunted', text: 'You start rich, but far more monsters come.', start: { gold: 700, wood: 700, elixir: 150 }, ease: 1.25 },
  { name: 'The bone army', text: 'Only skeletons come, with spears and bows.', pool: [['spear', 3], ['bones', 2]], ease: 0.85 },
  { name: 'Giant hunt', text: 'A giant behemoth comes on the last night.', boss: 'behemoth', ease: 0.95 },
  { name: 'The pack', text: 'Nothing but hounds and riders, and they are fast.', pool: [['hound', 2], ['rider', 2]], ease: 0.85 },
];
const LANDS = [1, 2, 3, 4, 5, 7, 8, 10, 11, 12].filter(i => MISSIONS[i]);
export function challenge(date = day()) {
  const r = rng([...date].reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0) | 0, 7)); for (let i = 0; i < 5; i++) r(); const t = TWISTS[Math.floor(r() * TWISTS.length)], land = MISSIONS[LANDS[Math.floor(r() * LANDS.length)]], { map, passes, keeps, posts, shift, sides, turn, pool, start } = land;
  return { name: `Daily challenge: ${t.name}`, twist: t.name, text: t.text, daily: date, i: -1, seed: Math.floor(r() * 1e6) + 1, nights: 5, peak: 4.5, from: 0.5, hard: 0.95 * t.ease, silver: 0, map, passes, keeps, posts, shift, turn, sides, pool: t.pool || pool, start: t.start || start, omen: t.omen || null, boss: t.boss, locked: t.locked || [], won: 'Today\'s challenge is won.' };
}
export const today = (now = day()) => save.stars.day === now ? save.stars.n : 0, streak = (now = day()) => save.won === now || save.won === before(now) ? save.streak : 0;
// Pays for each star not earned earlier that day, and keeps the streak. Returns what was won.
export function finish(over, m) {
  const n = road.starsFor(over), had = save.stars.day === m.daily ? save.stars.n : 0, out = { stars: n, silver: Math.max(0, n - had) * STAR_PAY, streak: save.streak, mile: null }; if (!n) return out;
  if (save.stars.day <= m.daily) save.stars = { day: m.daily, n: Math.max(n, had) };
  if (m.daily > save.won) { save.streak = save.won === before(m.daily) ? save.streak + 1 : 1; save.won = m.daily; save.best = Math.max(save.best, save.streak); if (MILES[save.streak]) out.mile = give(MILES[save.streak]); }
  out.streak = save.streak; if (out.silver) road.refund(out.silver); keepIt(); return out;
}
// A finished tutorial section pays once; the last one brings the big prize.
export const LESSON_PAY = 40, GRADUATE = { ...K('oak'), ...P(3), silver: 150 };
export function learned(id, all) {
  if (save.lessons.includes(id)) return null; save.lessons.push(id); const out = { pay: give(S(LESSON_PAY)), prize: null };
  if (all.every(k => save.lessons.includes(k)) && !save.lessons.includes('*')) { save.lessons.push('*'); out.prize = give(GRADUATE); } keepIt(); return out;
}

// --- pictures and screens --------------------------------------------------------
const ART = {
  silver: '<svg viewBox="0 0 48 48"><circle cx="19" cy="29" r="13" fill="#7f8893"/><circle cx="19" cy="27" r="13" fill="#cfd6de"/><circle cx="19" cy="27" r="8.500" fill="none" stroke="#8d97a3" stroke-width="2"/><circle cx="33" cy="19" r="10" fill="#7f8893"/><circle cx="33" cy="17.500" r="10" fill="#eef2f6"/><circle cx="33" cy="17.500" r="6" fill="none" stroke="#8d97a3" stroke-width="2"/></svg>',
  picks: '<svg viewBox="0 0 48 48"><path d="M24 4l17 17h-9v22H16V21H7z" fill="#2f5a28"/><path d="M24 8l12 11.500h-6.500V40h-11V19.500H12z" fill="#8fd06a"/></svg>',
  boosts: '<svg viewBox="0 0 48 48"><path d="M29 2L9 27h11l-4 19 23-27H27z" fill="#5a3a08"/><path d="M27 8L13.500 25H24l-2.500 13L35 21H25z" fill="#ffc94a"/></svg>',
};
let pics = {}; // main.js draws pieces and skins into these
export const paintWith = p => { pics = p; };
const pic = r => r.skin ? `<img src="${pics.skin(r.skin)}" alt="">` : r.piece ? `<img src="${pics.piece(r)}" alt="">` : r.picks ? ART.picks : r.boosts ? ART.boosts : ART.silver;
const stars = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">&#9733;</i>`).join('')}</span>`;
export { stars };
export function screen() {
  const m = challenge(), n = today(), at = next(), ready = waiting(), s = streak(), mile = Object.keys(MILES).map(Number).find(k => k > s);
  return `<header><button class="flat" data-a="home">Back</button><h2>Daily</h2>${road.purse()}</header><div class="daily"><section><h3>${m.twist}${stars(n)}</h3><p>${m.text} 5 nights, no upgrades. Everyone gets the same one today.</p>
    <ul class="goals"><li class="${n > 0 ? 'on' : ''}">Survive all 5 nights</li><li class="${n > 1 ? 'on' : ''}">${road.GOALS[1]}</li><li class="${n > 2 ? 'on' : ''}">${road.GOALS[2]}</li></ul>
    <button class="big go" data-a="takeOn">${n ? 'Play again' : 'Take the challenge'} <span class="silver"><em></em>${STAR_PAY} a star</span></button><p class="streak"><b>${s}</b> day streak${save.best > s ? `, best ${save.best}` : ''}<small>${mile ? `Win ${plural(mile - s, 'more day')} in a row: ${words(MILES[mile])}` : 'Every milestone reached'}</small></p></section>
    <div class="scroll" id="gifts"><h3>Login rewards</h3><p>${ready ? 'Today\'s reward is ready.' : 'Come back tomorrow for the next one.'} Missing a day loses nothing.</p><div class="days">${GIFTS.map((r, i) => `<${i === at && ready ? 'button data-a="claim"' : 'div'} class="${i < at ? 'got' : i === at && ready ? 'now' : ''} ${r.skin || r.piece ? 'rare' : ''}"><small>Day ${i + 1}</small>${pic(r)}<b>${r.silver && !r.skin ? r.silver : r.skin ? SKINS[r.skin].name : r.piece || (r.picks ? plural(r.picks, 'free upgrade') : plural(r.boosts, 'boost'))}</b>${i === at && ready ? '<em>Claim</em>' : i < at ? '<em>&#10003;</em>' : ''}</${i === at && ready ? 'button' : 'div'}>`).join('')}</div></div></div>`;
}
const EXPLAIN = r => r.skin ? 'Put it on your keep or walls under Building looks, in the wardrobe.' : r.piece ? 'Find it in the wardrobe.' : r.picks ? 'Use them when you prepare for free play.' : r.boosts ? 'Use one before a campaign mission: every upgrade counts one level higher.' : 'Added to your silver.';
export const opened = r => `<div class="prize">${pic(r)}</div><h2>${words(r)}</h2><p>${EXPLAIN(r)}</p>`;
let part = 'keep'; export const showPart = p => { part = p; };
export function looks() {
  return `<header><button class="flat" data-a="wardrobe">Back</button><h2>Building looks</h2><div class="tabs">${Object.entries(PARTS).map(([k, n]) => `<button class="flat ${k === part ? 'on' : ''}" data-a="part2" data-k="${k}">${n}</button>`).join('')}</div>${road.purse()}</header><div class="scroll" id="kit"><div class="goods">${Object.entries(SKINS).map(([k, d]) => { const own = save.skins.includes(k), on = worn[part] === k;
    return `<div class="skin ${on ? 'own' : ''}"><img class="wide" src="${pics.skin(k, part)}" alt=""><b>${d.name}</b>${on ? '<em class="full-up">In use</em>' : own ? `<button class="wide" data-a="wearSkin" data-k="${k}">Use</button>` : d.cost ? `<button class="wide" data-a="buySkin" data-k="${k}" ${d.cost > road.save.silver ? 'disabled' : ''}><span class="silver"><em></em>${d.cost}</span></button>` : `<small>${d.from}</small>`}</div>`; }).join('')}</div></div>`;
}
