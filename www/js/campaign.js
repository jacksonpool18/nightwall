// The campaign: the missions along the Grave Road, silver, and the buildings it unlocks.
import { BUILDINGS, UNITS, BOONS, GIFTS, NIGHTS, WORKS, WORK_KEYS, WORK_MAX, headStart, wallRun, rng } from './sim.js';
import { World } from './render.js';
import { buildingSprite, treeSprite, rockSprite, decalSprite, DECALS, icon } from './art.js';

import { ODDS, PRIZE, SHOP, MISSIONS, REPLAY, LASTING, SHUFFLE, nightly, worth, omenFor, surprises } from './missions.js';
export { ODDS, PRIZE, SHOP, MISSIONS, LASTING };

// --- what the player has earned, kept on this device ---------------------------
export const save = { silver: 0, done: 0, owned: [], best: {}, tally: Object.fromEntries(Object.keys(PRIZE).map(l => [l, [0, 0]])), boons: {}, built: {}, spots: {}, gentle: false, stars: [], picks: 0, boosts: 0 };
// One star for winning, and one more for each of these.
export const GOALS = ['Win', 'Keep never below half health', 'Keep never below 90%, and fewer than 5 buildings lost'];
export const starsFor = o => !o.won ? 0 : 1 + (o.low >= 0.5) + (o.low >= 0.9 && o.lost < 5);
export function stockUp(p, b) { save.picks += p; save.boosts += b; keepIt(); }
export let boosted = false, picking = false; // set to use one on the next mission, or up to three on the next run
export function boost(v = !boosted) { boosted = v && save.boosts > 0; } export function pick3(v = !picking) { picking = v && save.picks > 0; }
export function useBoost() { if (!boosted || !save.boosts) return { ...save.boons }; save.boosts--; boosted = false; keepIt(); return Object.fromEntries(Object.keys(BOONS).map(k => [k, Math.min(BOONS[k].max, (save.boons[k] || 0) + 1)])); }
let keepIt = () => {};
export function load(store) {
  keepIt = () => store.set('campaign', JSON.stringify(save));
  try { const s = JSON.parse(store.get('campaign', '{}')); save.silver = Math.max(0, Math.floor(+s.silver) || 0); save.gentle = s.gentle === true; save.picks = Math.max(0, Math.floor(+s.picks) || 0); save.boosts = Math.max(0, Math.floor(+s.boosts) || 0); save.stars = MISSIONS.map((_, i) => i < (+s.done || 0) ? Math.max(1, Math.min(3, Math.floor(+s.stars?.[i]) || 1)) : 0); save.done = Math.max(0, Math.min(MISSIONS.length, Math.floor(+s.done) || 0)); save.owned = Object.keys(SHOP).filter(k => s.owned?.includes?.(k)); for (const k in BOONS) save.boons[k] = Math.max(0, Math.min(BOONS[k].max, Math.floor(+s.boons?.[k]) || 0)); for (const k of WORK_KEYS) save.built[k] = Math.max(0, Math.min(WORK_MAX, Math.floor(+s.built?.[k]) || 0)); for (const i in s.spots || {}) if (MISSIONS[i]) save.spots[i] = Object.fromEntries(Object.entries(s.spots[i] || {}).filter(([k, v]) => /^[a-z]+\d?$/.test(k) && Array.isArray(v) && v.every(Number.isInteger)).map(([k, v]) => [k, v.slice(0, 3)])); for (const l in PRIZE) { const [n, w] = Array.isArray(s.tally?.[l]) ? s.tally[l].map(v => Math.max(0, Math.floor(+v) || 0)) : [0, 0]; save.tally[l] = [n || 0, Math.min(n || 0, w || 0)]; } for (const l in PRIZE) save.best[l] = Math.max(0, Math.floor(+s.best?.[l]) || 0); } catch { /* start afresh */ }
}
export const mission = i => ({ ...MISSIONS[i], i, omen: omenFor(i), locked: Object.keys(SHOP).filter(k => !save.owned.includes(k)) });
export const prize = i => i < save.done ? Math.round(worth(i) * REPLAY) : worth(i);
export function gentle(v = !save.gentle) { save.gentle = v; keepIt(); }
// Pays for a finished mission and returns the silver won.
export function pay(over, m) {
  let n = 0; if (over.won) { n = prize(m.i); save.done = Math.max(save.done, m.i + 1); save.stars[m.i] = Math.max(save.stars[m.i] || 0, starsFor(over)); }
  save.silver += n; keepIt(); return n;
}
// The win rate counts a free play game once its first night falls, and as won once the seventh is over.
export function began(level) { save.tally[level][0]++; keepIt(); }
// Free play pays at every dawn, so nothing is lost by leaving. Also remembers the longest stand.
export function dawn(level, night) { const n = nightly(level, night); save.silver += n; if (night === NIGHTS) save.tally[level][1]++; const record = night > (save.best[level] || 0); if (record) save.best[level] = night; keepIt(); return [n, record]; }
export function spend(n) { if (save.silver < n) return false; save.silver -= n; keepIt(); return true; }
export function refund(n) { save.silver += n; keepIt(); }
export function buy(k) { if (!(k in SHOP) || save.owned.includes(k) || save.silver < SHOP[k]) return false; save.silver -= SHOP[k]; save.owned.push(k); keepIt(); return true; }
export function train(k) { const v = save.boons[k] || 0; if (!(k in LASTING) || v >= BOONS[k].max || !spend(LASTING[k])) return false; save.boons[k] = v + 1; keepIt(); return true; }
// Where the player wants the free buildings on this mission's map. Whatever was not moved keeps landing at random.
export function settled(i, gifted) { save.spots[i] = Object.fromEntries(gifted.filter(g => g.own || g.last).map(g => [g.work, g.own ? [g.x, g.y, g.up] : g.last])); keepIt(); }
export function raise(k) { const v = save.built[k] || 0; if (!WORKS[k] || v >= WORK_MAX || !spend(headStart(k, v, true))) return false; save.built[k] = v + 1; keepIt(); return true; }
export const canTrain = () => WORK_KEYS.some(k => (save.built[k] || 0) < WORK_MAX && save.silver >= headStart(k, save.built[k] || 0, true)) || Object.keys(LASTING).some(k => (save.boons[k] || 0) < BOONS[k].max && save.silver >= LASTING[k]);
export const canBuy = () => Object.keys(SHOP).some(k => !save.owned.includes(k) && save.silver >= SHOP[k]);

// --- screens -------------------------------------------------------------------
export const purse = () => `<span class="silver" title="Silver"><em></em>${save.silver}</span>`;
const GAP = 190, X0 = 190, WIDE = X0 * 2 + GAP * (MISSIONS.length - 1) + 60;
const spot = (i, H) => [X0 + i * GAP, H * (0.5 + [0.1, -0.12, 0.08, -0.06, 0.08, -0.1, 0.1, -0.14, 0.06, -0.06, 0.12, -0.12, 0.08, -0.1, 0.02][i])];
let chosen = 0;
export function choose(i) { chosen = i; }
export const picked = () => chosen;
export function details() {
  const m = MISSIONS[chosen], won = chosen < save.done, shut = chosen > save.done;
  return `<div><b>${chosen + 1}. ${m.name}</b><p>${boosted && !shut ? '<span class="up">Boost on: for this mission, every upgrade counts one level higher.</span>' : m.text + (surprises(chosen) ? ' One night will be strange.' : '')}</p></div>${save.boosts && !shut ? `<button class="flat ${boosted ? 'hot' : ''}" data-a="boost" aria-pressed="${boosted}"><small>Boost (${save.boosts})</small>${boosted ? 'On' : 'Off'}</button>` : ''}<button class="flat" data-a="gentle" aria-label="Difficulty: ${save.gentle ? 'Beginner' : 'Normal'}. Tap to change"><small>Difficulty</small>${save.gentle ? 'Beginner' : 'Normal'}</button><div class="pay"><span>${m.nights} nights</span><span class="silver">Reward: <em></em>${prize(chosen)}</span></div><button class="big go" data-a="march" ${shut ? 'disabled' : ''}>${shut ? 'Locked' : won ? 'Play again' : 'Start'}</button>`;
}
export function road(H) {
  chosen = Math.min(save.done, MISSIONS.length - 1);
  return `<header><button class="flat" data-a="home">Back</button><h2>The Grave Road</h2>${purse()}<button class="flat ${canBuy() ? 'hot' : ''}" data-a="shop">Buildings</button><button class="flat ${canTrain() ? 'hot' : ''}" data-a="boons">Upgrades</button></header>
    <div id="road"><div style="width:${WIDE}px"><canvas></canvas>${MISSIONS.map((m, i) => { const [x, y] = spot(i, H); return `<button data-a="stop" data-i="${i}" class="stop ${i < save.done ? 'won' : i === save.done ? 'now' : 'shut'} ${i === chosen ? 'on' : ''}" style="left:${x}px;top:${y}px" aria-label="Mission ${i + 1}, ${m.name}${i < save.done ? ', won' : i > save.done ? ', locked' : ''}"><i>${i < save.done ? '&#10003;' : i + 1}</i><span>${m.name}</span>${i < save.done ? `<em class="rank" aria-label="${save.stars[i]} of 3 stars">${[1, 2, 3].map(q => `<s class="${q <= save.stars[i] ? 'on' : ''}">&#9733;</s>`).join('')}</em>` : ''}</button>`; }).join('')}</div></div><footer id="stopInfo">${details()}</footer>`;
}
// Paints the road: a winding path from your keep to the Lich King's door, darker the farther it goes.
export function paintRoad(cv, H, dpr) {
  const W = WIDE, g = cv.getContext('2d'), r = rng(21), Z = 40; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.scale(dpr, dpr);
  const bg = g.createLinearGradient(0, 0, W, 0); bg.addColorStop(0, '#59653f'); bg.addColorStop(0.55, '#454a3b'); bg.addColorStop(1, '#2c2a33'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < WIDE / 8; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,24,18,.13)' : 'rgba(150,160,100,.07)'; g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 60, 12 + r() * 30, 0, 0, 7); g.fill(); }
  const pts = [[60, H * 0.62], ...MISSIONS.map((_, i) => spot(i, H)), [W - 90, H * 0.5]];
  const path = () => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], m = (a + c) / 2; g.bezierCurveTo(m, b, m, d, c, d); } };
  g.lineCap = 'round'; for (const [c, w] of [['#2c251d', 46], ['#6d5f49', 38], ['#83745a', 26]]) { g.strokeStyle = c; g.lineWidth = w; path(); g.stroke(); }
  const yAt = x => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i], t = Math.max(0, (x - a) / (c - a)), e = t * t * (3 - 2 * t); return b + (d - b) * e; } return pts[pts.length - 1][1]; };
  for (let i = 0; i < WIDE / 5; i++) { const x = 60 + r() * (W - 150), y = yAt(x) + (r() - 0.5) * 30, a = 3 + r() * 5; g.fillStyle = 'rgba(28,20,16,.5)'; g.beginPath(); g.ellipse(x + 1, y + 1.5, a, a * 0.6, 0, 0, 7); g.fill(); g.fillStyle = r() < 0.5 ? '#978a75' : '#82775f'; g.beginPath(); g.ellipse(x, y, a, a * 0.6, 0, 0, 7); g.fill(); }
  // the stretch already won glows
  const last = pts[save.done][0]; g.save(); g.beginPath(); g.rect(0, 0, last, H); g.clip(); g.strokeStyle = 'rgba(236,184,74,.55)'; g.lineWidth = 7; g.setLineDash([2, 16]); path(); g.stroke(); g.restore();
  const put = (s, x, y, z = Z) => g.drawImage(s.c, x - s.ax * z, y - s.ay * z, s.w * z, s.h * z), L = [];
  for (let i = 0; i < WIDE / 14; i++) L.push([r() * W, r() * H, () => decalSprite(Math.floor(r() * DECALS)), Z]);
  for (let i = 0; i < WIDE / 11; i++) { const x = r() * W, y = r() * (H + 40), t = x / W; if (Math.abs(y - yAt(x)) < 44 && true) continue; if (y > yAt(x) && y < yAt(x) + 105) continue; if (MISSIONS.some((_, k) => { const [a, b] = spot(k, H); return Math.abs(x - a) < 62 && y > b - 40 && y < b + 130; })) continue; L.push([x, y, () => r() < 0.12 ? rockSprite(t > 0.45 ? 0 : 1) : treeSprite(t > 0.6 ? 3 : r() < 0.3 ? 4 : Math.floor(r() * 3)), Z * (0.9 + r() * 0.3)]); }
  L.sort((a, b) => a[1] - b[1]); for (const [x, y, s, z] of L) put(s(), x, y, z);
  const k = buildingSprite('keep', 0, 3), l = buildingSprite('sanctum', -1); put(k, -14, H * 0.62 - 100, 27); put(l, W - 126, H * 0.5 - 116, 44);
  MISSIONS.forEach((m, i) => { const [x, y] = spot(i, H), z = m.foe === 'lich' || m.foe === 'behemoth' ? 34 : 40; g.save(); g.translate(x + 48, y - 14); g.scale(z, z); World.prototype.unit.call(null, g, { id: 1, k: m.foe, o: -1, u: true, rx: 0, ry: 0, face: -1, ph: 0, hp: 1, max: 1, fl: 0, hurt: -999 }, 0); g.restore(); });
  const fog = g.createLinearGradient(pts[Math.min(save.done + 1, MISSIONS.length)][0] + 40, 0, pts[Math.min(save.done + 1, MISSIONS.length)][0] + 420, 0); if (save.done < MISSIONS.length - 1) { fog.addColorStop(0, 'rgba(14,12,22,0)'); fog.addColorStop(1, 'rgba(14,12,22,.5)'); g.fillStyle = fog; g.fillRect(0, 0, W, H); }
}
// What to take into a free play run. Nothing is paid until the run begins. It always opens empty, so nobody spends silver by accident.
export const kit = {}, yard = {}; // supplies, and the level each kind of building goes up at
let page = 0;
export function leaf(i) { page = i; }
const tabs = () => `<div class="tabs" role="tablist">${['Supplies', 'Buildings'].map((n, i) => `<button class="flat ${page === i ? 'on' : ''}" role="tab" aria-selected="${page === i}" data-a="leaf" data-i="${i}">${n}</button>`).join('')}</div>`;
const pips = (v, n) => `<span aria-label="${v} of ${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</span>`;
const PLACES = { keep: 'Keep', walls: 'Walls and gates', towers: 'Archer and mage towers', picks: 'Auto collectors', hut: 'Builder huts', drill: 'Barracks', beds: 'Hovels' };
// One kind of building: how it looks at the level chosen, and what that level gives.
const place = (k, v, foot) => { const d = WORKS[k], n = Math.max(1, v), gain = d.add ? `+${d.add * n}` : `+${Math.round(d.gain * n * 100)}%`;
  return `<div class="place ${v ? 'own' : ''}"><h3><img src="${icon(d.icon === 'worker' ? 'auto' : d.icon, v)}" alt=""><b>${PLACES[k]}<small>${v ? `Level ${v}` : 'Plain'}</small></b></h3><p>${v ? '' : 'Level 1: '}${k === 'keep' ? '' : `${k === 'walls' ? `a gate and ${wallRun(n) - 1} walls` : 'one'} to place at the start, `.replace(/^./, c => v ? c.toUpperCase() : c)}${gain} ${d.stat}${k === 'picks' && v === WORK_MAX ? '. Auto collectors never run out, but work at half speed' : ''}</p><div class="count">${foot}</div></div>`; };
const free = () => picking ? Object.keys(BOONS).flatMap(k => Array(kit[k] || 0).fill(BOONS[k].cost)).sort((a, b) => b - a).slice(0, Math.min(3, save.picks)) : []; // the dearest ones are the free ones
const price = () => full() - free().reduce((a, b) => a + b, 0), full = () => Object.keys(BOONS).reduce((n, k) => n + BOONS[k].cost * (kit[k] || 0), 0) + WORK_KEYS.reduce((n, k) => { for (let i = 0; i < (yard[k] || 0); i++) n += headStart(k, i); return n; }, 0);
export function emptyKit() { for (const k in BOONS) kit[k] = 0; for (const k of WORK_KEYS) yard[k] = 0; }
export function plan(k, by) { const v = yard[k] || 0; if (!WORKS[k] || v + by < 0 || v + by > WORK_MAX || by > 0 && price() + headStart(k, v) > save.silver) return false; yard[k] = v + by; return true; }
export function pack(k, by) { const v = (kit[k] || 0) + by; if (!BOONS[k] || v < 0 || v > BOONS[k].max) return false; const was = kit[k]; kit[k] = v; if (by > 0 && price() > save.silver) { kit[k] = was; return false; } return true; }
export function payKit() { const n = price(), used = free().length; if (n && !spend(n)) return null; save.picks -= used; picking = false; keepIt(); return { ...kit, built: { ...yard }, spot: Math.random() * 1e9 | 0 }; }
export function prepare() {
  const n = price(), left = save.silver - n, any = full() > 0, spare = picking ? Math.min(3, save.picks) - free().length : 0;
  return `<header><button class="flat" data-a="free">Back</button><h2>Prepare <small>Lasts for one run</small></h2>${tabs()}<span class="silver" title="Silver left"><em></em>${left}</span></header><div class="scroll" id="kit"><div class="goods">${page ? WORK_KEYS.map(k => { const v = yard[k] || 0, cost = v < WORK_MAX ? headStart(k, v) : 0; return place(k, v, `<button data-a="lower" data-k="${k}" aria-label="Lower: ${PLACES[k]}" ${v ? '' : 'disabled'}>-</button><div>${pips(v, WORK_MAX)}<span class="silver ${cost > left ? 'dear' : ''}">${cost ? `<em></em>${cost}` : 'Full'}</span></div><button data-a="higher" data-k="${k}" aria-label="Raise: ${PLACES[k]}" ${!cost || cost > left ? 'disabled' : ''}>+</button>`); }).join('') : Object.entries(BOONS).map(([k, d]) => {
    const v = kit[k] || 0; return `<div class="${v ? 'own' : ''}"><h3><img src="${icon(d.icon)}" alt=""><b>${d.name}</b></h3><p>${d.each}</p><div class="count"><button data-a="less" data-k="${k}" aria-label="Less: ${d.name}" ${v ? '' : 'disabled'}>-</button><div><span aria-label="${v} of ${d.max}">${Array.from({ length: d.max }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</span><span class="silver ${v < d.max && !spare && d.cost > left ? 'dear' : ''}">${spare && v < d.max ? 'Free' : `<em></em>${d.cost}`}</span></div><button data-a="more" data-k="${k}" aria-label="More: ${d.name}" ${v >= d.max || !spare && d.cost > left ? 'disabled' : ''}>+</button></div></div>`; }).join('')}</div></div><footer>${save.picks ? `<button class="big ${picking ? 'hot' : ''}" data-a="pick3" aria-pressed="${picking}">${picking ? `${Math.min(3, save.picks)} free: on` : `Use ${Math.min(3, save.picks)} free`}</button>` : ''}${any ? '<button class="big" data-a="empty">Clear</button>' : ''}<button class="big go" data-a="embark">${any && !n ? 'Start' : n ? `Start for&nbsp;<span class="silver"><em></em>${n}</span>` : 'Start without upgrades'}</button></footer>`;
}
// The lasting upgrades, bought one level at a time. They count in every mission from then on.
export function boons() {
  return `<header><button class="flat" data-a="campaign">Back</button><h2>Upgrades <small>For the whole campaign</small></h2>${tabs()}${purse()}</header><div class="scroll" id="kit"><div class="goods">${page ? WORK_KEYS.map(k => { const v = save.built[k] || 0, cost = v < WORK_MAX ? headStart(k, v, true) : 0; return place(k, v, pips(v, WORK_MAX) + (cost ? `<button class="wide" data-a="raise" data-k="${k}" aria-label="Raise ${PLACES[k]} to level ${v + 1}" ${cost > save.silver ? 'disabled' : ''}><span class="silver"><em></em>${cost}</span></button>` : '<em class="full-up">Full</em>')); }).join('') : Object.entries(BOONS).map(([k, d]) => {
    const v = save.boons[k] || 0, cost = LASTING[k], full = v >= d.max, poor = cost > save.silver;
    return `<div class="${v ? 'own' : ''}"><h3><img src="${icon(d.icon)}" alt=""><b>${d.name}</b></h3><p>${d.each}${k === 'potions' || k === 'bombs' ? ', every mission' : ''}</p><div class="count"><span aria-label="${v} of ${d.max}">${Array.from({ length: d.max }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('')}</span>${full ? '<em class="full-up">Full</em>' : `<button class="wide" data-a="train" data-k="${k}" aria-label="Buy ${d.name}" ${poor ? 'disabled' : ''}><span class="silver"><em></em>${cost}</span></button>`}</div></div>`; }).join('')}</div></div>`;
}
export function shop() {
  return `<header><button class="flat" data-a="campaign">Back</button><h2>Buildings</h2>${purse()}</header><div class="scroll" id="shop"><p>Buy a building once and you can build it in every campaign mission. Free play always has them all.</p><div class="goods">${Object.entries(SHOP).map(([k, cost]) => {
    const d = BUILDINGS[k], own = save.owned.includes(k), short = cost - save.silver;
    return `<div class="${own ? 'own' : ''}"><img src="${icon(k)}" alt=""><b>${d.name}</b><p>${d.trains ? 'Trains ' + d.trains.map(u => (UNITS[u].many || UNITS[u].name + 's').toLowerCase()).join(' and ') + '.' + (k === 'workshop' ? ' Unlocks towers.' : k === 'tent' ? ' Unlocks medipacks.' : '') : d.info.replace('Gathers mana over time. ', '')}</p>${own ? '<em>Unlocked</em>' : `<button class="big ${short > 0 ? '' : 'go'}" data-a="buy" data-k="${k}" ${short > 0 ? 'disabled' : ''}><span class="silver"><em></em>${cost}</span></button>`}</div>`; }).join('')}</div></div>`;
}
// Free play's bonus after every third night: three cards out of the ten, and a fresh three for silver.
let cards = [], drawn = 0;
const shuffleCost = () => SHUFFLE.first + SHUFFLE.more * drawn;
function deal(have) { const l = Object.keys(GIFTS).filter(k => have[k] < GIFTS[k].max), fresh = l.filter(k => !cards.includes(k)), pool = fresh.length >= 3 ? fresh : l; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } cards = pool.slice(0, 3); }
export function newCards(have) { cards = []; drawn = 0; deal(have); }
export function reshuffle(have) { if (!spend(shuffleCost())) return false; drawn++; deal(have); return true; }
export const gifts = have => `<h2>Choose a bonus</h2><p>It lasts for the rest of this run.</p><div class="gifts">${cards.map(k => { const d = GIFTS[k]; return `<button data-a="gift" data-k="${k}"><img src="${icon(d.icon)}" alt=""><b>${d.name}</b><span>${d.each}</span>${d.max > 1 && have[k] ? `<small>You have ${have[k]}</small>` : ''}</button>`; }).join('')}</div><button class="big" data-a="reshuffle" ${save.silver < shuffleCost() ? 'disabled' : ''}>Show three others for&nbsp;<span class="silver"><em></em>${shuffleCost()}</span></button><p class="have">You have <span class="silver"><em></em>${save.silver}</span></p>`;
