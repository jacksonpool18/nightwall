// The battles behind the home menu. Each is a short scene set up here and then fought by the real game rules,
// so it never plays out quite the same way twice. Scenes fade through black from one to the next.
import { Sim, N, DT, ROCK, TREE, GOLD, ELIXIR } from './sim.js';
import { World } from './render.js';

const C = N / 2, FOE = -1;
export const LENGTH = 9.5, FADE = 0.9; // seconds
// Tools for setting a scene. Everything is placed relative to the middle of the map.
const kit = s => ({
  s,
  clear(x0, y0, x1, y1) { for (let y = Math.floor(C + y0); y <= C + y1; y++) for (let x = Math.floor(C + x0); x <= C + x1; x++) if ([ROCK, TREE, GOLD, ELIXIR].includes(s.t[y * N + x])) s.t[y * N + x] = 0; s.dirty = true; },
  put(k, x, y, done = true) { x += C; y += C; const z = { keep: 4 }[k]; if (z || s.at[y * N + x]) return null; return s.addBuilding(k, 0, x, y, done); },
  row(k, n, x, y, gap = 1.3, deep = 1) { return Array.from({ length: n }, (_, i) => s.addUnit(k, 0, C + x + Math.floor(i / deep) * gap, C + y + (i % deep) * 1.2)); },
  mob(l, x, y, gap = 1.4, deep = 2) { return l.map((k, i) => s.addUnit(k, FOE, C + x + Math.floor(i / deep) * gap, C + y - (i % deep) * 1.3)); },
  go(l, x, y) { l.forEach((u, i) => { u.ord = { t: 'amove', x: C + x + (i % 4 - 1.5) * 1.1, y: C + y + Math.floor(i / 4) }; }); },
  cast(k, x, y) { const p = s.players[0]; p.altars = p.tents = 1; p.mana = 100; p.gold = 999; p.medCd = 0; s.cast(0, k, C + x, C + y); },
  wall(x0, x1, y, gates = []) { for (let x = x0; x <= x1; x++) this.put(gates.includes(x) ? 'gate' : 'wall', x, y); },
});
const many = (n, ...l) => Array.from({ length: n }, (_, i) => l[i % l.length]);

// dark: how dark it is. lead: seconds fought before the scene is shown. from, to: where the camera goes, [x, y, closeness].
// later: [seconds, what happens then].
export const CLIPS = {
  wall: { fixed: true, dark: 0.76, lead: 2.5, from: [-2, -7, 1], to: [2.5, -6.5, 1.12], set(k) {
    k.clear(-15, -20, 15, -3); k.wall(-13, 13, -7, [0, 1]); for (const x of [-9, -4, 5, 10]) { const w = k.s.ents.get(k.s.at[(C - 7) * N + C + x]); if (w) k.s.swapWall(0, w, 'tower'); } for (const e of k.s.ents.values()) if (e.k === 'tower') { e.done = true; e.prog = 100; e.hp = e.max; }
    k.row('archer', 7, -8, -5.2, 2.5); k.row('footman', 4, -3, -4, 2); k.mob(many(18, 'ghoul', 'bones', 'ghoul', 'hound', 'ghoul', 'brute'), -10, -12, 2.2);
  } },
  charge: { dark: 0.3, lead: 0.2, from: [-3, 13, 0.95], to: [4, 13, 1.1], set(k) {
    k.clear(-20, 7, 20, 20); k.horse = k.row('knight', 9, -7.5, 11, 1.6, 3); k.foot = k.row('footman', 4, -8.5, 15.5, 1.8, 1); k.mob(many(14, 'ghoul', 'rider', 'ghoul', 'bones', 'hound'), 8.5, 15, 1.4, 4);
  }, later: [[0.75, k => { k.go(k.horse, 6, 13); k.go(k.foot, 5, 14); }]] }, // they set off once the scene can be seen, so the run-up shows
  magic: { dark: 0.82, lead: 2, from: [1, 12, 1.15], to: [-1, 12, 1.25], set(k) {
    k.clear(-16, 7, 16, 20); k.row('mage', 5, -7, 12.4, 1.4, 3); k.row('warlock', 5, -8.6, 13, 1.4, 3); k.row('footman', 4, -2.5, 11, 1, 3); k.mob(many(9, 'acolyte', 'ghoul', 'brute', 'ghoul'), 4, 14.5, 1.5, 3); k.cast('glow', 2.5, 13.5);
  } },
  town: { fixed: true, dark: 0.3, day: true, lead: 3, from: [1, 3, 0.86], to: [4, 3.4, 0.92], set(k) {
    k.clear(-9, -5, 11, 9); for (const [b, x, y] of [['hovel', -5, -1], ['hovel', -5, 2], ['store', 5, 6], ['tent', 5, -4], ['academy', -6, 5]]) k.put(b, x, y);
    for (const [x, y, t] of [[8, 1, GOLD], [9, 1, GOLD], [8, 2, GOLD], [9, 2, GOLD], [9, 5, TREE], [10, 5, TREE], [10, 6, TREE], [9, 7, TREE]]) k.s.t[(C + y) * N + C + x] = t;
    for (let i = 0; i < N * N; i++) if ([GOLD, TREE].includes(k.s.t[i]) && !k.s.amt[i]) k.s.amt[i] = 200;
    const b = k.put('barracks', 4, 0), a = k.put('sanctum', -1, 5, false); if (b) for (const u of ['footman', 'archer', 'footman']) b.q.push({ k: u, p: 0, at: 0 }); if (b?.q[0]) b.q[0].at = 4;
    k.row('worker', 5, 7, 3.4, 0.9).forEach((u, i) => { const [x, y] = [[8, 1], [9, 5], [8, 2], [10, 5], [9, 2]][i], j = (C + y) * N + C + x; u.ord = { t: 'gather', i: j, k: k.s.t[j] }; }); if (a) k.row('worker', 3, -2, 8.3, 1).forEach(u => { u.ord = { t: 'build', id: a.id }; });
    k.riders = k.row('knight', 2, -3, 9, 1.8);
  }, later: [[1.2, k => k.go(k.riders, 8, 10)]] },
  siege: { dark: 0.4, lead: 0.5, from: [-3, 13, 0.92], to: [2.5, 12.5, 0.98], set(k) {
    k.clear(-18, 6, 20, 20); k.row('catapult', 3, -9, 11, 2.4); k.row('ballista', 3, -8, 14.6, 2.4); k.row('footman', 4, -1.5, 11, 1, 4); k.mob(['behemoth', 'brute', 'ghoul', 'ghoul', 'ghoul', 'brute', 'behemoth', 'ghoul', 'ghoul'], 6, 15.6, 2, 3);
  } },
  spells: { dark: 0.78, lead: 1.5, from: [-1, -10, 1.02], to: [2, -10, 1.12], set(k) {
    k.clear(-16, -20, 16, -4); k.put('altar', -7, -8); k.row('footman', 6, -4, -8.4, 1.8); k.row('nurse', 2, -2, -6.6, 2.4); k.row('archer', 4, -4, -7, 2.4); k.mob(many(20, 'ghoul', 'ghoul', 'bones', 'ghoul'), -5, -13, 1.4);
  }, later: [[1.7, k => k.cast('glow', -2, -11.5)], [2.4, k => k.cast('fire', 2.5, -10.6)], [4.2, k => k.cast('medipack', -1, -8.2)], [5.4, k => k.cast('frost', -2.5, -10.4)], [7, k => k.cast('rage', 1, -8.4)]] },
  decoy: { dark: 0.68, lead: 2.2, from: [3, 12, 1], to: [-1, 12, 1.1], set(k) {
    k.clear(-16, 6, 18, 20); k.put('scarecrow', 3, 13); for (const [b, x, y] of [['tower', -2, 9], ['spire', -2, 15], ['tower', -4, 12]]) k.put(b, x, y); k.row('archer', 6, -5, 11, 1.4, 3); k.mob(many(16, 'ghoul', 'hound', 'ghoul', 'bones'), 7, 16.4, 1.3, 4);
  } },
  lich: { dark: 0.8, lead: 1.5, from: [2, -10.5, 1.12], to: [0, -9.5, 0.98], set(k) {
    k.clear(-16, -20, 16, -4); const [l] = k.mob(['lich'], 1, -12); l.chief = true; k.mob(many(10, 'acolyte', 'ghoul', 'ghoul', 'brute', 'ghoul'), -5, -12.5, 2.4); k.charge = [...k.row('knight', 3, -7, -7.4, 1.8), ...k.row('footman', 6, -4, -7, 1.7)]; k.row('mage', 3, -3, -5.6, 1.8); k.row('ballista', 2, 4, -6.4, 2.4); k.cast('glow', 1, -10.4);
  }, later: [[0.75, k => k.go(k.charge, 1, -10)]] },
};
export const ORDER = ['wall', 'charge', 'magic', 'town', 'siege', 'spells', 'decoy', 'lich'];

export class Reel {
  constructor() { this.i = -1; this.cut = 1; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.next(performance.now()); }
  next(now) {
    this.i = (this.i + 1) % ORDER.length; const c = this.clip = CLIPS[ORDER[this.i]], s = this.sim = new Sim(11 + this.i, 1); s.phase = 'night'; s.night = 3; s.left = 9999; for (const k in s.works) s.works[k] = 1 + this.i % 3; s.keep.lv = 1 + this.i % 3; for (const e of [...s.ents.values()]) if (e.k === 'worker') s.ents.delete(e.id);
    this.kit = kit(s); c.set(this.kit); for (let i = 0; i < c.lead / DT; i++) s.step();
    s.tileChanges = []; s.events = []; const w = this.world = new World(s.map(), 0); w.still = true; w.mood = w.dark = c.dark; w.snap(this.shot(), now); this.eye = null; this.t = this.acc = this.n = this.done = 0;
  }
  shot() { const s = this.sim.snapshot(); if (this.clip.day) s.ph = 'day'; return s; }
  // Halfway between the two armies, where they are closest.
  middle() {
    const a = [], b = []; for (const e of this.sim.ents.values()) if (e.u && e.k !== 'worker') (e.o === FOE ? b : a).push(e); if (!a.length || !b.length) return null;
    const mean = l => [l.reduce((n, e) => n + e.x, 0) / l.length, l.reduce((n, e) => n + e.y, 0) / l.length], p = mean(a), near = b.sort((e, f) => Math.hypot(e.x - p[0], e.y - p[1]) - Math.hypot(f.x - p[0], f.y - p[1])).slice(0, 8), q = mean(near); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  }
  // Moves the scene on, and says which world to draw. `room` is how much of the width the menu's own panel covers.
  tick(dt, now, W, H, room) {
    if (this.t >= LENGTH) { if (this.cut < 1) { this.cut = 1; return this.world; } this.next(now); dt = 0; } // one fully black frame first, so building the next scene is never seen
    this.t += dt; const c = this.clip, w = this.world, q = this.t / LENGTH, e = this.calm ? 0.5 : q * q * (3 - 2 * q), mix = i => c.from[i] + (c.to[i] - c.from[i]) * e;
    for (const [at, f] of c.later || []) if (at > this.done && at <= this.t) f(this.kit); this.done = this.t;
    if (!this.calm) for (this.acc += dt; this.acc >= DT; this.acc -= DT) { this.sim.step(); if (++this.n % 2 === 0 && !this.sim.over) w.snap(this.shot(), now); }
    const z = Math.max(26, H / 9) * mix(2); if (!c.fixed) { const m = this.middle(), k = this.eye ? Math.min(1, dt * 1.1) : 1; if (m) this.eye = this.eye ? this.eye.map((v, i) => v + (m[i] - v) * k) : m; } // keep the fight in view
    const [x, y] = this.eye || [C + mix(0), C + mix(1)]; w.cam = { x: x + (this.eye ? (mix(0) - (c.from[0] + c.to[0]) / 2) * 0.35 : 0) - room / 2 / z, y, z };
    this.cut = Math.max(0, 1 - this.t / FADE, 1 - (LENGTH - this.t) / FADE); return w;
  }
}
