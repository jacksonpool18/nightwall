// The wardrobe: change how each kind of unit looks, part by part and colour by colour.
import { UNITS } from './sim.js';
import { flagOn } from './gear.js';
import { World } from './render.js';
import { save, spend, purse, refund } from './campaign.js';
import { lawn } from './showroom.js';
import { mine, refit, portrait, WARDROBE, slotColor, FIG } from './figures.js';

export const MOST = 6; // looks saved per unit
// Every shape and colour is unlocked once, for good. A colour or banner then works for every unit, on any part.
// Skin colours, and leaving something off, are always free.
// Every colour costs the same; the more detailed a shape is, the more it costs (the prices are in figures.js).
const COLOR = 10, shapes = {}; for (const k in WARDROBE) for (const [p, , c] of WARDROBE[k].parts) for (const [v, , n] of c) shapes[`${k}:${p}:${v}`] = n;
const cost = (k, p, v) => /^#/.test(v) ? COLOR : shapes[`${k}:${p}:${v}`] || 0;
let paid = new Set(), trial = {}; // trial: things being tried on together, not saved until they are paid for
const name = (k, p, v) => /^#/.test(v) ? v : flagged(p) ? `${p}:${v}` : `${k}:${p}:${v}`;
const owns = (k, p, v) => v == null || p === 'skin' || !cost(k, p, v) || paid.has(name(k, p, v));
const worn = () => ({ ...now().fit, ...trial }), trying = () => Object.keys(trial).length > 0;
const bill = f => { let n = 0; const seen = new Set(); for (const p in f) { const id = name(unit, p, f[p]); if (!owns(unit, p, f[p]) && !seen.has(id)) { seen.add(id); n += cost(unit, p, f[p]); } } return n; };
// Prizes cannot be bought: they come from daily rewards.
const tag = c => c === Infinity ? '<span class="prizeTag">Daily reward</span>' : `<span class="silver"><em></em>${c}</span>`;
export function award(ids) { for (const x of ids) paid.add(x); keepIt(); } export const holds = id => paid.has(id);
let unit = 'recruit', slot = 'main', at = 0, before = null, pop = false, keepIt = () => {};
const COLORS = { skin: ['#f0c9a4', '#d9b08c', '#b98258', '#8a5a3a', '#5e3d2a', '#94a68b', '#8fa8c8'], '': ['#efe5cd', '#2b2830', '#a93434', '#d9762c', '#e0b43c', '#4f8a4a', '#2f9a92', '#4a78c8', '#7a4fb0', '#cf6aa8', '#8a5a34', '#8f959f'] };
const swatches = () => COLORS[slot] || COLORS[''], hex = v => /^#[0-9a-f]{6}$/i.test(v);
const GONE = Object.fromEntries([['recruit', { band: 3, cap: 3, straw: 4, pot: 5, bucket: 6, horns: 8 }], ['nurse', { cap: 3, scarf: 4, flower: 9, halo: 12 }]].flatMap(([k, l]) => Object.entries(l).map(([v, n]) => [`${k}:lead:${v}`, n])).concat([['knight:helm:horn', 8], ['knight:helm:wing', 11], ['knight:lead:horn', 10], ['knight:lead:wing', 13]])); // helmets that were for sale once
const blank = () => ({ on: true, fit: {} }), looks = (k = unit) => mine.sets[k] || [blank()], now = () => looks()[at] || looks()[0];
// Only keep what the wardrobe itself could have made.
function clean(k, s) { const f = {}; for (const [p, , c] of WARDROBE[k].parts) if (c.some(([v]) => v === s?.[p])) f[p] = s[p]; for (const [p] of WARDROBE[k].colors) if (hex(s?.[p])) f[p] = s[p]; return f; }
export function load(store) {
  keepIt = () => { store.set('outfits', JSON.stringify(mine.sets)); store.set('paints', JSON.stringify([...paid])); };
  try {
    const s = JSON.parse(store.get('outfits', 'null')), old = s ? {} : JSON.parse(store.get('looks', '{}')); // before looks could be saved, each unit had just one
    for (const k in WARDROBE) { const l = s ? (Array.isArray(s[k]) ? s[k].slice(0, MOST).map(x => ({ on: !!x?.on, fit: clean(k, x?.fit) })) : []) : old[k] ? [{ on: true, fit: clean(k, old[k]) }] : []; if (l.length) mine.sets[k] = l; }
  } catch { /* start afresh */ }
  try {
    const s = JSON.parse(store.get('paints', 'null')); if (Array.isArray(s)) paid = new Set(s.filter(x => typeof x === 'string' && x.length < 40));
    else { for (const k in mine.sets) for (const x of mine.sets[k]) for (const p in x.fit) if (!owns(k, p, x.fit[p])) paid.add(name(k, p, x.fit[p])); keepIt(); } // what was already in use when prices came in stays unlocked
    for (const [id, n] of Object.entries(GONE)) if (paid.delete(id)) { refund(n); keepIt(); } // no longer sold: what was paid comes back
    if (paid.delete('knight:helm:crown')) { refund(9); keepIt(); } // the cavalry crown is gone: its price comes back
  } catch { /* none unlocked */ }
  refit();
}
const current = () => now(), own = (k = unit) => mine.sets[k] ||= [blank()], fit = () => own()[at].fit;
function changed() { before = null; for (const k in mine.sets) { const l = mine.sets[k]; if (l.length === 1 && l[0].on && !Object.keys(l[0].fit).length) delete mine.sets[k]; } refit(); keepIt(); }
const shown = p => (WARDROBE[unit].parts.find(x => x[0] === p)[2].find(([v]) => v === worn()[p]) || [, 'Mixed'])[1];
const many = () => (UNITS[unit].many || UNITS[unit].name + 's').toLowerCase();

const BANNER = new Set(['flag', 'sign', 'pat', 'pole', 'flagC', 'signC', 'patC']); function flagged(p) { return BANNER.has(p); }
export function open() {
  const w = WARDROBE[unit], l = looks(), f = worn(), on = l.filter(x => x.on).length; if (!w.colors.some(([k]) => k === slot)) slot = w.colors[0][0];
  const rows = l => l.map(([p, name]) => `<div class="part"><span>${name}</span><button data-a="part" data-k="${p}" data-d="-1" aria-label="Previous ${name.toLowerCase()}">&#8249;</button><b class="${owns(unit, p, f[p]) ? '' : 'shut'}">${shown(p)}${owns(unit, p, f[p]) ? '' : tag(cost(unit, p, f[p]))}</b><button data-a="part" data-k="${p}" data-d="1" aria-label="Next ${name.toLowerCase()}">&#8250;</button></div>`).join(''), slots = l => l.map(([k, name]) => `<button data-a="slot" data-k="${k}" class="${k === slot ? 'on' : ''}" aria-pressed="${k === slot}"><i style="background:${slotColor(unit, k, f)}"></i>${name}</button>`).join(''),
    mixer = () => `<div class="swatches">${swatches().map(c => `<button data-a="tint" data-c="${c}" style="background:${c}" class="${f[slot] === c ? 'on' : ''} ${owns(unit, slot, c) ? '' : 'shut'}" aria-label="Color ${c}${owns(unit, slot, c) ? '' : ', locked'}"></button>`).join('')}<button data-a="tint" data-c="" class="plain ${f[slot] ? '' : 'on'}">Usual</button></div>
    <p>Or slide your finger here to mix your own:</p><div id="pad" role="img" aria-label="Color mixer"><s hidden></s></div>`;
  const has = w.parts.some(x => flagged(x[0])), body = {
    outfit: () => `<p>Try on anything for free, then unlock what you like.${w.parts.some(x => x[0] === 'gem') ? ' A magic stone changes how attacks look, not how strong they are.' : ''}</p>${rows(w.parts.filter(x => !flagged(x[0]) && x[0] !== 'lead'))}${helmets(w, f)}`,
    colors: () => `<div class="slots">${slots(w.colors.filter(x => !flagged(x[0])))}</div>${mixer()}${slot === 'main' && !trying() ? '<button class="big" data-a="same">Use this color for every unit</button>' : ''}`,
    banner: () => `${rows(w.parts.filter(x => flagged(x[0])))}<div class="slots">${slots(w.colors.filter(x => flagged(x[0])))}</div>${mixer()}`,
    saved: () => `<div class="looks">${l.map((x, i) => `<button data-a="wear" data-i="${i}" class="${i === at ? 'on' : ''} ${x.on ? 'live' : ''}" aria-pressed="${i === at}" aria-label="Look ${i + 1}, ${x.on ? 'active' : 'not active'}"><canvas width="104" height="112"></canvas><b>${i + 1}</b></button>`).join('')}${l.length < MOST ? '<button data-a="fresh" class="add" aria-label="Add a look">+<small>New look</small></button>' : ''}</div>
    <button class="big ${now().on ? '' : 'go'}" data-a="live">${now().on ? `Look ${at + 1} is active. Tap to turn off` : `Activate look ${at + 1}`}</button><p>${on > 1 ? `New ${many()} wear one of your ${on} active looks at random.` : on ? `All your ${many()} wear the active look. Activate more to mix them.` : `No look is active, so ${many()} wear the usual mix.`}</p>${l.length > 1 ? `<button class="big" data-a="scrap">Delete look ${at + 1}</button>` : `<button class="big" data-a="undress" ${Object.keys(now().fit).length ? '' : 'disabled'}>Reset this look</button>`}`,
  };
  if (tab === 'banner' && !has) tab = 'outfit'; if (tab === 'colors' && flagged(slot)) slot = w.colors[0][0]; if (tab === 'banner' && !flagged(slot)) slot = w.colors.find(x => flagged(x[0]))[0];
  return `<header><button class="flat" data-a="home">Back</button><h2>Wardrobe</h2><button class="flat" data-a="looks">Building looks</button>${purse()}</header>
    <div class="closet"><div class="scroll" id="who2">${Object.keys(WARDROBE).map(k => `<button data-a="dress" data-k="${k}" class="${k === unit ? 'on' : ''}" aria-pressed="${k === unit}"><img src="${face(k)}" alt=""><span>${UNITS[k].name}</span></button>`).join('')}</div>
    <div class="glass"><canvas id="model" width="440" height="520" aria-label="${UNITS[unit].name}"></canvas><div class="dice">${dice()}</div></div>
    <div class="paper"><div class="tabs">${Object.entries({ outfit: 'Outfit', colors: 'Colors', banner: 'Banner', saved: 'Saved' }).filter(([k]) => k !== 'banner' || has).map(([k, n]) => `<button data-a="fitTab" data-k="${k}" class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div><div class="scroll" id="fit" data-tab="${tab}">${body[tab]()}</div></div></div>`;
}
let tab = 'outfit';
// Each unit's picture in the list: itself, as it is dressed now.
const faces = {};
function face(k) {
  const f = (mine.sets[k]?.find(x => x.on) || mine.sets[k]?.[0])?.fit || {}, id = JSON.stringify(f); if (faces[k]?.id === id) return faces[k].url;
  const c = document.createElement('canvas'), F = FIG[k], z = F.big ? 50 : F.hoof || F.wide ? 52 : 88; c.width = 132; c.height = 116; const g = c.getContext('2d'); g.translate(F.hoof ? 58 : 62, 108); g.scale(z, z); mine.show = f; portrait(g, k, mine.team); mine.show = null; return (faces[k] = { id, url: c.toDataURL() }).url;
}
// The commander's helmet folds out: every kind this unit has, made grander. While it is open the model is the commander.
const helmets = (w, f) => { const l = w.parts.find(x => x[0] === 'lead')?.[2]; if (!l) return ''; const now = l.find(([v]) => v === f.lead)?.[1] || 'Standard';
  return `<button class="fold ${pop ? 'on' : ''}" data-a="fold" aria-expanded="${pop}"><b>Commander's helmet</b><span>${now}</span><i>${pop ? '&#9652;' : '&#9662;'}</i></button>${pop ? `<div class="picks">${[[undefined, 'Standard'], ...l].map(([v, n]) => { const o = owns(unit, 'lead', v); return `<button data-a="crest" ${v ? `data-v="${v}"` : ''} class="${f.lead === v ? 'on' : ''} ${o ? '' : 'shut'}" aria-pressed="${f.lead === v}">${n}${o ? '' : tag(cost(unit, 'lead', v))}</button>`; }).join('')}</div>` : ''}`; };
// Under the model: the price of everything being tried on, or the dice.
export function dice() {
  if (!trying()) return `<button class="flat" data-a="chance">Randomize</button>${before ? '<button class="flat" data-a="undo">Undo</button>' : ''}`;
  const n = bill(trial), short = save.silver < n;
  return `<button class="flat hot wide" data-a="unlock" ${short ? 'disabled' : ''}>${n === Infinity ? 'Comes from daily rewards' : `${short ? 'Not enough silver' : 'Unlock'} <span class="silver"><em></em>${n}</span>`}</button><button class="flat" data-a="chance">Randomize</button><button class="flat" data-a="back">Put back</button>`;
}
// Chooses one thing: kept at once if it is unlocked, otherwise tried on.
function put(p, v) { if (owns(unit, p, v)) { delete trial[p]; if (v === undefined) delete fit()[p]; else fit()[p] = v; changed(); } else { trial[p] = v; refit(); } }
const any = l => l[Math.floor(Math.random() * l.length)];
export const act = {
  // A random outfit is only tried on if any of it is still locked.
  chance: () => { const f = {}, w = WARDROBE[unit]; for (const [p, , c] of w.parts) f[p] = any(c.filter(x => x[2] < Infinity || owns(unit, p, x[0])))[0]; for (const [p] of w.colors) f[p] = any(COLORS[p] || COLORS['']); while (f.signC && f.signC === f.flagC) f.signC = any(COLORS['']); if (bill(f)) { trial = f; refit(); return; } const old = { ...fit() }; trial = {}; own()[at].fit = f; changed(); before = old; },
  back: () => { trial = {}; refit(); },
  unlock: () => { if (!trying() || !spend(bill(trial))) return; const old = { ...fit() }; for (const p in trial) if (!owns(unit, p, trial[p])) paid.add(name(unit, p, trial[p])); Object.assign(fit(), trial); trial = {}; changed(); before = old; },
  undo: () => { own()[at].fit = before; before = null; changed(); },
  dress: d => { unit = d.k; at = 0; before = null; },
  wear: d => { at = +d.i; before = null; },
  // A new look starts as a copy of the one on show, so it can be varied.
  fresh: () => { const l = own(); if (l.length >= MOST) return; l.push({ on: true, fit: { ...l[at].fit } }); at = l.length - 1; changed(); },
  live: () => { const x = own()[at]; x.on = !x.on; changed(); },
  scrap: () => { const l = own(); if (l.length < 2) return; l.splice(at, 1); at = Math.max(0, at - 1); changed(); },
  part: d => { const c = [undefined, ...WARDROBE[unit].parts.find(x => x[0] === d.k)[2].map(x => x[0])], v = c[(c.indexOf(worn()[d.k]) + +d.d + c.length) % c.length]; put(d.k, v); },
  fold: () => { pop = !pop; },
  fitTab: d => { tab = d.k; },
  crest: d => put('lead', d.v || undefined),
  slot: d => { slot = d.k; },
  tint: d => put(slot, d.c || undefined),
  undress: () => { own()[at].fit = {}; changed(); },
  same: () => { const c = now().fit.main; for (const k in WARDROBE) for (const x of own(k)) if (c) x.fit.main = c; else delete x.fit.main; changed(); },
};
for (const k of ['undo', 'dress', 'wear', 'fresh', 'live', 'scrap', 'undress']) { const f = act[k]; act[k] = d => { if (trying()) act.back(); f(d); }; } // these put back whatever was being tried on
// The mixer: left to right is the hue (greys at the far left), top to bottom is light to dark.
export function mix(x, y) {
  x = Math.max(0, Math.min(1, x)); y = Math.max(0, Math.min(1, y)); const l = 0.92 - y * 0.82, s = x < 0.08 ? 0 : 0.68, h = (x - 0.08) / 0.92 * 12, a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + h) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }, c = '#' + f(0) + f(8) + f(4);
  put(slot, c); thumbs();
  return c;
}
// Small pictures of the saved looks.
export function thumbs() {
  document.querySelectorAll('.looks canvas').forEach((cv, i) => { const x = looks()[i], g = cv.getContext('2d'), f = FIG[unit], z = f.big ? 46 : f.hoof || f.wide ? 47 : 82; if (!x) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 104, 112); g.translate(f.hoof ? 44 : 48, 104); g.scale(z, z); mine.show = x.fit; portrait(g, unit, mine.team); mine.show = null; });
}
export const showing = () => slot;
// The figure turns, walks and strikes. Anything left on "Mixed" changes every few seconds.
export function animate(cv) {
  const px = Math.min(2, devicePixelRatio || 1); cv.width = Math.max(200, Math.round(cv.clientWidth * px)); cv.height = Math.max(200, Math.round(cv.clientHeight * px)); const g = cv.getContext('2d'), t0 = performance.now(), foot = (cv.parentElement.querySelector('.dice')?.offsetHeight || 50) * px, k = Math.min(cv.width / 400, (cv.height - foot) / 470), floor = cv.height - foot - 26 * k, land = lawn(cv.width, cv.height);
  const frame = now => {
    if (!cv.isConnected) return; const t = (now - t0) / 1000, round = Math.floor(t / 3.2), p = t % 3.2, f = FIG[unit], z = f.big ? 120 : f.hoof ? 135 : 195;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(land, 0, 0); g.translate(cv.width / 2 - (f.hoof ? 24 : f.big ? 0 : 20) * k, floor); g.scale(z * k, z * k);
    mine.show = worn(); World.prototype.unit.call(null, g, { plain: !pop, id: round + 3, k: unit, o: mine.team, u: true, rx: 0, ry: 0, face: 1, ph: 0, hp: 1, max: 1, fl: 0, hurt: -999, moving: p < 1.1, swing: p > 1.5 ? now - (p - 1.5) * 1000 : 0 }, now); mine.show = null; requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// A prize as a small picture: the unit wearing it, or the banner it goes on.
const pieces = {};
export function piecePic({ on, ids }) {
  const [k, p, v] = ids[0].split(':'); if (pieces[ids[0]]) return pieces[ids[0]]; const c = document.createElement('canvas'); c.width = c.height = 144; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  if (k === 'sign') { g.translate(122, 30); g.scale(130, 130); flagOn(g, { shape: 'square', sign: p, c: '#7a1f2c', s: '#f3dca2' }, 0, 0, 0.8, () => 0); } else { g.translate(64, 138); { const z = p === 'staff' ? 96 : p === 'bow' || p === 'top' ? 114 : 124; g.scale(z, z); }; mine.show = { [p]: v }; portrait(g, on, mine.team); mine.show = null; }
  return pieces[ids[0]] = c.toDataURL();
}
