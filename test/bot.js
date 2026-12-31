import { WORK_MAX, GIFTS, Sim, BUILDINGS, N, canPlace, sideAngle } from '../www/js/sim.js';

// A plain, unhurried player: one decision a second, no micro.
export function bot(sim, p) {
  const pl = sim.players[p], all = [...sim.ents.values()], my = all.filter(e => e.o === p);
  const ws = my.filter(e => e.k === 'worker'), has = k => sim.locked.has(k) ? 1 : my.filter(e => e.k === k).length, c = N / 2;
  for (const w of ws) if (w.ord.t === 'idle') { const i = sim.nearTile(w.x, w.y, pl.gold > pl.wood + 60 ? 1 : 2, 30); if (i >= 0) sim.cmd(p, { t: 'gather', ids: [w.id], i }); }
  if (!sim.locked.has('sanctum') && has('sanctum') && ws.length > 8 && ws.filter(w => w.ord.k === 5).length < 3 && pl.elixir < 150) { const w = ws.find(w => w.ord.t === 'gather' && w.ord.k === 1), i = w ? sim.nearTile(w.x, w.y, 5, 80) : -1; if (i >= 0) sim.cmd(p, { t: 'gather', ids: [w.id], i }); }
  const ok = k => pl.gold >= BUILDINGS[k].cost[0] && pl.wood >= BUILDINGS[k].cost[1];
  const place = (k, tx, ty) => {
    const s = BUILDINGS[k].size, K = sim.keeps[my.length % sim.keeps.length]; tx += K.x + 2 - c; ty += K.y + 2 - c; // around a keep, wherever it stands
    for (let r = 0; r < 12; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const x = Math.round(tx) + i, y = Math.round(ty) + j;
      let near = false; for (let b = -1; b <= s; b++) for (let a = -1; a <= s; a++) if (sim.at[(y + b) * N + x + a]) near = true;
      if (!near && canPlace(k, x, y, sim.t, (x, y) => sim.at[y * N + x])) { sim.cmd(p, { t: 'build', ids: [ws[0].id], k, at: [[x, y]] }); return; }
    }
  };
  if (ws.length && !my.some(e => !e.u && !e.done)) {
    if (pl.cap - pl.used < 6 && pl.cap < 100 && ok('hovel')) place('hovel', c - 7, c - 2 + p * 4);
    else if (!has('barracks')) { if (ok('barracks')) place('barracks', c + 5, c - 1); }
    else if (!has('workshop')) { if (ok('workshop')) place('workshop', c - 8, c + 3); }
    else if (!has('sanctum') && sim.night > 2) { if (ok('sanctum')) place('sanctum', c - 1, c - 8); }
    else if (!has('tent') && sim.night > 1) { if (ok('tent')) place('tent', c + 4, c - 5); }
    else if (has('barracks') < 3 && has('tower') > has('barracks') * 2 - 1) { if (ok('barracks')) place('barracks', c - 1, c + 6); }
    else if (!has('academy') && sim.night > 1) { if (ok('academy')) place('academy', c + 5, c + 4); }
    else if (globalThis.process?.env.SCARE && has('tower') > 1 && has('scarecrow') < Math.min(3, sim.sides.length) && ok('scarecrow')) { const a = sideAngle(sim.sides[has('scarecrow')]); place('scarecrow', c - 0.5 + Math.cos(a) * 9, c - 0.5 + Math.sin(a) * 9); }
    else if (globalThis.process?.env.AUTO && sim.time > 60 && has('auto') < Math.min(6, 1 + sim.night) && ok('auto')) { const k = [2, 2, 5, 1, 2, 5][has('auto')]; let at = null, bd = 99; for (let i = 0; i < N * N; i++) if (sim.t[i] === k) { const x = i % N, y = Math.floor(i / N), d = Math.hypot(x - sim.keep.x - 2, y - sim.keep.y - 2); if (d < bd && !my.some(e => e.k === 'auto' && Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) < 5)) { bd = d; at = [x, y]; } } if (at) sim.cmd(p, { t: 'build', ids: [ws[0].id], k: 'auto', at: [at] }); }
    else if (globalThis.process?.env.HUT && sim.night > 1 && !has('hut') && ok('hut')) place('hut', c + 2, c + 3);
    else if (has('tower') < sim.night * 2 + (sim.plan?.posts ? 2 : 0) && ok('tower')) { const s = sim.sides[has('tower') % sim.sides.length]; const a = sideAngle(s); place('tower', c - 0.5 + Math.cos(a) * 5.5, c - 0.5 + Math.sin(a) * 5.5); }
  }
  if (sim.owed) { const l = Object.keys(GIFTS).filter(k => sim.gifts[k] < GIFTS[k].max); sim.cmd(p, { t: 'gift', k: l[Math.floor(sim.rand() * l.length)] }); }
  sim.cmd(p, { t: 'chief', ids: my.filter(e => e.cap).map(e => e.id) }); // replace fallen commanders
  if (ws.length + sim.keep.q.length < 14) { if (sim.keep.q.length < 2) sim.cmd(p, { t: 'train', id: sim.keep.id, k: 'worker' }); }
  const rich = pl.gold > 150 && pl.wood > 150; if (rich && has('barracks') && has('workshop')) { const w = [...sim.ents.values()].filter(b => ['keep', 'tower', 'spire', 'barracks', 'hovel'].includes(b.k) && b.done && !b.rise && b.lv < WORK_MAX).sort((a, b) => a.lv - b.lv || a.id - b.id)[0]; if (w && sim.works.picks >= Math.min(w.lv, WORK_MAX)) sim.cmd(p, { t: 'raise', ids: [w.id] }); else sim.cmd(p, { t: 'work', k: 'picks' }); sim.cmd(p, { t: 'guard', id: sim.keep.id }); }
  for (const b of my) {
    if (rich && (b.k === 'tower' || b.k === 'spire') && b.done) sim.cmd(p, { t: 'guard', id: b.id });
    if (b.k === 'barracks' && b.done && b.q.length < 3) sim.cmd(p, { t: 'train', id: b.id, k: has('archer') > has('footman') + has('pike') ? has('pike') * 2 < has('footman') ? 'pike' : 'footman' : 'archer' });
    if (b.k === 'workshop' && b.done && !b.q.length && sim.night > 1 && !has('engineer')) sim.cmd(p, { t: 'train', id: b.id, k: 'engineer' });
    if (b.k === 'workshop' && b.done && !b.q.length && sim.night > 2 && has('ballista') + has('catapult') < 5) sim.cmd(p, { t: 'train', id: b.id, k: has('ballista') > has('catapult') ? 'catapult' : 'ballista' });
    if (b.k === 'sanctum' && b.done && !b.q.length) sim.cmd(p, { t: 'train', id: b.id, k: has('mage') > 1 && !has('golem') ? 'golem' : has('mage') > has('warlock') ? 'warlock' : 'mage' });
    if (b.k === 'tent' && b.done && !b.q.length && has('nurse') < 4) sim.cmd(p, { t: 'train', id: b.id, k: 'nurse' });
    if (b.k === 'academy' && b.done && b.q.length < 2) for (const k of BUILDINGS.academy.research) sim.cmd(p, { t: 'research', id: b.id, k });
  }
  const far = e => Math.min(...sim.keeps.map(k => Math.hypot(e.x - k.x - 2, e.y - k.y - 2))), foes = all.filter(e => e.o === -1).sort((a, b) => far(a) - far(b));
  const army = my.filter(e => e.u && e.k !== 'worker' && e.ord.t === 'idle').map(e => e.id), f = foes[0];
  if (army.length && f && far(f) < 13) sim.cmd(p, { t: 'amove', ids: army, x: f.x, y: f.y });
}
export function play(seed, players, bots, mission, endless, level = "normal", mins = 25, boons = null) {
  const sim = new Sim(seed, players, level, mission, endless, boons); sim.cmd(0, { t: 'place' });
  for (let i = 0; i < 20 * 60 * mins && !sim.over; i++) { if (bots && i % 20 === 0) for (let p = 0; p < players; p++) bot(sim, p); sim.step(); if (i % 2) sim.snapshot(); }
  return sim;
}

