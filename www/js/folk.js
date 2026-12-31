// Villagers. They live in your base, take no orders and cost nothing, so they are kept apart from the units.
// By day they walk from building to building and clear away the dead. At night they hide in the hovels.
// When a building falls, those inside run for the keep. A monster that meets one stops to eat, once a night.
// They have dice of their own (`folkDice`), so they never change what the rest of the match rolls.
export const FOLK = { base: 3, hovel: 2, most: 14, room: 4, walk: 1.5, run: 3.1, tidy: 1.9, reach: 1.6, bite: 0.85, meal: 2.4, full: 3, slow: 0.65 };
const r2 = v => Math.round(v * 100) / 100, HARD = new Set(['wall', 'gate', 'auto', 'scarecrow']);
const roll = s => (s.folkDice = (Math.imul(s.folkDice, 1664525) + 1013904223) >>> 0) / 4294967296;
const house = b => !b.u && b.done && b.hp > 0 && !HARD.has(b.k);

export function foundFolk(s, seed) { s.folk = []; s.mess = []; s.folkDice = (seed ^ 0x2f6e2b1) >>> 0; s.folkId = 1; s.untidy = false; }

// An open tile at the foot of a building (its door is in front), or else anywhere around it.
function doorstep(s, b) {
  const m = Math.floor(b.x + b.s / 2), y = b.y + b.s;
  for (const x of [m, m - 1, m + 1]) if (!s.blocked(x, y)) return [x + 0.3 + roll(s) * 0.4, y + 0.35 + roll(s) * 0.3];
  const l = []; for (let i = -1; i <= b.s; i++) for (const [x, j] of [[b.x + i, b.y - 1], [b.x + i, y], [b.x - 1, b.y + i], [b.x + b.s, b.y + i]]) if (!s.blocked(x, j)) l.push([x + 0.5, j + 0.5]);
  return l.length ? l[Math.floor(roll(s) * l.length)] : null;
}
// The ground the walls close in, as seen from the keep; nothing if there is still a way out.
function yard(s, N) {
  if (s.yardAt === s.flowNo) return s.yardIs; s.yardAt = s.flowNo; s.yardIs = null;
  const from = doorstep(s, s.keep); if (!from) return null; const start = Math.floor(from[1]) * N + Math.floor(from[0]), seen = new Set([start]), todo = [start];
  while (todo.length) { const i = todo.pop(), x = i % N, y = Math.floor(i / N); if (!x || !y || x === N - 1 || y === N - 1) return null;
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const j = b * N + a; if (!seen.has(j) && !s.blocked(a, b, true)) { seen.add(j); todo.push(j); } } }
  return s.yardIs = seen;
}
function stroll(s, v, homes, N) {
  const inside = yard(s, N);
  for (let n = 0; n < 6; n++) { let p;
    if (roll(s) < 0.7) p = doorstep(s, homes[Math.floor(roll(s) * homes.length)]);
    else { const b = homes[Math.floor(roll(s) * homes.length)], a = roll(s) * 6.283, d = 2 + roll(s) * 2.5; p = [b.x + b.s / 2 + Math.cos(a) * d, b.y + b.s / 2 + Math.sin(a) * d]; if (s.blocked(Math.floor(p[0]), Math.floor(p[1]))) p = null; }
    if (p && (!inside || inside.has(Math.floor(p[1]) * N + Math.floor(p[0])))) { send(v, 'walk', p); return; } }
  v.wait = 1 + roll(s) * 2;
}
const send = (v, st, p) => { v.st = st; v.tx = p[0]; v.ty = p[1]; v.path = null; v.stuck = 0; };

// Walks along a path. True on arrival, or when there is no getting any closer.
function walk(s, v, dt, budget) {
  if (!v.path) { if (budget.n-- <= 0) return false; v.path = s.findPath(v.x, v.y, v.tx, v.ty).map(p => [p[0], p[1]]); }
  let left = (v.st === 'walk' || v.st === 'fetch' ? FOLK.walk : FOLK.run) * v.pep * dt;
  while (left > 0 && v.path.length) {
    const [x, y] = v.path[0], d = Math.hypot(x - v.x, y - v.y);
    const q = Math.min(1, 0.45 / (d || 1)), a = Math.floor(v.x + (x - v.x) * q), b = Math.floor(v.y + (y - v.y) * q);
    if (d > 0.5 && s.blocked(a, b) && s.blocked(Math.floor(x), Math.floor(y))) { v.path = null; return ++v.stuck > 3; } // something was built here
    if (d <= left) { v.x = x; v.y = y; left -= d; v.path.shift(); } else { v.x += (x - v.x) / d * left; v.y += (y - v.y) / d * left; left = 0; }
  }
  return !v.path.length;
}
// Where each one spends the night: the hovels first, then any other building, then the keep.
function shelter(s, v, homes) {
  const full = b => s.folk.filter(o => o !== v && o.home === b.id).length >= FOLK.room, d = b => Math.hypot(b.x + b.s / 2 - v.x, b.y + b.s / 2 - v.y);
  const near = l => l.filter(b => !full(b)).sort((a, b) => d(a) - d(b))[0];
  return near(homes.filter(b => b.k === 'hovel')) || near(homes.filter(b => b.k !== 'keep')) || s.keep;
}
const hide = (s, v, b) => { v.st = 'in'; v.home = b.id; v.x = b.x + b.s / 2; v.y = b.y + b.s + 0.4; };

export function stepFolk(s, dt, N) {
  const day = s.phase === 'day', homes = s.good.filter(house), budget = { n: 2 }; if (!homes.length) return;
  if (day && s.folkDay !== s.night) { // a new morning: the lost are replaced, from the hovels where there are any
    s.folkDay = s.night; s.folkMore = true; for (const v of s.folk) if (v.st === 'in') v.wait = 0.5 + roll(s) * 7;
  }
  if (day && s.left > 12) {
    const hovels = homes.filter(b => b.k === 'hovel'), want = Math.min(FOLK.most, FOLK.base + FOLK.hovel * hovels.length);
    if ((s.folkIn = (s.folkIn || 0) - dt) <= 0 && s.folk.length < want) { s.folkIn = 1.2; const from = hovels.length && s.folk.length >= FOLK.base ? hovels[Math.floor(roll(s) * hovels.length)] : s.keep;
      const v = { id: s.folkId++, pep: 0.9 + roll(s) * 0.25, wait: 0.2 }; hide(s, v, from); s.folk.push(v); }
  }
  for (const v of s.folk) {
    if (v.st === 'in') { // indoors
      if (!day) { const b = s.ents.get(v.home); if (b && b.k !== 'keep' && b.hp < b.max * 0.45) { scatter(s, b, true); continue; } } // it is about to come down: out, and run
      if (!day || s.left < 8) continue; if ((v.wait -= dt) > 0) continue;
      const b = s.ents.get(v.home) || s.keep, p = doorstep(s, b); if (!p) { v.wait = 3; continue; } v.x = p[0]; v.y = p[1]; v.home = 0; stroll(s, v, homes, N); continue;
    }
    if (v.st !== 'flee' && v.st !== 'home' && (!day || s.left < 5)) { const b = shelter(s, v, homes); v.job = null; v.home = b.id; send(v, 'home', doorstep(s, b) || [v.x, v.y]); }
    if (v.st === 'home' || v.st === 'flee') {
      let b = v.st === 'flee' ? s.keep : s.ents.get(v.home); if (!b) { b = s.keep; v.home = b.id; send(v, 'flee', doorstep(s, b) || [v.x, v.y]); }
      if (walk(s, v, dt, budget)) { hide(s, v, b); v.wait = 2 + roll(s) * 3; } continue;
    }
    if (v.st === 'tidy') { if ((v.wait -= dt) <= 0) { s.mess = s.mess.filter(([x, y]) => Math.hypot(x - v.job[0], y - v.job[1]) > FOLK.reach); v.job = null; v.st = 'rest'; v.wait = 0.2; } continue; }
    if (v.st === 'fetch') { if (walk(s, v, dt, budget)) { v.st = 'tidy'; v.wait = FOLK.tidy; s.untidy = true; s.events.push(['tidy', r2(v.job[0]), r2(v.job[1]), FOLK.tidy]); } continue; }
    if (v.st === 'walk') { if (walk(s, v, dt, budget)) { v.st = 'rest'; v.wait = 0.8 + roll(s) * 3.5; } }
    else if ((v.wait -= dt) > 0) continue;
    // Anything to clear away? The nearest to the keep first, and never two of them at the same spot.
    if (s.mess.length && !s.bad.length && s.left > 10) {
      let best = null, bd = 1e9; for (const m of s.mess) { if (s.folk.some(o => o.job && Math.hypot(o.job[0] - m[0], o.job[1] - m[1]) < FOLK.reach * 1.4)) continue;
        const d = Math.hypot(m[0] - s.keep.x - 2, m[1] - s.keep.y - 2) + Math.hypot(m[0] - v.x, m[1] - v.y) * 0.8; if (d < bd) { bd = d; best = m; } }
      if (best) { v.job = [best[0], best[1]]; const a = roll(s) < 0.5 ? -0.45 : 0.45; send(v, 'fetch', s.blocked(Math.floor(best[0] + a), Math.floor(best[1])) ? best : [best[0] + a, best[1]]); continue; }
    }
    if (s.untidy && !s.mess.length && !s.folk.some(o => o.job)) { s.untidy = false; s.events.push(['swept']); }
    if (v.st === 'rest') stroll(s, v, homes, N);
  }
  if (s.bad.length) meals(s);
}
// One monster, one meal a night. The Lich King does not eat.
function meals(s) {
  for (const v of s.folk) { if (v.st === 'in') continue;
    for (const u of s.bad) { if (u.hp <= 0 || u.fed || u.k === 'lich' || Math.hypot(u.x - v.x, u.y - v.y) > FOLK.bite) continue;
      u.fed = true; u.feast = s.time + FOLK.meal; u.act = FOLK.meal; u.path = null; u.run = 0; v.dead = true; soil(s, v.x, v.y); s.events.push(['eaten', r2(v.x), r2(v.y), v.id, u.id]); break; } }
  s.folk = s.folk.filter(v => !v.dead);
}
// Somebody fell here, on either side. Spots close together count as one.
export function soil(s, x, y) { if (s.mess.some(m => Math.hypot(m[0] - x, m[1] - y) < 0.9)) return; s.mess.push([r2(x), r2(y)]); if (s.mess.length > 260) s.mess.shift(); }
// A building fell: whoever was inside runs for the keep. There are always one or two in there, if any are left indoors.
export function scatter(s, b, early) {
  if (HARD.has(b.k) || !b.done || b.k === 'keep') return; let l = s.folk.filter(v => v.st === 'in' && v.home === b.id);
  if (!l.length && !early) l = s.folk.filter(v => v.st === 'in').slice(0, 2);
  const goal = doorstep(s, s.keep) || [s.keep.x, s.keep.y + s.keep.s]; for (const v of l) { v.x = b.x + 0.4 + roll(s) * (b.s - 0.8); v.y = b.y + 0.4 + roll(s) * (b.s - 0.8); v.home = s.keep.id; send(v, 'flee', goal); } if (l.length) s.events.push(['bolt', r2(b.x + b.s / 2), r2(b.y + b.s)]); if (early) return;
  for (const v of s.folk) if (v.st !== 'in' && Math.hypot(v.x - b.x - b.s / 2, v.y - b.y - b.s / 2) < b.s + 2) { v.job = null; v.home = s.keep.id; send(v, 'flee', goal); }
}
// What a phone needs to draw them: who, where, and 0 walking, 1 clearing away, 2 running.
export const folkSnap = s => s.folk.filter(v => v.st !== 'in').map(v => [v.id, Math.round(v.x * 100), Math.round(v.y * 100), v.st === 'tidy' ? 1 : v.st === 'flee' || v.st === 'home' ? 2 : 0]);
