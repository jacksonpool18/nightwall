// Draws the world from the latest server snapshot.
import { view } from './visuals.js';
import { flair, skinOf } from './skins.js';
import { rig, rigSprite, rigKit } from './rigs.js';
import { person, hulk, lodged } from './fallen.js';
import { sprite, cache, shade, skull, S } from './brush.js';
import { burn, holder } from './fire.js';
import { THAW, SQUAD, PLACES, N, TREE, GOLD, ELIXIR, isResource, ROCK, ROAD, KINDS, TRAP_KEYS, UNITS, BUILDINGS, rng, canPlace, overWall, SPELLS, GUARDS, CREWS, crewed, sideAngle, edgePoint, FRONT, LURE, crowded, mood } from './sim.js';
import { raising } from './raise.js';
import { drawTrap } from './traps.js';
import { badge, badgeAt } from './rank.js';
import { kitOf, buildingSprite, livePicture, decalSprite, DECALS, treeSprite, goldSprite, elixirSprite, rockSprite, cragSprite, icon } from './art.js';
import { cast, facade, sun } from './shade.js';
import { FALL, falling, burst, flames } from './bomb.js';
import { ice, snow, iced } from './blizzard.js';
import { doorOf, openDoor, shutDoor, doorLight, drawDoor, puff } from './doors.js';
import { HEARTH } from './homely.js';
import { enliven } from './alive.js';
import { FLIGHT, along, arrow, burning } from './blaze.js';
import { THIN, folkSprite, looks, crew, lie } from './villagers.js';
import { taller } from './stages.js';
import { rooftop, lookout, loose } from './rooftop.js';
import { FORGE } from './art.js';
import { spellShot, spellBurst } from './gear.js';
import { mine, FIG, style, glow, worn, remainsOf, harm, dress, banner, gemOf, bowAt, PLACE, legs, warm, bodySprite, spineSprite, sigil, frontSprite, wreckSprite, crewSprite, haste, steedSprite, heapSprite, rubbleSprite, armSprite, handSprite, wheelSprite, shieldSprite, ammoSprite } from './figures.js';

export class World {
  constructor(map, my) {
    this.my = my; this.seed = map.seed; this.t = Uint8Array.from(map.t, Number); this.ents = new Map(); this.at = new Int32Array(N * N);
    this.s = null; this.swings = []; this.hurts = []; this.lit = []; this.falling = []; this.any = {}; this.folk = new Map(); this.dead = []; this.wiping = []; this.field = new Map(); this.gore = new Uint8Array(N * N); this.fx = []; this.scorch = []; this.frozen = []; this.dark = 0; this.sel = new Set(); this.pings = []; this.aim = null; this.ghost = null; this.shake = 0;
    this.cam = { x: N / 2, y: N / 2, z: 38 }; this.ground = paintGround(this.t, map.seed, map.keeps); this.miniBase = null;
    warm(my, [...Object.keys(BUILDINGS).map(k => () => buildingSprite(k, my)), ...crew()]);
    const r = rng(map.seed + 5); this.vary = Uint8Array.from({ length: N * N }, () => r() * 256);
  }
  snap(s, now) {
    this.swings.length = this.hurts.length = 0; this.s = s; mine.picks = s.wk?.[3][0] || 0; this.ahead(s); for (const [i, k] of s.tc) { this.t[i] = k; this.miniBase = null; }
    const seen = new Set(); this.at.fill(0); this.people(s, now);
    for (const a of s.e) {
      const id = a[0], k = KINDS[a[1]], isU = !!UNITS[k]; let e = this.ents.get(id);
      if (!e) { e = { id, k, u: isU, o: a[2], face: 1, rx: isU ? a[3] / 100 : a[3], ry: isU ? a[4] / 100 : a[4], born: now, ph: id * 1.7 }; this.ents.set(id, e); }
      if (isU) {
        e.px = e.lx ?? e.rx; e.py = e.ly ?? e.ry; e.x = a[3] / 100; e.y = a[4] / 100; e.t0 = now; if (a[7] && (!e.act || now - e.swing > FIG[k].t * 1000)) { e.swing = now; this.swings.push(e); } e.act = a[7]; e.load = a[8]; e.idle = a[9]; e.fl = a[10];
        const dx = e.x - e.px; e.moving = Math.hypot(dx, e.y - e.py) > 0.03; if (Math.abs(dx) > 0.03) e.face = dx > 0 ? 1 : -1;
      } else {
        e.x = a[3]; e.y = a[4]; e.s = BUILDINGS[k].size; e.prog = a[7]; e.q = a[8]; e.qp = a[9]; e.rally = a[10]; e.mend = a[11]; e.guard = a[12]; e.fit = a[13];
        for (let j = e.y; j < e.y + e.s; j++) for (let i = e.x; i < e.x + e.s; i++) this.at[j * N + i] = id;
      }
      if (e.hp > a[5]) { e.hurt = now; if (isU) this.hurts.push(e); } e.hp = a[5]; e.max = a[6]; seen.add(id); if (isU) { e.lone = a[11] < 0; e.due = a[13]; } if (isU && SQUAD[k] && !e.lone) { e.aim = a[12] ? (a[12] - 17) / 16 * Math.PI : null; if (a[11] && !e.cap && e.men) { this.drop({ ...e, rx: e.rx + (e.bx || 0), ry: e.ry + (e.by || 0) }, now); e.lost = now; } e.cap = a[11]; e.each = a[14]; this.muster(e, now); }
    }
    for (const v of s.ev) if (v[0] === 'join') { const c = this.ents.get(v[1]), q = this.ents.get(v[2]); if (c && q) { q.bx = c.rx - q.rx; q.by = c.ry - q.ry; this.fx.push({ t: 'ring', x: q.x, y: q.y, c: '#ffd890', t0: now, d: 0.6 }); } this.ents.delete(v[1]); } // walked in, not killed
    if (!(this.tick = ((this.tick || 0) + 1) % 3)) { // who has the enemy in sight, and which way?
      const foes = [], own = []; for (const e of this.ents.values()) if (e.u) { if (e.o === -1) foes.push(e); else if (e.men) own.push(e); }
      for (const e of own) { let bd = 8, f = null; for (const o of foes) { const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; f = o; } } e.spot = f && Math.atan2(f.y - e.y, f.x - e.x); }
    }
    for (const [id, e] of this.ents) if (!seen.has(id)) { if (e.u) { if (!e.cap) this.drop({ ...e, rx: e.rx + (e.bx || 0), ry: e.ry + (e.by || 0) }, now); for (const m of e.men || []) if (m.on) this.drop(m, now, e); } this.ents.delete(id); this.sel.delete(id); }
    for (const v of s.ev) {
      if (v[0] === 'guard') { const b = this.ents.get(v[1]); if (b) { loose(b, v[2], v[3], now); this.volley = b.id; } continue; }
      if (v[0] === 'crew') { const b = this.ents.get(v[1]); if (b) { loose(b, v[2], v[3], now); this.lit2 = b; } continue; }
      if (v[0] === 'shot' && this.lit2) { const b = this.lit2; this.lit2 = null; if (b.k === 'tower') { const hot = !!v[6]; this.fx.push({ t: 'shot', a: v, t0: now, d: hot ? FLIGHT : 0.24, small: hot }); if (hot) this.fx.push({ t: 'boom', x: v[3], y: v[4] + 0.3, c: 5, sm: false, t0: now + FLIGHT * 1000, d: 0.4 }); continue; } }
      if (v[0] === 'shot' && this.volley) { const b = this.ents.get(this.volley); this.volley = 0; const rain = !v[5]; for (let i = 0; i < (rain ? 3 : 1); i++) this.fx.push({ t: 'shot', a: i ? [0, v[1], v[2], v[3] + Math.sin(i * 2.6 + v[4] * 9) * 0.45, v[4] + Math.cos(i * 2.6 + v[3] * 9) * 0.3, 0] : v, t0: now + i * 50, d: v[7], rain, fire: b.guard > 1 }); continue; }
      if (v[0] === 'shot') { const d = v[7] || (v[5] && v[5] < 4 ? 0.32 : 0.2); const who = v[5] === 1 || v[5] === 3 ? this.swings.find(e => (e.k === 'mage' || e.k === 'warlock') && Math.hypot(e.x - v[1], e.y - 0.5 - v[2]) < 0.4) : null, tint = who && glow(who.k, who.o, who.id) !== FIG[who.k].glow ? glow(who.k, who.o, who.id) : 0, gem = who && gemOf(who.k, who.o, who.id);
        const dark = !v[5] && this.swings.some(e => e.k === 'bones' && Math.hypot(e.x - v[1], e.y - 0.5 - v[2]) < 0.4); // a skeleton's arrow
        this.fx.push({ t: 'shot', a: v, t0: now, d, tint, dark, gem });
        const by = v[5] === 0 || v[5] === 3 ? this.swings.find(e => e.men && Math.hypot(e.x - v[1], e.y - 0.5 - v[2]) < 0.4) : null; // the rest of the squad looses too
        for (const m of by?.men || []) if (m.on && m.rx != null) this.fx.push({ t: 'shot', a: [0, m.rx, m.ry - 0.4, v[3] + Math.sin(m.ph * 3) * 0.3, v[4] + Math.cos(m.ph * 5) * 0.2, v[5]], t0: now + m.i * 60, d, tint, dark, gem }); if (!v[7] && (v[6] || v[5] === 3)) this.fx.push({ t: 'boom', x: v[3], y: v[4], c: v[5], sm: !v[6], t0: now + d * 1000, d: 0.4, tint, gem }); }
      else if (v[0] === 'land') { // a boulder stays where it fell; a bolt only if it missed
        if (v[3] === 4) { this.fx.push({ t: 'boom', x: v[1], y: v[2], c: 4, t0: now, d: 0.4 }); this.fx.push({ t: 'dirt', x: v[1], y: v[2], t0: now, d: 0.65 }); this.shake = Math.max(this.shake || 0, 0.12); } else this.fx.push({ t: 'hit', x: v[1], y: v[2] + (v[4] ? 0 : 0.35), t0: now, d: 0.18 });
        if (v[3] === 4 || !v[4] && v[3]) this.bury({ stuck: v[3], rx: v[1], ry: v[2], a: v[5], id: Math.round(v[1] * 100 + v[2] * 7), sc: 1 }); }
      else if (v[0] === 'cast' && v[3] === 5) { this.fx.push({ t: 'drop', x: v[1], y: v[2], t0: now, d: 1.15 }); this.fx.push({ t: 'boom', x: v[1], y: v[2], c: 6, sm: 1, t0: now + 800, d: 0.45 }); }
      else if (v[0] === 'cast' && v[3] === 1) { this.fx.push({ t: 'bomb', x: v[1], y: v[2], t0: now, d: FALL + 1.3 }); this.scorch.push([v[1], v[2], now + FALL * 1000]); if (this.scorch.length > 24) this.scorch.shift(); }
      else if (v[0] === 'cast') this.fx.push({ t: 'boom', x: v[1], y: v[2], c: [6, 5, 3, 5, 7][v[3]], big: 1, t0: now, d: 0.7 });
      else if (v[0] === 'hit') this.fx.push({ t: 'hit', x: v[1], y: v[2], t0: now, d: 0.18 });
      else if (v[0] === 'parry') { this.fx.push({ t: 'parry', x: v[1], y: v[2], t0: now, d: 0.35 }); const e = this.ents.get(v[3]); if (e) { e.parry = now; e.pby = v[4] || 0; } }
      else if (v[0] === 'die') { this.fx.push({ t: 'die', x: v[1], y: v[2], big: !UNITS[KINDS[v[3]]], t0: now, d: 0.9 }); if (KINDS[v[3]] === 'keep' || KINDS[v[3]] === 'lich') this.shake = 1; }
      else if (v[0] === 'trap') { const k = TRAP_KEYS[v[3]], t = this.s?.tr?.find(t => t[2] + 0.5 === v[1] && t[3] + 0.5 === v[2]); if (!v[4]) this.fx.push({ t: 'dirt', x: v[1], y: v[2], t0: now, d: 0.4 }); else { if (t) (this.sprung ||= new Map()).set(t[0], now); if (k === 'pot') { this.fx.push({ t: 'boom', x: v[1], y: v[2], c: 5, t0: now, d: 0.6 }); this.fx.push({ t: 'dirt', x: v[1], y: v[2], t0: now, d: 0.6 }); this.shake = Math.max(this.shake || 0, 0.15); } else this.fx.push({ t: 'hit', x: v[1], y: v[2], t0: now, d: 0.2 }); } }
      else if (v[0] === 'tidy') this.wipe(v[1], v[2], 2.1, now, v[3] * 1000); else if (v[0] === 'swept') this.wipe(0, 0, 99, now, 2500);
      else if (v[0] === 'eaten') { this.bury({ poor: 1, id: v[3], rx: v[1], ry: v[2], sc: 1, nth: this.eaten = (this.eaten || 0) + 1 }); this.fx.push({ t: 'hit', x: v[1], y: v[2], t0: now, d: 0.25 }); }
      else if (v[0] === 'rise') { if (v[4] != null) this.fx.push({ t: 'call', x: v[4], y: v[5] - 1.6, x1: v[1], y1: v[2], t0: now, d: 0.75 }); this.fx.push({ t: 'dirt', x: v[1], y: v[2], t0: now, d: 0.7 }); this.fx.push({ t: 'boom', x: v[1], y: v[2], c: 2, sm: 1, t0: now, d: 0.6 }); const e = this.ents.get(v[3]); if (e) e.rising = now; }
      else if (v[0] === 'snuff') { this.fx.push({ t: 'cold', x: v[1], y: v[2], r: v[3], t0: now, d: 0.9 }); this.shake = Math.max(this.shake || 0, 0.25); for (const e of this.ents.values()) if (e.o !== -1 && Math.hypot((e.rx ?? e.x + e.s / 2) - v[1], (e.ry ?? e.y + e.s / 2) - v[2]) < v[3]) e.snuffed = now + v[4] * 1000; }
      else if (v[0] === 'rage') { this.shake = 1; this.fx.push({ t: 'cold', x: v[1], y: v[2] - 0.6, r: 3.6, c: '150,255,120', t0: now, d: 1.1 }); }
      else if (v[0] === 'boom') this.fx.push({ t: 'boom', x: v[1], y: v[2], c: v[3], t0: now, d: 0.5 });
      else if (v[0] === 'ready') { // someone new: they run out of the door they were trained behind
        let u = null, b = null, ud = 0.8, bd = 3.5; for (const e of this.ents.values()) { if (e.u) { const d = Math.hypot(e.x - v[1], e.y - v[2]); if (e.born === now && e.o === v[3] && d < ud) { ud = d; u = e; } } else if (BUILDINGS[e.k].trains && e.prog === 100) { const d = Math.hypot(e.x + e.s / 2 - v[1], e.y + e.s - v[2]); if (d < bd) { bd = d; b = e; } } }
        if (b) { if (!b.open) this.thump(openDoor(b, now)); shutDoor(b, now + 750); if (u) u.door = { x: b.x + (doorOf(b.k)?.x ?? b.s / 2), y: b.y + b.s + 0.02, t0: now }; } }
      else if (v[0] === 'door') { const b = this.ents.get(v[1]); if (b) this.thump(openDoor(b, now)); } // a second before anyone comes out
      else if (v[0] === 'built') this.fx.push({ t: 'ring', x: v[1], y: v[2], c: '#ffd890', t0: now, d: 0.6 });
    }
  }
  // --- squads: one unit is several figures, its commander behind them -------
  muster(e, now) { // how many still stand
    const n = SQUAD[e.k], hp = Array.from(e.each, c => parseInt(c, 36) / 35); e.up = 0;
    e.men ||= Array.from({ length: n - 1 }, (_, i) => ({ i: i + 1, k: e.k, o: e.o, id: e.id + (i + 1) * PLACE, ph: e.ph + i * 2.1 + 1, on: true, face: e.face, since: 0, now: 0 }));
    if (hp[0] < e.own) e.sting = now; e.own = hp[0];
    for (const m of e.men) { const h = hp[m.i], on = h > 0; if (m.on && !on) { this.drop(m, now, e); m.rx = null; } if (!m.on && on) m.since = now; if (on && h < m.hp) m.sting = now; m.hp = h; m.max = 1; m.on = on; e.up += on; }
  }
  drop(m, now, of) { if (m.rx == null) return; const fell = this.fell ||= {}; fell[m.k] = (fell[m.k] ?? -1) + 1; this.falling.push({ nth: fell[m.k], k: m.k, o: m.o, id: m.id, ph: m.ph, rx: m.rx, ry: m.ry, vis: (of || m).vis, fell: now + (of ? m.i * 45 : 0), away: Math.sin(m.ph * 5) > 0 ? 1 : -1, sc: of ? small(m.k) : size(m.k), man: !!of }); }
  // The troops go ahead and the commander follows. The commander fights from just behind them, and steps up as the last one left.
  march(e, now, dt) {
    const hoof = FIG[e.k].hoof ? 1.45 : 1, push = e.swing && now - e.swing < 900 && UNITS[e.k].range < 2 ? 0.2 : 0;
    // Between two buildings the squad goes in single file, each on the heels of the one in front.
    const tr = e.trail ||= [[e.rx, e.ry]], l = tr[0], on = this.at[Math.floor(e.ry) * N + Math.floor(e.rx)]; if (Math.hypot(e.rx - l[0], e.ry - l[1]) > 0.07) { tr.unshift([e.rx, e.ry]); if (tr.length > 40) tr.pop(); }
    if (e.o >= 0 && !e.door && on && this.ents.get(on)?.k !== 'gate') e.file = now; const file = now - (e.file || -9e9) < 700;
    const own = e.o >= 0, fight = (e.swing && now - e.swing < 1100) || now - e.hurt < 700; let vx = e.x - e.px, vy = e.y - e.py; const way = fight && e.aim != null ? e.aim : own ? e.spot : null; if (way != null) { vx = Math.cos(way); vy = Math.sin(way); if (Math.abs(vx) > 0.25 && !e.moving) e.face = vx > 0 ? 1 : -1; } else if (!e.moving) { vx = e.hx ?? e.face; vy = e.hy ?? 0; }
    const vl = Math.hypot(vx, vy) || 1, ez = Math.min(1, dt * 5); e.hx = (e.hx ?? e.face) + (vx / vl - (e.hx ?? e.face)) * ez; e.hy = (e.hy ?? 0) + (vy / vl - (e.hy ?? 0)) * ez;
    const ahead = own && !e.cap && way != null ? 0.3 * hoof : 0, lag = !own || way == null ? 0 : !e.up ? 0.3 * hoof : fight && UNITS[e.k].range < 2 ? -0.22 * hoof : -0.62 * hoof; // in the middle on the march, at the back once an enemy is seen, in the second row in a fight
     let gx = e.hx * lag, gy = e.hy * lag * 0.85;
    if (file) { const t = tr[Math.min(tr.length - 1, e.up * 3)]; gx = t[0] - e.rx; gy = t[1] - e.ry; } else if (e.door || !own) gx = gy = 0; const eb = Math.min(1, dt * (file ? 14 : 5)); e.bx = (e.bx || 0) + (gx - (e.bx || 0)) * eb; e.by = (e.by || 0) + (gy - (e.by || 0)) * eb;
    for (const m of e.men) if (m.on) {
      if (file && m.rx != null) { const [tx, ty] = tr[Math.min(tr.length - 1, (m.i - 1) * 3)], q = Math.min(1, dt * 14), dx = (tx - m.rx) * q, dy = (ty - m.ry) * q; m.rx += dx; m.ry += dy; m.moving = e.moving || Math.hypot(dx, dy) > dt * 0.5; m.face = e.face; continue; }
      const [a, b] = PLACES[SQUAD[e.k] < 4 ? 1 : 0][m.i - 1], tx = e.rx + e.hx * ahead + (a * hoof + push) * e.face + Math.sin(m.ph * 7) * 0.05, ty = e.ry + e.hy * ahead * 0.85 + b * hoof + Math.cos(m.ph * 9) * 0.04;
      if (m.rx == null || Math.hypot(tx - m.rx, ty - m.ry) > 4) { m.rx = e.door ? e.rx : tx; m.ry = e.door ? e.ry : ty; }
      const q = Math.min(1, dt * (5.5 + m.i % 3)), dx = (tx - m.rx) * q, dy = (ty - m.ry) * q; m.rx += dx; m.ry += dy;
      m.moving = e.moving || Math.hypot(dx, dy) > dt * 0.5; m.face = e.face;
    }
  }
  // Squad members are drawn from ready-made pictures of each step and blow, one picture per figure, so a big battle stays smooth.
  step(m, e, now) { const f = FIG[m.k], t = e.swing ? (now - e.swing) / 1000 - (m === e ? 0 : m.i * 0.07) : 9; return t >= 0 && t < f.t ? 8 + Math.floor(t / f.t * 7) : e.ice > 0.75 ? 1 + m.id % 6 : m.moving ? 1 + Math.floor(((e.gait ?? now / (f.hoof ? 75 : 95)) + m.ph) / 6.2832 * 6) % 6 : 0; }
  // Everything that stands throws a shadow in its own shape: figures in mid-step, trees, rocks, every building.
  shadows(g, list, now, at) {
    if (view.light < 0.12) return; const night = Math.max(0, Math.min(1, (this.dark - 0.45) / 0.4)), L = [], { Z, ox, oy, w, h } = at;
    for (const o of list) {
      const e = o.of || o.e, m = o.m || e; if (e?.u) { if (o.e && e.cap || e.rising) continue; const seen = (e.vis ?? 1) * (o.m?.since ? Math.min(1, (now - o.m.since) / 500) : 1) * (e.door ? Math.min(1, (now - e.door.t0) / 150) : 1); if (seen < 0.05) continue; const z = o.m ? small(m.k) : size(m.k), lead = !o.m;
        L.push({ s: this.frame(m, this.step(m, e, now), this.dark > 0.55 && spellLight(e) && (lead || e.torch > 0.6) ? 1 : 0, lead && alpha(e.k), harm(m)), x: m.rx + (lead ? (e.bx || 0) : 0), y: m.ry + (lead ? (e.by || 0) : 0) + 0.02, sx: z * m.face, sy: z, a: seen, far: true }); }
      else if (e) continue; else if (o.v) { if (o.v.pic) L.push({ s: o.v.pic, x: o.v.rx, y: o.v.ry + 0.01, sx: THIN * o.v.face, sy: THIN, a: o.v.gone ? 0 : 1, far: true }); } else L.push({ s: o.sp, x: o.x, y: o.y, sx: o.sc, sy: o.sc, a: 1, far: true });
    }
    const x0 = -ox / Z, y0 = -oy / Z, x1 = x0 + w / Z, y1 = y0 + h / Z; for (const e of this.ents.values()) if (!e.u && e.x < x1 + 9 && e.x + e.s > x0 - 9 && e.y < y1 + 8 && e.y + e.s > y0 - 1) {
      const wall = e.k === 'wall' || e.k === 'gate', p = this.look(e); L.push({ s: p, x: e.x, y: e.y + e.s - 0.06, lift: e.s, sx: 1, sy: Math.max(0.05, e.prog / 100), a: 1, deep: e.s, wide: e.s, far: !wall }); }
    cast(g, L, this.lamps.filter(l => l[5]), now, { ...at, day: this.daylight, night, dusk: this.hour });
  }
  man(g, m, e, now) {
    const f = FIG[m.k], lit = this.dark > 0.55 && e.torch > 0.6 && spellLight(e) ? 1 : 0, beat = f.hoof ? 75 : 95, pose = this.step(m, e, now);
    if (m.i === e.pby && now - e.parry < 400 && shieldSprite(m.k, m.o, m.id)) { g.save(); g.translate(m.rx, m.ry); g.scale(small(m.k), small(m.k)); this.unit(g, { ...still(m, pose, f, beat), face: m.face, vis: e.vis, bad: harm(m), torch: 0, parry: 1e5 - (now - e.parry) }, 1e5); g.restore(); g.globalAlpha = 1; return; } // this one takes the blow on a shield
    const sp = this.frame(m, pose, lit, false, harm(m)), a = (e.vis ?? 1) * (now - m.sting < 110 ? 0.55 : 1) * (m.since ? Math.min(1, (now - m.since) / 500) : 1); if (a < 0.03) return;
    g.save(); g.globalAlpha = a; g.translate(m.rx, m.ry); g.scale(small(m.k) * m.face, small(m.k)); g.rotate(tilt(e)); put(g, sp, 0, 0); if (e.ice > 0.03) { g.globalAlpha = a * e.ice; put(g, iced(sp, this), 0, 0); } g.restore(); g.globalAlpha = 1;
  }
  // In a really big battle the leaders use ready-made pictures too, unless they are parrying.
  leader(g, e, now) {
    const f = FIG[e.k], t = e.swing ? (now - e.swing) / 1000 : 9, beat = f.hoof ? 75 : 95, pose = t >= 0 && t < f.t ? 8 + Math.floor(t / f.t * 7) : e.ice > 0.75 ? 1 + e.id % 6 : e.moving ? 1 + Math.floor((e.gait + e.ph) / 6.2832 * 6) % 6 : 0;
    const a = (e.vis ?? 1) * (e.door ? Math.min(1, (now - e.door.t0) / 150) : 1) * (now - e.hurt < 110 ? 0.55 : 1); if (a < 0.03) return; const sp = this.frame(e, pose, this.dark > 0.55 && spellLight(e) ? 1 : 0, alpha(e.k), harm(e));
    const w = Math.floor(now / 180 + e.ph) % 8, n = e.id % 12, fl = e.o >= 0 && e.men && sprite(`bn${dress(e.k, e.o, e.id).split('/')[0]}|${n}${w}`, 1.6, 3, 1.2, 2.7, g => banner(g, e.k, e.o, e.id, w * 180.6), 0, true, 84);
    g.save(); g.globalAlpha = a; g.translate(e.rx, e.ry); g.scale(e.face, 1); g.rotate(tilt(e)); if (fl) put(g, fl, 0, 0); put(g, sp, 0, 0); if (e.ice > 0.03) { g.globalAlpha = a * e.ice; put(g, iced(sp, this), 0, 0); } g.restore(); g.globalAlpha = 1;
  }
  frame(m, pose, lit, lead, bad) {
    const key = n => `fr${dress(m.k, m.o, m.id)}|${n}${lit}${lead ? 'A' : ''}${bad || ''}`, have = cache.get(key(pose)), like = m.k + m.o + !!lead; if (have) return have; if (cache.size > 2600) { let n = 900; for (const c of cache.keys()) { if (c.startsWith('fr')) { cache.delete(c); if (!--n) break; } } } // phones are short of memory: let the oldest go
    if ((this.spare <= 0 || performance.now() > haste.until) && this.any[like]) return cache.get(key(0)) || this.any[like]; this.spare--;
    const f = FIG[m.k], h = f.hoof ? 1 : 0; const till = haste.until; haste.until = Infinity; try { return this.any[like] = sprite(key(pose), f.big ? 4.4 : h ? 3.4 : UNITS[m.k].boss ? 3.4 : 2.2, f.big ? 3.4 : h || UNITS[m.k].boss ? 2.7 : 2, f.big ? 2.1 : h || UNITS[m.k].boss ? 1.5 : 1, f.big ? 2.7 : h || UNITS[m.k].boss ? 2.2 : 1.6, g => World.prototype.unit.call(lit ? { dark: 1 } : null, g, { ...still(m, pose, f, f.hoof ? 75 : 95), lead, bad }, 1e5), 0, true, 84); } finally { haste.until = till; } // a picture that is kept is made of the right parts
  }
  // Dust kicked up by running feet, hooves and wheels. It hangs behind them for a moment.
  kick(e, now, dt) {
    const f = FIG[e.k], n = (e.men ? e.up + 1 : 1), l = this.dusts ||= []; e.dust = (e.dust || 0) + dt * UNITS[e.k].speed * e.rush * Math.min(2.6, 0.9 + n * 0.35); if (e.dust < 0.3) return; e.dust = 0; if (l.length > this.murk()) l.shift();
    const on = e.men?.filter(m => m.on && m.rx != null), m = on?.length && Math.random() < 0.8 ? on[Math.floor(Math.random() * on.length)] : e, vx = e.x - e.px, vy = e.y - e.py, L = Math.hypot(vx, vy) || 1, big = f.big || e.k === 'behemoth' || f.wide ? 2.2 : f.hoof || e.k === 'hound' ? 1.8 : 1.3;
    l.push({ x: m.rx - vx / L * 0.22 * big + (Math.random() - 0.5) * 0.2, y: m.ry - vy / L * 0.16 + (Math.random() - 0.5) * 0.08, dx: -vx / L * 0.4, t0: now, d: 1100 + Math.random() * 700, big, a: (e.vis ?? 1) * (0.72 + Math.random() * 0.25) });
  }
  murk() { return (this.pace > (view.fps < 60 ? 0.06 : 0.042) ? 90 : 280) * view.dust; } // a phone that is struggling gets less dust
  // A fight churns up thick clouds that hang over it. Some of it is behind the fighters and some, thinner, in front.
  brawl(e, now, dt) {
    const f = FIG[e.k], n = e.men ? e.up + 1 : 1, l = this.dusts ||= []; e.churn = (e.churn || 0) + dt * (3 + Math.min(6, n) * 0.8); if (e.churn < 1) return; e.churn = 0; if (l.length > this.murk()) return;
    const on = e.men?.filter(m => m.on && m.rx != null), m = on?.length ? on[Math.floor(Math.random() * on.length)] : e, a = Math.random() * 6.283, front = Math.random() < 0.45, big = (f.big || f.wide || e.k === 'behemoth' ? 2.6 : f.hoof || e.k === 'hound' ? 2.1 : 1.7) * (0.8 + Math.random() * 0.5);
    l.push({ x: m.rx + (Math.random() - 0.5) * 0.9, y: m.ry + (front ? 0.18 : -0.05) + (Math.random() - 0.5) * 0.3, dx: Math.cos(a) * 0.6, t0: now, d: 1300 + Math.random() * 1100, big, front, a: (e.vis ?? 1) * (front ? 0.5 : 1) });
  }
  dusty(g, now, front = false) {
    if (!this.dusts?.length) return; if (!front) this.dusts = this.dusts.filter(q => now - q.t0 < q.d); const s = sprite('dustcloud', 2, 1.2, 1, 0.6, c => { for (const [x, y, r, k] of [[-0.45, 0.12, 0.32, 0.5], [0.42, 0.14, 0.34, 0.5], [-0.12, -0.08, 0.38, 0.55], [0.2, -0.14, 0.3, 0.5], [0, 0.18, 0.36, 0.55]]) { const f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(232,216,186,${k})`); f.addColorStop(0.5, `rgba(222,204,172,${k * 0.6})`); f.addColorStop(1, 'rgba(214,194,160,0)'); c.fillStyle = f; c.fillRect(x - r, y - r, r * 2, r * 2); } }, 0, true, 64).c;
    for (const q of this.dusts) { if (!!q.front !== front) continue; const p = (now - q.t0) / q.d, R = q.big * (0.2 + p * 0.4), x = q.x + q.dx * p; g.globalAlpha = q.a * Math.min(1, p * 7) * (1 - p); g.drawImage(s, x - R * 1.25, q.y - R * 0.75 - p * 0.2 * q.big, R * 2.5, R * 1.5); } g.globalAlpha = 1;
  }
  // The dead. Each one topples over, and is then painted into the ground for the rest of the match, so
  // a thousand of them cost nothing to draw. They are only a picture: nobody walks around them.
  topple(g, now) {
    let one = 0; // painting them down takes a moment, so one at a time
    this.falling = this.falling.filter(e => {
      const p = Math.max(0, Math.min(1, (now - e.fell) / 340)); if (p >= 1 && !one++) { this.bury(e); return false; }
      if ((e.vis ?? 1) < 0.15) return true; if (FIG[e.k].wreck) { this.bury(e); return false; } // a machine breaks down where it stands
      g.save(); g.globalAlpha = Math.min(1, e.vis ?? 1); g.translate(e.rx, e.ry); g.scale(e.away * e.sc, e.sc); g.rotate(-1.5 * p * p); for (const f of FIG[e.k].over ? [bodySprite, armSprite, shieldSprite] : [bodySprite, shieldSprite, armSprite]) { const s = f(e.k, e.o, e.id); if (s) put(g, s, 0, 0); } g.restore(); return true;
    });
  }
  // Where the villagers are; they come out of a door and go in by one.
  people(s, now) {
    const here = new Set();
    for (const [id, X, Y, st] of s.vl || []) { const x = X / 100, y = Y / 100; let v = this.folk.get(id); here.add(id);
      if (!v || Math.hypot(v.x - x, v.y - y) > 3) this.folk.set(id, v = { id, x, y, rx: x, ry: y, face: 1, gait: id * 1.7, born: now });
      v.gone = 0; v.px = v.rx; v.py = v.ry; const dx = x - v.x; v.moving = Math.hypot(dx, y - v.y) > 0.02; if (Math.abs(dx) > 0.02) v.face = dx > 0 ? 1 : -1; v.x = x; v.y = y; v.t0 = now; v.st = st; }
    const ate = new Set(s.ev.filter(v => v[0] === 'eaten').map(v => v[3]));
    for (const [id, v] of this.folk) if (!here.has(id)) { if (ate.has(id) || v.gone && now - v.gone > 260) this.folk.delete(id); else { v.gone ||= now; v.moving = false; } }
  }
  villager(g, v, now) {
    const p = v.st === 1 ? 13 + Math.floor(now / 330 + v.id) % 2 : v.moving ? (v.st === 2 ? 7 : 1) + Math.floor(v.gait / 6.2832 * 6) % 6 : 0;
    g.globalAlpha = Math.min(1, (now - v.born) / 220) * (v.gone ? Math.max(0, 1 - (now - v.gone) / 240) : 1); g.save(); g.translate(v.rx, v.ry - (v.moving ? Math.abs(Math.sin(v.gait)) * 0.02 : 0)); g.scale(v.face, 1); put(g, v.pic = folkSprite(looks(v.id), p), 0, 0, THIN); g.restore(); g.globalAlpha = 1;
  }
  // Villagers at work: the bodies round this spot fade from the ground while they are bent over it, and the sheet goes once it is empty.
  wipe(x, y, rad, now, ms) {
    const l = this.dead.filter(d => rad < 99 ? Math.hypot(d.x - x, d.y - y) < rad : !d.stuck); if (!l.length) return; const gone = new Set(l); this.dead = this.dead.filter(d => !gone.has(d)); this.wiping.push({ l, t0: now, ms, n: 0 });
    for (const d of l) { const i = Math.floor(d.y) * N + Math.floor(d.x); this.gore[i] = 0; }
  }
  sweep(now) {
    this.wiping = this.wiping.filter(w => {
      const n = Math.min(10, Math.floor((now - w.t0) / w.ms * 10)); if (n <= w.n) return true; const left = 10 - w.n, a = n >= 10 ? 1 : (n - w.n) / left; w.n = n;
      const m = this.mop ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), f = q.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, '#000'); f.addColorStop(0.72, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(0, 0, 64, 64); return c; })();
      for (const d of w.l) for (const [k, sheet] of this.field) { const X = d.x - k % 7 * 8, Y = d.y - Math.floor(k / 7) * 8, R = d.r; if (X < -R || Y < -R || X > 8 + R || Y > 8 + R) continue; const P = sheet.width / 8, g = sheet.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = a; g.drawImage(m, (X - R) * P, (Y - R) * P, 2 * R * P, 2 * R * P); g.restore(); }
      if (n < 10) return true;
      const busy = [...this.dead, ...this.wiping.filter(o => o !== w).flatMap(o => o.l)]; for (const [k, sheet] of this.field) { const X = k % 7 * 8, Y = Math.floor(k / 7) * 8; if (!busy.some(d => d.x > X - 1.8 && d.x < X + 9.8 && d.y > Y - 1.8 && d.y < Y + 9.8)) { sheet.width = sheet.height = 1; this.field.delete(k); } }
      return false;
    });
  }
  bury(e) {
    if (view.gore < 0.05 || !e.stuck && view.gore < 1 && (e.id * 0.618) % 1 > view.gore) return;
    const i = Math.floor(e.ry) * N + Math.floor(e.rx); if (!(i >= 0 && i < N * N) || (e.stuck ? this.at[i] : this.gore[i] > 5)) return; const full = (e.stuck ? 0 : ++this.gore[i]) > 4, reach = 1.7; this.dead.push({ stuck: e.stuck, x: e.rx, y: e.ry, r: e.stuck || e.poor ? 0.9 : FIG[e.k].big || FIG[e.k].wide || FIG[e.k].hoof || FIG[e.k].wreck ? 1.65 : 1.15 }); // a heap of this many is plenty for one spot
    // They are painted on sharp sheets of 8 by 8 tiles, made where the fighting is; past 16 sheets, the next ones are coarser.
    for (let b = Math.floor((e.ry - reach) / 8); b <= Math.floor((e.ry + reach) / 8); b++) for (let a = Math.floor((e.rx - reach) / 8); a <= Math.floor((e.rx + reach) / 8); a++) {
      if (a < 0 || b < 0 || a > 6 || b > 6) continue; const key = b * 7 + a; let sheet = this.field.get(key); if (!sheet) { sheet = document.createElement('canvas'); sheet.width = sheet.height = 8 * (this.field.size < 16 ? SHARP : 40); this.field.set(key, sheet); }
      this.lay(sheet.getContext('2d'), sheet.width / 8, a * 8, b * 8, e, full);
    }
  }
  lay(g, P, ox, oy, e, full) {
    if (e.poor) { g.save(); g.setTransform(P, 0, 0, P, (e.rx - ox) * P, (e.ry - oy) * P); if (!full) lie(g, e.id, e.nth); g.restore(); return; }
    if (e.stuck) { const r = rng(e.id * 31 + 5); g.save(); g.setTransform(P, 0, 0, P, (e.rx - ox) * P, (e.ry - oy) * P); g.lineCap = g.lineJoin = 'round';
      if (e.stuck === 4) { // thrown earth, then the top half of the boulder
        for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 0.24 + r() * r() * 0.5, w = 0.03 + r() * 0.06; g.fillStyle = ['#4a3a2a', '#5a4833', '#3b2e22'][i % 3]; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.6 + 0.05, w, w * 0.6, a, 0, 7); g.fill(); } g.globalAlpha = 1;
        const pts = Array.from({ length: 9 }, (_, i) => { const a = Math.PI + i / 8 * Math.PI, R = 0.25 + r() * 0.04; return [Math.cos(a) * R, Math.sin(a) * R + 0.07]; }); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.quadraticCurveTo(0, 0.17, pts[0][0], pts[0][1]); g.fillStyle = '#6b6660'; g.fill(); g.strokeStyle = '#1d1a1a'; g.lineWidth = 0.035; g.stroke();
        g.fillStyle = 'rgba(255,246,226,.24)'; g.beginPath(); g.ellipse(-0.07, -0.09, 0.1, 0.055, -0.4, 0, 7); g.fill(); g.strokeStyle = '#3a3634'; g.lineWidth = 0.018; g.beginPath(); g.moveTo(0.02, -0.17); g.lineTo(0.07, -0.06); g.lineTo(0.03, 0.03); g.moveTo(0.07, -0.06); g.lineTo(0.15, -0.02); g.stroke();
        for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#5a4833' : '#4a3a2a'; g.beginPath(); g.ellipse(-0.27 + i * 0.067, 0.1 + r() * 0.04, 0.05, 0.028, 0, 0, 7); g.fill(); }
      } else { for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.16; g.fillStyle = i % 2 ? '#4a3a2a' : '#5a4833'; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.6, 0.045, 0.028, a, 0, 7); g.fill(); } g.rotate(Math.atan2(-0.55 + Math.sin(e.a) * 0.3, -Math.cos(e.a))); bolt(g, 0.72, true); }
      g.restore(); return; }
    const turn = e.nth || 0, pose = turn % 3, f = FIG[e.k], r = rng(e.id * 131 + 7 + turn * 7919), machine = e.k === 'catapult' || e.k === 'ballista', bony = e.k === 'bones' || e.k === 'spear' || e.k === 'lich' || e.k === 'rider', size = f.big ? 1.7 : f.hoof || f.wide ? 1.3 : 1;
    g.save(); g.setTransform(P * e.sc, 0, 0, P * e.sc, (e.rx - ox) * P, (e.ry - oy) * P); g.lineCap = g.lineJoin = 'round';
    if (!machine && e.k !== 'golem') { // blood: a pool, then drops thrown the way they fell
      const c = e.o >= 0 ? '#701516' : { ghoul: '#33381c', acolyte: '#1f3a34', bones: '#4a4438', spear: '#4a4438', lich: '#16463d', rider: '#4a4438' }[e.k] || '#430f16', n = bony ? 7 : 16; g.fillStyle = c;
      g.globalAlpha = 0.62; if (!bony) for (let j = 0; j < 5; j++) { // dry bones leave no pool, which would look like a shadow
        g.beginPath(); g.ellipse((r() - 0.5) * 0.4 * size, (r() - 0.5) * 0.2 * size, (0.16 + r() * 0.2) * size, (0.08 + r() * 0.1) * size, r() * 3, 0, 7); g.fill(); }
      for (let j = 0; j < n; j++) { const a = r() * 6.28, d = (0.3 + r() * r() * 0.75) * size, w = 0.02 + r() * 0.045; g.globalAlpha = 0.45 + r() * 0.35; g.beginPath(); g.ellipse(Math.cos(a) * d - e.away * 0.12, Math.sin(a) * d * 0.62, w * (1 + r()), w * 0.8, a, 0, 7); g.fill(); }
      g.globalAlpha = 0.3; g.fillStyle = '#c23a34'; if (e.o >= 0) { g.beginPath(); g.ellipse(-0.06, -0.02, 0.12, 0.035, 0.3, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1; if (full) { g.restore(); this.miniBase = null; return; }
    // Everything about the dead is first painted on a sheet of its own, then set down once, a little dulled, with a soft shadow round it.
    const w = e.away, size2 = Math.ceil(P * 5.2), cv = this.slab ||= document.createElement('canvas'); if (cv.width !== size2) cv.width = cv.height = size2; const home = g; g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, size2, size2); g.setTransform(P * e.sc, 0, 0, P * e.sc, size2 / 2, size2 / 2); g.lineCap = g.lineJoin = 'round'; g.imageSmoothingQuality = 'high';
    const settle = (dim, shadow = 0.6) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(30,20,22,${dim})`; g.fillRect(0, 0, size2, size2); g.globalCompositeOperation = 'source-over'; const t = home.getTransform(); home.save(); home.setTransform(1, 0, 0, 1, 0, 0); home.shadowColor = `rgba(8,4,6,${shadow})`; home.shadowBlur = P * 0.07; home.shadowOffsetX = P * 0.02; home.shadowOffsetY = P * 0.035; home.drawImage(cv, t.e - size2 / 2, t.f - size2 / 2); home.restore(); g = home; };
    const lay = (sprite, x, y, turn, sc = 1, flat = 0.82) => { if (!sprite) return; g.save(); g.translate(x, y); g.scale(sc, sc * flat); g.rotate(turn); g.drawImage(sprite.c, -sprite.ax, -sprite.ay, sprite.w, sprite.h); g.restore(); };
    const chief = e.o >= 0 && SQUAD[e.k] && !e.man, body = f.wreck ? null : bodySprite(e.k, e.o, e.id, 3, chief), arm = armSprite(e.k, e.o, e.id), sh = shieldSprite(e.k, e.o, e.id, 2), way = r();
    if (machine) { // still standing where it broke down
      g.scale(pose === 1 ? -w : w, 1); const planks = (n, x0, y0) => { for (let j = 0; j < n; j++) { const a = r() * 3, x = x0 + (r() - 0.5) * 1.2, y = y0 + (r() - 0.5) * 0.4; for (const [c, t] of [['#1c120e', 0.11], ['#7a573a', 0.065], ['#a37c55', 0.02]]) { g.strokeStyle = c; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 0.36, y + Math.sin(a) * 0.18); g.stroke(); } } };
      planks(pose ? 5 : 0, 0, 0.05); lay(wreckSprite(e.k, e.o, e.id), 0, 0.1, [0, 0.17, -0.14][pose], 1, 1); planks(pose * 2, pose === 1 ? 0.5 : -0.4, 0.3);
      for (const q of [0, 1]) { const v = (e.id + q * 2 + (e.id >> 2)) % 4, dolls = { body: crewSprite(e.o, 'stand', v) }; g.save(); g.translate(q ? -0.62 : -1.05, q ? 0.5 : 0.02); g.scale(0.8, 0.72); g.rotate(r() * 6.283); person(g, r, dolls, { leg: '#3a2a20', skin: '#b98258' }, [0, -0.5], (turn + q) % 3); g.restore(); } // and its crew
      settle(0.1, 0.75);
    } else {
      const d = remainsOf(e.k, e.o, e.id).d || {}, way2 = r() * 6.283; // they lie whichever way they fell
      const at = (x, y, sc, draw, a = way2) => { g.save(); g.translate(x, y); g.scale(w * sc, sc * 0.88); g.rotate(a); draw(); g.restore(); };
      const flat = pose === 1, lie = flat ? (r() - 0.5) * 0.4 : way2, steed = legs => at(0, 0, 1, () => hulk(g, r, { flat, legs, mid: [0, -0.55], body: () => put(g, steedSprite(e.k, e.o, e.id), 0, 0), eyes: [[0.6, -0.87, 0.034]], lid: '#8a8070', dry: 1 }), lie);
      const relic = e.o >= 0 && !f.big && !f.hoof && !chief && way > 0.82; // most leave a body; some only what they carried
      const doll = { leg: f.leg || d.leg, skin: d.skin, sleeve: e.k === 'bones' || e.k === 'spear' || e.k === 'lich' ? 0 : d.bare ? d.skin : d.metal || shade(d.coat || '#777777', 0.75), robe: d.robe, bare: d.bare, wide: d.wide }, free = e.k !== 'bones' && e.k !== 'spear' && (['ghoul', 'lich', 'archer'].includes(e.k) || r() < 0.55); // whether the weapon is still in the hand
      if (!relic) {
        if (e.k === 'knight') steed([[-0.36, -0.22, 0.2, 0.34], -0.36, 0.085, '#3f322b', '#1a1412', 0.36]);
        else if (e.k === 'rider') steed([[-0.36, -0.22, 0.2, 0.34], -0.36, 0.06, '#a89f86', '#4a4438', 0.36]);
        if (f.hoof === 1 || f.hoof === 2) at(-w * 0.12, 0.44, 0.95, () => person(g, r, { body: top(body, 0.6), clip: [-0.34, 0.2] }, { ...doll, hip: 0.02, neckAt: 0.62 }, [0, -0.36], pose), r() * 6.283); // the rider, thrown clear
        else if (e.k === 'hound') at(0, 0, 1, () => hulk(g, r, { flat, legs: [[-0.46, -0.3, 0.2, 0.36], -0.34, 0.1, '#5a5060', '#e6dec6', 0.36], mid: [0, -0.55], body: () => put(g, body, 0, 0), head: () => put(g, arm, 0, 0), neck: [0.36, -0.62], eyes: [[0.65, -0.74, 0.036]], lid: '#857a88', tongue: [0.76, -0.48] }), lie);
        else if (e.k === 'behemoth') at(0, 0, 1, () => hulk(g, r, { flat, legs: [[-0.7, -0.46, 0.3, 0.54], -0.5, 0.22, '#5c5452', '#d9d0b8', 0.52], mid: [0, -0.8], body: () => put(g, body, 0, 0), head: () => put(g, arm, 0, 0), neck: [0.46, -0.9], eyes: [[0.855, -0.93, 0.062]], lid: '#8a7a5c', tongue: [0.86, -0.52] }), lie);
        else if (e.k === 'golem') at(0, 0, 1, () => put(g, rubbleSprite((e.id + turn) % 4, dress('golem', e.o, e.id) ? worn('golem', 'main', e.o, e.id) || TEAM[e.o] : TEAM[e.o]), 0, 0), 0);
        else if (e.k === 'bones' || e.k === 'spear') { const q = heapSprite((e.id + turn) % 5); at(0, 0.06, 1, () => put(g, q, 0, 0), (r() - 0.5) * 0.5); } // a skeleton falls apart into a heap
        else at(0, 0, 1.04, () => person(g, r, { body, arm: free ? arm : null }, doll, f.at, pose));
      }
      // what is still sticking out of them: often for monsters, seldom for your own
      const q = rng(e.id * 977 + 13 + turn * 7919), foe = e.o < 0, great = f.big || f.wide || e.k === 'lich' || e.k === 'behemoth';
      if (!relic && q() < (foe ? great ? 0.9 : f.hoof || e.k === 'hound' ? 0.65 : 0.42 : 0.14)) {
        const n = !foe ? 1 : great ? 3 + Math.floor(q() * 3) : 1 + Math.floor(q() * (f.hoof || e.k === 'hound' ? 3 : 2)), reach = great ? 0.42 : f.hoof || e.k === 'hound' ? 0.26 : 0.13, P = [];
        for (let i = 0; i < n; i++) P.push([(q() - 0.5) * 2 * reach, (q() - 0.5) * reach]); P.sort((a, b) => a[1] - b[1]);
        for (const [x, y] of P) { const v = q(); lodged(g, q, !foe || v < 0.5 ? 'arrow' : v < 0.68 ? 'spear' : v < 0.8 ? 'javelin' : v < 0.9 ? 'axe' : great ? 'bolt' : 'fork', x, y, (q() - 0.5) * 1.5, d?.dry, !foe); }
      }
      // what they let go of
      if (relic) helmet(g, -w * 0.1, 0.05, e.k, w);
      if (sh) lay(sh, w * (0.42 + r() * 0.2), 0.42, (0.4 + r()) * w); if (arm && (relic || !free || f.hoof) && !['ghoul', 'hound', 'behemoth', 'golem'].includes(e.k)) lay(arm, w * (0.15 + r() * 0.35), 0.42, (f.hoof ? 0.2 : 0.8 + r() * 0.9) * -w);
      settle(0.2, relic ? 0 : 0.6); // small things on the ground throw no shadow
    }
    g.restore();
  }
  mark(x, y, c) { this.fx.push({ t: 'ring', x, y, c, t0: performance.now(), d: 0.45 }); }
  free(k, x, y) { return canPlace(k, x, y, this.t, (i, j) => { const e = this.ents.get(this.at[j * N + i]); return e && !overWall(k, e, this.my); }) && !crowded(k, x, y, this.t, this.ents.values()); }
  toWorld(sx, sy) { return [(sx - this.w / 2) / this.cam.z + this.cam.x, (sy - this.h / 2) / this.cam.z + this.cam.y]; }
  toScreen(x, y) { return [(x - this.cam.x) * this.cam.z + this.w / 2, (y - this.cam.y) * this.cam.z + this.h / 2]; }

  draw(g, w, h, dpr, now, dt, boxSel) {
    this.w = w; this.h = h; const c = this.cam;
    c.z = Math.max(22, Math.min(80, c.z)); c.x = Math.max(3, Math.min(N - 3, c.x)); c.y = Math.max(3, Math.min(N - 3, c.y));
    const night = this.s?.ph === 'night', target = this.mood ?? (night ? 0.94 : this.s && this.s.left < 12 ? 0.3 + (12 - this.s.left) * 0.045 : 0.31 - 0.07 * Math.sin(Math.PI * (this.hour ?? 0.5)));
    { const s = this.s, p = this.still ? 0.2 : night ? 0 : s?.day ? Math.max(0, Math.min(1, 1 - s.left / s.day)) : 0.3; this.hour = this.hour == null || night || p < this.hour - 0.3 ? p : this.hour + (p - this.hour) * Math.min(1, dt * 1.5); this.daylight = 1 - Math.max(0, Math.min(1, (this.dark - 0.4) / 0.35)); } // the hour of the day, and how much of the sun there is
    this.dark += (target - this.dark) * Math.min(1, dt * 0.9);
    this.shake = Math.max(0, this.shake - dt); const qx = this.shake ? Math.sin(now / 17) * this.shake * 7 : 0;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, w, h);
    const Z = c.z, ox = w / 2 - c.x * Z + qx, oy = h / 2 - c.y * Z;
    g.setTransform(dpr * Z, 0, 0, dpr * Z, ox * dpr, oy * dpr); g.drawImage(this.ground, 0, 0, N, N); for (const [k, sheet] of this.field) { const X = k % 7 * 8, Y = Math.floor(k / 7) * 8; if (X < c.x + w / Z / 2 && X + 8 > c.x - w / Z / 2 && Y < c.y + h / Z / 2 && Y + 8 > c.y - h / Z / 2) g.drawImage(sheet, X, Y, 8, 8); }
    const x0 = c.x - w / Z / 2 - 2, x1 = c.x + w / Z / 2 + 2, y0 = c.y - h / Z / 2 - 2, y1 = c.y + h / Z / 2 + 4, list = [];
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(N, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(N, x1); x++) {
      const i = y * N + x, k = this.t[i], v = this.vary[i]; if (!isResource(k) && k !== ROCK) { if (k !== ROAD && v < 90 && !this.at[i]) put(g, decalSprite(v % DECALS), x + 0.3 + (v % 5) * 0.1, y + 0.3 + (v % 7) * 0.07); continue; }
      if (k === ROCK) { // lone rocks, boulders along a cliff, crags deep inside it
        let n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= N || Y >= N || this.t[Y * N + X] === ROCK) n++; }
        if (n > 7) { if ((x + (y >> 1) * 1) % 2 || y % 2) continue; list.push({ y: y + 0.75, sp: cragSprite(v % 3), x: x + 0.5 + (v % 9 - 4) * 0.07, sc: 0.85 + (v % 8) * 0.045 }); continue; }
        if (n > 3) { list.push({ y: y + 0.75, sp: rockSprite(1), x: x + 0.5 + (v % 7 - 3) * 0.06, sc: 1 + (v % 6) * 0.08 }); continue; }
      }
      list.push({ y: y + 0.75, sp: k === TREE ? treeSprite(v % 9 < 6 ? v % 3 : v % 9 === 6 ? 3 : 4) : k === GOLD ? goldSprite(0) : k === ELIXIR ? elixirSprite() : rockSprite(v % 3 ? 1 : 0), x: x + 0.5 + (k === TREE ? (v % 7 - 3) * 0.05 : 0), sc: k === TREE ? 0.85 + (v % 11) * 0.03 : 1, tree: k === TREE && y * N + x });
    }
    for (const e of this.ents.values()) {
      if (e.u) { const f = Math.min(1.15, (now - e.t0) / 100); e.rx = e.px + (e.x - e.px) * f; e.ry = e.py + (e.y - e.py) * f; if (FIG[e.k].wheels) { const dx = e.rx - (e.lx ?? e.rx), dy = e.ry - (e.ly ?? e.ry), d = Math.hypot(dx, dy); e.roll = (e.roll || 0) + (d < 1 ? d : 0) * (dx * e.face < -Math.abs(dy) ? -1 : 1) / size(e.k); } e.lx = e.rx; e.ly = e.ry; // wheels turn as far as the ground they cover
        const go = Math.min(1.2, Math.hypot(e.x - e.px, e.y - e.py) * 10 / UNITS[e.k].speed); e.rush = (e.rush || 0) + ((e.moving ? go : 0) - (e.rush || 0)) * Math.min(1, dt * 7); e.gait = (e.gait ?? now / 95) + dt * 1000 / (FIG[e.k].hoof ? 75 : e.k === 'ghoul' ? 70 : 95) * (0.4 + 0.6 * e.rush); // legs keep time with the ground, and a runner leans into it
        if (e.rush > 0.45 && e.k !== 'worker' && !e.door && (e.vis ?? 1) > 0.3 && !(e.ice > 0.3)) this.kick(e, now, dt);
        if (e.k !== 'worker' && (now - (e.swing || -9e9) < 900 && UNITS[e.k].range < 2 || now - (e.sting ?? e.hurt) < 500) && (e.vis ?? 1) > 0.3 && !(e.ice > 0.3)) this.brawl(e, now, dt);
        if (e.door) { const p = (now - e.door.t0) / 620; if (p >= 1) e.door = null; else { const q = p * p * (3 - 2 * p); e.rx = e.door.x + (e.rx - e.door.x) * q; e.ry = e.door.y + (e.ry - e.door.y) * q; e.moving = true; } } }
      if (e.men) this.march(e, now, dt);
      const s = e.u ? 0 : e.s; if ((e.u ? e.rx : e.x + s) < x0 || (e.u ? e.rx : e.x) > x1 || (e.u ? e.ry : e.y + s) < y0 || (e.u ? e.ry : e.y) > y1 + 2) continue;
      list.push({ y: e.u ? e.ry + (e.by || 0) : e.y + s - 0.1, e }); if (e.men) for (const m of e.men) if (m.on) list.push({ y: m.ry, m, of: e });
    }
    for (const v of this.folk.values()) { const f = Math.min(1.15, (now - v.t0) / 100); v.rx = v.px + (v.x - v.px) * f; v.ry = v.py + (v.y - v.py) * f; if (v.moving) v.gait += dt * (v.st === 2 ? 17 : 9); if (v.rx > x0 && v.rx < x1 && v.ry > y0 && v.ry < y1) list.push({ y: v.ry, v }); }
    this.sweep(now); this.findLights(now, dt);
    this.topple(g, now);
    for (const [id, k, x, y, n, good, wait] of this.s?.tr || []) if (x > x0 && x < x1 && y > y0 && y < y1) { const f = this.sprung?.get(id), up = f ? Math.max(0, 1 - (now - f) / 700) : 0; drawTrap(g, TRAP_KEYS[k], x + 0.5, y + 0.5, up, !!good, now, wait); }
    // burnt ground, then working spells and medipacks
    for (const [x, y, t] of this.scorch) if (now > t) { g.globalAlpha = 0.6; g.drawImage(soft('14,9,8'), x - 3.4, y - 3.4, 6.8, 6.8); g.globalAlpha = 1; }
    this.frozen = this.frozen.filter(z => !z.end || now - z.end < 5000); for (const z of this.frozen) ice(g, z.x, z.y, z.rad, Math.min(1, (now - z.t0) / 700), Math.min(1, 1 - (now - z.end - 300) / 4700)); // it melts away slowly
    for (const [k, x, y, rad, left] of this.s?.z || []) {
      if (k === 1) { const f = this.dropping(x, y), b = f ? (now - f.t0) / 1000 - FALL : 1; if (b > 0) flames(g, x, y, rad, left, now, Math.min(1, b / 0.35)); continue; }
      if (k === 2) { let z = this.frozen.find(z => z.x === x && z.y === y); if (!z) this.frozen.push(z = { x, y, rad, t0: now }); z.end = now; z.left = left; continue; }
      if (k === 5) { const f = this.dropping(x, y), q = f ? Math.min(1, Math.max(0, (now - f.t0 - 800) / 300)) : 1; if (q > 0) puddle(g, x, y, Math.sqrt(q), now); continue; }
      const c = ['120,230,130', '255,110,40', '130,215,255'][k]; g.fillStyle = `rgba(${c},.2)`; g.strokeStyle = `rgba(${c},.75)`; g.lineWidth = 0.06; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); g.stroke();
      if (k === 0) { const sp = spellIcon('medipack'); if (sp.complete && sp.naturalWidth) g.drawImage(sp, x - 0.45, y - 0.55, 0.9, 0.9); }
      for (let i = 0; i < 16; i++) { const a = i * 2.4, q = rad * Math.sqrt((i + 0.5) / 16), t = (now / 700 + i * 0.37) % 1, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; g.globalAlpha = 1 - t;
        if (k === 1) { g.fillStyle = i % 2 ? '#ff7a2c' : '#ffc04a'; g.beginPath(); g.moveTo(X - 0.16, Y); g.lineTo(X, Y - 0.35 - t * 0.7); g.lineTo(X + 0.16, Y); g.fill(); }
        else if (k === 2) { g.fillStyle = '#d5f4ff'; g.beginPath(); g.moveTo(X - 0.1, Y); g.lineTo(X, Y - 0.45); g.lineTo(X + 0.1, Y); g.fill(); }
        else if (i % 2) { g.fillStyle = '#a8f0a0'; g.fillRect(X - 0.12, Y - t - 0.03, 0.24, 0.07); g.fillRect(X - 0.035, Y - t - 0.115, 0.07, 0.24); } }
      g.globalAlpha = 1;
    }
    // ground marks under the figures
    for (const id of this.sel) {
      const e = this.ents.get(id); if (!e) continue; g.lineWidth = 0.07; g.strokeStyle = '#f3e3b0';
      if (e.u) { const r = e.men ? (FIG[e.k].hoof ? 0.85 : 0.64) : 0.4; g.beginPath(); g.ellipse(e.rx, e.ry, r, r * 0.55, 0, 0, 7); g.stroke(); }
      else { g.strokeRect(e.x - 0.08, e.y - 0.08, e.s + 0.16, e.s + 0.16); if (e.rally) { const [x, y] = e.rally; g.setLineDash([0.25, 0.2]); g.beginPath(); g.moveTo(e.x + e.s / 2, e.y + e.s); g.lineTo(x, y); g.stroke(); g.setLineDash([]); g.beginPath(); g.ellipse(x, y, 0.3, 0.15, 0, 0, 7); g.stroke(); }
        const r = BUILDINGS[e.k].lure ? LURE : BUILDINGS[e.k].mend || crewed(e.k, e.guard).range || e.k === 'keep' && GUARDS[e.guard || 0].range; if (r) { g.globalAlpha = 0.35; g.beginPath(); g.arc(e.x + e.s / 2, e.y + e.s / 2, r, 0, 7); g.stroke(); g.globalAlpha = 1; } }
    }
    const hides = new Set(); // trees standing in front of someone, drawn see-through
    for (const { e } of list) if (e?.u) for (let j = 0; j < 3; j++) for (let i = -1; i < 2; i++) hides.add((Math.floor(e.ry) + j) * N + Math.floor(e.rx) + i);
    if (this.ghost) for (const [x, y] of this.ghost.at) for (let j = 0; j < BUILDINGS[this.ghost.k].size + 2; j++) for (let i = 0; i < BUILDINGS[this.ghost.k].size; i++) hides.add((y + j) * N + x + i);
    list.sort((a, b) => a.y - b.y);
    this.pace = (this.pace || 0.017) * 0.97 + Math.min(0.2, (now - (this.lastDraw || now)) / 1000) * 0.03; this.lastDraw = now; this.dusty(g, now); haste.until = performance.now() + 9; this.spare = 3; this.chips = 4; this.crowd = list.reduce((n, o) => n + !!o.e?.men, 0) > 36; this.shadows(g, list, now, { w, h, Z, ox, oy, dpr }); for (const o of list) o.v ? this.villager(g, o.v, now) : o.m ? this.man(g, o.m, o.of, now) : o.e ? (o.e.u ? this.figure(g, o.e, now) : this.building(g, o.e)) : o.tree !== false && hides.has(o.tree) ? (g.globalAlpha = 0.4, put(g, o.sp, o.x, o.y, o.sc), g.globalAlpha = 1) : put(g, o.sp, o.x, o.y, o.sc);
    haste.until = Infinity; this.dusty(g, now, true); this.effects(g, now);
    for (const z of this.frozen) { const k = Math.min(1, (now - z.t0) / 500, Math.max(0, z.left / 0.8), Math.max(0, 1 - (now - z.end - 200) / 300)); if (k > 0) snow(g, z.x, z.y, z.rad, k, now); }
    this.lights(g, w, h, Z, ox, oy, dpr);
    this.glints(g, list, Z, ox, oy, now);
    g.setTransform(dpr * Z, 0, 0, dpr * Z, ox * dpr, oy * dpr);
    this.blaze(g, list, now);
    for (const o of list) if (o.e && !(o.e.vis < 0.5)) this.bars(g, o.e, now);
    if (this.raze) { // marked for demolition
      g.fillStyle = 'rgba(255,60,40,.35)'; g.strokeStyle = '#ff6a50'; g.lineWidth = 0.07;
      const box = (x, y, s) => { g.fillRect(x + 0.04, y + 0.04, s - 0.08, s - 0.08); g.strokeRect(x + 0.04, y + 0.04, s - 0.08, s - 0.08); g.beginPath(); g.moveTo(x + s * 0.25, y + s * 0.25); g.lineTo(x + s * 0.75, y + s * 0.75); g.moveTo(x + s * 0.75, y + s * 0.25); g.lineTo(x + s * 0.25, y + s * 0.75); g.stroke(); };
      for (const i of this.raze.tiles) box(i % N, Math.floor(i / N), 1); for (const id of this.raze.b) { const e = this.ents.get(id); if (e) box(e.x, e.y, e.s); }
    }
    if (this.ghost) for (const [x, y] of this.ghost.at) {
      const ok = this.free(this.ghost.k, x, y), s = BUILDINGS[this.ghost.k].size;
      g.fillStyle = ok ? 'rgba(150,220,130,.35)' : 'rgba(230,60,50,.45)'; g.fillRect(x, y, s, s);
      g.globalAlpha = 0.75; put(g, this.look({ k: this.ghost.k, o: this.my, x, y }), x, y); g.globalAlpha = 1;
      const r = BUILDINGS[this.ghost.k].lure ? LURE : BUILDINGS[this.ghost.k].mend || BUILDINGS[this.ghost.k].range; if (r) { g.strokeStyle = 'rgba(243,227,176,.5)'; g.lineWidth = 0.05; g.beginPath(); g.arc(x + s / 2, y + s / 2, r, 0, 7); g.stroke(); }
    }
    const fl = this.s?.pl[this.my]?.[12]; if (fl) { // your rally point
      const [x, y] = fl; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, y, 0.28, 0.12, 0, 0, 7); g.fill(); g.strokeStyle = '#6b4a2e'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 1.5); g.stroke(); const w = Math.sin(now / 300) * 0.06; g.fillStyle = '#ffd968'; g.beginPath(); g.moveTo(x, y - 1.5); g.lineTo(x + 0.85, y - 1.25 + w); g.lineTo(x, y - 0.95); g.fill();
    }
    if (this.aim) { const d = SPELLS[this.aim.k], ally = d.side === 'ally'; g.fillStyle = ally ? 'rgba(130,230,140,.18)' : 'rgba(255,90,60,.2)'; g.strokeStyle = ally ? '#a8f0a0' : '#ff8a6a'; g.lineWidth = 0.08; g.setLineDash([0.4, 0.25]); g.beginPath(); g.arc(this.aim.x, this.aim.y, d.r, 0, 7); g.fill(); g.stroke(); g.setLineDash([]); }
    if (boxSel) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = 'rgba(243,227,176,.12)'; g.strokeStyle = '#f3e3b0'; g.lineWidth = 1.5; const [a, b, x, y] = boxSel; g.fillRect(a, b, x - a, y - b); g.strokeRect(a, b, x - a, y - b); }
  }
  // Two people work every siege machine: they push it along, and lift in the next shot after it fires. They are only part of the picture.
  crew(g, e, now, near) {
    const seen = (e.vis ?? 1) * (e.door ? Math.min(1, (now - e.door.t0) / 150) : 1); if (seen < 0.03) return; const q = near ? 1 : 0, v = (e.id + q * 2 + (e.id >> 2)) % 4, since = e.swing ? (now - e.swing) / 1000 : 9, load = near && since > 0.8 && since < 2.4, pose = e.moving ? 'push' : load ? 'load' : 'stand', walk = e.moving ? Math.sin((e.gait || now / 95) + q * 2.4) : 0;
    g.save(); g.globalAlpha = seen; g.translate(e.rx + e.face * (near ? -0.66 : -0.92), e.ry + (near ? 0.2 : -0.16)); g.scale(e.face * MAN, MAN); g.lineCap = g.lineJoin = 'round'; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 0, 0.26, 0.12, 0, 0, 7); g.fill();
    legs(g, 'worker', walk); g.translate(0, -Math.abs(walk) * 0.04 - (load ? Math.sin((since - 0.8) / 1.6 * 3.14) * 0.1 : e.moving ? 0 : Math.sin(now / 600 + e.ph + q) * 0.01)); if (e.moving) g.rotate(0.2); put(g, crewSprite(e.o, pose, v), 0, 0); g.restore(); g.globalAlpha = 1;
  }
  figure(g, e, now) {
    if (e.cap) return; // no commander any more
    if (FIG[e.k].wheels && !e.solo) { e.solo = 1; this.crew(g, e, now); this.figure(g, e, now); this.crew(g, e, now, true); e.solo = 0; return; }
    if (e.rising) { const p = (now - e.rising) / 900; if (p >= 1) e.rising = 0; else if (!e.climb) { e.climb = 1; g.save(); g.beginPath(); g.rect(e.rx - 3, e.ry - 4, 6, 4.12); g.clip(); g.translate(0, (1 - p) ** 2 * 1.3); this.figure(g, e, now); g.restore(); e.climb = 0; return; } }
    if (e.k === 'lich' && !e.court) { e.court = 1; court(g, e, now, false); this.figure(g, e, now); court(g, e, now, true); e.court = 0; return; }
    if (e.men && !e.solo) { // drawn at the leader's own spot, with the leader's own wounds
      const { rx, ry, parry, hurt, hp, max } = e; e.rx += e.bx || 0; e.ry += e.by || 0; e.solo = 1; e.hurt = e.sting; e.hp = e.own; e.max = 1; if (e.pby) e.parry = 0; this.figure(g, e, now); Object.assign(e, { rx, ry, parry, hurt, hp, max, solo: 0 }); return; }
    const s = size(e.k), b = alpha(e.k) ? 1.14 : 1; g.save(); g.translate(e.rx, e.ry); g.scale(s * b, s); g.translate(-e.rx, -e.ry); (this.crowd && e.men || e.ice > 0.03 && (e.men || e.o < 0)) && !(now - e.parry < 400) ? this.leader(g, e, now) : this.unit(g, e, now); g.restore(); }
  unit(g, e, now) {
    const f = FIG[e.k], a = e.swing ? (now - e.swing) / 1000 / f.t : 1, how = style(e.k, e.id, e.o), walk = e.moving ? Math.sin((e.gait ?? now / (f.hoof ? 75 : 95)) + e.ph) : 0, glee = f.hand && e.moving && a >= 1, breath = f.wheels ? Math.abs(Math.sin((e.roll || 0) * 8)) * 0.013 : e.moving ? Math.abs(walk) * bounce(e.k) : Math.sin(now / 600 + e.ph) * 0.012;
    const m = a < 1 ? MOVES[how](a) : REST, [turn, push, lift = 0] = m, team = e.o;
    const seen = (e.vis ?? 1) * (e.door ? Math.min(1, (now - e.door.t0) / 150) : 1); if (seen < 0.03) return; // out in the dark: only what glows is drawn, later, over the night
    g.globalAlpha = seen;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(e.rx, e.ry, UNITS[e.k].boss ? 0.65 : f.big ? 0.7 : f.hoof ? 0.55 : f.wide ? 0.45 : 0.27, f.big ? 0.2 : 0.13, 0, 0, 7); g.fill();
    if (e.fl) for (const [bit, c] of [[1, '#8fdcff'], [2, '#ff8a4a'], [4, '#c9d6e6']]) if (e.fl & bit) { g.strokeStyle = c; g.lineWidth = 0.06; g.beginPath(); g.ellipse(e.rx, e.ry, 0.3 + bit * 0.05, 0.14 + bit * 0.025, 0, 0, 7); g.stroke(); }
    g.save(); g.translate(e.rx, e.ry); g.scale(e.face, 1); g.rotate(tilt(e)); g.lineCap = g.lineJoin = 'round'; g.globalAlpha = now - e.hurt < 110 ? 0.55 * seen : seen;
    const chief = team >= 0 && SQUAD[e.k] && !e.man; if (chief) banner(g, e.k, team, e.id, now);
    legs(g, e.k, walk); g.translate(push, -breath - lift);
    const bad = e.man || e.lead ? e.bad || 0 : harm(e); if (bad > 1 && !f.big) g.rotate(0.07); // the badly hurt stoop
    if ((e.lead || this && !e.man) && SPIKES[e.k]) spines(g, e.k); const boss = team < 0 && (e.lead || this && !e.man) && sigil(e.k, 'behind'); if (boss) put(g, boss, 0, 0); // the alpha of a pack. Drawn with the body, so the spines never part from it
    const wave = glee ? handSprite(e.k, team, e.id) : null, beat = glee ? Math.cos((e.gait ?? now / 95) + e.ph) : 0, up2 = (x, y, turn2) => { g.save(); g.translate(x, y); g.rotate(turn2); put(g, wave, 0, 0); g.restore(); }; if (wave) { up2(-0.13, -0.5, -0.32 + walk * 0.32); up2(0.13, -0.48, 0.62 + beat * 0.24); } // ghouls run with both arms in the air, for the joy of it
    const torso = bodySprite(e.k, team, e.id, bad, chief && !e.plain); const pin = () => { if (chief && !e.plain) put(g, badge(e.k), ...badgeAt(e.k)); }; put(g, torso, 0, 0); if (boss) put(g, sigil(e.k, 'over'), 0, 0);
    const sh = shieldSprite(e.k, team, e.id, bad), pa = e.parry ? (now - e.parry) / 380 : 1, up = pa < 1 ? Math.sin(Math.min(1, pa * 1.6) * 3.14) : 0; if (sh && !up && !f.over) put(g, sh, 0, 0); if (!up) pin();
    const [ax, ay] = f.at; g.save(); g.translate(ax, ay); g.rotate(turn + (f.wheels ? Math.sin((e.roll || 0) * 5) * 0.012 : e.moving ? walk * 0.05 : 0)); g.translate(-ax, -ay);
    if (how === 'thrust' || how === 'lance') g.translate(m[3] || 0, 0); else if (how === 'bolt') g.translate(m[3] || 0, 0);
    if (f.bow) { // the string, and the next arrow once it is drawn
      const [x, y, r] = bowAt(e.k, team, e.id), bx = x + Math.cos(1.25) * r, by = Math.sin(1.25) * r, pull = a < 1 && a > 0.35 ? (a - 0.35) / 0.65 * 0.2 : a < 0.2 ? Math.sin(a * 60) * 0.02 : 0; g.strokeStyle = '#e6e0d0'; g.lineWidth = 0.02; g.beginPath(); g.moveTo(bx, y - by); g.lineTo(bx - pull, y); g.lineTo(bx, y + by); g.stroke();
      if (pull > 0.02) { g.strokeStyle = '#cbb58a'; g.lineWidth = 0.028; g.beginPath(); g.moveTo(bx - pull, y); g.lineTo(bx - pull + 0.42, y); g.stroke(); g.fillStyle = '#d4d8dd'; g.beginPath(); g.moveTo(bx - pull + 0.4, y - 0.04); g.lineTo(bx - pull + 0.52, y); g.lineTo(bx - pull + 0.4, y + 0.04); g.fill(); }
    }
    if (!wave) put(g, armSprite(e.k, team, e.id), 0, 0); const am = ammoSprite(e.k, team, e.id); if (am && (a > 0.75 || a < 0.12)) put(g, am, 0, 0);
    if (e.k === 'mage' || e.k === 'warlock') { const [x, y] = f.tip, R = 0.27 + Math.sin(now / 300 + e.ph) * 0.025; g.globalAlpha = 0.5 * seen; g.drawImage(blob(glow(e.k, team, e.id)), x - R, y - R, R * 2, R * 2); g.globalAlpha = seen; } // the crystal always glows a little
    if (f.tip && a < 0.7) { const [x, y] = f.tip, q = Math.sin(a / 0.7 * 3.14); g.globalAlpha = q; const R = 0.24 + q * 0.3; g.drawImage(blob(glow(e.k, team, e.id)), x - R, y - R, R * 2, R * 2); g.globalAlpha = seen; }
    g.restore();
    if (sh && !up && f.over) put(g, sh, 0, 0);
    const near = f.front && frontSprite(e.k, team, e.id, bad); if (near) put(g, near, 0, 0);
    if (e.roll) for (const [x, y, r] of f.wheels) { g.save(); g.translate(x, y); g.rotate(e.roll / r); put(g, wheelSprite(r), 0, 0); g.restore(); }
    if (a < 0.5 && (how === 'swing' || how === 'claw' || how === 'bite')) { // the sweep of the blow
      const q = Math.max(0, (a - 0.2) / 0.3), r = how === 'swing' ? f.wide ? 1.05 : f.hoof ? 0.85 : 0.62 : 0.42; if (q > 0) { g.strokeStyle = `rgba(255,246,222,${0.7 * (1 - q)})`; g.lineWidth = r * 0.16; g.beginPath(); g.arc(ax, ay, r, -1.3, -1.3 + Math.min(1, q * 1.7) * 2); g.stroke(); }
    }
    if (up) { g.save(); g.translate(up * 0.46, -up * 0.12); put(g, sh, 0, 0); pin(); g.restore(); }
    if (e.load) { g.globalAlpha = 1; g.fillStyle = '#120c10'; g.beginPath(); g.arc(-0.2, -0.4, 0.135, 0, 7); g.fill(); g.fillStyle = e.load === GOLD ? '#f0bb45' : e.load === ELIXIR ? '#f08be0' : '#8a6743'; g.beginPath(); g.arc(-0.2, -0.4, 0.115, 0, 7); g.fill(); }
    if (e.torch > 0.45 && this?.dark > 0.45) { // hands are full of swords and shields, so nobody is seen holding a torch
      g.globalAlpha = seen * Math.min(1, (this.dark - 0.45) * 5) * Math.min(1, (e.torch - 0.45) * 4);
      const orb = spellLight(e); if (orb) { // mages and warlocks hold out a hand, with a small light floating over it
        const robe = worn(e.k, 'robe', team, e.id), oy = -0.66 + Math.sin(now / 420 + e.ph) * 0.03, r = 0.085 * e.torch * (1 + Math.sin(now / 170 + e.ph) * 0.06);
        for (const [c, w] of [['#17111c', 0.13], [robe, 0.09]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-0.1, -0.49); g.lineTo(-0.22, -0.4); g.lineTo(-0.34, -0.45); g.stroke(); }
        g.fillStyle = '#17111c'; g.beginPath(); g.ellipse(-0.39, -0.475, 0.07, 0.05, -0.2, 0, 7); g.fill(); g.fillStyle = e.k === 'mage' ? worn('mage', 'skin', team, e.id) : '#8d7a96'; g.beginPath(); g.ellipse(-0.39, -0.475, 0.05, 0.032, -0.2, 0, 7); g.fill();
        g.globalCompositeOperation = 'lighter'; g.drawImage(blob(orb), -0.4 - r * 4, oy - r * 4, r * 8, r * 8); g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgb(${orb})`; g.beginPath(); g.arc(-0.4, oy, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(-0.4 - r * 0.25, oy - r * 0.25, r * 0.45, 0, 7); g.fill();
      }
    }
    g.restore(); g.globalAlpha = 1;
    if (e.fl & 8) { const t = (now / 800 + e.ph) % 1, y = e.ry - 1 - t * 0.4; g.globalAlpha = 1 - t; g.fillStyle = '#9df08c'; g.fillRect(e.rx - 0.11, y - 0.035, 0.22, 0.07); g.fillRect(e.rx - 0.035, y - 0.11, 0.07, 0.22); g.globalAlpha = 1; }
  }
  // While an upgrade is on its way, paint its new look, so nothing stutters when it is done.
  rise(ids, wait = 0) { this.going ||= new Map(); for (const id of ids) this.going.set(id, performance.now() + wait * 1000); }
  ahead(s) { if (!s.wk) return; this.soon ||= {}; for (const k in SHOWN) { const [lv, busy] = s.wk[SHOWN[k]]; if (!busy || k === 'auto' || this.soon[k] > lv) continue; this.soon[k] = lv + 1; warm(this.my, Array.from({ length: k === 'wall' ? 4 : 1 }, (_, v) => () => livePicture(k, this.my, lv + 1, v))); } }
  look(e) { return BUILDINGS[e.k].auto ? rigSprite(this.t[e.y * N + e.x], e.o, this.fort('auto')) : buildingSprite(e.k, e.o, this.fort(e.k), kindOfWall(e)); }
  // How far the base-wide upgrade that shows on this building has come.
  fort(k) { const i = SHOWN[k]; return i == null ? 0 : this.s?.wk?.[i][0] || 0; }
  building(g, e) {
    // A free building set down in the preparation stage builds itself in a moment. It is only a show: the building is done already.
    const show = this.going?.get(e.id); if (show != null) { const p = (performance.now() - show) / 1000 / RISE * 100; if (e.showing !== show) { e.showing = show; e.site = null; } if (p >= 100 || e.prog < 100) { this.going.delete(e.id); e.site = null; } else { const kind = this.t[e.y * N + e.x], real = e.prog; e.prog = Math.max(0, p); e.quick = RISE; raising(g, e, this.look(e), performance.now(), () => BUILDINGS[e.k].auto ? rigKit(kind, e.o, this.fort('auto')) : kitOf(e.k, e.o, this.fort(e.k), kindOfWall(e))); e.prog = real; e.quick = 0; return; } }
    if (e.prog < 100) { const kind = this.t[e.y * N + e.x]; raising(g, e, this.look(e), performance.now(), () => BUILDINGS[e.k].auto ? rigKit(kind, e.o, this.fort('auto')) : kitOf(e.k, e.o, this.fort(e.k), kindOfWall(e))); return; }
    if (e.site) { e.site.c.width = e.site.c.height = 1; e.site = null; } // built: phones are short of canvas memory
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(e.x + e.s / 2 + 0.12, e.y + e.s - 0.1, e.s * 0.56, 0.24, 0, 0, 7); g.fill();
    if (BUILDINGS[e.k].auto) put(g, this.look(e), e.x, e.y); else { const [p, life, jut] = view.life ? livePicture(e.k, e.o, this.fort(e.k), kindOfWall(e)) : [buildingSprite(e.k, e.o, this.fort(e.k), kindOfWall(e)), []]; put(g, p, e.x, e.y); if (jut && this.daylight > 0.05 && view.light > 0.5) { g.globalAlpha = this.daylight; put(g, facade(jut, p, S, this.hour), e.x, e.y); g.globalAlpha = 1; } if (life.length && view.life) { g.save(); g.translate(e.x, e.y); enliven(g, life, performance.now(), e.ph); g.restore(); } }
    if (BUILDINGS[e.k].auto) { // the material it gathers rises from it
      const kind = this.t[e.y * N + e.x]; g.save(); g.translate(e.x, e.y); rig(kind).live(g, performance.now() / 1000 + e.ph); g.restore(); const t = (performance.now() / 1300 + e.ph) % 1; g.globalAlpha = 1 - t; g.fillStyle = kind === GOLD ? '#ffc83c' : kind === ELIXIR ? '#ff7ae6' : '#d0a478'; g.beginPath(); g.arc(e.x + 0.5, e.y - 1.1 - t * 0.6, 0.12, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    if (view.life) flair(g, skinOf(e.k, e.o), e.x, e.y, e.s, performance.now(), e.ph);
    if (e.open) drawDoor(g, e, performance.now(), this.fort(e.k));
    if (torch(e)) { const x = e.x + 0.3, y = e.y - 0.38 - taller('wall', this.fort('wall')), p = holder(0.34); g.drawImage(p.c, x - p.ax, y + 0.08 - p.ay, p.w, p.h); burn(g, x, y, 1.05, performance.now() / 1000 + e.ph); }
    const [hx, hy] = HEARTH[e.k]?.[this.fort(e.k)] || []; if (hx && view.life) { const t = performance.now() / 1000 + e.ph; for (let i = 0; i < 3; i++) { const q = (t * 0.16 + i / 3) % 1; g.globalAlpha = Math.min(1, q * 5) * (1 - q) * 0.38; g.fillStyle = '#8b8582'; g.beginPath(); g.arc(e.x + hx + Math.sin(t * 0.7 + i * 2) * 0.05 + q * q * 0.35, e.y + hy - q * 0.95, 0.07 + q * 0.17, 0, 7); g.fill(); } g.globalAlpha = 1; } // supper on the fire
    if (e.k === 'keep') rooftop(g, e, e.o < 0 ? this.my : e.o, (g, m, now) => this.unit(g, m, now), performance.now(), this.fort('keep') > 2);
    if (CREWS[e.k]) lookout(g, e, e.o, (g, m, now) => this.unit(g, m, now), performance.now(), taller(e.k, this.fort(e.k)), this.fort(e.k));
    if (e.k === 'workshop') { g.save(); g.translate(e.x, e.y); FORGE(g); forge(g, 0, 0, performance.now(), e.ph, e.q?.length > 0); g.restore(); }
    if (BUILDINGS[e.k].lure) spirit(g, e.x + 0.64, e.y - 0.44, performance.now(), e.ph);
    if (e.mend) { const t = (performance.now() / 1100 + e.ph) % 1, x = e.x + e.s * 0.72, y = e.y - t * 0.5; g.globalAlpha = 1 - t; g.fillStyle = '#9df08c'; g.fillRect(x - 0.13, y - 0.04, 0.26, 0.08); g.fillRect(x - 0.04, y - 0.13, 0.08, 0.26); g.globalAlpha = 1; } // being repaired
  }
  bars(g, e, now) {
    if (e.u && !UNITS[e.k].boss) return; // units show their wounds instead
    const sel = this.sel.has(e.id), hurt = e.hp < e.max && (sel || now - e.hurt < 2500 || !e.u);
    const w = e.u ? (e.max > 200 ? 1 : 0.6) : e.s * 0.8, x = e.u ? e.rx - w / 2 : e.x + e.s * 0.1, y = e.u ? e.ry - size(e.k) * (e.k === 'lich' ? 2.62 : ['brute', 'golem', 'knight', 'rider', 'catapult', 'ballista'].includes(e.k) ? 1.6 : e.k === 'behemoth' ? 1.95 : 1.2) : e.y - (e.k === 'keep' ? 1.45 : e.s > 1 ? 0.55 : BUILDINGS[e.k].lure ? 1.6 : BUILDINGS[e.k].auto ? 1.5 : CREWS[e.k] ? 1.55 : 1.15) - (e.u || e.prog < 100 ? 0 : taller(e.k, this.fort(e.k)));
    if (!e.u && e.prog < 100) { g.fillStyle = '#120e0d'; g.fillRect(x, y, w, 0.13); g.fillStyle = '#e8c06a'; g.fillRect(x, y, w * e.prog / 100, 0.13); return; }
    if (hurt || (sel && e.u)) { const f = e.hp / e.max; g.fillStyle = '#120e0d'; g.fillRect(x - 0.03, y - 0.03, w + 0.06, 0.15); g.fillStyle = e.o === -1 ? '#d8483a' : e.k === 'auto' ? '#e8c06a' : f > 0.5 ? '#8fcf6a' : f > 0.25 ? '#e8b84a' : '#e0563f'; g.fillRect(x, y, w * f, 0.09); }
  }
  dropping(x, y) { return this.fx.find(f => (f.t === 'drop' || f.t === 'bomb') && f.x === x && f.y === y); }
  effects(g, now) {
    this.fx = this.fx.filter(f => now < f.t0 + f.d * 1000);
    for (const f of this.fx) {
      if (f.t === 'cold') { const p = (now - f.t0) / 1000 / f.d; if (p > 0 && p < 1) { const R = f.r * (1 - (1 - p) ** 2); g.globalAlpha = (1 - p) * (f.c ? 0.4 : 0.55); g.drawImage(soft(f.c || '120,220,210'), f.x - R * 1.25, f.y - R * 0.95, R * 2.5, R * 1.9); g.globalAlpha = 1; } continue; } // the wave that puts torches out

      const p = (now - f.t0) / 1000 / f.d; if (p < 0) continue;
      if (f.t === 'shot') {
        const [, x0, y0, x1, y1, k] = f.a, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - Math.sin(p * 3.14) * (k === 4 ? 1 + Math.hypot(x1 - x0, y1 - y0) * 0.36 : f.rain ? 1.3 : k ? 0.2 : 0.4), a = f.rain ? Math.atan2(y1 - y0 - Math.cos(p * 3.14) * 4.1, x1 - x0) : Math.atan2(y1 - y0, x1 - x0);
        if (f.fire) for (let i = 0; i < 7; i++) { g.fillStyle = ['#ffe08a', '#ff9430', '#e2461a'][i >> 1] || 'rgba(90,60,50,.6)'; g.beginPath(); g.arc(x - Math.cos(a) * i * 0.13 + Math.sin(now / 40 + i) * 0.04, y - Math.sin(a) * i * 0.13 - i * 0.02, 0.17 - i * 0.018, 0, 7); g.fill(); }
        if (f.small) continue; // a fire arrow is drawn later, over the night
        if (k === 4) { // its shadow runs along the ground below it
          const up = Math.sin(p * 3.14); g.fillStyle = `rgba(0,0,0,${0.4 - up * 0.2})`; g.beginPath(); g.ellipse(x0 + (x1 - x0) * p, y0 + 0.5 + (y1 - y0 - 0.5) * p, 0.24 + up * 0.08, 0.1 + up * 0.03, 0, 0, 7); g.fill();
          g.save(); g.translate(x, y); g.scale(1 + up * 0.25, 1 + up * 0.25); g.rotate((x1 > x0 ? 1 : -1) * (now - f.t0) / 170); g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 9; i++) { const R = 0.25 + (i * 7 % 4) * 0.015, t = i / 9 * 6.2832; g.lineTo(Math.cos(t) * R, Math.sin(t) * R); } g.closePath(); g.fillStyle = '#77716a'; g.fill(); g.strokeStyle = '#1d1a1a'; g.lineWidth = 0.04; g.stroke(); g.fillStyle = 'rgba(30,26,26,.35)'; g.beginPath(); g.arc(0.09, 0.08, 0.07, 0, 7); g.arc(-0.1, -0.06, 0.045, 0, 7); g.fill(); g.restore();
        } else if (k === 5) { for (let i = 3; i > 0; i--) { g.strokeStyle = `rgba(255,244,214,${0.13 * (4 - i) * 0.6})`; g.lineWidth = 0.07; g.beginPath(); g.moveTo(x - Math.cos(a) * 0.5, y - Math.sin(a) * 0.5); g.lineTo(x - Math.cos(a) * (0.6 + i * 0.5), y - Math.sin(a) * (0.6 + i * 0.5)); g.stroke(); } g.save(); g.translate(x, y); g.rotate(a + Math.PI); bolt(g, 1.05); g.restore(); }
        else if (f.gem) spellShot(g, f.gem, f.tint || GLOW[k], x, y, a, now, x0, y0); else if (k && k < 4) { g.fillStyle = `rgba(${f.tint || GLOW[k]},.45)`; g.beginPath(); g.arc(x, y, 0.28, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 0.1, 0, 7); g.fill(); }
        else { const L = k === 5 ? 0.9 : 0.4; g.strokeStyle = '#efe4c6'; g.lineWidth = k === 5 ? 0.1 : 0.05; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a) * L, y - Math.sin(a) * L); g.stroke(); if (!k) { g.strokeStyle = f.dark ? '#3a383e' : '#d8574a'; g.lineWidth = 0.1; g.beginPath(); g.moveTo(x - Math.cos(a) * L * 0.72, y - Math.sin(a) * L * 0.72); g.lineTo(x - Math.cos(a) * L, y - Math.sin(a) * L); g.stroke(); } }
      } else if (f.t === 'call') { for (let i = 0; i < 9; i++) { const q = p * 1.5 - i * 0.055; if (q < 0 || q > 1) continue; const X = f.x + (f.x1 - f.x) * q + Math.sin(q * 9 + i) * 0.12, Y = f.y + (f.y1 - f.y) * q - Math.sin(q * 3.14) * 0.9, R = 0.34 - i * 0.026; g.globalAlpha = 0.85; g.drawImage(blob(TEAL), X - R, Y - R, R * 2, R * 2); g.globalAlpha = 1; } // his call reaches the body
      } else if (f.t === 'dirt') { g.fillStyle = `rgba(92,72,50,${1 - p})`; for (let i = 0; i < 14; i++) { const w = i * 2.4, q = (0.4 + i % 5 * 0.16) * p; g.beginPath(); g.arc(f.x + Math.cos(w) * q * 1.5, f.y + Math.sin(w) * q * 0.7 - Math.sin(p * 3.14) * (0.3 + i % 4 * 0.2), 0.05 + i % 3 * 0.02, 0, 7); g.fill(); } g.fillStyle = `rgba(150,132,108,${0.35 * (1 - p)})`; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(f.x + Math.cos(i * 1.26) * p * 0.8, f.y - p * 0.25 + Math.sin(i * 1.26) * p * 0.35, 0.18 + p * 0.25, 0, 7); g.fill(); }
      } else if (f.t === 'puff') puff(g, f, p);
      else if (f.t === 'bomb') { const s = (now - f.t0) / 1000; if (s < FALL) falling(g, f.x, f.y, s / FALL, now); else { if (!f.hit) { f.hit = 1; this.shake = Math.max(this.shake, 0.35); } burst(g, f.x, f.y, 2.8, (s - FALL) / (f.d - FALL)); }
      } else if (f.t === 'drop') { // a potion bottle tumbles out of the sky and bursts
        const q = Math.min(1, p * 1.15 / 0.8), b = Math.max(0, (p * 1.15 - 0.8) / 0.35), up = (1 - q * q) * 5; if (!b) {
          g.fillStyle = `rgba(0,0,0,${0.35 * q})`; g.beginPath(); g.ellipse(f.x, f.y + 0.05, 0.26 * q, 0.1 * q, 0, 0, 7); g.fill();
          const v = g.createLinearGradient(0, f.y - up - 2.4, 0, f.y - up); v.addColorStop(0, 'rgba(110,255,140,0)'); v.addColorStop(1, 'rgba(110,255,140,.5)'); g.fillStyle = v; g.beginPath(); g.moveTo(f.x, f.y - up - 2.4); g.lineTo(f.x + 0.13, f.y - up); g.lineTo(f.x - 0.13, f.y - up); g.fill();
          g.save(); g.translate(f.x, f.y - up - 0.2); g.rotate((1 - q) * -7 + 0.4); g.scale(1.55, 1.55); potion(g, now); g.restore();
        } else for (let i = 0; i < 20; i++) { const a = i * 2.4, d = b * (0.35 + i % 5 * 0.17), X = f.x + Math.cos(a) * d, Y = f.y + Math.sin(a) * d * 0.55 - Math.sin(b * 3.14) * (0.25 + i % 4 * 0.17); g.globalAlpha = 1 - b * b;
          if (i % 3) { g.fillStyle = i % 2 ? '#5cf07c' : '#c9ffd2'; g.beginPath(); g.arc(X, Y, 0.035 + i % 3 * 0.018, 0, 7); g.fill(); } else { g.save(); g.translate(X, Y); g.rotate(a + b * 7); g.fillStyle = '#d6f4ee'; g.beginPath(); g.moveTo(-0.06, 0.03); g.lineTo(0.01, -0.07); g.lineTo(0.06, 0.04); g.fill(); g.restore(); } g.globalAlpha = 1; }
      } else if (f.t === 'hit') { g.strokeStyle = `rgba(255,240,200,${1 - p})`; g.lineWidth = 0.05; for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; g.beginPath(); g.moveTo(f.x + Math.cos(a) * 0.1, f.y - 0.4 + Math.sin(a) * 0.1); g.lineTo(f.x + Math.cos(a) * (0.2 + p * 0.25), f.y - 0.4 + Math.sin(a) * (0.2 + p * 0.25)); g.stroke(); } }
      else if (f.t === 'parry') { g.globalAlpha = 1 - p; const x = f.x, y = f.y - 0.5, R = 0.25 + p * 0.45; g.drawImage(blob('170,215,255'), x - R, y - R, R * 2, R * 2); g.strokeStyle = '#ffffff'; g.lineWidth = 0.045; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, q = 0.12 + p * (0.3 + i % 3 * 0.12); g.beginPath(); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a) * (q + 0.13), y + Math.sin(a) * (q + 0.13)); g.stroke(); } g.globalAlpha = 1; }
      else if (f.t === 'die') { const n = f.big ? 14 : 6, R = f.big ? 1.6 : 0.5; g.fillStyle = `rgba(${f.big ? '120,110,104' : '190,200,180'},${0.55 * (1 - p)})`; for (let i = 0; i < n; i++) { const a = i * 2.4; g.beginPath(); g.arc(f.x + Math.cos(a) * R * p, f.y - 0.2 + Math.sin(a) * R * 0.6 * p - p * 0.6, (f.big ? 0.42 : 0.17) * (1 + p), 0, 7); g.fill(); } }
      else if (f.t === 'boom') { const R = (f.big ? 3.4 : f.sm ? 0.5 : 1.5) * Math.sqrt(p); g.fillStyle = `rgba(${f.tint || GLOW[f.c]},${0.5 * (1 - p)})`; g.beginPath(); g.ellipse(f.x, f.y, R, R * (f.big ? 1 : 0.75), 0, 0, 7); g.fill(); if (f.gem) spellBurst(g, f.gem, f.tint || GLOW[f.c], f.x, f.y, p); }
      else { g.globalAlpha = 1 - p; g.strokeStyle = f.c; g.lineWidth = 0.08; g.beginPath(); g.ellipse(f.x, f.y, 0.2 + p * 0.5, 0.1 + p * 0.25, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    }
  }
  thump(at) { if (at) this.fx.push({ t: 'puff', ...at, d: 1.1 }); } // the drawbridge lands
  // Everything that gives light this frame: [x, y, radius, strength, colour, glow]. Then how well lit each figure is.
  findLights(now, dt) {
    // The more of them stand together, the further their light reaches, just as bright: one collector 1.3, a squad 1.5, a small army 2 and more.
    const own = []; for (const e of this.ents.values()) if (e.u && e.o >= 0) { e.heads = 1; for (const m of e.men || []) if (m.on) e.heads++; own.push(e); }
    for (const e of own) { let n = 0; for (const o of own) { const d = Math.hypot(e.rx - o.rx, e.ry - o.ry); if (d < 6) n += o.heads * Math.min(1, (6 - d) / 3); } const to = Math.min(2.8, 1.1 + 0.2 * Math.sqrt(n)); e.reach = e.reach ? e.reach + (to - e.reach) * Math.min(1, dt * 2.5) : to; }
    const reach = e => e.reach || 1.3;
    const L = this.lamps = [], fl = (e, k = 1) => 1 + (Math.sin(now / 90 + e.ph) * 0.5 + Math.sin(now / 37 + e.ph * 2.3) * 0.3 + Math.sin(now / 410 + e.ph) * 0.7) * 0.035 * k;
    for (const e of this.ents.values()) {
      if (e.u) { // on fire: it takes hold when the arrow lands, lights up the ground around, then dies down
        if (e.fl & 32) { e.lit0 ||= now; if (now - e.lit0 > FLIGHT * 1000 - 60) { if (!e.fire) { e.fire = 0.04; this.lit.push(e); } e.fire = Math.min(1, e.fire + dt * 4); } } else { e.lit0 = 0; e.fire = Math.max(0, (e.fire || 0) - dt * 1.6); }
        if (e.fire > 0) L.push([e.rx, e.ry - 0.4, (FIG[e.k].big ? 3 : 2.3) * fl(e, 2.5), 0.8 * e.fire, '255,120,40', 0.16 * e.fire]);
      }
      if (e.u) { if (e.o >= 0) { // a torch each: dropped low in a fight, lit again a moment after it ends
          if ((e.swing && now - e.swing < 400 && e.k !== 'worker' && e.k !== 'nurse' && e.k !== 'engineer') || now - e.hurt < 400) e.fought = now;
          const busy = e.fought && now - e.fought < 2200, was = e.busy; e.busy = busy || e.snuffed > now; if (was && !e.busy) { e.relit = now; if (this.dark > 0.5) this.lit.push(e); }
          const flare = e.relit && now - e.relit < 700 ? Math.sin((now - e.relit) / 700 * Math.PI) * 0.45 : 0; e.torch = (e.torch ?? 1) + ((e.snuffed > now ? 0 : busy ? (e.k === 'mage' || e.k === 'warlock' ? 0.78 : 0.38) : 1) - (e.torch ?? 1)) * Math.min(1, dt * (e.busy ? 9 : 5)); const q = e.torch + flare;
          L.push([e.rx, e.ry - 0.3, 1.75 * reach(e) * (0.3 + 0.7 * q) * fl(TOGETHER, 1), 0.35 + 0.4 * Math.min(1, q), e.k === 'golem' ? '236,130,226' : spellLight(e) || '255,165,80', (spellLight(e) ? 0.4 : 0.24) * q, 1.9 * reach(e), e.ph]); } else if (e.k === 'lich') { const m = mood(e); L.push([e.rx + e.face * 0.7, e.ry - 1.4, (4 + m * 0.8) * fl(e), 0.85, m > 1 ? '150,255,120' : '60,230,190', 0.14 + m * 0.03]); } if (e.rising && now - e.rising < 1400) L.push([e.rx, e.ry, 1.8, 0.9 * (1 - (now - e.rising) / 1400), '60,230,190', 0.4]); continue; }
      if (e.k === 'workshop' && e.prog === 100) { L.push([e.x + 2.52, e.y + 2.7, 2.4 * fl(e, 2.4), 0.9, '255,110,35', 0.17]); }
      if (e.open) { const l = doorLight(e, now); if (l) L.push(l); }
      const r = e.prog < 100 ? 2 : torch(e) ? 1.9 : BUILDINGS[e.k].light * (e.k === 'keep' ? 0.72 : e.s > 1 ? 0.78 : 0.52), mid = e.s / 2; if (r && !(e.snuffed > now)) L.push([e.x + mid, e.y + mid + (e.s > 1 ? 0.35 : -0.2), r * fl(e, e.s === 1 ? 1.8 : 1), 1, (e.k === 'auto' ? rig(this.t[e.y * N + e.x]).lamp : LAMP[e.k]) || '255,150,70', e.prog < 100 ? 0.12 : e.s > 1 ? 0.27 : 0.17]);
    }
    for (const v of this.folk.values()) if (!v.gone) L.push([v.rx, v.ry - 0.2, 1.15, 0.4, '255,170,95', 0, 0, v.id]); // a candle, no more
    for (let i = 0; i < N * N; i++) if (this.t[i] === ELIXIR) L.push([i % N + 0.5, Math.floor(i / N) + 0.4, 1.7, 0.55, '240,90,215', 0.3 + Math.sin(now / 500 + i) * 0.05]);
    for (const [k, x, y, rad, left] of this.s?.z || []) if (k === 5) { const f = this.dropping(x, y), q = f ? Math.min(1, (now - f.t0) / 800) ** 3 : 1; L.push([x, y, rad * 1.35 * (0.3 + 0.7 * q), 0.95 * q, '90,255,120', 0.3 * q]); } else if (k === 1) { const f = this.dropping(x, y); if (!f || now - f.t0 > FALL * 1000) L.push([x, y, rad * 2.2 * (0.5 + 0.5 * Math.min(1, left / 1.6)) * fl({ ph: x }, 2.5), 1, '255,120,45', 0.34 * Math.min(1, left / 1.6)]); } else L.push([x, y, rad * 1.9 * fl({ ph: x }, k === 1 ? 2.5 : 1), 1, ['120,230,130', '255,110,40', '130,190,235'][k], k === 2 ? 0.07 : 0.55]);
    for (const f of this.fx) { const p = (now - f.t0) / 1000 / f.d; if (p < 0 || p > 1) continue; // bolts light the ground they cross
      if (f.small) { const [x, y] = along(f.a, p); L.push([x, y, 2, 0.85, '255,130,50', 0.22]); } else if (f.t === 'shot' && f.a[5] && f.a[5] < 4) L.push([f.a[1] + (f.a[3] - f.a[1]) * p, f.a[2] + (f.a[4] - f.a[2]) * p, 1.9, 0.8, f.tint || GLOW[f.a[5]], 0.5]); else if (f.t === 'boom') L.push([f.x, f.y, f.big ? 6 : f.sm ? 1.6 : 3.4, 1 - p, f.tint || GLOW[f.c], 0.7 * (1 - p)]); else if (f.t === 'parry') L.push([f.x, f.y - 0.4, 1.7, 1 - p, '200,225,255', 0.5 * (1 - p)]); else if (f.t === 'bomb') { const s = (now - f.t0) / 1000, q = Math.min(1, s / FALL), b = (s - FALL) / (f.d - FALL); if (b < 0) L.push([f.x, f.y - (1 - q * q) * 6 - 0.2, 3, 1, '255,150,60', 0.3]); else { L.push([f.x, f.y, 19, (1 - b) ** 1.3, '255,170,90', 0.3 * (1 - b) ** 2]); L.push([f.x, f.y, 6, 1 - b, '255,225,170', 0.75 * Math.max(0, 1 - b * 3)]); } } // the flash reaches right across the field
      else if (f.t === 'drop') { const q = Math.min(1, p * 1.15 / 0.8); if (q < 1) L.push([f.x, f.y - (1 - q * q) * 5 - 0.2, 2.1, 0.95, '90,255,120', 0.12]); } }
    for (const e of this.ents.values()) if (e.u) e.ice = Math.max(0, (e.ice || 0) + Math.max(e.o < 0 ? -dt / THAW : -dt * 1.5, Math.min(dt * 3, (e.fl & 16 ? e.o < 0 ? 1 : 0.35 : 0) - (e.ice || 0)))); // caked in ice, or just dusted
    const fog = this.s?.om === 1 ? 1 : 0; this.mist = (this.mist || 0) + (fog - (this.mist || 0)) * Math.min(1, dt * 0.8); this.gore2 = (this.gore2 || 0) + ((this.s?.om === 2 ? 1 : 0) - (this.gore2 || 0)) * Math.min(1, dt * 0.8);
    if (this.mist > 0.01) for (const l of L) { l[2] *= 1 - 0.4 * this.mist; if (l[6]) l[6] *= 1 - 0.4 * this.mist; } // fog swallows the light
    const night = Math.max(0, Math.min(1, (this.dark - 0.45) / 0.4)), ease = Math.min(1, dt * 7);
    for (const e of this.ents.values()) if (e.u) {
      let sum = 0;
      for (const l of L) { const dx = e.rx - l[0], dy = e.ry - l[1], d = Math.hypot(dx, dy); if (d >= Math.max(l[2], l[6] || 0)) continue; const v = l[6] ? 0.7 * (1 - d / Math.max(l[2], l[6])) : l[3] * (1 - d / l[2]); sum += v; }
      if (e.o === -1) { const v = 1 - night * (1 - Math.min(1, sum * 2.6)), to = now - e.hurt < 160 ? Math.max(v, 0.6) : v; e.vis = e.vis == null ? to : e.vis + (to - e.vis) * ease; }
    }
  }
  // Night is a dark sheet with holes burned in it by every light, plus a coloured glow on top.
  lights(g, w, h, Z, ox, oy, dpr) {
    const q = 5, lc = this.lc ||= document.createElement('canvas'), W = Math.ceil(w / q), H = Math.ceil(h / q);
    if (lc.width !== W || lc.height !== H) { lc.width = W; lc.height = H; }
    const l = lc.getContext('2d'); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.clearRect(0, 0, W, H); const b = this.gore2 || 0, m = this.mist || 0; l.fillStyle = `rgba(${Math.round(9 + 46 * b + 34 * m)},${Math.round(9 - 3 * b + 38 * m)},${Math.round(22 - 6 * b + 30 * m)},${this.dark})`; l.fillRect(0, 0, W, H);
    l.globalCompositeOperation = 'destination-out'; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'lighter';
    // The troops' torches run together into one soft pool, however many stand there.
    const u = 10, tc = this.tc ||= document.createElement('canvas'), tw = Math.ceil(w / u), th = Math.ceil(h / u); if (tc.width !== tw || tc.height !== th) { tc.width = tw; tc.height = th; }
    const t = tc.getContext('2d'); t.clearRect(0, 0, tw, th); let any = false;
    for (const [x, y, rad, a, c, , own] of this.lamps) if (own) {
      const cx = x * Z + ox, cy = y * Z + oy, R = rad * Z * 1.45; if (cx < -R || cy < -R || cx > w + R || cy > h + R) continue; any = true;
      t.globalAlpha = Math.min(1, a * 1.15); t.drawImage(soft(c), (cx - R) / u, (cy - R) / u, 2 * R / u, 2 * R / u);
    }
    if (any) { l.imageSmoothingEnabled = g.imageSmoothingEnabled = true; l.globalAlpha = 0.86; l.drawImage(tc, 0, 0, tw * u / q, th * u / q); g.globalAlpha = 0.05 + this.dark * 0.17; g.drawImage(tc, 0, 0, tw * u, th * u); }
    for (const [x, y, rad, a, c, gl, own] of this.lamps) { if (own) continue;
      const cx = x * Z + ox, cy = y * Z + oy, r = rad * Z; if (cx < -r || cy < -r || cx > w + r || cy > h + r) continue;
      l.globalAlpha = a; l.drawImage(blob('255,255,255'), (cx - r) / q, (cy - r) / q, 2 * r / q, 2 * r / q);
      if (gl && view.light > 0.15) { g.globalAlpha = Math.min(1, gl * (0.12 + this.dark * 0.85)); const R = r * 0.72; g.drawImage(blob(c), cx - R, cy - R, R * 2, R * 2); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true; g.drawImage(lc, 0, 0, W * q, H * q);
    if (b > 0.01) { g.globalAlpha = 0.16 * b; g.fillStyle = '#c01818'; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
    if (m > 0.01) { const t = performance.now() / 1000; g.globalAlpha = 0.2 * m; for (let i = 0; i < 9; i++) { const R = h * (0.5 + i % 3 * 0.16), span = w + R * 2, x = ((i * 0.37 * span + t * (9 + i % 4 * 5) + ox * 0.9) % span + span) % span - R, y = ((i * 0.23 * h * 1.6 + oy * 0.9) % (h * 1.6) + h * 1.6) % (h * 1.6) - h * 0.3; g.drawImage(blob('176,188,204'), x - R, y - R * 0.45, R * 2, R * 0.9); } g.globalAlpha = 1; }
    const low = this.daylight * Math.abs(sun(this.hour).side) ** 2; if (low > 0.02 && !this.still) { const east = this.hour < 0.5, v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(east ? 1 : 0, `rgba(255,150,70,${0.17 * low})`); v.addColorStop(east ? 0 : 1, `rgba(${east ? '120,110,190' : '110,70,150'},${0.1 * low})`); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = v; g.fillRect(0, 0, w, h); } // the colour of the morning and the evening, from the side the sun is on
  }
  // What shines in the dark: eyes, grave fire, embers between the ribs.
  glints(g, list, Z, ox, oy, now) {
    const k = Math.max(0, Math.min(1, (this.dark - 0.35) / 0.35)); if (!k) return; g.globalCompositeOperation = 'lighter';
    for (const o of list) { const lead = o.e || o.of; if (!lead?.u || lead.o !== -1 || (o.e && lead.cap) || lead.ice > 0.5) continue; const e = o.m || lead, z = o.m ? small(e.k) : size(e.k);
      const shut = (now / 1000 + e.ph * 3.7) % 5 < 0.13, hop = e.moving ? Math.abs(Math.sin((e.gait ?? now / 95) + e.ph)) * bounce(e.k) : 0;
      for (const [x, y, r, c, eye] of GLINT[e.k] || []) {
        if (eye && shut) continue; const X = (e.rx + e.face * x * z) * Z + ox, Y = (e.ry + (y - hop) * z) * Z + oy, beat = eye ? 1 : 0.7 + Math.sin(now / 260 + e.ph + x * 9) * 0.3, R = r * z * Z * 6;
        g.globalAlpha = 0.65 * k * beat; g.drawImage(blob(c), X - R, Y - R, R * 2, R * 2); g.globalAlpha = k * beat; g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(X, Y, Math.max(1, r * z * Z * 1.25), 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // Fire arrows on their way, and everyone they have set alight.
  blaze(g, list, now) {
    g.lineCap = g.lineJoin = 'round';
    for (const o of list) { const lead = o.e || o.of; if (!lead?.u || !(lead.fire > 0.03) || (o.e && lead.cap)) continue; const e = o.m || lead, f = FIG[e.k], z = o.m ? small(e.k) : size(e.k);
      const x = o.m ? e.rx : e.rx + (e.men ? e.bx || 0 : 0), y = o.m ? e.ry : e.ry + (e.men ? e.by || 0 : 0); burning(g, x, y, (f.big ? 1.5 : f.hoof ? 1 : f.wide ? 0.85 : 0.5) * z, (f.big ? 1.6 : f.hoof ? 1.2 : f.wide ? 1.2 : 0.95) * z, lead.fire, now, e.ph * 3, e.face || 1, !o.m, blob); }
    for (const f of this.fx) if (f.small) { const p = (now - f.t0) / 1000 / f.d; if (p >= 0 && p <= 1) arrow(g, f.a, p, now, blob); }
  }
  mini(g, S, now) {
    if (!this.miniBase) {
      const b = this.miniBase = document.createElement('canvas'); b.width = b.height = N; const x = b.getContext('2d'), im = x.createImageData(N, N);
      for (let i = 0; i < N * N; i++) { const c = { 1: [38, 56, 45], 2: [226, 172, 62], 3: [92, 88, 86], 4: [104, 90, 74], 5: [255, 120, 230] }[this.t[i]] || [66, 70, 56]; im.data.set([...c, 255], i * 4); } x.putImageData(im, 0, 0);
    }
    g.imageSmoothingEnabled = false; g.drawImage(this.miniBase, 0, 0, S, S); const k = S / N;
    g.fillStyle = 'rgba(12,12,16,.35)'; g.fillRect(0, 0, S, S); // quiet the ground so the blips stand out
    // blips: squares are buildings, dots are units; blue is you, green is allies, red is the enemy
    const blip = (x, y, r, c) => { g.fillStyle = '#0b0a0d'; g.beginPath(); g.arc(x * k, y * k, r + 1.5, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x * k, y * k, r, 0, 7); g.fill(); };
    const all = [...this.ents.values()], col = e => e.o === -1 ? '#ff3b2e' : e.o === -2 ? '#ffffff' : e.o === this.my ? '#5ab4ff' : '#58e08a';
    for (const e of all) if (!e.u) { g.fillStyle = '#0b0a0d'; g.fillRect(e.x * k - 1, e.y * k - 1, e.s * k + 2, e.s * k + 2); g.fillStyle = col(e); g.fillRect(e.x * k, e.y * k, e.s * k, e.s * k); }
    for (const foe of [false, true]) for (const e of all) if (e.u && (e.o === -1) === foe && !(foe && this.s?.om === 1 && (e.vis ?? 1) < 0.3)) blip(e.x, e.y, e.k === 'lich' ? 8 : e.max > 200 ? 5 : foe ? 3.8 : 3.2, col(e));
    for (const f of this.pings) { const p = (now - f.t0) / 1600; if (p < 1) { g.strokeStyle = `rgba(255,90,70,${1 - p})`; g.lineWidth = 3; g.beginPath(); g.arc(f.x * k, f.y * k, 6 + p * 26, 0, 7); g.stroke(); } }
    this.pings = this.pings.filter(f => now - f.t0 < 1600);
    if (this.s && now % 1000 < 650) for (const d of this.s.sides) { // a red band along the threatened edge, and an arrow pointing in
      const a = sideAngle(d), [x, y] = edgePoint(a, 23.5); g.strokeStyle = '#ff4636'; g.lineWidth = 2.2 * k; g.beginPath(); for (let i = -10; i <= 10; i++) g.lineTo(...edgePoint(a + i / 10 * FRONT, 26.9).map(v => v * k)); g.stroke();
      g.save(); g.translate(x * k, y * k); g.rotate(a + Math.PI / 2); g.fillStyle = '#ff4636'; g.beginPath(); g.moveTo(-5 * k, -2 * k); g.lineTo(5 * k, -2 * k); g.lineTo(0, 4 * k); g.fill(); g.restore(); }
    const fl = this.s?.pl[this.my]?.[12]; if (fl) { const x = fl[0] * k, y = fl[1] * k; g.lineWidth = 2; g.strokeStyle = '#0b0a0d'; g.fillStyle = '#ffd968'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 6 * k); g.lineTo(x + 5 * k, y - 4.2 * k); g.lineTo(x, y - 2.6 * k); g.stroke(); g.fill(); }
    g.strokeStyle = '#f3e3b0'; g.lineWidth = 1.5; const vw = this.w / this.cam.z, vh = this.h / this.cam.z; g.strokeRect((this.cam.x - vw / 2) * k, (this.cam.y - vh / 2) * k, vw * k, vh * k);
  }
}
const put = (g, s, x, y, sc = 1) => g.drawImage(s.c, x - s.ax * sc, y - s.ay * sc, s.w * sc, s.h * sc);
const GLOW = { 1: '180,90,255', 2: '80,240,200', 3: '130,215,255', 4: '190,160,120', 5: '255,130,50', 6: '120,230,130', 7: '200,215,235' };
// A skull and a few scattered bones.
// The part of a picture above a height: the rider without the horse.
const top = (s, y) => ({ ...s, ay: s.ay - y, low: 0 });
// What was on their head, lying where it rolled.
const shadeOf = c => shade(c, 0.6);
function helmet(g, x, y, k, w) {
  g.save(); g.translate(x, y); g.scale(w, 1); g.rotate(0.45); const dome = (c, d, lit) => { g.strokeStyle = shadeOf(d); g.lineWidth = 0.028; g.beginPath(); g.moveTo(-0.155, 0.045); g.quadraticCurveTo(-0.155, -0.165, 0, -0.165); g.quadraticCurveTo(0.155, -0.165, 0.155, 0.045); g.closePath(); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(-0.155, 0.045); g.quadraticCurveTo(-0.155, -0.165, 0, -0.165); g.quadraticCurveTo(0.155, -0.165, 0.155, 0.045); g.closePath(); g.fill(); g.fillStyle = d; g.beginPath(); g.moveTo(0.03, 0.045); g.lineTo(0.04, -0.16); g.quadraticCurveTo(0.155, -0.14, 0.155, 0.045); g.closePath(); g.fill(); g.strokeStyle = lit; g.lineWidth = 0.02; g.beginPath(); g.moveTo(-0.11, -0.01); g.quadraticCurveTo(-0.1, -0.11, -0.02, -0.13); g.stroke(); };
  if (k === 'footman' || k === 'knight') { dome('#8d9198', '#62666e', '#c3c7cd'); g.fillStyle = '#17100f'; g.fillRect(-0.02, -0.06, 0.15, 0.03); if (k === 'knight') { g.strokeStyle = '#4c1b1b'; g.lineWidth = 0.066; g.beginPath(); g.moveTo(0, -0.18); g.quadraticCurveTo(-0.16, -0.32, -0.28, -0.16); g.stroke(); g.strokeStyle = '#8f3434'; g.lineWidth = 0.05; g.stroke(); } }
  else { const [c, d, l] = { mage: ['#35548a', '#273f69', '#6d90c8'], warlock: ['#46325e', '#322344', '#75569a'], nurse: ['#cfc8b8', '#a59e8f', '#ebe5d6'], archer: ['#4f5c3c', '#3a442c', '#7c8a60'] }[k] || ['#6d5a42', '#4e402f', '#95805f']; dome(c, d, l); for (const [q, t] of [[shadeOf(d), 0.056], [c, 0.04]]) { g.strokeStyle = q; g.lineWidth = t; g.beginPath(); g.moveTo(-0.24, 0.075); g.lineTo(0.24, 0.075); g.stroke(); } }
  g.restore();
}
// Each building burns its own colour. Every third piece of wall carries a torch.
const LAMP = { keep: '255,160,80', hovel: '255,170,90', store: '255,165,80', barracks: '255,120,60', workshop: '255,105,40', tent: '255,225,180', sanctum: '170,90,255', altar: '90,190,255', academy: '90,225,190', spire: '90,190,255', scarecrow: '190,210,255' };
// The light a caster carries: blue for mages, purple for warlocks, or the magic colour picked in the wardrobe.
const spellLight = e => e.k === 'mage' ? (glow('mage', e.o, e.id) === FIG.mage.glow ? '90,165,255' : glow('mage', e.o, e.id)) : e.k === 'warlock' ? glow('warlock', e.o, e.id) : '';
// Everyone is a little smaller than drawn. A commander is as tall as the squad and stands out by the banner and a thin gold edge.
const bounce = k => k === 'ghoul' ? 0.11 : 0.05;
const SHARP = 104, MAN = 0.68, alpha = k => !!(SQUAD[k] && UNITS[k].foe), small = k => k === 'ghoul' ? 0.57 : MAN, size = k => SQUAD[k] ? UNITS[k].foe ? ALPHA[k] || 1 : MAN : UNITS[k].boss ? 1.08 : k === 'golem' ? 1.04 : k === 'engineer' ? 0.76 : 0.85;
const ALPHA = { ghoul: 0.82, rider: 0.92, hound: 0.98 }, SPIKES = { // where each spine grows from the back, top to bottom: x, y, angle. They get longer on the way down.
  ghoul: { from: 0.1, to: 0.34, at: [[-0.05, -0.62, -1.95], [-0.13, -0.59, -2.2], [-0.19, -0.52, -2.5], [-0.215, -0.44, -2.8], [-0.2, -0.35, -3.02], [-0.17, -0.26, -3.2]] },
  bones: { from: 0.09, to: 0.28, at: [[-0.05, -0.6, -2.1], [-0.08, -0.53, -2.35], [-0.09, -0.46, -2.6], [-0.09, -0.39, -2.85], [-0.07, -0.31, -3.05]] },
  hound: { from: 0.18, to: 0.36, at: [[0.16, -0.78, -1.75], [0.02, -0.71, -1.85], [-0.13, -0.68, -1.95], [-0.28, -0.67, -2.05], [-0.43, -0.64, -2.2]] },
};
const spines = (g, k) => put(g, spineSprite(k, SPIKES[k]), 0, 0);
const still = (m, pose, f, beat) => ({ id: m.id, k: m.k, o: m.o, u: true, man: true, rx: 0, ry: 0, face: 1, hp: 1, max: 1, fl: 0, hurt: -9e9, torch: 1, moving: pose > 0 && pose < 8, ph: pose > 0 && pose < 8 ? (pose - 0.5) / 6 * 6.2832 - 1e5 / beat : -1e5 / beat, swing: pose >= 8 ? 1e5 - (pose - 7.5) / 7 * f.t * 1000 : 0 });
// A ballista bolt lying along x, from its buried or leading end at 0 back to the feathers.
const bolt = (g, L, sunk) => { for (const [c, w] of [['#1a1210', 0.11], ['#8a6a42', 0.06], ['#b8935e', 0.02]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(sunk ? 0 : 0.1, 0); g.lineTo(L, 0); g.stroke(); } g.lineWidth = 0.02; g.strokeStyle = '#1a1210'; for (const s of [-1, 1]) { g.fillStyle = '#a8322c'; g.beginPath(); g.moveTo(L * 0.72, 0); g.lineTo(L * 0.8, s * 0.1); g.lineTo(L + 0.04, s * 0.1); g.lineTo(L * 0.96, 0); g.closePath(); g.fill(); g.stroke(); } if (!sunk) { g.fillStyle = '#c3c8ce'; g.beginPath(); g.moveTo(-0.08, 0); g.lineTo(0.14, -0.075); g.lineTo(0.1, 0); g.lineTo(0.14, 0.075); g.closePath(); g.fill(); g.stroke(); } };
const potion = (g, now) => { const R = 0.5; g.globalAlpha = 0.6; g.drawImage(blob('90,255,120'), -R, -R, R * 2, R * 2); g.globalAlpha = 1; g.lineJoin = 'round'; g.strokeStyle = '#0f2415'; g.lineWidth = 0.05; g.fillStyle = '#a8d8cc'; g.beginPath(); g.moveTo(-0.07, -0.34); g.lineTo(0.07, -0.34); g.lineTo(0.07, -0.18); g.arc(0, 0.04, 0.23, -1.25, 4.39); g.lineTo(-0.07, -0.34); g.closePath(); g.stroke(); g.fill();
  g.fillStyle = '#3fdc62'; g.beginPath(); g.arc(0, 0.04, 0.2, -0.25, 3.39); g.fill(); g.fillStyle = '#d9ffdd'; for (const [x, y, r] of [[-0.05, 0.12, 0.035], [0.07, 0.06, 0.025], [0.03, 0.17, 0.02]]) { g.beginPath(); g.arc(x, y + Math.sin(now / 90 + x * 40) * 0.015, r, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-0.11, -0.03, 0.03, 0.08, 0.5, 0, 7); g.fill(); g.fillStyle = '#8a6a42'; g.beginPath(); g.rect(-0.06, -0.44, 0.12, 0.11); g.stroke(); g.fill(); };
// What the glow potion leaves behind: a small bright puddle with bubbles in it, no two the same shape.
const puddle = (g, x, y, q, now) => { const s = x * 7 + y * 3, R = 0.95 + Math.sin(now / 420 + s) * 0.05, edge = k => { g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832, r = (0.42 + Math.sin(a * 3 + s) * 0.05 + Math.sin(a * 5 + s * 2) * 0.035) * k; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.56); } g.closePath(); };
  g.save(); g.translate(x, y); g.scale(q, q); g.drawImage(blob('90,255,120'), -R, -R * 0.7, R * 2, R * 1.4); for (const [c, k] of [['#17492a', 1.07], ['#2fbf52', 1], ['#5cf07c', 0.78], ['#a6ffb6', 0.42]]) { g.fillStyle = c; edge(k); g.fill(); }
  for (let i = 0; i < 4; i++) { const a = s + i * 1.7; g.fillStyle = i % 2 ? '#2fbf52' : '#5cf07c'; g.beginPath(); g.ellipse(Math.cos(a) * 0.58, Math.sin(a) * 0.34, 0.05, 0.03, 0, 0, 7); g.fill(); const t = (now / 1500 + i * 0.27 + s) % 1, w = 0.05 * Math.sin(t * 3.14); g.strokeStyle = `rgba(230,255,234,${0.9 * (1 - t)})`; g.lineWidth = 0.018; g.beginPath(); g.arc(Math.cos(a * 2.3) * 0.22, Math.sin(a * 2.3) * 0.11 - t * 0.05, Math.max(0.001, w), 0, 7); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-0.15, -0.09, 0.09, 0.022, -0.2, 0, 7); g.fill(); g.restore(); };
const tilt = e => e.rush > 0.5 && e.moving ? (e.rush - 0.5) * (FIG[e.k].big ? 0.02 : FIG[e.k].hoof ? 0.05 : UNITS[e.k].cost?.[1] >= 60 ? 0 : 0.17) : 0;
// The forge: flames in its mouth, sparks and smoke from the chimney. It roars while something is being built.
const forge = (g, X, Y, now, ph, busy) => {
  const t = now / 1000 + ph, k = busy ? 1.25 : 1; g.save(); g.beginPath(); g.moveTo(X + 2.13, Y + 2.6); g.lineTo(X + 2.13, Y + 2.05); g.quadraticCurveTo(X + 2.2, Y + 1.68, X + 2.5, Y + 1.66); g.quadraticCurveTo(X + 2.8, Y + 1.68, X + 2.87, Y + 2.05); g.lineTo(X + 2.87, Y + 2.6); g.clip();
  g.fillStyle = '#5a1608'; g.fillRect(X + 2.1, Y + 1.6, 0.8, 1); for (const [c, w, h] of [['#e2461a', 0.2, 0.86], ['#ff9430', 0.15, 0.64], ['#ffe08a', 0.09, 0.4]]) { g.fillStyle = c; for (let i = 0; i < 5; i++) { const x = X + 2.2 + i * 0.15, H = h * k * (0.72 + 0.28 * Math.sin(t * 9 + i * 1.9) * Math.sin(t * 5.3 + i)), s = Math.sin(t * 7 + i * 2) * 0.05; g.beginPath(); g.moveTo(x - w, Y + 2.62); g.quadraticCurveTo(x - w * 0.8, Y + 2.62 - H * 0.6, x + s, Y + 2.62 - H); g.quadraticCurveTo(x + w * 0.9, Y + 2.62 - H * 0.5, x + w, Y + 2.62); g.fill(); } }
  g.fillStyle = '#2a1410'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(X + 2.16 + i * 0.14, Y + 2.59, 0.09, 0.055, 0, 0, 7); g.fill(); } g.restore();
  for (let i = 0; i < 6; i++) { const q = (t * 0.2 * k + i / 6) % 1, x = X + 2.5 + Math.sin(i * 2.3 + t * 0.6) * 0.1 + q * q * 0.8, r = 0.17 + q * 0.4; g.globalAlpha = Math.min(1, q * 6) * (1 - q) * 0.5; g.fillStyle = q < 0.25 ? '#7a5144' : '#4b474d'; g.beginPath(); g.arc(x, Y - 1.68 - q * 1.7, r, 0, 7); g.fill(); }
  g.fillStyle = '#ffb347'; for (let i = 0; i < (busy ? 12 : 5); i++) { const q = (t * (0.5 + i % 3 * 0.12) + i * 0.37) % 1, a = i * 2.4; g.globalAlpha = 1 - q; g.beginPath(); g.arc(X + 2.5 + Math.cos(a) * 0.12 + Math.sin(t * 3 + a) * 0.12 * q + q * 0.3, Y - 1.62 - q * 1.35, 0.034 * (1.2 - q), 0, 7); g.fill(); } g.globalAlpha = 1;
};
// The soul in the lantern: it drifts about, wails, and beats against the bars. The bars go on top.
const spirit = (g, x, y, now, ph) => {
  const t = now / 1000 + ph, dx = Math.sin(t * 1.7) * 0.05, dy = Math.sin(t * 2.6) * 0.035, wail = 0.5 + 0.5 * Math.sin(t * 1.3), R = 0.62 + Math.sin(t * 5) * 0.03;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(blob('150,180,255'), x - R, y - R, R * 2, R * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (const [c, k] of [['#8fb0f5', 1], ['#e4edff', 0.76]]) { g.fillStyle = c; g.beginPath(); const X = x + dx, Y = y + dy - 0.04, r = 0.17 * k, w = Math.sin(t * 6) * 0.03; g.arc(X, Y, r, Math.PI, 0); g.bezierCurveTo(X + r, Y + 0.12, X + r * 0.6 + w, Y + 0.2 * k, X + r * 0.7 + w, Y + 0.27 * k); g.quadraticCurveTo(X + r * 0.3, Y + 0.17 * k, X + w * 1.4, Y + 0.31 * k); g.quadraticCurveTo(X - r * 0.3, Y + 0.17 * k, X - r * 0.7 + w, Y + 0.25 * k); g.bezierCurveTo(X - r * 0.8, Y + 0.18 * k, X - r, Y + 0.12, X - r, Y); g.fill(); }
  g.fillStyle = '#1a2348'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + dx + s * 0.055, y + dy - 0.06, 0.026, 0.04, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(x + dx, y + dy + 0.045, 0.028 + wail * 0.012, 0.02 + wail * 0.04, 0, 0, 7); g.fill();
  for (const [c, w] of [['#151217', 0.055], ['#777686', 0.026]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < 4; i++) { const X = x - 0.25 + i * 0.167; g.moveTo(X, y - 0.3); g.lineTo(X, y + 0.3); } g.stroke(); }
  for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i * 0.33) % 1; g.globalAlpha = (1 - q) * 0.7; g.fillStyle = '#c9d8ff'; g.beginPath(); g.arc(x + Math.sin(t * 2 + i * 2.1) * 0.14, y - 0.5 - q * 0.75, 0.035 * (1 - q * 0.5), 0, 7); g.fill(); } g.globalAlpha = 1;
};
// The Lich King's company: cold mist round his feet and souls that circle him, more and wilder the angrier he is.
const court = (g, e, now, near) => {
  const t = now / 1000 + e.ph, m = mood(e), c = m > 1 ? '150,255,120' : '70,240,200', seen = e.vis ?? 1; if (seen < 0.05) return;
  if (!near) { g.globalAlpha = 0.5 * seen; for (let i = 0; i < 6; i++) { const a = t * 0.35 + i * 1.047, R = 0.8 + Math.sin(t + i) * 0.12; g.drawImage(blob('120,200,190'), e.rx + Math.cos(a) * 0.85 - R, e.ry + Math.sin(a) * 0.28 - R * 0.42, R * 2, R * 0.84); } g.globalAlpha = 1; }
  const n = 3 + m * 2; g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const a = t * (1 + m * 0.35) + i * 6.2832 / n, z = Math.sin(a); if (z > 0 !== near) continue; const x = e.rx + Math.cos(a) * (1.25 + m * 0.15), y = e.ry - 1.25 + z * 0.4 + Math.sin(t * 1.7 + i * 2) * 0.22;
    for (let j = 6; j > 0; j--) { const b = a - j * 0.11, X = e.rx + Math.cos(b) * (1.25 + m * 0.15), Y = e.ry - 1.25 + Math.sin(b) * 0.4 + Math.sin(t * 1.7 + i * 2 - j * 0.1) * 0.22, R = 0.2 - j * 0.022; g.globalAlpha = seen * (0.32 - j * 0.045); g.drawImage(blob(c), X - R, Y - R, R * 2, R * 2); }
    g.globalAlpha = seen * 0.6; g.drawImage(blob(c), x - 0.2, y - 0.2, 0.4, 0.4); g.globalAlpha = seen; g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(225,255,244,${0.9 * seen})`; g.beginPath(); g.arc(x, y, 0.085, Math.PI, 0); g.lineTo(x + 0.055, y + 0.11); g.lineTo(x, y + 0.07); g.lineTo(x - 0.055, y + 0.11); g.closePath(); g.fill(); g.fillStyle = '#06251e'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(x + q * 0.034, y - 0.005, 0.018, 0.026, 0, 0, 7); g.fill(); } g.beginPath(); g.ellipse(x, y + 0.052, 0.014, 0.022, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'lighter'; }
  if (m && near) for (let i = 0; i < 9; i++) { const q = (t * 0.8 + i * 0.111) % 1, a = i * 2.4; g.globalAlpha = seen * (1 - q) * 0.8; const R = 0.1 * (1.3 - q); g.drawImage(blob(c), e.rx + Math.cos(a) * 0.4 + e.face * 0.05 - R, e.ry - 2.1 - q * (0.7 + m * 0.35) - R, R * 2, R * 2); } // anger burns off his crown
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
};
const TOGETHER = { ph: 0 };
const SHOWN = { keep: 0, wall: 1, gate: 1, tower: 2, spire: 2, auto: 3, hut: 4, barracks: 5, hovel: 6 }; // which upgrade shows on which building
const kindOfWall = e => (e.x * 7 + e.y * 13 + ((e.x * e.y) >> 1)) % 4;
const RISE = 1.8; // seconds
const torch = e => e.k === 'wall' && e.prog === 100 && (e.x + e.y) % 3 === 0;
// Glowing spots on each monster: [x, y, size, colour, is it an eye].
const RED = '255,62,42', ORANGE = '255,110,50', TEAL = '80,250,205';
const GLINT = {
  golem: [[0.04, -0.76, 0.1, '240,122,223'], [0.13, -1.245, 0.03, '240,122,223', 1], [0.29, -1.245, 0.03, '240,122,223', 1]],
  ghoul: [[0.165, -0.645, 0.026, RED, 1], [0.252, -0.637, 0.022, RED, 1]], bones: [[0.03, -0.76, 0.024, ORANGE, 1], [0.12, -0.76, 0.02, ORANGE, 1]], spear: [[0.03, -0.76, 0.026, TEAL, 1], [0.12, -0.76, 0.022, TEAL, 1]],
  rider: [[0.05, -1.19, 0.024, ORANGE, 1], [0.132, -1.18, 0.02, ORANGE, 1], [0.61, -0.87, 0.03, RED, 1]], hound: [[0.65, -0.74, 0.034, RED, 1], [0.76, -0.5, 0.02, ORANGE]],
  acolyte: [[0.035, -0.78, 0.024, TEAL, 1], [0.11, -0.78, 0.024, TEAL, 1], [0.29, -1, 0.022, TEAL], [0.37, -1, 0.022, TEAL], [0.02, -0.5, 0.018, TEAL], [0.02, -0.37, 0.018, TEAL], [0.02, -0.24, 0.018, TEAL]],
  brute: [[0.26, -1.13, 0.034, RED, 1], [0.37, -1.13, 0.03, RED, 1], [-0.11, -0.75, 0.024, ORANGE]], behemoth: [[0.86, -0.93, 0.052, RED, 1], ...[0, 1, 2, 3].map(i => [-0.32 + i * 0.16, -0.8, 0.028, ORANGE])],
  lich: [[-0.03, -1.65, 0.036, TEAL, 1], [0.135, -1.65, 0.034, TEAL, 1], [0.72, -1.84, 0.1, TEAL], [0.01, -0.8, 0.04, TEAL], [-0.46, -1.3, 0.028, TEAL], [0.46, -1.3, 0.028, TEAL]],
};
const icons = {};
const spellIcon = k => { if (!icons[k]) { icons[k] = new Image(); icons[k].src = icon(k); } return icons[k]; };
const blobs = {};
const softs = {};
function soft(rgb) { // like a blob, but it fades out with no edge to see
  if (softs[rgb]) return softs[rgb]; const c = softs[rgb] = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 10; i++) r.addColorStop(i / 10, `rgba(${rgb},${(0.9 * (0.5 + 0.5 * Math.cos(Math.PI * i / 10))).toFixed(3)})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c;
}
function blob(rgb) {
  if (blobs[rgb]) return blobs[rgb]; const c = blobs[rgb] = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.45, `rgba(${rgb},.7)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c;
}
// Attack moves over their course p, 0 to 1: [turn of the arm, lean forward, lift, slide of the weapon].
// The blow has already landed when we hear of it, so every move strikes early and spends the rest recovering.
const REST = [0, 0, 0, 0], key = (p, ...k) => { for (let i = 2; i < k.length; i += 2) if (p <= k[i]) { const t = (p - k[i - 2]) / (k[i] - k[i - 2]), e = t * t * (3 - 2 * t); return k[i - 1] + (k[i + 1] - k[i - 1]) * e; } return k[k.length - 1]; };
const MOVES = {
  swing: p => [key(p, 0, 0, 0.12, -0.75, 0.36, 1.25, 0.55, 1.15, 1, 0), key(p, 0, 0, 0.12, -0.04, 0.36, 0.14, 1, 0)],
  thrust: p => [key(p, 0, 0, 0.12, 0.75, 0.8, 0.75, 1, 0), key(p, 0, 0, 0.36, 0.12, 1, 0), 0, key(p, 0, 0, 0.14, -0.16, 0.36, 0.3, 0.6, 0.2, 1, 0)],
  lance: p => [key(p, 0, 0, 0.36, 0.12, 1, 0), key(p, 0, 0, 0.12, -0.08, 0.36, 0.24, 1, 0), key(p, 0, 0, 0.3, 0.08, 0.5, 0), key(p, 0, 0, 0.14, -0.22, 0.36, 0.34, 1, 0)],
  bow: p => [key(p, 0, -0.12, 0.3, 0.06, 1, 0), key(p, 0, 0, 0.1, -0.05, 0.4, 0, 1, 0)],
  cast: p => [key(p, 0, 0, 0.14, -0.4, 0.36, 0.5, 0.6, 0.35, 1, 0), key(p, 0, 0, 0.14, -0.04, 0.36, 0.07, 1, 0), key(p, 0, 0, 0.3, 0.05, 0.6, 0)],
  sling: p => [key(p, 0, 0, 0.12, 1.5, 0.2, 1.35, 0.3, 1.45, 0.45, 1.4, 1, 0), key(p, 0, 0, 0.12, 0.08, 0.3, -0.05, 0.5, 0)],
  bolt: p => [key(p, 0, 0, 0.1, -0.05, 0.4, 0), key(p, 0, 0, 0.1, -0.07, 0.5, 0), 0, key(p, 0, 0, 0.08, -0.16, 0.5, 0)],
  claw: p => [key(p, 0, 0, 0.14, -1, 0.4, 0.8, 1, 0), key(p, 0, 0, 0.4, 0.18, 1, 0)],
  bite: p => [key(p, 0, 0, 0.14, -0.35, 0.34, 0.3, 0.6, 0.15, 1, 0), key(p, 0, 0, 0.12, -0.08, 0.34, 0.3, 1, 0), key(p, 0, 0, 0.22, 0.12, 0.4, 0)],
  gore: p => [key(p, 0, 0, 0.16, 0.35, 0.42, -0.4, 1, 0), key(p, 0, 0, 0.14, -0.1, 0.38, 0.3, 1, 0)],
};
function paintGround(t, seed, keeps = [[N / 2, N / 2]]) {
  const P = 48, c = document.createElement('canvas'); c.width = c.height = N * P; const g = c.getContext('2d'), r = rng(seed + 9), W = c.width;
  g.fillStyle = '#4d543f'; g.fillRect(0, 0, W, W);
  const blot = (h, n, cols, a, b, al) => { for (let i = 0; i < n; i++) { h.globalAlpha = al * (0.4 + r() * 0.6); h.fillStyle = cols[Math.floor(r() * cols.length)]; h.beginPath(); h.ellipse(r() * W, r() * W, a + r() * b, (a + r() * b) * 0.65, r() * 3, 0, 7); h.fill(); } h.globalAlpha = 1; };
  blot(g, 700, ['#3c4636', '#5f6446', '#4f473c', '#414c39'], 40, 120, 0.3); blot(g, 2600, ['#38422f', '#666c49', '#574f3e', '#465238'], 8, 24, 0.28);
  // The forest floor is one soft stain, not a ring under each tree, so it still looks right once the trees are gone.
  const small = k => { const m = document.createElement('canvas'); m.width = m.height = N * k; const h = m.getContext('2d'); h.imageSmoothingEnabled = true; h.imageSmoothingQuality = 'high'; return [m, h]; };
  const stain = (color, alpha, down, has) => {
    const [dots, a] = small(1), [mid, b] = small(3), [wide, d] = small(12); a.fillStyle = color; for (let i = 0; i < N * N; i++) if (has(i)) a.fillRect(i % N, Math.floor(i / N), 1, 1);
    for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { b.globalAlpha = 0.4; b.drawImage(dots, x * 1.5, y * 1.5, N * 3, N * 3); } d.drawImage(mid, 0, 0, N * 12, N * 12); g.globalAlpha = alpha; g.drawImage(wide, 0, P * down, W, W); g.globalAlpha = 1;
  };
  g.imageSmoothingEnabled = true; stain('#232a21', 0.5, 0.1, i => t[i] === TREE);
  stain('#35333a', 0.85, 0, i => t[i] === ROCK && [i - 1, i + 1, i - N, i + N].filter(j => t[j] === ROCK || t[j] === undefined).length > 1);
  // blades of grass, thousands of them, light over dark
  g.lineWidth = 1.5; for (const [col, n] of [['#333c2c', 9000], ['#5c6a42', 9000], ['#7a8454', 4500]]) { g.strokeStyle = col; g.globalAlpha = 0.55; g.beginPath(); for (let i = 0; i < n; i++) { const x = r() * W, y = r() * W, l = 4 + r() * 7; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - l); } g.stroke(); } g.globalAlpha = 1;
  // Roads are painted solid on their own sheet, then laid down once, so overlaps do not show.
  const rc = document.createElement('canvas'); rc.width = rc.height = W; const q = rc.getContext('2d');
  for (const [col, R] of [['#554b3b', 1.06], ['#6c5e48', 0.86], ['#74654e', 0.6]]) {
    q.fillStyle = col;
    for (let i = 0; i < N * N; i++) if (t[i] === ROAD) { q.beginPath(); q.arc((i % N + 0.5 + (r() - 0.5) * 0.3) * P, (Math.floor(i / N) + 0.5 + (r() - 0.5) * 0.3) * P, P * R, 0, 7); q.fill(); }
    for (const [kx, ky] of keeps) { q.beginPath(); q.ellipse(kx * P, ky * P + P * 0.6, P * (3.4 + R), P * (3 + R), 0, 0, 7); q.fill(); }
  }
  // worn paving stones, cracks and pebbles, only where there is road
  q.globalCompositeOperation = 'source-atop'; blot(q, 1500, ['#584d3c', '#877760', '#665a48'], 6, 18, 0.35);
  const paved = []; for (let i = 0; i < N * N; i++) { const x = i % N, y = Math.floor(i / N); if (t[i] === ROAD || keeps.some(([kx, ky]) => Math.hypot((x + 0.5 - kx) / 4.2, (y + 0.5 - ky - 0.6) / 3.8) < 1)) paved.push([x, y]); }
  for (const [x, y] of paved) for (let k = 0; k < 5; k++) if (r() < 0.62) {
    const X = (x + r()) * P, Y = (y + r()) * P, a = 5 + r() * 7, b = a * (0.55 + r() * 0.2), T = r() * 0.6 - 0.3, v = r(); q.fillStyle = 'rgba(28,20,16,.55)'; q.beginPath(); q.ellipse(X + 1, Y + 2, a + 1, b + 1, T, 0, 7); q.fill(); q.fillStyle = v < 0.33 ? '#8d8271' : v < 0.66 ? '#7d7466' : '#9a8d78'; q.beginPath(); q.ellipse(X, Y, a, b, T, 0, 7); q.fill(); q.fillStyle = 'rgba(255,244,220,.2)'; q.beginPath(); q.ellipse(X - a * 0.2, Y - b * 0.3, a * 0.6, b * 0.45, T, 0, 7); q.fill();
  }
  g.globalAlpha = 0.85; g.drawImage(rc, 0, 0); g.globalAlpha = 1; rc.width = rc.height = 1;
  blot(g, 5000, ['#2c3128', '#73765a', '#80796a'], 1, 2.4, 0.7); return c;
}
