// Keeps the match you are in, so it can be picked up later. Everything the engine knows is written out as plain text:
// each object once, with links between them, so what pointed at the same thing still does afterwards.
import { Sim, GROW, WORK_MAX } from './sim.js';
const FORMAT = 1, SKIP = new Set(['rand', 'good', 'bad', 'flow', 'lure', 'events', 'tileChanges']); // worked out afresh, or already shown
const LISTS = { Uint8Array, Uint16Array, Int16Array, Int32Array, Float32Array };
export function pack(root) {
  const seen = new Map(), out = [];
  const put = v => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : { n: String(v) };
    if (v === undefined || typeof v === 'function') return { u: 1 }; if (v === null || typeof v !== 'object') return v;
    if (seen.has(v)) return { r: seen.get(v) }; const i = out.length; seen.set(v, i); out.push(0); const kind = v.constructor?.name;
    out[i] = Array.isArray(v) ? { a: v.map(put) } : LISTS[kind] ? { t: kind, a: [...v] } : v instanceof Map ? { m: [...v].map(([k, x]) => [put(k), put(x)]) } : v instanceof Set ? { s: [...v].map(put) } : { o: Object.entries(v).map(([k, x]) => [k, put(x)]) };
    return { r: i };
  };
  put(root); return out;
}
export function unpack(list) {
  const made = list.map(d => d.t ? LISTS[d.t].from(d.a) : d.a ? [] : d.m ? new Map() : d.s ? new Set() : {});
  const get = v => v === null || typeof v !== 'object' ? v : 'r' in v ? made[v.r] : 'n' in v ? Number(v.n) : undefined;
  list.forEach((d, i) => { const x = made[i]; if (d.t) return; if (d.a) for (const v of d.a) x.push(get(v)); else if (d.m) for (const [k, v] of d.m) x.set(get(k), get(v)); else if (d.s) for (const v of d.s) x.add(get(v)); else for (const [k, v] of d.o) if (k !== '__proto__') x[k] = get(v); });
  return made[0];
}
export function freeze(sim) { const o = {}; for (const k of Object.keys(sim)) if (!SKIP.has(k)) o[k] = sim[k]; return { f: FORMAT, rand: sim.rand.at(), sim: pack(o) }; }
// Starts from a new match of the same kind, so anything a newer version of the game has added is there too.
export function thaw(d, level) {
  if (d?.f !== FORMAT) return null; const o = unpack(d.sim), s = new Sim(o.seed, o.players.length, level, o.plan, o.endless, o.boons);
  for (const k of ['works', 'gifts', 'boons']) o[k] = { ...s[k], ...o[k] }; o.players = o.players.map((p, i) => ({ ...s.players[i], ...p }));
  const older = !('rigs' in o); if (older) for (const k in o.jobs) if (k !== 'picks') { o.works[k] = Math.min(WORK_MAX, o.works[k] + 1); delete o.jobs[k]; }
  Object.assign(s, o); if (older) for (const e of s.ents.values()) if (!e.u) { e.lv = e.k === 'auto' ? 0 : s.works[GROW[e.k].from] || 0; e.rise = 0; } // saved when levels still belonged to the whole base
  s.rand.at(d.rand); s.good = []; s.bad = []; for (const e of s.ents.values()) (e.o === -1 ? s.bad : s.good).push(e); s.dirty = true; s.buildFlow(); s.countSupply(); return s;
}
