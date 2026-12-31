import { ODDS, PRIZE, nightly, omenFor, worth, MISSIONS } from '../www/js/missions.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { GUARDS, FIT, Sim, SQUAD, alive, chiefCost, N, UNITS, TECH, BUILDINGS, techStat, BOONS, priceOf, salvage, OMENS, LEVELS, crewed, CREWS, WORKS, WORK_MAX, WORK_TIME, GROW, growth, UPTIME, TRAPS } from '../www/js/sim.js';
import { play } from './bot.js';

test('doing nothing loses the keep', () => { const s = play(1, 1, false); assert.equal(s.over?.won, false); });
test('every road reaches the keep and gold is reachable, on 40 maps', () => {
  for (let i = 0; i < 40; i++) {
    const s = new Sim(i * 97, 1); s.buildFlow();
    for (const [x, y] of [[28, 0], [55, 28], [28, 55], [0, 28]]) assert.ok(s.flow[y * N + x] < 1e8, `seed ${i} ${x},${y}`);
    assert.ok([...s.ents.values()].filter(e => e.k === 'worker').every(e => e.ord.t === 'gather'));
  }
});
test('hostile commands cannot crash or cheat', () => {
  const s = new Sim(3, 2), foeUnit = [...s.ents.values()].find(e => e.o === 1), before = { ...foeUnit.ord };
  for (const c of [null, 5, {}, { t: 'move', ids: [foeUnit.id], x: 1, y: 1 }, { t: 'move', ids: 'x', x: NaN }, { t: 'build', ids: [2], k: '__proto__', at: [[1, 1]] }, { t: 'build', ids: [2], k: 'keep', at: [[5, 5]] }, { t: 'build', ids: [2], k: 'wall', at: [[1e9, -4], null, 'a'] }, { t: 'train', id: s.keep.id, k: 'lich' }, { t: 'gather', ids: [2], i: -1 }, { t: 'demolish', id: s.keep.id }, { t: 'research', id: s.keep.id, k: 'blade' }]) s.cmd(0, c);
  assert.deepEqual(foeUnit.ord, before); assert.ok(s.ents.has(s.keep.id)); assert.equal(s.players[0].gold, 220); s.step();
});
test('a builder nudged off its spot still finishes the job', () => {
  const s = new Sim(4, 1), w = [...s.ents.values()].find(e => e.k === 'worker');
  s.cmd(0, { t: 'build', ids: [w.id], k: 'gate', at: [[28, 33]] });
  const b = [...s.ents.values()].find(e => e.k === 'gate'); assert.ok(b);
  for (let i = 0; i < 20 * 40 && !b.done; i++) { s.step(); if (i % 60 === 0 && s.dist(w, b) < 1.3) { w.y = Math.floor(w.y) + (w.y > b.y ? 0.98 : 0.02); w.x = Math.floor(w.x) + (w.x > b.x ? 0.98 : 0.02); } }
  assert.ok(b.done);
});
const find = (s, k) => [...s.ents.values()].find(e => e.k === k);
test('a gate goes straight into a wall, and units can then pass', () => {
  const s = new Sim(4, 1), w = s.addBuilding('wall', 0, 28, 34, true), at = 34 * N + 28; assert.ok(s.blocked(28, 34));
  s.cmd(0, { t: 'gate', id: w.id }); const g = s.ents.get(s.at[at]); assert.equal(g.k, 'gate'); assert.ok(g.done); assert.ok(!s.blocked(28, 34)); assert.ok(s.blocked(28, 34, 1)); assert.ok(!s.ents.has(w.id));
  s.addBuilding('workshop', 0, 40, 27, true); const w2 = s.addBuilding('wall', 0, 27, 34, true);
  s.cmd(0, { t: 'build', ids: [find(s, 'worker').id], k: 'tower', at: [[27, 34]] }); assert.equal(s.ents.get(s.at[at - 1]).k, 'tower'); assert.ok(!s.ents.has(w2.id));
});
test('nurses, medipacks and every spell do their job', () => {
  const s = new Sim(4, 1); s.players[0].gold = 500; const run = n => { for (let i = 0; i < n * 20; i++) s.step(); };
  const hurt = s.addUnit('footman', 0, 28, 36); hurt.hp = 20; s.cmd(0, { t: 'cast', k: 'medipack', x: 28, y: 36 }); run(1); assert.ok(hurt.hp < 21, 'needs a tent');
  s.addBuilding('tent', 0, 40, 27, true); s.addBuilding('altar', 0, 43, 27, true); run(0.1); s.cmd(0, { t: 'cast', k: 'medipack', x: 28, y: 36 }); run(3); assert.ok(hurt.hp > 50); assert.equal(s.players[0].gold, 475);
  hurt.hp = 20; s.zones = []; s.addUnit('nurse', 0, 29, 37); run(4); assert.ok(hurt.hp > 40);
  const p = s.players[0], foe = s.addUnit('lich', -1, 28, 4); p.mana = 100; let hp = foe.hp; s.cmd(0, { t: 'cast', k: 'fire', x: 28, y: 4 }); run(0.6); assert.equal(foe.hp, hp, 'still falling'); run(1); assert.ok(foe.hp < hp - 40); hp = foe.hp; run(2); assert.ok(foe.hp < hp - 20, 'the fire lingers');
  const g = s.addUnit('brute', -1, 28, 10); s.cmd(0, { t: 'cast', k: 'frost', x: 28, y: 10 }); const y = g.y; run(2); assert.ok(Math.abs(g.y - y) < 0.4);
  p.mana = 100; s.cmd(0, { t: 'cast', k: 'ward', x: hurt.x, y: hurt.y }); hurt.hp = 100; s.hurt(hurt, 42); assert.equal(hurt.hp, 81); s.cmd(0, { t: 'cast', k: 'rage', x: hurt.x, y: hurt.y }); assert.ok(hurt.rageT > s.time); assert.equal(p.mana, 40);
  s.cmd(0, { t: 'cast', k: 'constructor', x: 1, y: 1 });
});
test('idle soldiers answer an attack nearby, then return to their post', () => {
  const s = new Sim(4, 1), a = s.addUnit('footman', 0, 28, 20); for (let i = 0; i < 20; i++) s.step();
  const w = s.addBuilding('hovel', 0, 27, 10, true), f = s.addUnit('ghoul', -1, 28.5, 9.3); s.phase = 'night'; s.night = 1; s.left = 999; let near = 99;
  for (let i = 0; i < 20 * 30; i++) { s.step(); near = Math.min(near, a.y); } assert.ok(near < 14); assert.ok(!s.ents.has(f.id)); assert.ok(Math.hypot(a.x - 28, a.y - 20) < 2.5, `${a.x},${a.y}`);
});
test('Collect splits collectors, and only collectors, between the closest gold and wood', () => {
  const s = new Sim(4, 1); for (let i = 0; i < 3; i++) s.addUnit('worker', 0, 26 + i, 32);
  const ws = [...s.ents.values()].filter(e => e.k === 'worker'), f = s.addUnit('footman', 0, 28, 36), all = [...ws, f].map(e => e.id), on = k => ws.filter(w => w.ord.t === 'gather' && w.ord.k === k).length;
  assert.equal(ws.length, 7);
  for (const g of [4, 1, 0, 7]) {
    s.cmd(0, { t: 'collect', ids: [...all, ...all], gold: g }); assert.equal(on(2), g); assert.equal(on(1), 7 - g); assert.equal(f.ord.t, 'idle');
    for (const w of ws) assert.equal(w.ord.i, s.nearTile(w.x, w.y, w.ord.k, 80));
  }
  s.cmd(0, { t: 'collect', ids: all, gold: 'x' }); assert.equal(on(2), 7);
  ws[0].load = 8; ws[0].loadK = 1; const { gold, wood } = s.players[0];
  for (let i = 0; i < 20 * 30; i++) s.step(); assert.ok(s.players[0].gold > gold); assert.equal(s.players[0].wood, wood + 8, 'wood in hand is dropped off first');
});
test('elixir: reachable on 60 maps, collected, and spent on mages and warlocks', () => {
  for (let i = 0; i < 60; i++) {
    const s = new Sim(i * 131 + 1, 1); let n = 0;
    for (let t = 0; t < N * N; t++) if (s.t[t] === 5) { n++; const x = t % N + 0.5, y = Math.floor(t / N) + 0.5, p = s.findPath(28, 31.5, x, y).pop(); assert.ok(Math.hypot(p[0] - x, p[1] - y) < 1.5, `seed ${i} ${x},${y}`); }
    assert.ok(n >= 9, `seed ${i}: ${n}`); s.buildFlow(); for (const [x, y] of [[28, 0], [55, 28], [28, 55], [0, 28]]) assert.ok(s.flow[y * N + x] < 1e8);
  }
  const s = new Sim(4, 1), P = s.players[0]; for (let i = 0; i < 3; i++) s.addUnit('worker', 0, 26 + i, 32);
  const ws = [...s.ents.values()].filter(e => e.k === 'worker'), ids = ws.map(e => e.id), on = k => ws.filter(w => w.ord.k === k).length;
  for (const [g, e] of [[3, 2], [0, 7], [7, 0], [1, 1]]) { s.cmd(0, { t: 'collect', ids, gold: g, elixir: e }); assert.deepEqual([on(2), on(1), on(5)], [g, 7 - g - e, e]); }
  s.cmd(0, { t: 'collect', ids, gold: 0, elixir: 7 }); for (let i = 0; i < 20 * 45; i++) s.step(); assert.ok(P.elixir >= 50, String(P.elixir));
  const b = s.addBuilding('sanctum', 0, 40, 27, true); P.elixir = 60; P.gold = 200; s.cmd(0, { t: 'train', id: b.id, k: 'mage' }); assert.equal(P.elixir, 35); s.cmd(0, { t: 'train', id: b.id, k: 'warlock' }); assert.equal(b.q.length, 1);
  s.cmd(0, { t: 'cancel', id: b.id }); assert.equal(P.elixir, 60);
});
test('academy: one material per line, and all 18 steps fit in about four minutes', () => {
  const s = new Sim(4, 1), P = s.players[0], b = s.addBuilding('academy', 0, 40, 27, true); s.left = 9999; Object.assign(P, { gold: 5000, wood: 5000, elixir: 5000 });
  for (const [ks, own] of [[['blade', 'plate'], 0], [['shot', 'frame'], 1], [['power', 'haste'], 2]]) for (const k of ks) for (const c of TECH[k].costs) assert.ok([0, 1, 2].every(i => (c[i] > 0) === (i === own)));
  const cheap = P.gold; s.cmd(0, { t: 'research', id: b.id, k: 'blade' }); s.cmd(0, { t: 'research', id: b.id, k: 'blade' }); assert.equal(P.gold, cheap - 95); s.cmd(0, { t: 'cancel', id: b.id }); assert.equal(P.gold, cheap - 40, 'the second level is refunded at its own price');
  for (const k of [...BUILDINGS.academy.research, 'name', '__proto__']) for (let i = 0; i < 4; i++) s.cmd(0, { t: 'research', id: b.id, k }); assert.equal(b.q.length, 18);
  let t = 0; while (b.q.length && t < 400) { s.step(); t += 0.05; } assert.ok(t < 250, String(t)); for (const k of BUILDINGS.academy.research) assert.equal(P[k], 3);
  const foe = () => { const f = s.addUnit('ghoul', -1, 50, 50); f.hp = f.max = 1000; return f; }, hit = k => { const f = foe(), a = s.addUnit(k, 0, 49, 50); s.strike(a, f); for (const b of s.air) { b.off = false; b.x = f.x; b.y = f.y; b.at = 0; } s.arrive(); const n = 1000 - f.hp; s.ents.delete(f.id); s.ents.delete(a.id); return n; };
  assert.ok(Math.abs(hit('footman') - 10 * 1.45) < 0.01); assert.ok(Math.abs(hit('mage') - 13 * 1.45) < 0.01); assert.ok(Math.abs(hit('catapult') - 42 * 1.45) < 0.01); assert.equal(hit('worker'), 3);
});
test('the numbers in the Academy panel match what happens in a fight', () => {
  for (const lv of [0, 1, 2, 3]) {
    const s = new Sim(4, 1), P = s.players[0]; for (const k of BUILDINGS.academy.research) P[k] = lv;
    for (const [k, t] of Object.entries(TECH)) for (const u of t.units) {
      const a = BUILDINGS[u] ? s.addBuilding(u, 0, 40, 27, true) : s.addUnit(u, 0, 45, 45), f = s.addUnit('ghoul', -1, 46, 45); f.hp = f.max = 150; let got;
      if (k === 'plate') { const h = a.hp = Math.min(50, a.max); s.hurt(a, 20); got = 20 - (h - a.hp); } else if (k === 'frame') { s.hurt(a, 50); got = (a.max - a.hp) * 2; } else { s.strike(a, f); for (const b of s.air) { b.off = false; b.x = f.x; b.y = f.y; b.at = 0; } s.arrive(); got = k === 'haste' ? a.cd : 150 - f.hp; }
      assert.ok(Math.abs(got - parseFloat(techStat(k, u, lv))) < 0.011, `${k} ${u} ${lv}: ${got}`); s.ents.delete(a.id); s.ents.delete(f.id);
    }
  }
});
test('monsters have beasts and no siege machines; your siege machines are untouched', () => {
  const seen = new Set(); for (let i = 1; i < 8; i++) for (let n = 0; n < 7; n++) { const s = new Sim(i, 4); s.night = n; s.startNight(); for (const q of s.queue) seen.add(q.k); }
  assert.deepEqual([...seen].sort(), ['acolyte', 'behemoth', 'bones', 'brute', 'ghoul', 'hound', 'lich', 'rider']);
  const f = UNITS.footman; for (const k of ['hound', 'behemoth']) assert.ok(UNITS[k].hp > f.hp && UNITS[k].cd > f.cd && UNITS[k].dmg > f.dmg);
  assert.ok(UNITS.catapult.dmg === 42 && UNITS.ballista.dmg === 34 && BUILDINGS.workshop.trains.length === 3);
  const wins = (k, n) => { const s = new Sim(4, 1); s.left = 9999; s.phase = 'night'; for (let i = 0; i < n; i++) s.addUnit('footman', 0, 27 + i, 14); const b = s.addUnit(k, -1, 28, 10); for (let i = 0; i < 1200 && s.ents.has(b.id); i++) s.step(); return !s.ents.has(b.id); };
  assert.ok(wins('hound', 2), 'two footmen beat a hound'); assert.ok(wins('behemoth', 4), 'four footmen beat a behemoth');
});
test('recruits come from the keep, cost little and are the weakest soldier', () => {
  const s = new Sim(4, 1), P = s.players[0], n = () => [...s.ents.values()].filter(e => e.k === 'recruit').length; for (let i = 0; i < 4; i++) s.cmd(0, { t: 'train', id: s.keep.id, k: 'recruit' });
  assert.equal(P.gold, 220 - 60); for (let i = 0; i < 20 * 11; i++) s.step(); assert.equal(n(), 4);
  for (const k of ['footman', 'archer', 'knight', 'mage', 'warlock']) for (const f of ['hp', 'dmg', 'time']) assert.ok(UNITS.recruit[f] < UNITS[k][f], k + f);
});
test('waves come from a wide front in one general direction, and every spot can reach the keep', () => {
  for (let i = 1; i <= 24; i++) {
    const s = new Sim(i, 1); s.sides = [i % 8]; s.left = 0; const seen = []; let last = s.nextId;
    for (let n = 0; n < 20 * 30; n++) { s.step(); for (const e of s.ents.values()) if (e.o === -1 && e.id >= last) { seen.push([e.x, e.y]); last = e.id + 1; } }
    assert.ok(seen.length >= 8, 'monsters arrived');
    const off = seen.map(([x, y]) => { const d = Math.atan2(y - N / 2, x - N / 2) - (i % 8 - 2) * Math.PI / 4; return Math.atan2(Math.sin(d), Math.cos(d)); });
    assert.ok(off.every(d => Math.abs(d) < 0.8), 'all from the same direction'); assert.ok(Math.max(...off) - Math.min(...off) > 0.35, 'spread out, not one road');
    for (let d = 0; d < 8; d++) assert.ok(s.frontTiles(d).length >= 6, `map ${i} front ${d}`);
  }
});
test('a scarecrow draws monsters first, past archers, then they go for the keep', () => {
  const run = lure => { const s = new Sim(4, 1); for (let y = 6; y < 26; y++) for (let x = 14; x < 42; x++) s.t[y * N + x] = 0; s.dirty = true; s.left = 9999; s.phase = 'night';
    const b = lure && s.addBuilding('scarecrow', 0, 25, 16, true), a = s.addUnit('archer', 0, 30.5, 14.5); a.hp = a.max = 9999;
    const m = [0, 1, 2, 3].map(i => s.addUnit('ghoul', -1, 29 + i, 9)); m.forEach(u => u.hp = u.max = 9999); for (let i = 0; i < 20 * 14; i++) s.step(); return { s, b, a, m }; };
  const r = run(true); assert.ok(r.b.hp < r.b.max, 'scarecrow attacked'); assert.equal(r.a.hp, r.a.max, 'archer left alone'); assert.ok(r.m.every(u => Math.hypot(u.x - 25.5, u.y - 16.5) < 3.5));
  const q = run(false); assert.ok(q.a.hp < q.a.max, 'without one, they fight the archer');
  r.a.x = 5; r.s.kill(r.b); r.s.step(); assert.ok(r.m.every(u => !r.s.lured(u)));
  const far = new Sim(4, 1), g = far.addUnit('ghoul', -1, 28, 3); far.addBuilding('scarecrow', 0, 28, 16, true); far.step(); assert.ok(!far.lured(g), 'too far to notice'); g.x = 28.5; g.y = 5.2; assert.ok(!far.lured(g), 'just outside'); g.y = 5.8; assert.ok(far.lured(g), 'just inside');
});
test('the keep sets a rally point per player: soldiers gather there, collectors do not', () => {
  const s = new Sim(4, 2), old = new Set(s.ents.keys()); s.left = 9999; s.players[0].gold = s.players[1].gold = 500; const f = [28.5, 38.5];
  s.cmd(0, { t: 'rally', id: s.keep.id, x: f[0], y: f[1] }); assert.deepEqual(s.snapshot().pl.map(p => p[12]), [f, 0]);
  const b = s.addBuilding('barracks', 0, 33, 26, true); s.cmd(0, { t: 'train', id: b.id, k: 'footman' }); for (const k of ['recruit', 'worker']) s.cmd(0, { t: 'train', id: s.keep.id, k }); s.cmd(1, { t: 'train', id: s.keep.id, k: 'recruit' });
  for (let i = 0; i < 20 * 25; i++) s.step(); const near = [...s.ents.values()].filter(e => e.u && !old.has(e.id)).map(e => [e.k, e.o, Math.hypot(e.x - f[0], e.y - f[1]) < 3]).sort();
  assert.deepEqual(near, [['footman', 0, true], ['recruit', 0, true], ['recruit', 1, false], ['worker', 0, false]]);
});
test('a scarecrow starts luring as soon as it is built', () => {
  const s = new Sim(4, 1), w = [...s.ents.values()].filter(e => e.k === 'worker').map(e => e.id); s.left = 9999; s.cmd(0, { t: 'build', ids: w, k: 'scarecrow', at: [[28, 20]] });
  const c = [...s.ents.values()].find(e => e.k === 'scarecrow'); assert.ok(!c.done); for (let i = 0; i < 58; i++) s.step(); assert.ok(!c.done, 'not before 3 seconds'); for (let i = 0; i < 4; i++) s.step(); assert.ok(c.done && c.hp === c.max, 'up by itself'); assert.ok(w.every(i => s.ents.get(i).ord.t !== 'build'), 'nobody is called away'); s.step(); assert.ok(s.lure[15 * N + 28] < 11);
  s.addBuilding('wall', 0, 31, 20, true); s.players[0].wood = 100; s.cmd(0, { t: 'build', ids: [], k: 'scarecrow', at: [[31, 20]] }); for (let i = 0; i < 62; i++) s.step(); assert.ok([...s.ents.values()].some(e => e.k === 'scarecrow' && e.x === 31 && e.done), 'in a wall, and without a collector');
});
test('walls go over trees and clear them, and everyone can walk through trees', () => {
  const s = new Sim(4, 1); s.left = 9999; for (let y = 18; y < 24; y++) for (let x = 18; x < 38; x++) { s.t[y * N + x] = 1; s.amt[y * N + x] = 90; } s.dirty = true;
  const w = [...s.ents.values()].filter(e => e.k === 'worker').map(e => e.id), at = [[26, 20], [27, 20], [28, 20]]; s.snapshot(); s.cmd(0, { t: 'build', ids: w, k: 'wall', at });
  assert.ok(at.every(([x, y]) => s.t[y * N + x] === 0), 'trees cleared'); assert.equal(s.snapshot().tc.length, 3); assert.equal(s.players[0].wood, 180 - 3 * BUILDINGS.wall.cost[1] + 9, 'three trees give a little wood'); for (let i = 0; i < 20 * 40; i++) s.step(); assert.equal([...s.ents.values()].filter(e => e.k === 'wall' && e.done).length, 3);
  const f = s.addUnit('footman', 0, 32.5, 25.5); s.cmd(0, { t: 'move', ids: [f.id], x: 32.5, y: 16.5 }); let inside = false; for (let i = 0; i < 20 * 6; i++) { s.step(); if (s.t[Math.floor(f.y) * N + Math.floor(f.x)] === 1) inside = true; } assert.ok(inside && f.y < 17.5, 'straight through');
  const g = s.addUnit('ghoul', -1, 35.5, 16.5); s.phase = 'night'; f.x = 5; f.y = 50; s.cmd(0, { t: 'stop', ids: [f.id] }); inside = false; for (let i = 0; i < 20 * 3; i++) { s.step(); if (s.t[Math.floor(g.y) * N + Math.floor(g.x)] === 1) inside = true; } assert.ok(inside, 'monsters too');
  s.players[0].wood = 0; s.cmd(0, { t: 'build', ids: w, k: 'wall', at: [[22, 20]] }); assert.equal(s.t[20 * N + 22], 1, 'no wood, tree stays');
});
test('demolish: trees, ore, springs and your own buildings give materials back', () => {
  const s = new Sim(4, 2), P = s.players[0], at = k => s.t.indexOf(k), before = () => [P.gold, P.wood, P.elixir], d = (f) => { const a = before(); f(); return before().map((v, i) => v - a[i]); };
  assert.deepEqual(d(() => s.cmd(0, { t: 'raze', tiles: [at(1)] })), [0, 3, 0]); assert.deepEqual(d(() => s.cmd(0, { t: 'raze', tiles: [at(2)] })), [20, 0, 0]); assert.deepEqual(d(() => s.cmd(0, { t: 'raze', tiles: [at(5)] })), [0, 0, 8]); assert.deepEqual(d(() => s.cmd(0, { t: 'raze', tiles: [at(3)] })), [0, 0, 0]);
  const g = at(2); s.amt[g] = 5; assert.deepEqual(d(() => s.cmd(0, { t: 'raze', tiles: [g, g, g] })), [5, 0, 0], 'nearly empty ore gives what is left, once'); assert.equal(s.t[g], 0);
  const b = s.addBuilding('barracks', 0, 34, 26, true), h = s.addBuilding('barracks', 0, 38, 26, true), o = s.addBuilding('hovel', 1, 20, 26, true); h.hp = h.max / 2;
  assert.deepEqual(d(() => s.cmd(0, { t: 'raze', b: [b.id, b.id] })), [40, 90, 0], 'all of it back'); assert.deepEqual(d(() => s.cmd(0, { t: 'raze', b: [h.id] })), [20, 45, 0], 'less when damaged');
  assert.deepEqual(d(() => s.cmd(0, { t: 'raze', b: [o.id, s.keep.id, 'x', null], tiles: [-1, 1e9, 'a', null, 0.5] })), [0, 0, 0]); assert.ok(s.ents.has(o.id) && s.ents.has(s.keep.id));
  s.addUnit('worker', 0, 28, 33); const i = at(2), ws = [...s.ents.values()].filter(e => e.k === 'worker' && e.o === 0); assert.deepEqual(d(() => s.cmd(0, { t: 'build', ids: [ws[0].id], k: 'wall', at: [[i % N, Math.floor(i / N)]] })), [20, -BUILDINGS.wall.cost[1], 0], 'a wall over gold');
  const j = at(2); assert.deepEqual(d(() => s.cmd(0, { t: 'build', ids: [ws[0].id], k: 'hovel', at: [[j % N, Math.floor(j / N)]] })), [0, 0, 0], 'other buildings never cover ore'); for (let n = 0; n < 200; n++) s.step(); s.snapshot();
});
test('a builder hut slowly repairs buildings in its circle, and huts do not add up', () => {
  const run = huts => { const s = new Sim(4, 1), w = s.addBuilding('wall', 0, 34, 28, true), far = s.addBuilding('wall', 0, 5, 5, true); s.left = 9999; for (let i = 0; i < huts; i++) s.addBuilding('hut', 0, 36, 24 + i * 3, true); w.hp = 100; far.hp = 100; s.keep.hp = 1000; for (let i = 0; i < 20 * 30; i++) s.step(); return [w.hp, far.hp, s.keep.hp]; };
  const [w, far, keep] = run(1); assert.ok(w > 195 && w < 220, 'wall ' + w); assert.equal(far, 100); assert.ok(keep > 1400 && keep < 1500, 'keep ' + keep); assert.deepEqual(run(2), [w, far, keep]); assert.deepEqual(run(0), [100, 100, 1000]);
});
test('auto collectors: only on materials, one per spot, steady, and they pack up when it runs out', () => {
  const s = new Sim(4, 1), P = s.players[0], w = [...s.ents.values()].filter(e => e.k === 'worker'); s.left = 9999; s.time = 0; assert.equal(UNITS.worker.cost[0], 25);
  const spot = k => { let best = -1, bd = 99; for (let i = 0; i < N * N; i++) if (s.t[i] === k) { const d = Math.hypot(i % N - 28, Math.floor(i / N) - 28); if (d < bd) { bd = d; best = i; } } return [best % N, Math.floor(best / N)]; };
  const put = at => s.cmd(0, { t: 'build', ids: w.map(u => u.id), k: 'auto', at: [at] }), autos = () => [...s.ents.values()].filter(e => e.k === 'auto');
  put([28, 34]); assert.equal(autos().length, 0, 'not on bare ground');
  for (const [k, name] of [[2, 'gold'], [1, 'wood'], [5, 'elixir']]) {
    P.gold = P.wood = 500; const at = spot(k); put(at); const b = autos()[0]; assert.ok(b, name); put([at[0] + 1, at[1]]); put([at[0], at[1] + 1]); assert.equal(autos().filter(e => s.t[e.y * N + e.x] === k).length, 1, 'one per spot'); assert.equal(s.t[at[1] * N + at[0]], k, 'the material stays');
    for (let i = 0; i < 20 * 40 && !b.done; i++) s.step(); assert.ok(b.done, name + ' built'); for (const u of w) { u.ord = { t: 'idle' }; u.load = 0; }
    const was = P[name]; for (let i = 0; i < 20 * 20; i++) s.step(); assert.ok(Math.abs(P[name] - was - 20) <= 2, `${name} ${P[name] - was}`);
    for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) { const i = (at[1] + y) * N + at[0] + x; if (s.t[i] === k) s.amt[i] = 1; } for (let i = 0; i < 20 * 110 && s.ents.has(b.id); i++) s.step(); assert.ok(!s.ents.has(b.id), name + ' packed up');
  }
  s.snapshot();
});
test('auto collectors wear out after 250, cannot be mended, and monsters leave them alone', () => {
  const s = new Sim(4, 1), P = s.players[0]; let i = 0; while (s.t[i] !== 2) i++; const b = s.addBuilding('auto', 0, i % N, Math.floor(i / N), true), g = P.gold; s.addBuilding('hut', 0, b.x + 3, b.y + 3, true); s.left = 9999; s.phase = 'night'; b.hp = 200; for (const e of [...s.ents.values()]) if (e.k === 'worker') s.kill(e);
  const p = s.freeSpot(b.x - 1, b.y), mobs = Array.from({ length: 4 }, () => s.addUnit('ghoul', -1, ...p)); s.hurt(b, 50); assert.equal(b.hp, 200);
  for (let n = 0; n < 20 * 30; n++) { s.step(); assert.ok(!mobs.some(m => m.tg === b.id), 'not a target'); } const got = P.gold - g; assert.ok(got > 25 && b.hp === 200 - got, `${got} ${b.hp}`);
  for (const m of mobs) if (s.ents.has(m.id)) s.kill(m); s.keep.max = s.keep.hp = 1e6; for (let n = 0; n < 20 * 200 && s.ents.has(b.id); n++) s.step(); assert.ok(!s.ents.has(b.id)); assert.equal(P.gold - g, 200, 'and nothing is paid back'); assert.equal(s.t[i], 2);
  const w = new Sim(4, 1); for (let x = 0; x < N; x++) if (w.t[20 * N + x] !== 1) w.t[20 * N + x] = 1; const a = w.addBuilding('auto', 0, 28, 20, true); assert.ok(!w.blocked(28, 20, 1), 'walked past'); assert.ok(w.blocked(28, 20)); assert.ok(a);
});

test('an upgraded auto collector lasts longer, works faster and still wears out', () => {
  const dig = lv => { const s = new Sim(4, 1), P = s.players[0]; let i = 0; while (s.t[i] !== 2) i++; const b = s.addBuilding('auto', 0, i % N, Math.floor(i / N), true); for (const e of [...s.ents.values()]) if (e.k === 'worker') s.kill(e);
    P.gold = P.wood = 999; for (let l = 0; l < lv; l++) { s.cmd(0, { t: 'raise', ids: [b.id] }); assert.ok(b.rise > 0); for (let n = 0; n < UPTIME * 20 + 2; n++) s.thinkBuilding(b, 0.05); assert.equal(b.lv, l + 1); }
    s.cmd(0, { t: 'raise', ids: [b.id] }); if (lv === 3) assert.ok(!b.rise, 'no fourth level'); b.rise = 0; b.hp = b.max; const g = P.gold, ore = () => s.amt.reduce((a, v, j) => a + (s.t[j] === 2 ? v : 0), 0), left = ore(); let n = 0; for (; s.ents.has(b.id) && n < 20 * 2000; n++) { s.left = 999; s.step(); } return [P.gold - g, n / 20, left - ore()]; };
  const [a, ta, da] = dig(0), [b, tb, db] = dig(3); assert.equal(a, 250); assert.equal(b, 250 + 3 * GROW.auto.life); assert.ok(tb > ta * 1.5 && tb < ta * 2.8 && tb < 1000, `${ta} ${tb}`); assert.ok(Math.abs(da - db) < 8, `the ground gives as much: ${da} ${db}`);
});

test('shields sometimes stop blades and arrows, never magic or siege', () => {
  const s = new Sim(5, 1), rate = (from, a, to, b) => {
    const x = s.addUnit(a, from, 28, 30), y = s.addUnit(b, to, 28.6, 30); let n = 0;
    for (let i = 0; i < 3000; i++) { s.events = []; y.hp = y.max = 1e6; s.strike(x, y); if (s.events.some(v => v[0] === 'parry')) { n++; assert.equal(y.hp, 1e6, 'a parry stops the whole blow'); } }
    s.ents.delete(x.id); s.ents.delete(y.id); return n / 3000;
  };
  const near = (v, w) => assert.ok(Math.abs(v - w) < 0.03, `${v} is not near ${w}`);
  near(rate(-1, 'ghoul', 0, 'footman'), 0.25); near(rate(-1, 'bones', 0, 'knight'), 0.25); near(rate(-1, 'ghoul', 0, 'recruit'), 0.1);
  near(rate(0, 'footman', -1, 'brute'), 0.08); near(rate(0, 'archer', -1, 'rider'), 0.08);
  assert.equal(rate(-1, 'ghoul', 0, 'archer'), 0, 'no shield, no parry');
  for (const k of ['catapult', 'ballista', 'mage', 'warlock']) for (const b of ['brute', 'rider']) assert.equal(rate(0, k, -1, b), 0, k);
  assert.equal(rate(-1, 'acolyte', 0, 'footman'), 0);
});

test('campaign missions lock buildings, end on their own last night, and two pay for a building', async () => {
  const { MISSIONS, SHOP } = await import('../www/js/missions.js'), camp = await import('../www/js/missions.js');
  assert.ok(MISSIONS[0].silver + MISSIONS[1].silver >= Math.min(...Object.values(SHOP)));
  assert.ok(MISSIONS.reduce((n, m) => n + m.silver, 0) >= Object.values(SHOP).reduce((a, b) => a + b), 'the road pays for every building');
  const s = new Sim(4000, 1, 'normal', { ...MISSIONS[0], locked: Object.keys(camp.SHOP) }), p = s.players[0]; Object.assign(p, { gold: 999, wood: 999 });
  const ids = [...s.ents.values()].filter(e => e.k === 'worker').map(e => e.id), spot = k => { for (let i = 0; i < N * N; i++) { const n = s.ents.size; s.cmd(0, { t: 'build', k, ids, at: [[i % N, Math.floor(i / N)]] }); if (s.ents.size > n) return true; } return false; };
  for (const k of [...Object.keys(SHOP), 'tower', 'spire']) assert.equal(spot(k), false, k + ' is locked'); assert.equal(spot('barracks'), true);
  s.night = MISSIONS[0].nights - 1; s.phase = 'day'; s.left = 0.01; s.step(); assert.equal(s.phase, 'night'); assert.ok(!s.queue.some(q => q.chief)); s.queue = []; s.left = 0.01; s.step(); assert.equal(s.over?.won, true); assert.equal(s.over.nights, MISSIONS[0].nights);
  const b = new Sim(1, 1, 'normal', { ...MISSIONS[4], locked: [] }); b.night = MISSIONS[4].nights - 1; b.phase = 'day'; b.left = 0.01; b.step(); assert.equal(b.queue.filter(q => q.chief && q.k === 'behemoth').length, 1);
  b.queue = b.queue.filter(q => q.chief); b.left = 30; b.step(); b.left = 0.01; b.step(); b.step(); assert.ok(!b.over, 'the leader must fall first'); for (const e of [...b.ents.values()]) if (e.chief) b.kill(e); b.step(); b.step(); assert.equal(b.over?.won, true);
});
test('every campaign mission has its own land and attack plan, and all its sides can reach a keep', async () => {
  const { MISSIONS } = await import('../www/js/missions.js'), seen = new Set();
  for (const [i, m] of MISSIONS.entries()) {
    const s = new Sim(4000 + i * 97, 1, 'normal', m), key = JSON.stringify([m.map, m.passes, m.keeps, m.sides, m.turn]); assert.ok(!seen.has(key), m.name); seen.add(key);
    for (const d of new Set(m.sides.flat())) assert.ok(s.frontTiles(d).length >= 12, `${m.name}: side ${d}`);
    for (const e of s.ents.values()) if (e.k === 'worker') assert.equal(e.ord.t, 'gather', m.name + ': collectors start with work');
    for (let n = 0; n < m.nights; n++) { s.night = n; s.pickSides(); assert.deepEqual(s.sides, m.sides[Math.floor(n * m.sides.length / m.nights)]); }
  }
});
test('missions: one pass funnels, turns alternate, own monsters only, and losing either keep loses', async () => {
  const { MISSIONS } = await import('../www/js/missions.js');
  const a = new Sim(4000, 1, 'normal', MISSIONS[0]); a.left = 0.01; a.step(); assert.ok(a.queue.every(q => q.k === 'ghoul' && q.side === 2)); for (let i = 0; i < N; i++) for (const j of [i, i * N, (N - 1) * N + i]) if (i < N - 12) assert.ok(a.blocked(j % N, Math.floor(j / N), 1), 'mountains');
  const t = new Sim(4291, 1, 'normal', MISSIONS[3]); t.left = 0.01; t.step(); const q = t.queue.map(x => x.side), k = q.lastIndexOf(0); assert.ok(k > 0 && q.slice(0, k + 1).every(x => x === 0) && q.slice(k + 1).length && q.slice(k + 1).every(x => x === 4));
  const w = new Sim(4679, 1, 'normal', MISSIONS[7]), [k1, k2] = w.keeps; assert.ok(k2 && k1 !== k2); w.cmd(0, { t: 'train', id: k2.id, k: 'worker' }); assert.equal(k2.q.length, 1); w.kill(k2); assert.equal(w.over?.won, false);
  const f = new Sim(4388, 1, 'normal', MISSIONS[4]); assert.equal(f.players[0].wood, 180); assert.ok([...f.ents.values()].filter(e => e.k === 'wall' && e.o === 0).length > 50);
  const free = new Sim(5, 1); assert.equal(free.keeps.length, 1); assert.deepEqual([free.keep.x, free.keep.y], [N / 2 - 2, N / 2 - 2]);
});

// Walks one squad to (x, y) and reports whether it arrived. It may touch the line between two buildings, never the inside of one.
const walk = (s, u, x, y, secs = 25) => {
  s.cmd(0, { t: 'move', ids: [u.id], x, y }); let far = 0;
  for (let i = 0; i < secs * 20; i++) {
    s.step(); const b = s.at[Math.floor(u.y) * N + Math.floor(u.x)], e = b && s.ents.get(b);
    if (e && e.k !== 'gate') assert.ok(Math.min(Math.abs(u.x - Math.round(u.x)), Math.abs(u.y - Math.round(u.y))) < 0.01, `inside ${e.k} at ${u.x},${u.y}`);
    far = Math.max(far, Math.abs(u.y - 40)); if (Math.hypot(u.x - x, u.y - y) < 0.8) return { ok: true, far };
  }
  return { ok: false, far };
};
const field = () => { const s = new Sim(4, 1); for (let y = 33; y < 48; y++) for (let x = 6; x < 50; x++) s.t[y * N + x] = 0; s.left = 999; return s; };
test('squads slip between buildings that touch, never through one', () => {
  const s = field(); for (let y = 34; y < 46; y += 2) s.addBuilding('hovel', 0, 20, y, true); // a tight row, 12 tiles long
  const u = s.addUnit('footman', 0, 17, 40.5), r = walk(s, u, 25, 40.5); assert.ok(r.ok); assert.ok(r.far < 2.5, 'went round');
  const t = field(); for (let y = 34; y < 46; y++) t.addBuilding('wall', 0, 20, y, true); const v = t.addUnit('footman', 0, 17, 40.5); assert.ok(walk(t, v, 25, 40.5).far > 4, 'no way through plain wall');
});
test('squads slip between a wall and a building; monsters cannot', () => {
  const s = field(); for (let y = 34; y < 40; y++) s.addBuilding('wall', 0, 20, y, true); s.addBuilding('hovel', 0, 20, 40, true); for (let y = 42; y < 47; y++) s.addBuilding('wall', 0, 20, y, true);
  const r = walk(s, s.addUnit('knight', 0, 17, 38.5), 25, 41.5); assert.ok(r.ok); assert.ok(r.far < 3);
  const g = s.addUnit('ghoul', -1, 24, 40), id = g.id; for (let i = 0; i < 60 && s.ents.has(id); i++) { s.step(); assert.equal(s.at[Math.floor(g.y) * N + Math.floor(g.x)], 0); assert.ok(!g.slip); }
});
test('a crowd gets through a packed base with nobody left inside', () => {
  const s = field(); for (let x = 18; x < 24; x += 2) for (let y = 34; y < 46; y += 2) s.addBuilding('hovel', 0, x, y, true);
  const us = []; for (let i = 0; i < 16; i++) us.push(s.addUnit(i % 3 ? 'footman' : 'recruit', 0, 11 + i % 4 * 1.1, 37 + Math.floor(i / 4) * 1.2));
  s.cmd(0, { t: 'move', ids: us.map(u => u.id), x: 29, y: 40 }); for (let i = 0; i < 30 * 20; i++) s.step();
  assert.equal(us.filter(u => u.x > 24.4).length, 16); assert.ok(us.every(u => !u.slip && !s.at[Math.floor(u.y) * N + Math.floor(u.x)]));
});

test('only the one who is hit is hurt, and the commander is reached last unless attacked from behind', () => {
  const s = field(), u = s.addUnit('recruit', 0, 30, 40); s.even(u); const one = u.max / 9; assert.equal(u.m[0], one * 2); u.aim = 17; // facing right
  s.hurt(u, 2, 31, 40); assert.equal(u.m.filter(h => h < one - 1e-6).length, 1); assert.equal(u.m[0], one * 2); const first = u.m.findIndex(h => h < one - 1e-6); s.hurt(u, one - 2, 31, 40); assert.equal(u.m[first], 0, 'and dies'); assert.equal(alive(u), 7); assert.equal(u.cap || 0, 0);
  while (alive(u) > 1) s.hurt(u, 1, 31, 40); assert.ok(!u.cap && u.m[0] > one * 2 - 1, 'from the front, the commander is last');
  const v = s.addUnit('footman', 0, 30, 44); s.even(v); v.aim = 17; const all = [...v.m]; s.hurt(v, 6, 29, 44); assert.ok(v.m[0] < all[0], 'from behind, the commander is hit'); assert.deepEqual(v.m.slice(1), all.slice(1));
  while (!v.cap) s.hurt(v, 4, 29, 44); s.hurt(v, 12, 31, 44); const left = alive(v), n = s.addUnit('nurse', 0, 30.5, 44); assert.ok(left <= 4); assert.equal(v.cap, left); for (let t = 0; t < 700; t++) s.step(); assert.equal(alive(v), left, 'the dead stay dead'); assert.ok(Math.abs(v.hp - s.top(v)) < 1e-5, 'the living are healed'); assert.ok(!n.tg);
  const g = s.addUnit('ghoul', -1, 45, 45); s.hurt(g, 3, 44, 45); assert.equal(g.m.filter((h, i) => h < g.max * (i ? 1 : 2) / 5 - 1e-6).length, 1, 'packs too'); for (const e of s.snapshot().e) if (e[0] === g.id) assert.equal(e[14].length, 4);
});
test('a new commander costs half, walks to the squad, and healing works again', () => {
  const s = field(); for (const e of [...s.ents.values()]) if (e.k === 'worker') s.kill(e); s.addBuilding('barracks', 0, 22, 36, true); const u = s.addUnit('footman', 0, 34, 42), p = s.players[0]; u.hp = u.max * 2 / 6; u.cap = 2; p.gold = 100;
  s.cmd(0, { t: 'chief', ids: [u.id] }); assert.equal(p.gold, 100 - chiefCost('footman')); assert.equal(chiefCost('footman'), 20); s.cmd(0, { t: 'chief', ids: [u.id] }); assert.equal(p.gold, 80, 'only one at a time');
  let lone = null, i = 0; for (; i < 1200 && u.cap; i++) { s.step(); lone ||= [...s.ents.values()].find(e => e.lone); if (lone && s.ents.has(lone.id)) { s.cmd(0, { t: 'move', ids: [lone.id], x: 5, y: 5 }); } }
  assert.ok(lone); assert.equal(u.cap, 0); assert.ok(!s.ents.has(lone.id)); assert.equal(alive(u), 3);
  s.addUnit('nurse', 0, 34.5, 42); for (i = 0; i < 600; i++) s.step(); assert.equal(u.hp, u.max);
  const v = s.addUnit('footman', 0, 34, 46); v.cap = 1; v.hp = v.max / 6; const g = p.gold; s.cmd(0, { t: 'chief', ids: [v.id] }); s.kill(v); for (i = 0; i < 300; i++) s.step(); assert.equal(p.gold, g, 'paid back when the squad is gone'); assert.ok(![...s.ents.values()].some(e => e.lone));
});

test('a glow light stays lit, hurts and heals nobody, and only so many burn at once', () => {
  const s = field(); s.addBuilding('altar', 0, 22, 36, true); s.countSupply(); const u = s.addUnit('footman', 0, 30, 40); u.hp = 50; const cast = x => { s.players[0].mana = 100; s.cmd(0, { t: 'cast', k: 'glow', x, y: 40 }); s.step(); };
  cast(30); assert.ok(s.players[0].mana < 91); for (let i = 0; i < 2000; i++) s.step(); assert.equal(s.zones.length, 1); assert.equal(u.hp, 50); assert.ok(JSON.parse(JSON.stringify(s.snapshot())).z[0][4] > 1000);
  for (let i = 0; i < 14; i++) cast(20 + i); s.step(); assert.equal(s.zones.length, 12); assert.equal(s.zones[0].x, 22);
});

test('boulders and bolts fly, and may miss: boulders mostly miss what moves, bolts what stands', () => {
  const rate = (k, v) => { const s = field(), a = s.addUnit(k, 0, 24, 40), g = s.addUnit('brute', -1, 31, 40); s.good = [a]; s.bad = [g]; let hit = 0; for (let i = 0; i < 600; i++) { g.hp = g.max = 1e6; g.x = 31; g.y = 40; g.vx = v; g.vy = 0; s.strike(a, g); const b = s.air[0]; assert.equal(g.hp, 1e6, 'nothing before it lands'); g.x += v * (b.at - s.time); b.at = 0; s.arrive(); hit += g.hp < 1e6; } return hit / 600; };
  const cs = rate('catapult', 0), cm = rate('catapult', 1.2), bs = rate('ballista', 0), bm = rate('ballista', 1.2);
  assert.ok(cs > 0.86 && cm < 0.68 && cm > 0.5, `catapult ${cs} ${cm}`); assert.ok(bs > 0.82 && bm > bs, `ballista ${bs} ${bm}`);
  const s = field(), a = s.addUnit('catapult', 0, 24, 40), g = s.addUnit('brute', -1, 31, 40); s.strike(a, g); assert.ok(s.air[0].at - s.time > 1, 'a boulder takes its time'); s.strike(s.addUnit('ballista', 0, 24, 41), g); assert.ok(s.air[1].at - s.time < 0.4);
});

test('fire bomb and blizzard touch your own troops, but far less', () => {
  const s = new Sim(5, 1); s.left = 9999; s.phase = 'night'; for (let y = 38; y < 50; y++) for (let x = 16; x < 42; x++) s.t[y * 56 + x] = 0; s.dirty = true; const p = s.players[0]; s.addBuilding('altar', 0, 20, 30, true); s.step();
  const u = s.addUnit('footman', 0, 27, 44), f = s.addUnit('brute', -1, 30.4, 44), b = s.addBuilding('hovel', 0, 28, 41, true); u.cd = f.cd = 99; const hp = [u.hp, f.hp, b.hp];
  p.mana = 100; s.cmd(0, { t: 'cast', k: 'fire', x: 28.7, y: 44 }); for (let i = 0; i < 24; i++) { u.x = 27; f.x = 30.4; u.y = f.y = 44; u.cd = f.cd = 99; s.step(); }
  const lost = hp[0] - u.hp, foe = hp[1] - f.hp; assert.ok(lost > 4 && lost < foe / 3, `${lost} ${foe}`); assert.equal(b.hp, hp[2]);
  s.zones = []; p.mana = 100; const v = s.pace(u); s.cmd(0, { t: 'cast', k: 'frost', x: 28.7, y: 44 }); s.step(); s.step();
  assert.ok(s.pace(u) > v * 0.7 && s.pace(u) < v); assert.ok(s.pace(f) < UNITS.brute.speed * 0.1);
  s.zones = []; const wait = n => { for (let i = 0; i < n * 20; i++) { u.x = 27; f.x = 30.4; u.y = f.y = 44; u.cd = f.cd = 99; s.step(); } };
  wait(1); assert.equal(s.pace(u), v, 'troops recover at once'); const early = s.pace(f); assert.ok(early < UNITS.brute.speed * 0.3); wait(1.6); assert.ok(s.pace(f) > early && s.pace(f) < UNITS.brute.speed); wait(2.2); assert.equal(s.pace(f), UNITS.brute.speed);
});

test('troops work up to a sprint, and keep it when they change targets', () => {
  const s = new Sim(5, 1); s.left = 9999; for (let y = 36; y < 52; y++) for (let x = 8; x < 50; x++) s.t[y * 56 + x] = 0; s.dirty = true; s.phase = 'night';
  const u = s.addUnit('footman', 0, 12, 44), top = UNITS.footman.speed, a = s.addUnit('brute', -1, 24, 44), b = s.addUnit('brute', -1, 30, 44), hold = () => { a.x = 24; b.x = 30; a.y = b.y = 44; a.cd = b.cd = 99; };
  const pace = (n = 1) => { const x = u.x; for (let i = 0; i < n; i++) { s.step(); hold(); } return (u.x - x) * 20 / n; };
  s.step(); s.cmd(0, { t: 'attack', ids: [u.id], id: a.id }); assert.ok(pace(2) < top * 0.4, 'starts slowly'); pace(7); const mid = pace(); assert.ok(mid > top * 0.4 && mid < top * 0.9, `${mid}`); pace(12); assert.ok(pace() > top * 0.98, 'full speed after a second');
  a.hp = 0; s.kill(a); s.cmd(0, { t: 'attack', ids: [u.id], id: b.id }); assert.ok(pace(4) > top * 0.9, 'no slowing down for a new target');
  s.cmd(0, { t: 'stop', ids: [u.id] }); u.ord = { t: 'idle' }; u.home = [u.x, u.y]; b.x = 48; for (let i = 0; i < 30; i++) { s.step(); b.x = 48; b.y = 44; } const x = u.x; s.cmd(0, { t: 'move', ids: [u.id], x: 28, y: 44 }); s.step(); s.step(); assert.ok((u.x - x) * 10 < top * 0.4, 'a real stop starts over');
});

test('turning right round costs a runner their momentum', () => {
  const s = new Sim(5, 1); s.left = 9999; for (let y = 30; y < 54; y++) for (let x = 8; x < 50; x++) s.t[y * 56 + x] = 0; s.dirty = true; const top = UNITS.knight.speed;
  const run = (x, y) => { const u = s.addUnit('knight', 0, 14, 44); s.step(); s.cmd(0, { t: 'move', ids: [u.id], x: 40, y: 44 }); for (let i = 0; i < 40; i++) s.step(); const X = u.x; s.cmd(0, { t: 'move', ids: [u.id], x, y }); const v = []; let far = u.x; for (let i = 0; i < 60; i++) { const a = u.x, b = u.y; s.step(); v.push(Math.hypot(u.x - a, u.y - b) * 20); far = Math.max(far, u.x); } s.ents.delete(u.id); return { v, over: far - X, u }; };
  const back = run(14, 44); assert.ok(Math.min(...back.v.slice(0, 14)) < top * 0.35, 'brakes'); assert.ok(back.over > 0.1 && back.over < 1, `slides on a little: ${back.over}`); assert.ok(back.v[8] < top * 0.7 && back.v[40] > top * 0.95, 'then builds up again');
  const on = run(40, 41); assert.ok(Math.min(...on.v.slice(0, 20)) > top * 0.9, 'a gentle turn costs nothing');
});
test('troops do not waver between two enemies about as close', () => {
  const s = new Sim(5, 1); s.left = 9999; s.phase = 'night'; for (let y = 30; y < 54; y++) for (let x = 8; x < 50; x++) s.t[y * 56 + x] = 0; s.dirty = true;
  const u = s.addUnit('footman', 0, 28, 44), a = s.addUnit('brute', -1, 24, 44), b = s.addUnit('brute', -1, 32, 44); u.home = [28, 44]; let swaps = 0, was = 0;
  for (let i = 0; i < 40; i++) { a.x = 28 - 4 + (i >> 3) % 2 * 0.5; b.x = 28 + 4 - (i >> 3) % 2 * 0.1 - 0.2; a.y = b.y = 44; u.x = 28; u.y = 44; s.step(); if ((u.tg || 0) !== was) { swaps++; was = u.tg; } } assert.equal(swaps, 1);
});

test('a scarecrow does not pull monsters out of a fight', () => {
  const s = new Sim(5, 1); s.left = 9999; s.phase = 'night'; for (let y = 30; y < 54; y++) for (let x = 8; x < 50; x++) s.t[y * 56 + x] = 0; s.dirty = true;
  const u = s.addUnit('footman', 0, 28, 46), f = s.addUnit('ghoul', -1, 28.8, 46), g = s.addUnit('ghoul', -1, 28, 52); u.home = [28, 46]; const keep = () => { s.heal(u, 999); s.heal(f, 999); };
  for (let i = 0; i < 30; i++) { s.step(); keep(); } assert.equal(f.tg, u.id); const c = s.addBuilding('scarecrow', 0, 33, 49, true); g.x = 34; g.y = 52; g.tg = 0;
  for (let i = 0; i < 80; i++) { s.step(); keep(); assert.equal(f.tg, u.id, 'fights on'); } assert.ok(c.hp < c.max || g.tg === c.id, 'the free one still goes for it');
});

test('the door opens a second before anyone comes out', () => {
  const s = new Sim(5, 1); s.left = 9999; s.players[0].gold = 500; const b = s.addBuilding('barracks', 0, 20, 30, true); s.step(); let t = 0, open = 0, out = 0; s.cmd(0, { t: 'train', id: b.id, k: 'footman' });
  for (; t < 400 && !out; t++) { s.events = []; s.step(); for (const v of s.events) { if (v[0] === 'door' && v[1] === b.id) open = t; if (v[0] === 'ready') out = t; } } assert.ok(open && out); assert.ok(Math.abs((out - open) / 20 - 1) < 0.11, `${out - open}`); assert.ok(Math.abs(out / 20 - UNITS.footman.time) < 0.2, 'training takes no longer');
});

test('guards on the keep shoot what comes close, and can be upgraded twice', () => {
  const s = new Sim(9, 1); s.left = 9999; const k = s.keep, p = s.players[0]; const run = n => { let shots = 0; for (let i = 0; i < n * 20; i++) { s.events = []; s.step(); shots += s.events.filter(v => v[0] === 'guard').length; } return shots; };
  assert.equal(run(3), 0, 'nothing to shoot at'); const far = s.addUnit('ghoul', -1, k.x + 2, k.y + 16); far.ord = { t: 'idle' }; far.x = k.x + 2; far.y = k.y + 13; s.step(); assert.ok(Math.hypot(far.x - k.x - 2, far.y - k.y - 2) > GUARDS[0].range); s.ents.delete(far.id);
  const g = s.addUnit('brute', -1, k.x + 2, k.y + 7); const hp = g.hp; assert.ok(run(4) > 3); assert.ok(g.hp < hp); s.ents.delete(g.id);
  p.gold = 10; s.cmd(0, { t: 'guard', id: k.id }); assert.ok(!k.fit, 'has to be paid for'); p.gold = p.wood = 500; for (const lv of [1, 2]) { const [a, b] = GUARDS[lv].cost, was = [p.gold, p.wood]; s.cmd(0, { t: 'guard', id: k.id }); s.cmd(0, { t: 'guard', id: k.id }); assert.deepEqual([was[0] - p.gold, was[1] - p.wood], [a, b], 'paid once'); run(FIT + 0.2); assert.equal(k.guard, lv); }
  s.cmd(0, { t: 'guard', id: k.id }); assert.ok(!k.fit, 'no third upgrade'); const b = s.addUnit('brute', -1, k.x + 2, k.y + 7), full = b.hp; run(4); assert.ok(b.hp < full - 40);
});

test('free play never ends by itself: the Lich King every seventh night, stronger waves, and a map that recovers', () => {
  const s = new Sim(12, 1, 'normal', null, true), next = () => { s.phase = 'day'; s.left = 0.01; s.step(); }, size = () => s.queue.length;
  s.night = 6; next(); assert.equal(s.night, 7); assert.ok(s.queue.some(q => q.k === 'lich')); assert.equal(s.might, 1); const seven = size();
  s.queue = []; s.left = 0.01; s.step(); s.step(); assert.ok(!s.over); assert.equal(s.phase, 'day'); assert.equal(s.snapshot().of, 0);
  next(); assert.equal(s.night, 8); assert.ok(!s.queue.some(q => q.chief)); assert.ok(s.might > 1);
  s.night = 13; next(); assert.ok(s.queue.some(q => q.k === 'lich')); s.night = 29; next(); assert.ok(size() < seven * 1.6, 'not endlessly many'); assert.ok(s.might > 4);
  const [i, k, full] = s.veins.find(v => v[1] === 1 && !s.ents.get(s.at[v[0]])); s.t[i] = 0; s.amt[i] = 0; for (let n = 0; n < 30; n++) s.regrow(); assert.equal(s.t[i], k); assert.equal(s.amt[i], full);
  s.kill(s.keep); assert.equal(s.over?.won, false);
  assert.ok(nightly('normal', 2) > nightly('normal', 1)); assert.ok(nightly('hard', 1) > nightly('normal', 1));
});

test('upgrades bought for one run change that run and nothing else', () => {
  const all = Object.fromEntries(Object.keys(BOONS).map(k => [k, 99])), a = new Sim(12, 1, 'normal', null, true), b = new Sim(12, 1, 'normal', null, true, all), placed = b.cmd(0, { t: 'place' }), n = (s, k) => [...s.ents.values()].filter(e => e.k === k).length;
  assert.ok(Object.values(a.boons).every(v => v === 0)); assert.ok(Object.values(b.boons).every(v => v === 3), 'never above the most');
  assert.equal(n(a, 'worker'), 4); assert.equal(n(b, 'worker'), 10); assert.equal(n(b, 'footman'), 3); assert.equal(n(b, 'archer'), 3); assert.ok(b.keep.max > a.keep.max * 1.5); assert.equal(b.players[0].gold, a.players[0].gold + 240);
  assert.ok(b.addBuilding('wall', 0, 10, 10, true).max > a.addBuilding('wall', 0, 10, 10, true).max * 1.8); assert.equal(b.players[0].stock.fire, 6);
  const P = b.players[0]; P.medCd = 0; for (let i = 0; i < 6; i++) b.cast(0, 'fire', 20, 20); assert.equal(b.zones.length, 6); b.cast(0, 'fire', 20, 20); assert.equal(b.zones.length, 6, 'then it needs an altar'); const g = P.gold; b.cast(0, 'medipack', 20, 20); assert.equal(P.gold, g); assert.equal(P.stock.medipack, 5);
  a.cast(0, 'fire', 20, 20); assert.equal(a.zones.length, 0); for (let i = 0; i < 100; i++) b.step(); b.snapshot();
});

test('campaign: later missions bring their giants, and lasting upgrades add to what a mission gives', async () => {
  const { MISSIONS, LASTING } = await import('../www/js/missions.js'); assert.deepEqual(Object.keys(LASTING).sort(), Object.keys(BOONS).sort()); for (const k in LASTING) assert.ok(LASTING[k] > BOONS[k].cost);
  const last = MISSIONS.length - 1, s = new Sim(4000 + last * 97, 1, 'normal', MISSIONS[last]); s.night = MISSIONS[last].nights - 1; s.phase = 'day'; s.left = 0.01; s.step(); assert.deepEqual(s.queue.filter(q => q.chief).map(q => q.k).sort(), ['behemoth', 'behemoth', 'lich']);
  const i = MISSIONS.findIndex(m => m.keeps?.length === 3), t = new Sim(4000 + i * 97, 1, 'normal', MISSIONS[i], false, { stores: 1, troops: 3, keep: 1 }); assert.equal(t.players[0].gold, MISSIONS[i].start.gold + 80); assert.ok(t.keeps.length === 3 && t.keeps.every(k => k.max > 1000));
  for (const e of t.ents.values()) if (e.u) assert.ok(Math.hypot(e.x - t.keep.x - 2, e.y - t.keep.y - 2) < 8, 'everyone starts by the main keep');
});

test('skipping the day starts the night at once, but only when playing alone', () => {
  const s = new Sim(5, 1, 'easy'); s.step(); s.cmd(0, { t: 'dusk' }); s.step(); assert.equal(s.phase, 'night'); assert.equal(s.night, 1);
  const l = s.left; s.cmd(0, { t: 'dusk' }); s.step(); assert.ok(s.phase === 'night' && s.left > l - 1, 'does nothing at night');
  const two = new Sim(5, 2, 'easy'); two.step(); two.cmd(0, { t: 'dusk' }); two.step(); assert.equal(two.phase, 'day');
});

test('beginner is gentler, bonuses come every third night of free play, and surprise nights are odd', () => {
  const a = new Sim(5, 1, 'normal'), b = new Sim(5, 1, 'beginner'); assert.ok(b.left > a.left && b.hard < a.hard && b.players[0].gold > a.players[0].gold); a.startNight(); b.startNight(); assert.ok(b.queue.length < a.queue.length);
  const s = new Sim(5, 1, 'normal', null, true), P = s.players[0], g = P.gold; s.cmd(0, { t: 'gift', k: 'wagon' }); assert.equal(P.gold, g, 'nothing to pick yet');
  s.night = 2; s.startNight(); s.queue = []; s.left = 0; s.step(); assert.equal(s.owed, 1); assert.equal(s.snapshot().ow, 1); s.cmd(0, { t: 'gift', k: 'nope' }); assert.equal(s.owed, 1); s.cmd(0, { t: 'gift', k: 'mason' }); assert.equal(s.owed, 0);
  s.owed = 1; s.cmd(0, { t: 'gift', k: 'mason' }); assert.equal(s.owed, 1, 'only once'); assert.deepEqual(priceOf('wall', 1), BUILDINGS.wall.cost.map(v => Math.ceil(v / 2))); assert.deepEqual(priceOf('barracks', 1), BUILDINGS.barracks.cost); assert.deepEqual(salvage('wall', true, 1, 1, 1), priceOf('wall', 1).concat(priceOf('wall', 1).length < 3 ? [0] : []), 'no profit from tearing down');
  assert.equal(omenFor(0), null); for (let i = 1; i < MISSIONS.length; i++) for (const r of [0, 0.5, 0.99]) { const o = omenFor(i, () => r), m = MISSIONS[i]; assert.ok(o.night >= m.nights - 1 && o.night <= m.nights && !(m.boss && o.night === m.nights) && OMENS[o.kind]); assert.ok(worth(i) > m.silver); }
  const h = new Sim(5, 1, 'normal', { ...MISSIONS[1], omen: { night: 1, kind: 'hound' } }); h.startNight(); assert.ok(h.queue.every(q => q.k === 'hound')); assert.equal(h.snapshot().om, 3);
});

test('every difficulty has a reward and a tested win rate, and easier ones are won more often', () => {
  const l = Object.keys(LEVELS); for (const k of l) assert.ok(PRIZE[k].first > 0 && ODDS[k] > 0 && ODDS[k] <= 100); for (let i = 1; i < l.length; i++) assert.ok(ODDS[l[i]] <= ODDS[l[i - 1]] && PRIZE[l[i]].first > PRIZE[l[i - 1]].first);
});

test('towers carry a crew that can be upgraded twice', () => {
  const s = new Sim(3, 1), P = s.players[0]; s.step(); for (const k of ['tower', 'spire']) {
    P.gold = P.wood = P.elixir = 999; const b = s.addBuilding(k, 0, 24 + (k === 'spire' ? 4 : 0), 20, true); assert.equal(crewed(k).dmg, BUILDINGS[k].dmg, 'a new tower is as strong as ever');
    for (let l = 1; l < 3; l++) { const g = P.gold; s.cmd(0, { t: 'guard', id: b.id }); assert.equal(P.gold, g - CREWS[k][l].cost[0]); s.cmd(0, { t: 'guard', id: b.id }); assert.equal(P.gold, g - CREWS[k][l].cost[0], 'one at a time'); for (let i = 0; i < FIT * 20 + 5; i++) s.thinkBuilding(b, 0.05); assert.equal(b.guard, l); }
    const g = P.gold; s.cmd(0, { t: 'guard', id: b.id }); assert.equal(P.gold, g, 'no fourth level'); assert.ok(crewed(k, 2).dmg > crewed(k).dmg && crewed(k, 2).cd < crewed(k).cd && crewed(k, 2).range > crewed(k).range && crewed(k, 2).splash > (crewed(k).splash || 0));
    const near = s.addUnit('brute', -1, b.x + 3, b.y + 0.5); s.events = []; s.strike(b, near); assert.ok(s.events.some(e => e[0] === 'crew' && e[1] === b.id) && near.hp < near.max); if (k === 'tower') { assert.ok(near.fireT > s.time, 'a fire arrow sets its target alight'); s.ents.delete(b.id); s.keep.hp = 1e6; s.launch = s.strike = () => {}; const hp = near.hp, until = near.fireT; for (let i = 0; i < 100; i++) { near.iceT = 0; s.left = 99; s.phase = 'night'; s.step(); } assert.ok(near.hp < hp - 12 && near.hp > hp - 20, 'it burns ' + (hp - near.hp)); assert.ok(s.time > until); delete s.launch; delete s.strike; } s.kill(near);
  }
});

test('each building is upgraded by itself, walls together too, and nothing else changes', () => {
  const s = new Sim(3, 1), P = s.players[0], rich = () => { P.gold = P.wood = P.elixir = 999; }, wait = () => { for (let i = 0; i < UPTIME * 20 + 2; i++) { s.left = 60; s.step(); } }; s.step();
  const put = Object.keys(GROW).filter(k => !['keep', 'auto'].includes(k)).map((k, i) => s.addBuilding(k, 0, 8 + (i % 5) * 4, 8 + Math.floor(i / 5) * 4, true)); s.addBuilding('hovel', 0, 40, 40, true); assert.deepEqual(Object.keys(GROW).sort(), Object.keys(BUILDINGS).sort(), 'every building can be upgraded');
  for (const b of [...put, s.keep]) { const M = b.max, d = GROW[b.k]; b.hp = M / 2; for (let l = 0; l < WORK_MAX; l++) { rich(); s.cmd(0, { t: 'raise', ids: [b.id] }); const paid = 999 - P.gold; assert.equal(paid, d.costs[l][0], b.k); s.cmd(0, { t: 'raise', ids: [b.id] }); assert.equal(999 - P.gold, paid, 'one level at a time'); for (let i = 0; i < UPTIME * 20 + 2; i++) s.thinkBuilding(b, 0.05); assert.equal(b.lv, l + 1); assert.ok(growth(b.k, l + 1)); }
    rich(); s.cmd(0, { t: 'raise', ids: [b.id] }); assert.equal(P.gold, 999); assert.ok(Math.abs(b.max / M - 1 - 3 * (d.hp || 0)) < 0.01 && Math.abs(b.hp / b.max - 0.5) < 0.05, b.k + ': damage stays'); }
  assert.equal(s.addBuilding('tower', 0, 40, 10, true).lv, 0, 'a new one starts plain');
  const W = Array.from({ length: 10 }, (_, i) => s.addBuilding('wall', 0, 30 + i, 44, true)), ids = W.map(w => w.id); P.gold = 0; P.wood = 13; s.cmd(0, { t: 'raise', ids: [...ids, ids[0], 99999, 'x'] }); assert.equal(P.wood, 1); assert.equal(W.filter(w => w.rise).length, 6, 'as many as the wood pays for'); wait(); assert.equal(W.filter(w => w.lv === 1).length, 6);
  rich(); s.cmd(0, { t: 'gate', id: ids[0] }); const g = [...s.ents.values()].find(e => e.k === 'gate' && e.y === 44); assert.equal(g.lv, 1, 'a gate keeps the level of its wall');
  s.cmd(0, { t: 'raise', ids: 5 }); s.cmd(0, { t: 'raise' }); const foe = s.addUnit('ghoul', -1, 2, 2); s.cmd(0, { t: 'raise', ids: [foe.id] }); assert.ok(!foe.rise);
  for (let l = 0; l < 3; l++) { rich(); s.cmd(0, { t: 'work', k: 'picks' }); assert.equal(P.gold, 999 - WORKS.picks.costs[l][0]); s.keep.hp = 1e6; for (let i = 0; i < WORK_TIME * 20 + 2; i++) { s.left = 60; s.step(); } assert.equal(s.works.picks, l + 1); } rich(); s.cmd(0, { t: 'work', k: 'walls' }); s.cmd(0, { t: 'work', k: 'nope' }); assert.equal(P.gold, 999);
});

test('a match saved when upgrades were for the whole base keeps them', async () => {
  const { freeze, thaw } = await import('../www/js/save.js'), a = new Sim(5, 1), h = a.addBuilding('hovel', 0, 10, 10, true); a.works.beds = 2; a.jobs = { walls: 4 }; delete a.rigs; for (const e of a.ents.values()) { delete e.lv; delete e.rise; }
  const b = thaw(JSON.parse(JSON.stringify(freeze(a))), 'normal'); assert.equal(b.ents.get(h.id).lv, 2); assert.equal(b.works.walls, 1); assert.deepEqual(b.jobs, {}); b.step(); assert.equal(b.players[0].cap, BUILDINGS.keep.supply + BUILDINGS.hovel.supply + 2 * GROW.hovel.room); assert.ok(b.snapshot().e.every(e => e[1] == null || JSON.stringify(e).indexOf('null') < 0));
});

test('a mission climbs evenly over about twenty minutes', () => {
  for (const [i, m] of MISSIONS.entries()) {
    const size = []; for (let n = 0; n < m.nights; n++) { const s = new Sim(4000 + i * 97, 1, 'normal', { ...m, boss: null }); s.night = n; s.pickSides(); s.startNight(); size.push((5 + 5 * (s.stage() + s.from) + 4.6 * (s.stage() + s.from) ** 2) * s.hard); assert.ok(s.queue.length); }
    for (let n = 1; n < size.length; n++) assert.ok(size[n] > size[n - 1] && size[n] - size[n - 1] < size.at(-1) * 0.25, m.name + ' night ' + (n + 1));
    const secs = 105 + 85 * (m.nights - 1) + 50 * m.nights; assert.ok(secs > 1080 && secs < 1320);
  }
});
test('a saved match goes on exactly as if it had never stopped', async () => {
  const { freeze, thaw } = await import('../www/js/save.js'), { bot } = await import('./bot.js');
  for (const [mission, endless, level] of [[null, true, 'normal'], [{ ...MISSIONS[4], i: 4, locked: ['altar'] }, false, 'beginner']]) {
    const a = new Sim(77, 1, level, mission, endless); let i = 0; for (; !(a.night === 2 && a.phase === 'night' && a.left < 35); i++) { if (i % 20 === 0) bot(a, 0); a.step(); if (i % 2) a.snapshot(); } assert.equal(a.phase, 'night'); assert.ok(!a.over);
    const text = JSON.stringify(freeze(a)), b = thaw(JSON.parse(text), level); assert.ok(text.length < 1.5e6, 'small enough to keep: ' + text.length); a.snapshot(); a.dirty = true; a.buildFlow();
    assert.ok(b.keep === b.ents.get(b.keep.id) && b.rand.at() === a.rand.at()); assert.deepEqual({ ...b.snapshot(), ev: 0 }, { ...a.snapshot(), ev: 0 });
    for (let n = 0; n < 20 * 60; n++, i++) for (const s of [a, b]) { if (i % 20 === 0) bot(s, 0); s.step(); if (i % 2) s.snapshot(); }
    assert.ok(Math.abs(a.players[0].gold - b.players[0].gold) < 150 && a.night === b.night && a.phase === b.phase && Math.abs(a.ents.size - b.ents.size) < 12, `${a.players[0].gold} ${b.players[0].gold} ${a.ents.size} ${b.ents.size}`);
  }
});

test('building levels bought with silver: everything goes up at that level, and the match carries on from there', () => {
  const a = new Sim(12, 1, 'normal', null, true), b = new Sim(12, 1, 'normal', null, true, { built: { keep: 2, walls: 1, beds: 9, junk: 3 } });
  b.cmd(0, { t: 'place' }); assert.equal(b.works.beds, WORK_MAX, 'never above the most'); assert.equal(b.works.junk, undefined); assert.equal(b.keep.max, Math.round(a.keep.max * 1.5));
  assert.equal(b.addBuilding('wall', 0, 10, 10, true).max, Math.round(a.addBuilding('wall', 0, 10, 10, true).max * 1.35));
  for (const s of [a, b]) { s.addBuilding('hovel', 0, 12, 12, true); s.countSupply(); } assert.equal(b.players[0].cap - a.players[0].cap, BUILDINGS.hovel.supply + 2 * GROW.hovel.room * WORK_MAX, 'one hovel stood already');
  const P = b.players[0]; P.gold = P.wood = 900; b.cmd(0, { t: 'raise', ids: [[...b.ents.values()].find(e => e.k === 'hovel').id] }); assert.equal(P.gold, 900, 'nothing left to buy');
});

test('the first level of a building puts one by the main keep, somewhere new each time, on every campaign map', async () => {
  const { MISSIONS } = await import('../www/js/missions.js'), all = { drill: 1, beds: 2, hut: 1, walls: 1, towers: 1, picks: 1, keep: 1 }, seen = new Set();
  const list = (s, k) => [...s.ents.values()].filter(e => e.k === k), extra = ['barracks', 'hovel', 'hut', 'gate', 'tower', 'auto'];
  MISSIONS.forEach((m, i) => { for (let spot = 1; spot <= 6; spot++) {
    const a = new Sim(4000 + i * 97, 1, 'normal', m, false, {}), b = new Sim(4000 + i * 97, 1, 'normal', m, false, { built: all, spot }); assert.equal(b.ents.size, a.ents.size, 'nothing stands until it is placed'); b.cmd(0, { t: 'place' });
    for (const k of extra) { assert.equal(list(b, k).length, list(a, k).length + 1, `${m.name}: ${k}`); const e = list(b, k).pop(); assert.ok(e.done && e.hp === e.max && Math.hypot(e.x - b.keep.x - 2, e.y - b.keep.y - 2) < 18, `${m.name}: ${k} is close`); if (!i && k === 'barracks') seen.add(e.x + ',' + e.y); }
    const w = list(b, 'wall').length - list(a, 'wall').length; assert.ok(w === 6, `${m.name}: ${w} walls`); assert.deepEqual([b.players[0].gold, b.players[0].wood], [a.players[0].gold, a.players[0].wood]);
    for (const u of b.ents.values()) if (u.u) assert.ok(!b.at[Math.floor(u.y) * N + Math.floor(u.x)], 'nobody starts inside a wall');
  } });
  assert.ok(seen.size > 2, 'not always the same spot'); const s = new Sim(3, 1, 'normal', null, true, { built: { beds: 1 } }); s.cmd(0, { t: 'place' }); assert.equal(list(s, 'hovel').length, 1); assert.equal(list(s, 'barracks').length, 0);
});

test('free buildings can be moved before time starts, turned, and are remembered; never afterwards, and never for profit', () => {
  const s = new Sim(3, 1, 'normal', null, true, { built: { beds: 1, walls: 1, hut: 1 }, spot: 5 }), P = s.players[0], g = k => s.gifted.find(q => q.work === k), rich = [P.gold, P.wood, P.elixir], n0 = s.cmd(0, { t: 'place' }), trees = () => [...s.t].filter(k => k === 1).length, n = trees() + s.gifted.reduce((a, q) => a + q.under.length, 0);
  let tree = -1; for (let i = 0; i < N * N; i++) if (s.t[i] === 1 && s.fits(g('hut'), i % N, Math.floor(i / N), 0)) { tree = i; break; } const X = tree % N, Y = Math.floor(tree / N);
  s.cmd(0, { t: 'shift', w: 'hut', x: X, y: Y }); assert.deepEqual([g('hut').x, g('hut').y], [X, Y]); assert.ok(g('hut').under.length > 0); assert.equal(s.at[tree], g('hut').ids[0]); assert.deepEqual([P.gold, P.wood, P.elixir], rich);
  const w = g('walls'), old = [w.x, w.y]; s.cmd(0, { t: 'shift', w: 'walls', x: s.keep.x, y: s.keep.y }); assert.deepEqual([w.x, w.y], old, 'not onto the keep'); s.cmd(0, { t: 'shift', w: 'walls', x: 1.5, y: 'a' }); assert.deepEqual([w.x, w.y], old);
  let spot = null; for (let y = 3; y < 50 && !spot; y++) for (let x = 3; x < 50 && !spot; x++) if (s.fits(w, x, y, 1)) spot = [x, y]; s.cmd(0, { t: 'shift', w: 'walls', x: spot[0], y: spot[1], up: 1 }); assert.deepEqual(w.ids.map(i => s.ents.get(i).y - spot[1]), [0, 1, 2, 3, 4, 5, 6]); assert.equal(s.ents.get(w.ids[3]).k, 'gate');
  for (const [lv, n] of [[1, 7], [2, 9], [3, 11]]) assert.equal(new Sim(3, 1, 'normal', null, true, { built: { walls: lv } }).gifted[0].n, n, 'longer at each level');
  for (const q of s.gifted) for (const id of q.ids) { const e = s.ents.get(id); assert.equal(s.at[e.y * N + e.x], id); } assert.equal([...s.at].filter(Boolean).length, [...s.ents.values()].filter(e => !e.u).reduce((a, e) => a + e.s ** 2, 0), 'nothing left behind');
  const spots = Object.fromEntries(s.gifted.map(q => [q.work, [q.x, q.y, q.up]])), again = new Sim(3, 1, 'normal', null, true, { built: { beds: 1, walls: 1, hut: 1 }, spot: 99, spots }); again.cmd(0, { t: 'place' }); assert.deepEqual(again.gifted.map(q => [q.x, q.y, q.up]), s.gifted.map(q => [q.x, q.y, q.up]));
  s.cmd(0, { t: 'unplace' }); assert.ok(s.gifted.every(q => q.out && !q.ids.length)); assert.equal([...s.at].filter(Boolean).length, 16, 'only the keep'); s.cmd(0, { t: 'place' }); assert.equal(trees() + s.gifted.reduce((a, q) => a + q.under.length, 0), n, 'the trees come back'); assert.ok(s.gifted.every(q => !q.own));
  s.step(); const at = [g('beds').x, g('beds').y]; s.cmd(0, { t: 'shift', w: 'beds', x: X, y: Y }); assert.deepEqual([g('beds').x, g('beds').y], at); for (let i = 0; i < 40; i++) s.step(); s.snapshot();
  assert.doesNotThrow(() => new Sim(3, 1, 'normal', null, true, { built: { beds: 1 }, spots: { beds: [-5, 900, 7], hut: 'x' } }));
});

test('squads bought for a run are placed before it starts too, and what is not placed stays behind', () => {
  const s = new Sim(3, 1, 'normal', null, true, { troops: 2, built: { beds: 1 } }), army = () => [...s.ents.values()].filter(e => e.k === 'footman' || e.k === 'archer'); assert.deepEqual(s.gifted.map(g => g.work), ['beds', 'footman0', 'archer0', 'footman1', 'archer1']); assert.equal(army().length, 0);
  s.cmd(0, { t: 'shift', w: 'footman0', x: s.keep.x + 1, y: s.keep.y + 1 }); assert.equal(army().length, 0, 'not inside the keep'); s.cmd(0, { t: 'shift', w: 'footman0', x: s.keep.x + 1, y: s.keep.y + 6 });
  assert.deepEqual(army().map(u => [u.k, u.x, u.y]), [['footman', s.keep.x + 1.5, s.keep.y + 6.5]]); s.cmd(0, { t: 'shift', w: 'footman0', x: s.keep.x + 2, y: s.keep.y + 6 }); assert.equal(army().length, 1);
  for (let i = 0; i < 20; i++) s.step(); s.snapshot(); assert.equal(army().length, 1); assert.deepEqual(s.gifted.map(g => g.work), ['footman0']); s.cmd(0, { t: 'place' }); s.cmd(0, { t: 'shift', w: 'beds', x: 20, y: 20 }); assert.equal([...s.ents.values()].filter(e => e.k === 'hovel').length, 0, 'too late');
  const t = new Sim(3, 1, 'normal', null, true, { troops: 3 }); t.cmd(0, { t: 'place' }); assert.equal([...t.ents.values()].filter(e => e.k === 'footman' || e.k === 'archer').length, 6);
});

test('the Lich King raises nobody but your own dead, one guard for each body near him, and never stops for soldiers', () => {
  const run = (dead, at) => { const s = new Sim(7, 1, 'normal', null, true); s.phase = 'night'; s.night = 7; s.left = 9999; s.queue = []; const l = s.addUnit('lich', -1, 28, 6), y = l.y, seen = new Set(); let snuffed = 0, raised = 0, rose = new Set();
    for (let i = 0; i < 700; i++) { if (i === 30) for (let k = 0; k < dead; k++) s.kill(s.addUnit('worker', 0, 26 + k % 5, at + (k % 3))); if (i === 250) l.hp = l.max * 0.3; s.step(); for (const v of s.events) { if (v[0] === 'snuff') snuffed++; if (v[0] === 'rise') rose.add(v[3]); } s.events = []; for (const e of s.ents.values()) if (e.o === -1) { seen.add(e.k); if (e.risen && !e.counted) { e.counted = 1; raised += alive(e); } } }
    assert.ok(snuffed > 0, 'his cold wave'); assert.ok(l.y > y + 3, 'kept walking'); assert.equal(raised > 0, rose.size > 0); return [raised, [...seen].sort().join(), s.graves.length]; };
  assert.deepEqual(run(0, 9), [0, 'lich', 0]); const [few, kinds] = run(3, 9), [many] = run(16, 9); assert.equal(few, 3); assert.equal(kinds, 'lich,spear'); assert.ok(many > few * 3, `${few} then ${many}`); assert.equal(run(6, 40)[0], 0, 'bodies far away stay down');
});
test('pikemen stop hounds and riders, golems draw monsters, and training is quicker', () => {
  const hit = k => { const s = new Sim(3, 1); const a = s.addUnit('pike', 0, 10, 10), e = s.addUnit(k, -1, 11, 10), h = e.hp; s.parry = () => false; s.strike(a, e, UNITS.pike); return [h - e.hp, e.slowT > s.time]; };
  const [hound, held] = hit('hound'), [brute, free] = hit('brute'); assert.ok(held && !free && hound > brute * 1.5, `${hound} and ${brute}`);
  const s = new Sim(3, 1), g = s.addUnit('ghoul', -1, 10, 10); s.addUnit('footman', 0, 12, 10); const go = s.addUnit('golem', 0, 10, 13); s.good = [...s.ents.values()].filter(e => e.o >= 0); s.bad = [g]; assert.equal([s.acquire(g, 6, s.good)].flat()[0]?.id, go.id);
  for (const k of ['footman', 'archer', 'knight', 'mage', 'pike']) assert.ok(UNITS[k].time < 7, k);
});
test('an engineer mends and lays traps for nothing; laying one yourself costs, is weaker and wears out sooner', () => {
  const s = new Sim(5, 1, 'normal'), K = s.keep, p = s.players[0], e = s.addUnit('engineer', 0, K.x + 2, K.y + 5); s.left = 90; K.hp -= 200; const h = K.hp, w = p.wood, go = t => { for (let i = 0; i < t * 20; i++) s.step(); };
  for (const x of s.ents.values()) if (x.k === 'worker') s.ents.delete(x.id); go(6); assert.ok(K.hp > h + 60, 'mends'); K.hp = K.max; go(50); const mine = s.traps.filter(t => t.by === e.id); assert.ok(mine.length > 2 && new Set(mine.map(t => t.k)).size > 1, `${mine.length} traps`); assert.ok(p.wood >= w, 'free');
  p.gold = p.wood = 100; s.cmd(0, { t: 'trap', k: 'spikes', x: K.x - 4, y: K.y + 1 }); const t = s.traps.at(-1), best = mine.find(t => t.k === 'spikes'); assert.equal(p.wood, 75); assert.ok(!t.by && t.n < TRAPS.spikes.uses && t.pow < 1 && best.pow === 1 && best.n === TRAPS.spikes.uses);
  const n = s.traps.length; for (const c of [{ k: 'pot', x: K.x - 5, y: K.y }, { k: 'spikes', x: K.x, y: K.y }, { k: 'spikes', x: K.x - 4, y: K.y + 1 }, { k: '__proto__', x: 5, y: 5 }, { k: 'spikes', x: 1.5, y: 5 }, { k: 'spikes', x: -9, y: 5 }]) s.cmd(0, { t: 'trap', ...c }); assert.equal(s.traps.length, n, 'nonsense is refused'); assert.equal(p.wood, 75);
  go(3); const f = s.addUnit('brute', -1, K.x - 3.5, K.y + 1.5), was = f.hp; s.bad = [f]; s.springTraps(); assert.ok(f.hp < was && t.n === 2, 'springs'); assert.ok(s.snapshot().tr.length === s.traps.length);
});
test('the night can only be ended early once every monster is dead', () => {
  const s = new Sim(3, 1); s.phase = 'night'; s.night = 1; s.left = 40; s.queue = []; const g = s.addUnit('ghoul', -1, 28, 4);
  s.cmd(0, { t: 'dawn' }); s.step(); assert.equal(s.phase, 'night'); assert.equal(s.snapshot().cl, 0);
  s.ents.delete(g.id); s.bad = []; assert.equal(s.snapshot().cl, 1); s.cmd(0, { t: 'dawn' }); s.step(); assert.equal(s.phase, 'day');
});
// --- villagers
const quietly = (s, n) => { for (let i = 0; i < n; i++) { s.queue = []; s.step(); s.snapshot(); } };
test('villagers walk about by day, stay inside the walls, and are home when night falls', () => {
  const s = new Sim(12, 1), K = s.keep; s.addBuilding('hovel', 0, K.x + 6, K.y, true); s.addBuilding('hovel', 0, K.x - 5, K.y, true);
  for (let x = K.x - 9; x <= K.x + 11; x++) for (let y = K.y - 6; y <= K.y + 10; y++) if (x === K.x - 9 || x === K.x + 11 || y === K.y - 6 || y === K.y + 10) { s.t[y * N + x] = 0; if (!s.at[y * N + x]) s.addBuilding(x === K.x + 1 ? 'gate' : 'wall', 0, x, y, true); }
  quietly(s, 600); assert.equal(s.folk.length, 7); assert.ok(s.folk.some(v => v.st === 'walk'));
  for (let i = 0; i < 40; i++) { quietly(s, 20); for (const v of s.folk) assert.ok(v.x > K.x - 9 && v.x < K.x + 12 && v.y > K.y - 6 && v.y < K.y + 11, 'inside'); }
  assert.equal(s.players[0].used, 4); // they take no beds from the troops
  s.left = 5; quietly(s, 20 * 14); assert.equal(s.phase, 'night'); assert.ok(s.folk.every(v => v.st === 'in')); assert.ok(s.folk.filter(v => s.ents.get(v.home)?.k === 'hovel').length >= 7); assert.equal(s.snapshot().vl.length, 0);
});
test('when a hovel falls its villagers run to the keep, and a monster that catches one stops to eat, once a night', () => {
  const s = new Sim(12, 1), K = s.keep, h = s.addBuilding('hovel', 0, K.x + 8, K.y + 1, true); quietly(s, 400); s.left = 5; quietly(s, 20 * 14); const n = s.folk.length; assert.ok(n >= 5);
  const inside = s.folk.filter(v => v.home === h.id).length; assert.ok(inside > 0); s.kill(h); assert.equal(s.folk.filter(v => v.st === 'flee').length, inside);
  const v = s.folk.find(v => v.st === 'flee'), u = s.addUnit('brute', -1, v.x, v.y), other = s.folk.filter(o => o !== v); for (const o of other) { o.st = 'in'; } s.snapshot(); s.queue = []; s.step();
  assert.ok(!s.folk.includes(v)); assert.ok(s.events.some(e => e[0] === 'eaten' && e[3] === v.id)); const at = [u.x, u.y]; quietly(s, 30); assert.ok(Math.hypot(u.x - at[0], u.y - at[1]) < 0.6, 'it stands still while it eats');
  const w = s.folk[0]; w.st = 'flee'; w.x = u.x; w.y = u.y; w.tx = K.x + 2; w.ty = K.y + 5; w.path = null; quietly(s, 2); assert.ok(s.folk.includes(w), 'one is enough');
  quietly(s, 20 * 12); assert.ok(s.folk.every(v => v.st === 'in'));
});
test('villagers clear the dead away by day, and the lost are replaced', () => {
  const s = new Sim(12, 1), K = s.keep; quietly(s, 300); for (let i = 0; i < 6; i++) s.kill(s.addUnit('ghoul', -1, K.x - 4 + i * 1.5, K.y + 8)); assert.ok(s.mess.length > 3); let tidy = 0, swept = 0;
  for (let i = 0; i < 20 * 40; i++) { s.queue = []; s.step(); for (const e of s.snapshot().ev) { if (e[0] === 'tidy') tidy++; if (e[0] === 'swept') swept++; } } assert.equal(s.mess.length, 0); assert.ok(tidy > 1); assert.equal(swept, 1);
  s.folk.length = 1; s.left = 60; quietly(s, 200); assert.equal(s.folk.length, 3);
});
