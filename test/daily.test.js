// Stars, the daily challenge, the streak and the login rewards.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => null }) };
const daily = await import('../www/js/daily.js'), road = await import('../www/js/campaign.js'), closet = await import('../www/js/wardrobe.js'), { Sim } = await import('../www/js/sim.js'), { WARDROBE } = await import('../www/js/figures.js'), { SKINS } = await import('../www/js/skins.js');
const { play } = await import('./bot.js');
const mem = {}, store = { get: (k, d) => mem[k] ?? d, set: (k, v) => { mem[k] = v; } }; road.load(store); closet.load(store); daily.load(store);
const won = { won: true, low: 1, lost: 0 };
test('stars: one for winning, more for a keep that hardly suffered', () => { assert.deepEqual([{ won: false, low: 1, lost: 0 }, { won: true, low: 0.2, lost: 0 }, { won: true, low: 0.6, lost: 0 }, { won: true, low: 0.95, lost: 9 }, won].map(road.starsFor), [0, 1, 2, 2, 3]); });
test('one login reward a day, in order, and a skipped day loses nothing', () => {
  assert.ok(daily.claim('2027-01-01')); assert.equal(daily.claim('2027-01-01'), null); assert.equal(daily.claim('2026-12-31'), null); assert.ok(daily.claim('2027-01-09')); assert.equal(daily.save.taken, 2);
  for (let i = 10; i < 29; i++) assert.ok(daily.claim(`2027-01-${i}`)); for (let i = 1; i < 9; i++) assert.ok(daily.claim(`2027-02-0${i}`)); assert.equal(daily.save.taken, 29); assert.ok(['snow', 'blood', 'gold', 'crystal'].every(k => daily.save.skins.includes(k)));
});
test('every prize exists, and a prize piece cannot be bought', () => {
  for (const g of daily.GIFTS) { if (g.skin) assert.ok(SKINS[g.skin]); for (const id of g.ids || []) { const [k, p, v] = id.split(':'), l = k === 'sign' ? WARDROBE[g.on].parts.find(x => x[0] === 'sign') : WARDROBE[k].parts.find(x => x[0] === p); assert.equal(l[2].find(x => x[0] === (k === 'sign' ? p : v))?.[2], Infinity, id); } }
});
test('the streak grows on days in a row, starts over after a gap, and each star pays once a day', () => {
  const m = d => daily.challenge(d); let r = daily.finish({ ...won, low: 0.6 }, m('2027-03-01')); assert.deepEqual([r.stars, r.silver, r.streak], [2, 80, 1]); r = daily.finish(won, m('2027-03-01')); assert.deepEqual([r.silver, r.streak], [40, 1]); assert.equal(daily.finish(won, m('2027-03-01')).silver, 0);
  daily.finish(won, m('2027-03-02')); r = daily.finish(won, m('2027-03-03')); assert.equal(r.streak, 3); assert.ok(r.mile); assert.equal(daily.streak('2027-03-04'), 3); assert.equal(daily.streak('2027-03-05'), 0); assert.equal(daily.finish(won, m('2027-03-09')).streak, 1);
});
test('the same date is the same challenge, and dates differ', () => { assert.deepEqual(daily.challenge('2027-05-05'), daily.challenge('2027-05-05')); const names = new Set(Array.from({ length: 28 }, (_, i) => daily.challenge(`2027-05-${String(i + 1).padStart(2, '0')}`).twist)); assert.ok(names.size >= 6, [...names].join()); });
test('finishing every tutorial section pays the big prize once', () => { let big = 0; for (const k of ['a', 'b', 'a', 'c']) { const r = daily.learned(k, ['a', 'b', 'c']); if (r?.prize) big++; } assert.equal(big, 1); assert.ok(daily.save.skins.includes('oak')); });
test('what was earned survives a reload', () => { const n = road.save.silver, t = daily.save.taken; daily.load(store); road.load(store); assert.equal(road.save.silver, n); assert.equal(daily.save.taken, t); assert.ok(daily.save.skins.includes('oak')); });
