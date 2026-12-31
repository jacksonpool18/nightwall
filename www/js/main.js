import { rig } from './rigs.js';
import { hosted, keepFresh, checkNew } from './install.js';
import { SERVER, VERSION } from './config.js';
import { WORKS, WORK_KEYS, WORK_MAX, GROW, growth, CREWS, nextCrew, OMENS, OMEN_KEYS, priceOf, RIG, SPELL_KEYS, TRAPS, TRAP_KEYS, HAND, NIGHTS, GUARDS, N, KINDS, UNITS, BUILDINGS, TECH, TECH_KEYS, TECH_MAX, techStat, SPELLS, DAY, NIGHT, isResource, SIDES, sideAngle, edgePoint, Sim, scrap, breakable, salvage, GOLD, ELIXIR, SQUAD, chiefCost } from './sim.js';
import { World } from './render.js';
import { Reel } from './reel.js';
import { Tutorial } from './tutorial.js';
import { LocalGame, OnlineGame, defaultServer, SPEEDS } from './net.js';
import { rigIcon } from './rigs.js';
import { TEAM, icon, me, resetIcons } from './art.js';
import { play, wake, sound, setLevel, tick as airs } from './sound.js';
import * as road from './campaign.js';
import * as closet from './wardrobe.js';
import { redeal } from './figures.js';
import * as eyes from './visuals.js';
import * as daily from './daily.js';
import * as lessons from './lessons.js';
import { undress } from './art.js';
import * as showroom from './showroom.js';

const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const store = { get(k, d) { try { return localStorage.getItem('nw-' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('nw-' + k, v); } catch { /* private mode */ } }, drop(k) { try { localStorage.removeItem('nw-' + k); } catch { /* private mode */ } } };
const stage = $('stage'), cv = $('world'), g = cv.getContext('2d'), menu = $('menu'), hud = $('hud'), mini = $('mini').getContext('2d');
const touch = matchMedia('(pointer: coarse)').matches;
let trapping = null; // the kind of trap your finger is laying
let W = 0, H = 0, dpr = 1, turned = false, game = null, world = null, cardKey = '', placing = null, rallying = false, ask = '', after = '', razing = null, arranging = null, level = store.get('level', store.get('campaign', '') ? 'normal' : 'beginner');
for (const k of Object.keys(sound)) { const v = parseFloat(store.get('vol-' + k, '1')); setLevel(k, v >= 0 && v <= 1 ? v : 1); } if (store.get('sound', '1') === '0' && !store.get('vol-all', '')) setLevel('all', 0); road.load(store); closet.load(store); daily.load(store); eyes.load(store);
daily.paintWith({ piece: r => closet.piecePic(r), skin: showroom.thumb });

// Phones report their new size late, and sometimes in steps, when they are turned. So the game
// measures a full-screen element, again and again, and lays itself out from that alone.
let vw = 0, vh = 0, flip = false;
function resize(force) {
  const b = $('probe').getBoundingClientRect(), w = Math.round(b.width), h = Math.round(Math.min(b.height, innerHeight || b.height)), d = eyes.sharp(Math.min(2, devicePixelRatio || 1));
  if (!w || !h || (!force && w === vw && h === vh && d === dpr)) return;
  if ((w > h) !== (vw > vh)) flip = false; // the phone itself was turned
  vw = w; vh = h; dpr = d; turned = (touch && h > w) !== flip; W = turned ? h : w; H = turned ? w : h;
  stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.transform = turned ? `translateX(${vw}px) rotate(90deg)` : 'none';
  for (const [c, on] of [['turned', turned], ['short', H <= 380], ['mid', W <= 700], ['narrow', W <= 560]]) stage.classList.toggle(c, on);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); scrollTo(0, 0); if ($('road')) campaign();
}
addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0); });
const settle = () => { resize(); for (const t of [60, 200, 450, 900, 1600]) setTimeout(() => resize(), t); };
for (const t of ['resize', 'orientationchange', 'pageshow', 'focus']) addEventListener(t, settle);
window.visualViewport?.addEventListener('resize', settle); document.addEventListener('visibilitychange', settle);
new ResizeObserver(() => resize()).observe($('probe')); resize();
const at = e => turned ? [e.clientY, vw - e.clientX] : [e.clientX, e.clientY]; // screen point -> stage point

// --- the battles behind the menu -----------------------------------------------
let reel = null;
const scene = () => (reel ||= new Reel()).world;

// --- the match you are in, kept on the phone ------------------------------------
const kept = () => { try { const d = JSON.parse(store.get('match', 'null')); return d?.match && d.about ? d : null; } catch { return null; } };
function keepMatch() { // whenever you pause, leave, or put the phone away, and now and then in between
  if (!game?.solo || tut || game.done || game.sim.over || !world?.s) return; const s = game.sim, at = s.phase === 'night' ? `night ${s.night}` : `day ${s.night + 1}`;
  store.set('match', JSON.stringify({ ...game.save(), cam: [world.cam.x, world.cam.y, world.cam.z], about: `${game.mission ? game.mission.name : `Free play, ${LEVEL[game.level]}`}, ${at}` }));
}
setInterval(() => { if (game && !game.still) keepMatch(); }, 15000);
function comeBack() {
  const d = kept(); let gm = null; try { gm = d && LocalGame.load(d); } catch { /* from a version too different to read */ }
  if (!gm) { store.drop('match'); home(); show('<h2>Sorry</h2><p>That game could not be opened. Your silver and progress are safe.</p><button class="big go" data-a="home">Main menu</button>'); return; }
  if (gm.mission && !gm.mission.daily) road.choose(gm.mission.i); begin(gm, 0); if (d.cam) [world.cam.x, world.cam.y, world.cam.z] = d.cam; arrange();
}
let onward = null; // what to start once the saved match may go
function fresh(go) { const d = kept(); if (!d) return go(); onward = go; menu.classList.remove('full'); show(`<h2>Start a new game?</h2><p>You have a saved game: ${esc(d.about)}. A new game takes its place.</p><button class="big go" data-a="comeBack">Return to the keep</button><button class="big" data-a="replace">Start a new game</button><button class="big" data-a="home">Main menu</button>`); }

// --- screens -------------------------------------------------------------------
const show = (html, shade) => { menu.hidden = false; menu.classList.remove('full'); menu.classList.toggle('shade', !!shade); menu.innerHTML = `<div class="panel">${html}</div>`; };
function home() {
  keepMatch(); checkNew(); tut = null; if (game) game.leave(); game = null; world = scene(); hud.hidden = true; me.team = 0; resetIcons();
  const saved = kept(), fresh = !saved && !store.get('taught', '') && !road.save.done && !Object.values(road.save.best).some(Boolean); // first time here: offer the lesson first
  show(`<h1>Nightwall</h1><p>Build by day. Hold the keep by night.</p>
    ${saved ? `<button class="big go" data-a="comeBack">Return to the keep<small>${esc(saved.about)}</small></button>` : ''}${fresh ? '<button class="big go" data-a="lessons">New here? Learn to play (2 min)</button>' : ''}<div class="pair"><button class="big ${fresh || saved ? '' : 'go'}" data-a="campaign">Campaign</button><button class="big ${fresh || saved ? '' : 'go'}" data-a="free">Free play</button></div>
    <div class="pair"><button class="big ${daily.waiting() ? 'dot' : ''}" data-a="daily">Daily${daily.waiting() ? '<small>Reward ready</small>' : ''}</button><button class="big" data-a="lessons">Tutorial${daily.save.lessons.includes('*') ? '' : '<small>Earn rewards</small>'}</button></div>${hosted && !SERVER ? '' : '<button class="big" data-a="online">Play online</button>'}${touch ? '<button class="big" data-a="flip">Rotate the game</button>' : ''}`);
  menu.insertAdjacentHTML('beforeend', `<small class="version">Version ${VERSION}</small><div class="corner">${road.purse()}<button data-a="wardrobe" aria-label="Wardrobe"><svg viewBox="0 0 32 32" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.6 9.2a3.6 3.6 0 1 1 5 3.2c-1 .5-1.6 1-1.6 2.3L28 22.6c1.5 1 .9 2.9-.9 2.9H4.9c-1.800 0-2.400-1.900-.9-2.900L16 14.700"/></svg><span>Wardrobe</span></button><button data-a="settings" aria-label="Settings"><svg viewBox="0 0 32 32" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 9h13M25 9h3M4 23h3M15 23h13"/><circle cx="21" cy="9" r="3.600"/><circle cx="11" cy="23" r="3.600"/></svg><span>Settings</span></button></div>`);
}
const LEVEL = { beginner: 'Beginner', easy: 'Easy', normal: 'Medium', hard: 'Hard', brutal: 'Extra hard', doom: 'Impossible' };
const ABOUT = { beginner: 'Few monsters, soft hits, longer days', easy: 'Smaller waves', normal: 'The full waves', hard: 'Huge waves', brutal: 'Even bigger waves', doom: 'You will probably lose' };
// One slider with a stop for each difficulty. Only the chosen one is spelled out, so there is room for more on a small phone.
const dial = () => `<div class="dial"><div class="top"><b></b><span></span></div><div class="slide" role="slider" tabindex="0" aria-label="Difficulty" aria-valuemin="0" aria-valuemax="${Object.keys(LEVEL).length - 1}">${Object.keys(LEVEL).map((_, i, l) => `<s style="--at:${i / (l.length - 1)}"></s>`).join('')}<u></u></div><p class="odds"></p></div>`;
function wireDial(pays) {
  const box = menu.querySelector('.dial'), el = box.querySelector('.slide'), ks = Object.keys(LEVEL), last = ks.length - 1; let held = null;
  const draw = () => {
    const i = ks.indexOf(level), P = road.PRIZE[level], [n, won] = road.save.tally[level], best = road.save.best[level]; el.style.setProperty('--v', i / last); el.setAttribute('aria-valuenow', i); el.setAttribute('aria-valuetext', LEVEL[level]); box.dataset.v = level;
    box.querySelector('b').textContent = LEVEL[level]; box.querySelector('.top span').textContent = ABOUT[level];
    box.querySelector('.odds').innerHTML = pays ? `<span>Win rate</span><strong>${road.ODDS[level]}%</strong><small>roughly, in our tests</small><span>Yours</span><strong>${n ? Math.round(won / n * 100) + '%' : '-'}</strong><small>${n ? `${won} of ${n} game${n > 1 ? 's' : ''}` : 'no games yet'}</small><span>Silver</span><strong><em></em>${P.first}</strong><small>night 1, then ${P.more} more each${best ? `. Best: ${best} night${best > 1 ? 's' : ''}` : ''}</small>` : '';
  };
  const go = i => { const k = ks[Math.max(0, Math.min(last, i))]; if (k === level) return; level = k; store.set('level', level); play('tap'); draw(); };
  const drag = e => { const b = el.getBoundingClientRect(), len = turned ? b.height : b.width, d = turned ? e.clientY - b.top : e.clientX - b.left; go(Math.round((d - 16) / (len - 32) * last)); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); wake(); held = e.pointerId; try { el.setPointerCapture(held); } catch { /* lifted already */ } drag(e); });
  el.addEventListener('pointermove', e => { if (e.pointerId === held) drag(e); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { held = null; });
  el.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); go(ks.indexOf(level) + d); } }); draw();
}
function free() {
  game = null; hud.hidden = true; if (!world?.still) world = scene();
  show(`<h2>Free play</h2><p>Every building is unlocked and the nights never end. Hold out for ${NIGHTS} to count it as a win.</p>${dial()}
    <div class="pair"><button class="big" data-a="home">Back</button><button class="big go" data-a="solo">Play</button></div>`); wireDial(true);
}
// Screens that fill the stage. Their long parts are dragged by our own code, because a phone
// does not scroll the right way inside a stage that is turned on its side.
function full(html) { menu.hidden = false; menu.classList.remove('shade'); menu.classList.add('full'); menu.innerHTML = html; }
function campaign() {
  if (game) { game.leave(); game = null; } tut = null; hud.hidden = true; me.team = 0; resetIcons();
  full(road.road(H - 150)); road.paintRoad(menu.querySelector('canvas'), H - 150, Math.min(dpr, 2)); $('road').scrollLeft = 190 + road.picked() * 190 - W / 2; dragScroll($('road'), true);
}
function prepare() { const y = $('kit')?.scrollTop || 0; if (game) { game.leave(); game = null; } hud.hidden = true; me.team = 0; full(road.prepare()); $('kit').scrollTop = y; dragScroll($('kit')); }
function boons() { const y = $('kit')?.scrollTop || 0; full(road.boons()); $('kit').scrollTop = y; dragScroll($('kit')); }
function shop() { full(road.shop()); dragScroll($('shop')); }
function dailyScreen() { const y = $('gifts')?.scrollTop; if (game) { game.leave(); game = null; } tut = null; hud.hidden = true; me.team = 0; full(daily.screen()); const l = $('gifts'), now = l.querySelector('.now'); l.scrollTop = y ?? (now ? Math.max(0, now.offsetTop - 60) : 0); dragScroll(l); dragScroll(menu.querySelector('.daily section')); }
function looks() { const y = $('kit')?.scrollTop || 0; full(daily.looks()); $('kit').scrollTop = y; dragScroll($('kit'));
  const v = $('view'), narrow = W <= 560, k = Math.min(dpr, 2), rack = menu.querySelector('.paper'), plate = menu.querySelector('.plate'); v.width = Math.round(W * k); v.height = Math.round(H * k); const [id, part] = daily.seen();
  showroom.stand(v, id, part, narrow ? [0.04, 62 / H, 0.96, 1 - (rack.offsetHeight + plate.offsetHeight + 18) / H] : [0.03, 58 / H, 1 - (rack.offsetWidth + 12) / W, 1 - (plate.offsetHeight + 20) / H]); }
function lessonMenu() { if (game) { game.leave(); game = null; } tut = null; hud.hidden = true; me.team = 0; resetIcons(); full(lessons.menu()); dragScroll($('kit')); }
let reading = '';
function lesson(k) { reading = k; if (k === 'basics') return fresh(() => startTutorial(1)); if (k === 'walls') return fresh(() => startTutorial(2)); full(lessons.page(k, 0)); dragScroll($('kit')); }
// What finishing a section pays, as a line of text; empty when it paid before.
function passed(k) { const r = daily.learned(k, lessons.ALL); return r ? `<p class="won"><span class="silver">Reward: <em></em>${r.pay.silver}</span></p>${r.prize ? `<p>You finished the whole tutorial and won the <b class="up">${daily.words(r.prize)}</b>!</p>` : ''}` : ''; }
const again = f => { const y = $('kit')?.scrollTop || 0; f(); if ($('kit')) $('kit').scrollTop = y; };
function wardrobe() {
  const row = $('who2')?.scrollLeft || 0, was = $('fit')?.dataset.tab, y = [$('who2')?.scrollTop || 0, $('fit')?.scrollTop || 0]; me.team = 0; full(closet.open()); $('who2').scrollTop = y[0]; $('who2').scrollLeft = row; $('fit').scrollTop = $('fit').dataset.tab === was ? y[1] : 0; dragScroll($('who2'), W <= 560); dragScroll($('fit')); closet.thumbs(); closet.animate($('model'));
  const pad = $('pad'); if (!pad) return; const dot = pad.firstElementChild, pickAt = e => { const r = pad.getBoundingClientRect(), x = turned ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width, v = turned ? (r.right - e.clientX) / r.width : (e.clientY - r.top) / r.height, c = closet.mix(x, v); dot.hidden = false; dot.style.left = Math.max(0, Math.min(1, x)) * 100 + '%'; dot.style.top = Math.max(0, Math.min(1, v)) * 100 + '%'; dot.style.background = c; menu.querySelector('.dice').innerHTML = closet.dice(); for (const b of $('fit').querySelectorAll('.swatches .on')) b.classList.remove('on'); const i = $('fit').querySelector('.slots .on i'); if (i) i.style.background = c; };
  let on = false; pad.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); on = true; try { pad.setPointerCapture(e.pointerId); } catch { /* finger already lifted */ } pickAt(e); }); pad.addEventListener('pointermove', e => { if (on) pickAt(e); }); for (const t of ['pointerup', 'pointercancel']) pad.addEventListener(t, () => { on = false; });
}
let dragged = false;
function dragScroll(el, across) {
  let from = null; const v = e => at(e)[across ? 0 : 1];
  el.addEventListener('pointerdown', e => { if (e.button) return; from = [v(e), across ? el.scrollLeft : el.scrollTop, e.pointerId]; dragged = false; });
  el.addEventListener('pointermove', e => { if (!from || e.pointerId !== from[2]) return; const d = v(e) - from[0]; if (!dragged && Math.abs(d) < 8) return; if (!dragged) { dragged = true; try { el.setPointerCapture(e.pointerId); } catch { /* finger already lifted */ } } if (across) el.scrollLeft = from[1] - d; else el.scrollTop = from[1] - d; });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { from = null; setTimeout(() => { dragged = false; }); });
  if (across) el.addEventListener('wheel', e => { el.scrollLeft += e.deltaY + e.deltaX; e.preventDefault(); }, { passive: false });
}
function how() {
  show(`<h2>How to play</h2><p>Left thumb moves the view. The bar along the bottom picks your units, builds and trains, so you never have to hunt for anyone.</p><p>Tap Select all for your whole army. Attack goes for the closest enemy or your rally point. Defend guards the main fort or your rally point. Tap your keep to set that point. You can also tap any spot or enemy yourself.</p><p>Pick your collectors, use the two handles to split them between gold, wood and elixir, then tap Collect. Mages and warlocks are paid for with elixir, from the pink springs. Auto collectors gather by themselves: place one on gold for a drill, on trees for a sawmill, or on elixir for a pump. Each gathers 250, then wears out, and monsters leave it alone.</p><p>In free play you pick a bonus after every third night. In the campaign, one late night is a surprise: fog, a blood moon, or a single kind of monster.</p><p>Tap Upgrade for things that help your whole base: a stronger keep, walls and towers, faster collectors, builders and training, and more room. Tap a single tower to add a second archer or mage, then fire or frost.</p><p>Ready early? Tap the moon next to the clock twice to skip the rest of the day.</p><p>On the map, blue blips are you, green are friends, red are monsters. Everyone can walk through trees, and building on them clears them. Demolish removes trees, ore and your own buildings, and gives materials back. Red edges show where the next attack comes from. A lure lantern draws nearby monsters to it.</p><p>Under Build, then Defenses, you can lay spike traps and snares yourself. An engineer from the siege workshop lays stronger ones for free, adds fire pots, and repairs your buildings and machines. Pikemen stop hounds and riders. Monsters attack a stone golem first.</p><p>A medical tent gives you nurses and medipacks. A spell altar gives you five spells. Tap one to see what it does, then tap where to drop it, or tap the X under it to put it away.</p><button class="big" data-a="back">Back</button>`, true);
}
function online(err = '') {
  const srv = store.get('server', '') || defaultServer();
  show(`<h2>Play online</h2>${err ? `<p class="err">${esc(err)}</p>` : '<p>Up to four players defend one keep.</p>'}
    <label for="nm">Your name</label><input id="nm" maxlength="14" autocomplete="off" value="${esc(store.get('name', ''))}">
    ${defaultServer() && !err ? '' : `<label for="sv">Game server address</label><input id="sv" autocomplete="off" autocapitalize="off" placeholder="wss://" value="${esc(srv)}">`}
    ${dial()}<div class="pair"><button class="big" data-a="home">Back</button><button class="big go" data-a="host">New game</button></div>
    <div class="pair"><input id="cd" maxlength="4" placeholder="Code" aria-label="Game code" autocomplete="off" autocapitalize="characters"><button class="big" data-a="join">Join a friend</button></div>`); wireDial(false);
}
function lobby(m) {
  if (m.started) return;
  show(`<h2>Your game</h2><p>Friends join with this code:</p><div class="code">${esc(m.code)}</div><ul class="crew">${m.names.map((n, i) => `<li style="--c:${TEAM[i]}">${esc(n)}${i === m.you ? ' (you)' : ''}</li>`).join('')}</ul>
    ${m.you === 0 ? `<button class="big go" data-a="begin">Start with ${m.names.length} player${m.names.length > 1 ? 's' : ''}</button>` : '<p>Waiting for the host to start.</p>'}<button class="big" data-a="home">Leave</button>`);
}
function connect(hello) {
  const nm = $('nm').value.trim().slice(0, 14) || 'Warden', sv = $('sv')?.value.trim(); store.set('name', nm); if (sv != null) store.set('server', sv);
  const url = sv || store.get('server', '') || defaultServer(); if (!/^wss?:\/\/./.test(url)) return online('Enter a server address that starts with wss://');
  show('<h2>Connecting</h2><button class="big" data-a="home">Cancel</button>');
  const gm = game = new OnlineGame(url, { ...hello, name: nm, level }, { room: m => gm === game && lobby(m), start: x => gm === game && begin(x, x.you), snap: s => gm === game && onSnap(s), error: t => { if (gm !== game) return; const mid = !hud.hidden; game = null; if (mid) { home(); } online(t); }, link: ok => { if (gm === game) offline = !ok; } });
}
// The split slider has two handles. Left of the first is gold, between them wood, right of the second elixir.
// Each is kept as a share of the group, so the split carries over when the number of collectors changes.
let techTip = '', tipKey = ''; // the upgrade tapped last, explained in its own panel
const cuts = (() => { const f = (k, d) => { const v = parseFloat(store.get(k, d)); return v >= 0 && v <= 1 ? v : d; }, a = f('share', 0.5); return [a, Math.max(a, f('share2', 1))]; })();
const split = n => { const a = Math.round(cuts[0] * n), b = Math.max(a, Math.round(cuts[1] * n)); return { gold: a, wood: b - a, elixir: n - b }; };
let offline = false, casting = null, mode = '', tab = 'base', barKey = '', powKey = '';
function begin(gm, my) {
  game = gm; const keep = world; world = new World(gm.map, my); if (keep && !keep.still && keep.seed === world.seed) world.cam = keep.cam;
  me.team = my; redeal(); resetIcons(); placing = null; razing = null; trapping = null; arranging = null; hud.classList.remove('arrange'); rallying = false; casting = null; mode = ''; tab = 'base'; tut = null; cardKey = barKey = powKey = ''; offline = false; says = []; seenHints = 0; menu.hidden = true; hud.hidden = false; hud.classList.remove('night');
  world.cam.z = Math.max(28, Math.min(46, H / 11)); { const h = home0(); if (h) { world.cam.x = h[0]; world.cam.y = h[1] + 1; } }
}
const keeps = () => [...world.ents.values()].filter(e => e.k === 'keep').map(e => [e.x + 2, e.y + 2]), home0 = () => game.sim ? [game.sim.keep.x + 2, game.sim.keep.y + 2] : [N / 2, N / 2];
// Where to stand to meet an attack from side d: a few steps out from the keep it reaches first.
const guard = d => { const [ex, ey] = edgePoint(sideAngle(d), N / 2 - 1), [kx, ky] = keeps().sort((a, b) => Math.hypot(a[0] - ex, a[1] - ey) - Math.hypot(b[0] - ex, b[1] - ey))[0] || [N / 2, N / 2], a = Math.atan2(ey - ky, ex - kx); return [kx + Math.cos(a) * 7.5, ky + Math.sin(a) * 7.5]; };
// --- tutorial: optional, started from the home menu ----------------------------
let tut = null;
function startTutorial(part = 1) {
  store.drop('match');
  begin(new LocalGame('easy', 7), 0);
  tut = new Tutorial({ sim: game.sim, get world() { return world; }, get mode() { return mode; }, get tab() { return tab; }, get placing() { return placing; }, get casting() { return casting; }, get sure() { return sure(); },
    army: () => { const l = army(); return l.length && l.every(e => world.sel.has(e.id)); }, stopAll() { placing = null; casting = null; world.aim = null; choose([]); } }, part);
}
const toStage = r => turned ? [r.top, vw - r.right, r.height, r.width] : [r.left, r.top, r.width, r.height];
// The moon next to the clock: ends the day early. It asks for a second tap, because there is no way back.
let sureTill = 0;
$('dusk').addEventListener('click', () => {
  if (world.s.ph === 'night') { if (world.s.cl) { play('dawn'); game.cmd({ t: 'dawn' }); } else { play('no'); say('Defeat every monster first'); } return; } // the sun: only once nothing is left to fight
  const now = performance.now(); if (now > sureTill) { sureTill = now + 3000; play('tap'); return; }
  sureTill = 0; if (tut) tut.did.add('dusk'); else game?.cmd({ t: 'dusk' });
});
// Under the clock: stop time, or run it faster. Orders can be given while it stands still.
// The preparation stage: before time starts, everything you brought along lies in the tray at the bottom.
// Tap a card and then the ground; what stands can be dragged. A campaign mission remembers where you put things.
function arrange() { const s = game?.sim; if (!s?.gifted?.length || s.time > 0) return; hold(true); game.stale = true; arranging = { grab: null, on: null }; hud.classList.add('arrange'); goUp(s.gifted); world.cam.z = Math.max(22, Math.min(30, H / 15)); }
const goUp = l => l.filter(g => !g.unit).forEach((g, i) => world.rise(g.ids, 0.15 + i * 0.25)); // brick by brick, with no builders
const brought = w => game.sim.gifted.find(g => g.work === w), boxOf = (g, up = g.up) => { const s = g.unit ? 1 : BUILDINGS[g.kind].size; return up ? [s, s * g.n] : [s * g.n, s]; };
function grab(x, y) { let best = null, bd = 1.2; for (const g of game.sim.gifted) { if (g.out) continue; const [w, h] = boxOf(g), d = Math.hypot(Math.max(g.x - x, 0, x - g.x - w), Math.max(g.y - 1 - y, 0, y - g.y - h)) - (g.unit ? 0.3 : 0); if (d < bd) { bd = d; best = g; } } return best && { g: best, d: bd, from: [best.x, best.y].join(), dx: x - best.x, dy: y - best.y }; }
const shift = (g, x, y, up) => { const was = g.out ? '' : [g.x, g.y, g.up].join(); if (was === [x, y, up].join()) return true; game.cmd({ t: 'shift', w: g.work, x, y, up }); return !g.out && [g.x, g.y, g.up].join() !== was && !play('tap'); };
function putAt(g, x, y, up = g.up) { // its middle goes here, or as close as there is room
  const [w, h] = boxOf(g, up), X = Math.round(x - w / 2), Y = Math.round(y - h / 2), near = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) near.push([i, j]); near.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  if (!near.some(([i, j]) => shift(g, X + i, Y + j, up))) { say(g.kind === 'auto' ? 'Goes on gold, trees or elixir' : 'No room there', true); play('no'); return; }
  if (g.kind !== 'wall') arranging.on = null; if (!g.unit) { world.rise(g.ids); play('built'); }
}
const waiting = () => game.sim.gifted.filter(g => g.out);
function sureSkip() { // some of it still lies in the bar
  const n = {}; for (const g of waiting()) n[trayName(g)] = (n[trayName(g)] || 0) + 1; const free = !game.mission;
  show(`<h2>Skip preparation?</h2><p>Not placed yet: ${Object.entries(n).map(([k, v]) => v > 1 ? `${k} x${v}` : k).join(', ')}.</p><p>You will play this ${free ? 'run' : 'mission'} without ${waiting().length > 1 ? 'them' : 'it'}${free ? ', and the silver is not paid back' : ''}. ${waiting().length < game.sim.gifted.length ? 'Everything you placed stays.' : ''}</p><button class="big go" data-a="keepPlacing">Keep placing</button><button class="big" data-a="skipPrep">Skip and start</button>`, true);
}
function setOut() { if (game.mission) road.settled(game.mission.i, game.sim.gifted); arranging = null; hud.classList.remove('arrange'); world.sel = new Set(); cardKey = barKey = '-'; play('built'); hold(false); }
function hold(on) { if (!game?.solo) return; game.held = on; if (on) for (const e of world.ents.values()) e.moving = false; }
$('halt').addEventListener('click', () => { wake(); play('tap'); hold(!game.held); if (game.held) keepMatch(); });
$('rate').addEventListener('click', () => { wake(); play('tap'); game.speed = SPEEDS[(SPEEDS.indexOf(game.speed) + 1) % SPEEDS.length]; if (game.held) hold(false); });
const sure = () => performance.now() < sureTill;
function coach(dt) { // the instruction panel, and a ring around the thing to tap
  if (tut?.over) return finishTutorial(); // the last step was skipped
  const on = !!tut && !tut.over; $('coach').hidden = !on; $('clock').hidden = on && !tut.step.clock; $('coach').classList.toggle('under', on && !!tut.step.clock); if (!on) { $('ring').hidden = true; return; }
  tut.tick(dt); if (tut.over) { finishTutorial(); return; }
  set('coachN', `Step ${tut.i + 1} of ${tut.steps.length}`); set('coachT', tut.step.done() && !tut.step.hold ? 'Well done!' : tut.step.text());
  const t = tut.step.done() ? null : tut.step.at(), ring = $('ring'); let b = null;
  if (typeof t === 'string') { const e = document.querySelector(t); if (e) { e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); b = toStage(e.getBoundingClientRect()); } } else if (t) { const [x, y] = world.toScreen(t.x, t.y), r = Math.max(26, world.cam.z); b = [x - r, y - r, r * 2, r * 2]; }
  ring.hidden = !b; if (b) { ring.style.transform = `translate(${b[0] - 5}px,${b[1] - 5}px)`; ring.style.width = b[2] + 10 + 'px'; ring.style.height = b[3] + 10 + 'px'; ring.classList.toggle('round', typeof t !== 'string' || t === '#stick'); ring.classList.toggle('drag', t === '#stick'); ring.classList.toggle('spot', typeof t === 'string' && !placing); ring.classList.toggle('low', b[1] + b[3] > H - 70); }
}
function finishTutorial() {
  const part = tut.part, prize = passed(part === 1 ? 'basics' : 'walls'); tut = null; game.paused = true; $('coach').hidden = $('ring').hidden = true; store.set('taught', '1');
  show(`<h2>${part === 1 ? 'You can play now' : 'You know it all'}</h2><p>${part === 1 ? 'That is all you need: gather, build, train, fight. The first mission is easy, and you can pause any time.' : 'In free play the nights never end, so hold out as long as you can. Start on Beginner.'}</p>${prize}<button class="big go" data-a="campaign">${road.save.done ? 'Campaign' : 'Play the first mission'}</button>${part === 1 ? '<button class="big" data-a="lesson2">Learn more: walls and upgrades (3 min)</button>' : '<button class="big" data-a="free">Free play</button>'}<button class="big" data-a="lessons">More to learn</button><button class="big" data-a="home">Main menu</button>`, true);
}
$('skip').addEventListener('click', () => { if (!tut) return; play('tap'); tut.next(); });
function paused() {
  if (game?.solo) game.paused = true;
  show(`<h2>${game?.solo ? 'Paused' : 'Menu'}</h2>${game?.solo ? '' : `<p>The battle goes on. Game code: ${esc(game.code)}</p>`}<button class="big go" data-a="resume">Return to the keep</button><div class="pair"><button class="big" data-a="sounds">Sound</button><button class="big" data-a="visuals">Visuals</button></div><button class="big" data-a="how">Quick guide</button>${touch ? '<button class="big" data-a="flip">Rotate the game</button>' : ''}<button class="big" data-a="home">${game?.solo && !tut ? 'Save and leave' : 'Leave the game'}</button>`, true); keepMatch();
}
// The sound section of the pause menu. The sliders are our own, because a phone gets its built-in ones
// wrong while the game is turned on its side.
const LEVELS = { all: ['Overall', 'Everything at once'], fx: ['Sounds', 'Battle, voices, buttons'], music: ['Music', 'Day and night tunes'], ambience: ['Nature', 'Wind, birds, crickets'] };
function sounds() {
  const row = ([k, [name, info]]) => `<div class="level"><span><b>${name}</b><small>${info}</small></span><div class="slide" data-k="${k}" role="slider" tabindex="0" aria-label="${name}" aria-valuemin="0" aria-valuemax="100"><i></i><u></u></div><output></output></div>`;
  show(`<h2>Sound</h2>${Object.entries(LEVELS).map(row).join('')}<button class="big go" data-a="unpause">Done</button>`, true);
  wireLevels(k => sound[k], (k, v) => { setLevel(k, v); store.set('vol-' + k, sound[k]); }, k => { if (k === 'fx' || k === 'all') play('steelpick'); }); // hear the new level
}
function wireLevels(get, set, after) {
  for (const el of menu.querySelectorAll('.level .slide')) {
    const k = el.dataset.k, draw = () => { const v = Math.round(get(k) * 100); el.style.setProperty('--v', get(k)); el.setAttribute('aria-valuenow', v); el.nextElementSibling.textContent = v ? v + '%' : k === 'detail' ? 'Low' : 'Off'; };
    const put = v => { set(k, Math.max(0, Math.min(1, Math.round(v * 20) / 20))); draw(); }; let held = null;
    const drag = e => { const b = el.getBoundingClientRect(), len = turned ? b.height : b.width, d = turned ? e.clientY - b.top : e.clientX - b.left; put((d - 16) / (len - 32)); };
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); wake(); held = e.pointerId; try { el.setPointerCapture(held); } catch { /* lifted already */ } drag(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId === held) drag(e); });
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { if (held !== null) after?.(k); held = null; });
    el.addEventListener('keydown', e => { const d = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[e.key]; if (d) { e.preventDefault(); put(get(k) + d); after?.(k); } }); draw();
  }
}
// The visuals section: one tap for the kind of phone, and a slider for each part for anyone who wants to choose.
function visuals() {
  const y = $('kit')?.scrollTop || 0, on = eyes.chosen(), v = eyes.view;
  full(`<header><button class="flat" data-a="unpause">Done</button><h2>Visuals</h2></header><div class="scroll" id="kit"><p class="grad">Pick your phone. If the game feels slow or the phone gets hot, choose Smooth.</p><div class="phones">${Object.entries(eyes.PRESETS).map(([k, [name, info]]) => `<button data-a="preset" data-k="${k}" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}"><b>${name}</b><small>${info}</small></button>`).join('')}</div>
    <h3 class="head">Or set it yourself</h3><div class="mixer">${Object.entries(eyes.DIALS).map(([k, [name, info]]) => `<div class="level"><span><b>${name}</b><small>${info}</small></span><div class="slide" data-k="${k}" role="slider" tabindex="0" aria-label="${name}" aria-valuemin="0" aria-valuemax="100"><i></i><u></u></div><output></output></div>`).join('')}
    <button class="flat ${v.fps === 30 ? 'hot' : ''}" data-a="saver" aria-pressed="${v.fps === 30}"><span><b>Battery saver</b><small>Half the pictures per second, for a cooler phone</small></span><em>${v.fps === 30 ? 'On' : 'Off'}</em></button><button class="flat ${v.scenes ? 'hot' : ''}" data-a="scenes" aria-pressed="${v.scenes}"><span><b>Menu battles</b><small>The moving scenes behind the main menu</small></span><em>${v.scenes ? 'On' : 'Off'}</em></button></div></div>`);
  $('kit').scrollTop = y; dragScroll($('kit')); wireLevels(k => eyes.view[k], (k, n) => { eyes.set(k, n); for (const b of menu.querySelectorAll('.phones button')) b.classList.toggle('on', b.dataset.k === eyes.chosen()); }, k => { if (k === 'detail') resize(true); });
}
function dailyResults(o) {
  const r = game.prize, n = r.stars; show(`<h1>${o.won ? 'Challenge won' : 'The keep has fallen'}</h1><div class="earned">${daily.stars(n)}<small>${n > 2 ? 'Perfect defense' : n ? 'Next star: ' + road.GOALS[n].toLowerCase() : `You held for ${o.nights} of 5 nights.`}</small></div>
    ${n ? `<p>${r.silver ? `<span class="silver">Reward: <em></em>${r.silver}</span><br>` : ''}Streak: ${daily.plural(r.streak, 'day')}.${r.mile ? ` You reached a milestone: <b class="up">${daily.words(r.mile)}</b>!` : ''}</p>` : '<p>You can try again as often as you like today.</p>'}<button class="big go" data-a="${n > 2 ? 'daily' : 'takeOn'}">${n > 2 ? 'Back to Daily' : 'Try again'}</button>${n > 2 ? '' : '<button class="big" data-a="daily">Back to Daily</button>'}<button class="big" data-a="home">Main menu</button>`, true);
}
function results(o) {
  const solo = game.solo, m = game.mission, last = m && m.i === road.MISSIONS.length - 1; if (m?.daily) return dailyResults(o);
  const got = m && o.won ? `<div class="earned">${daily.stars(road.starsFor(o))}<small>${road.starsFor(o) > 2 ? 'Perfect defense' : 'Next star: ' + road.GOALS[road.starsFor(o)].toLowerCase()}</small></div>` : '';
  show(`<h1>${o.won ? 'Dawn breaks' : 'The keep has fallen'}</h1><p>${o.won ? m && (m.won || !last) ? m.won || `${m.name} is won. The road goes on.` : 'The Lich King is dust. Nightwall stands.' : o.nights ? `You held for ${o.nights} night${o.nights > 1 ? 's' : ''}.${game.record ? ' That is your longest stand yet.' : ''}` : 'The first night took you.'}</p>${got}
    <div class="stats"><span><b>${o.nights}</b>nights held</span><span><b>${o.kills}</b>monsters slain</span><span><b>${Math.floor(o.time / 60)}:${String(o.time % 60).padStart(2, '0')}</b>time</span>${solo ? `<span><b class="silver"><em></em>${game.won || 0}</b>silver won</span>` : ''}</div>${m ? `<button class="big go" data-a="${o.won ? 'campaign' : 'march'}">${o.won ? 'Back to the road' : 'Try again'}</button>${!o.won && !road.save.gentle ? '<button class="big" data-a="easier">Try again on Beginner</button>' : ''}${o.won && road.canBuy() ? '<button class="big" data-a="shop">Buy a building</button>' : o.won ? '' : '<button class="big" data-a="campaign">The Grave Road</button>'}` : solo ? '<button class="big go" data-a="solo">Play again</button>' : ''}<button class="big" data-a="home">Main menu</button>`, true);
}
menu.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled || dragged) return; wake(); play('tap'); if (closet.act[b.dataset.a]) { closet.act[b.dataset.a](b.dataset); return wardrobe(); }
  ({ home, free, campaign, shop, boons: () => { resetIcons(); road.leaf(0); boons(); }, raise: () => { if (road.raise(b.dataset.k)) play('built'); boons(); }, leaf: () => { road.leaf(+b.dataset.i); $('kit').scrollTop = 0; menu.querySelector('[data-a=embark]') ? prepare() : boons(); }, higher: () => { road.plan(b.dataset.k, 1); prepare(); }, lower: () => { road.plan(b.dataset.k, -1); prepare(); }, train: () => { if (road.train(b.dataset.k)) play('built'); boons(); }, wardrobe, buy: () => { if (road.buy(b.dataset.k)) play('built'); shop(); }, stop: () => { road.choose(+b.dataset.i); for (const x of menu.querySelectorAll('.stop')) x.classList.toggle('on', x === b); $('stopInfo').innerHTML = road.details(); },
    keepPlacing: () => { menu.hidden = true; }, skipPrep: () => { menu.hidden = true; setOut(); },
    march: () => fresh(() => { const m = road.mission(road.picked()); begin(new LocalGame(road.save.gentle ? 'beginner' : 'normal', 4000 + m.i * 97, m, false, { ...road.useBoost(), built: { ...road.save.built }, spot: Math.random() * 1e9 | 0, spots: road.save.spots[m.i] }), 0); arrange(); }), gentle: () => { road.gentle(); $('stopInfo').innerHTML = road.details(); }, easier: () => { road.gentle(true); menu.querySelector('[data-a=march]').click(); }, gift: () => { game.cmd({ t: 'gift', k: b.dataset.k }); play('built'); menu.hidden = true; game.paused = false; }, reshuffle: () => { if (road.reshuffle(game.sim.gifts)) show(road.gifts(game.sim.gifts), true); }, how, back: paused, tutorial: () => startTutorial(), lesson2: () => { reading = 'walls'; startTutorial(2); }, lessons: lessonMenu, lesson: () => lesson(b.dataset.k), page: () => { full(lessons.page(reading, +b.dataset.i)); dragScroll($('kit')); }, learned: () => { const r = passed(reading); if (r) { play('dawn'); show(`<h2>Section finished</h2>${r}<button class="big go" data-a="lessons">Back to the tutorial</button>`); } else lessonMenu(); },
    daily: dailyScreen, claim: () => { const r = daily.claim(); if (!r) return dailyScreen(); play('dawn'); show(`${daily.opened(r)}<button class="big go" data-a="daily">Nice</button>`); }, takeOn: () => fresh(() => { const m = daily.challenge(); begin(new LocalGame('normal', m.seed, m), 0); say(m.text); }),
    looks: () => { daily.startLooks(); looks(); }, eye: () => { daily.look(b.dataset.k); looks(); }, part2: () => { daily.showPart(b.dataset.k); looks(); }, wearSkin: () => { daily.wear(menu.querySelector('.tabs .on').dataset.k, b.dataset.k); undress(); play('built'); looks(); }, buySkin: () => { if (daily.buySkin(b.dataset.k)) { daily.wear(menu.querySelector('.tabs .on').dataset.k, b.dataset.k); undress(); play('built'); } looks(); },
    boost: () => { road.boost(); $('stopInfo').innerHTML = road.details(); }, pick3: () => { road.pick3(); prepare(); },
    settings: () => show('<h2>Settings</h2><button class="big" data-a="visuals">Visuals<small>For slower or newer phones</small></button><button class="big" data-a="sounds">Sound</button><button class="big go" data-a="home">Done</button>'), visuals, preset: () => { eyes.preset(b.dataset.k); resize(true); visuals(); }, saver: () => { eyes.set('fps', eyes.view.fps === 30 ? 60 : 30); visuals(); }, scenes: () => { eyes.set('scenes', !eyes.view.scenes); visuals(); }, flip: () => { flip = !flip; resize(true); }, online: () => online(), resume: () => { menu.hidden = true; if (game) game.paused = false; }, solo: () => { resetIcons(); road.leaf(0); road.emptyKit(); prepare(); }, more: () => { road.pack(b.dataset.k, 1); prepare(); }, less: () => { road.pack(b.dataset.k, -1); prepare(); }, empty: () => { road.emptyKit(); prepare(); }, embark: () => fresh(() => { const kit = road.payKit(); if (kit) { begin(new LocalGame(level, undefined, null, true, kit), 0); arrange(); } else prepare(); }), comeBack, replace: () => { store.drop('match'); const go = onward; onward = null; go?.(); },
    sounds, unpause: () => (game ? paused() : home()),
    host: () => connect({ j: 'create' }), join: () => { const c = $('cd').value.trim().toUpperCase(); c.length === 4 ? connect({ j: 'join', code: c }) : $('cd').focus(); }, begin: () => game.send({ j: 'start' }) })[b.dataset.a]();
});

// --- messages ------------------------------------------------------------------
let says = [], seenHints = 0;
const say = (text, bad) => { says = says.filter(s => s.text !== text); says.push({ text, bad, until: performance.now() + 2800 }); says = says.slice(-2); };
const pl = () => world.s.pl[world.my], mine = f => [...world.ents.values()].filter(e => e.o === world.my && !e.lone && f(e));
const p10 = () => pl()[10];
// One front is spelled out. Several are shortened, so they fit beside the clock.
const boss = () => game?.mission ? game.mission.boss : 'lich';
const shut = k => !!game?.mission && (game.mission.locked.includes(k) || game.mission.locked.includes(BUILDINGS[k].needs));
const fronts = s => s.sides.length > 4 ? 'every side' : 'the ' + (s.sides.length === 1 ? SIDES[s.sides[0]] : s.sides.map(d => SIDES[d].split('-').map(w => w[0].toUpperCase()).join('')).join(', '));
function hint() { // one nudge at a time for a first game
  const s = world.s; if (tut || arranging || placing || casting || s.n > 2 || s.ph === 'night') return '';
  const has = k => mine(e => e.k === k).length;
  if (has('worker') < 7) return mode === 'train' ? 'Tap Collector a few times' : 'Tap Train for more collectors';
  if (!has('hovel')) return 'Tap Build and place a hovel for more room';
  if (!has('barracks')) return 'Next: build a barracks';
  if (army().length < 6) return 'Tap Train for knights, archers and cavalry';
  if (!shut('workshop') && !has('workshop')) return 'Tap Defend, then build a siege workshop to unlock towers';
  if (!has('auto')) return 'An auto collector gathers by itself. Build one on gold or elixir';
  if (!shut('tent') && !has('tent')) return 'A medical tent keeps your troops alive';
  if (!shut('academy') && !has('academy')) return 'An academy gives cheap, quick upgrades';
  if (has('sanctum') && !has('mage') && p10() < 25) return 'Mages need elixir. Pick collectors and slide some to pink';
  if (!has('hut') && mine(e => !e.u && e.prog === 100 && e.k !== 'auto' && e.hp < e.max * 0.7).length) return 'A builder hut slowly repairs buildings near it';
  if (!mine(e => !e.u && e.lv).length) return 'Tap any building to upgrade it';
  if (!has('scarecrow')) return 'A lure lantern draws monsters to where your archers wait';
  return `Attack coming from ${fronts(s)}. Tap Defend to be ready`;
}
// Sound at a place on the map: panned across the screen, fading out past its edges and when zoomed far out.
function heard(k, x, y, vol = 1) { const [sx, sy] = world.toScreen(x, y), off = Math.max(0, -sx, sx - W, -sy, sy - H); play(k, vol * Math.max(0, 1 - off / 260) * Math.min(1, 0.55 + world.cam.z / 90), (sx / W - 0.5) * 1.3); }
const SHOTS = ['arrow', 'dark', 'grave', 'frost', 'catapult', 'bolt'], LANDS = ['', 'blast', 'blast', 'ice', 'boom', 'hit'], CASTS = ['medi', 'fire', 'freeze', 'warcry', 'stone', 'glow'], MELEE = new Set(['recruit', 'footman', 'knight', 'ghoul', 'hound', 'brute', 'behemoth', 'rider', 'spear', 'pike', 'golem']);
const FEET = { worker: 'march', recruit: 'march', footman: 'march', archer: 'march', mage: 'march', warlock: 'march', nurse: 'march', pike: 'march', engineer: 'march', golem: 'stomp', knight: 'hooves', rider: 'hooves', catapult: 'wheels', ballista: 'wheels', ghoul: 'shuffle', acolyte: 'shuffle', bones: 'shuffle', spear: 'shuffle', hound: 'march', brute: 'stomp', behemoth: 'stomp', lich: 'stomp' };
const HURT = { ghoul: 'moan', acolyte: 'hiss', bones: 'rattle', spear: 'rattle', rider: 'rattle', hound: 'yelp', brute: 'bellow', behemoth: 'bellow', lich: 'bellow', catapult: 'latch', ballista: 'latch', golem: 'stone2' }, DIE = { ghoul: 'gurgle', acolyte: 'wraith', bones: 'bones', spear: 'bones', rider: 'bones', hound: 'howl', brute: 'fallen', behemoth: 'fallen', lich: 'fallen', catapult: 'crumble', ballista: 'crumble', golem: 'crumble' }, BLOW = { pike: 'spear', golem: 'brute' };
const SHOUT = { recruit: ['yell', 'grunt'], pike: ['yell', 'grunt'], footman: ['yell', 'grunt'], knight: ['yell', 'grunt'], archer: ['grunt'], ghoul: ['moan'], bones: ['rattle'], spear: ['rattle'], rider: ['rattle'], acolyte: ['hiss'], lich: ['laugh'] };
const PICKED = { keep: 'belltap', barracks: 'steelpick', hovel: 'latch', store: 'latch', workshop: 'hammer', hut: 'hammer', sanctum: 'dark', altar: 'crystal', tent: 'heal', academy: 'page', tower: 'arrow', spire: 'frost', scarecrow: 'dark', wall: 'stone2', gate: 'latch' };
// The click answers with whoever or whatever you picked.
const answer = l => { const e = l[0]; if (!e) return; world.mark(e.u ? e.rx : e.x + e.s / 2, e.u ? e.ry : e.y + e.s * 0.7, '#f3e3b0'); if (!e.u) return play(e.k === 'auto' ? rig(world.t[e.y * N + e.x]).sound : PICKED[e.k] || 'latch', 0.8); if (e.k === 'catapult' || e.k === 'ballista') return play('wheels'); play('aye'); if (e.k === 'knight' && Math.random() < 0.3) play('neigh', 0.7); };
const shoutOut = l => { const n = l.filter(e => e.k in SHOUT).length; if (n > 2) play('charge', Math.min(1, 0.5 + n / 24)); else if (n) play('yell'); if (l.some(e => e.k === 'knight')) play('neigh', 0.7); };
// Movement: everyone walking in view is grouped by the sound they make, and louder the more there are.
let strideAt = 0;
function strides(now) {
  if (now < strideAt) return; strideAt = now + 380; const by = {};
  for (const e of world.ents.values()) if (e.u && e.moving) { const [x, y] = world.toScreen(e.rx, e.ry); if (x < -60 || y < -60 || x > W + 60 || y > H + 60) continue; const k = FEET[e.k], c = by[k] ||= { n: 0, x: 0, y: 0 }; c.n++; c.x += e.rx; c.y += e.ry; if (e.k === 'ghoul' && Math.random() < 0.05) heard('groan', e.rx, e.ry); }
  for (const [k, c] of Object.entries(by)) heard(k, c.x / c.n, c.y / c.n, Math.min(1, 0.3 + Math.sqrt(c.n) * 0.16));
}
const working = e => { let best = 'hammer', bd = 1.9; for (let y = Math.floor(e.y) - 1; y <= e.y + 1; y++) for (let x = Math.floor(e.x) - 1; x <= e.x + 1; x++) { const k = world.t[y * N + x], d = Math.hypot(x + 0.5 - e.x, y + 0.5 - e.y); if (isResource(k) && d < bd) { bd = d; best = k === GOLD ? 'pick' : k === ELIXIR ? 'crystal' : 'chop'; } } return best; };
function onSnap(s) {
  const now = performance.now(); world.snap(s, now);
  for (const e of world.swings) { if (Math.random() < 0.38 && SHOUT[e.k]) { const l = SHOUT[e.k]; heard(l[Math.floor(Math.random() * l.length)], e.x, e.y); } if (MELEE.has(e.k)) heard(BLOW[e.k] || e.k, e.x, e.y); else if (e.k === 'engineer') heard('hammer', e.x, e.y, 0.7); else if (e.k === 'worker') heard(working(e), e.x, e.y, 0.7); else if (e.k === 'nurse') heard('heal', e.x, e.y); }
  for (const e of world.hurts) if (Math.random() < 0.4) heard(HURT[e.k] || 'ouch', e.x, e.y);
  for (const e of world.lit.splice(0)) heard(e.k === 'mage' || e.k === 'warlock' ? 'crystal' : 'torch', e.rx, e.ry);
  strides(now);
  for (const v of s.ev) {
    if (v[0] === 'msg') { if (v[1] === world.my) { say(v[2], !/ready$/.test(v[2])); play(/ready$/.test(v[2]) ? 'built' : 'no'); } }
    else if (v[0] === 'night') { if (game.endless && v[1] === 1) road.began(game.level); if (v[2]) say(OMENS[OMEN_KEYS[v[2] - 1]], true); else say(!s.of && v[1] % NIGHTS === 0 ? `Night ${v[1]}. The Lich King rides.` : v[1] === s.of ? `The last night. ${{ lich: 'The Lich King rides.', behemoth: game.mission?.guard ? 'Three giant behemoths are coming.' : 'A giant behemoth is coming.' }[boss()] || 'Hold until dawn.'}` : `Night ${v[1]} falls`, true); play('night'); }
    else if (v[0] === 'dawn') { if (game.endless) { const [n, record] = road.dawn(game.level, v[1]); game.won = (game.won || 0) + n; game.record ||= record && v[1] > 1; say(`Night ${v[1]} survived: +${n} silver`); } else { say(`Dawn. ${s.of - v[1]} night${s.of - v[1] > 1 ? 's' : ''} to go.`); if (game.mission?.omen?.night === v[1] + 1) say('The air feels strange. Tonight pays 1.5 times.'); } play('dawn'); }
    else if (v[0] === 'alert') { world.pings.push({ x: v[1], y: v[2], t0: now }); const [x, y] = world.toScreen(v[1], v[2]); if (x < 0 || y < 0 || x > W || y > H) say('We are under attack', true); play('alert'); }
    else if (v[0] === 'ready') { if (v[3] === world.my) { const [sx, sy] = world.toScreen(v[1], v[2]), near = sx > 0 && sy > 0 && sx < W && sy < H; play('march', near ? 1 : 0.55, near ? (sx / W - 0.5) * 1.3 : 0); } }
    else if (v[0] === 'door') { const b = world.ents.get(v[1]); if (b && v[2] === world.my) { const [sx, sy] = world.toScreen(b.x + b.s / 2, b.y + b.s), near = sx > 0 && sy > 0 && sx < W && sy < H; play('door', near ? 1 : 0.55, near ? (sx / W - 0.5) * 1.3 : 0); } }
    else if (v[0] === 'built') play('built');
    else if (v[0] === 'bolt') { heard('cry', v[1], v[2]); setTimeout(() => heard('yell', v[1], v[2], 0.7), 260); } else if (v[0] === 'eaten') { heard('cry', v[1], v[2]); heard('gurgle', v[1], v[2]); }
    else if (v[0] === 'hit' || v[0] === 'parry' || v[0] === 'boom') heard(v[0] === 'boom' ? 'blast' : v[0], v[1], v[2]);
    else if (v[0] === 'shot') { heard(SHOTS[v[5]] || 'arrow', v[1], v[2]); const land = LANDS[v[5]]; if (land && !v[7]) { const w = world; setTimeout(() => { if (world === w && !game?.still) heard(land, v[3], v[4], v[5] === 3 && !v[6] ? 0.6 : 1); }, v[5] === 4 ? 700 : v[5] < 4 ? 320 : 200); } }
    else if (v[0] === 'die') { const k = KINDS[v[3]], u = UNITS[k]; heard(u ? DIE[k] || 'cry' : 'crumble', v[1], v[2]); }
    else if (v[0] === 'boss') play('boss');
    else if (v[0] === 'trap') heard(v[4] ? ['steelpick', 'latch', 'blast'][v[3]] : 'hammer', v[1], v[2], v[4] ? 1 : 0.7);
    else if (v[0] === 'rise') { if (v[2] != null && game.rose !== s.n) { game.rose = s.n; say('The Lich King raises your fallen soldiers', true); } if (Math.random() < 0.5) heard('rattle', v[1], v[2]); }
    else if (v[0] === 'snuff') { heard('freeze', v[1], v[2]); say('A wave of cold puts the torches out', true); }
    else if (v[0] === 'rage') { play('laugh'); play('boss'); say(v[3] > 1 ? 'The Lich King is furious. He calls your fallen faster' : 'The Lich King grows angry', true); }
    else if (v[0] === 'land') { if (LANDS[v[3]]) heard(LANDS[v[3]], v[1], v[2]); }
    else if (v[0] === 'cast') play(CASTS[v[3]]);
  }
  if (s.ow && !s.over && !tut) { if (!game.giftAt) game.giftAt = now + 1500; else if (now > game.giftAt && menu.hidden) { game.giftAt = 0; game.paused = true; road.newCards(game.sim.gifts); show(road.gifts(game.sim.gifts), true); const l = [...menu.querySelectorAll('button')]; for (const x of l) x.style.pointerEvents = 'none'; setTimeout(() => { for (const x of l) x.style.pointerEvents = ''; }, 500); play('dawn'); } } // the short wait keeps a tap meant for the battlefield off the cards
  if (s.ev.some(v => v[0] === 'dawn')) keepMatch(); // tonight's silver has been paid, so it cannot be earned again from an older save
  if (s.over) { if (game.solo && !tut) store.drop('match'); if (game.mission?.daily) game.prize = daily.finish(s.over, game.mission); else if (game.mission) game.won = road.pay(s.over, game.mission); play(s.over.won ? 'dawn' : 'boss'); const gm = game; setTimeout(() => { if (game === gm) { hud.hidden = true; results(s.over); } }, 1400); }
}

// --- selection and orders ------------------------------------------------------
const selected = () => [...world.sel].map(i => world.ents.get(i)).filter(Boolean);
const mineSel = () => selected().filter(e => e.u && e.o === world.my);
const ids = l => l.map(e => e.id);
const choose = l => { world.sel = new Set(ids(l)); rallying = false; ask = after = ''; razing = null; mode = ''; techTip = ''; };
const army = () => mine(e => e.u && e.k !== 'worker');
const look = l => { if (l.length) { world.cam.x = l.reduce((a, e) => a + e.x, 0) / l.length; world.cam.y = l.reduce((a, e) => a + e.y, 0) / l.length + 1; } };
const usable = e => !e.u && (e.o === world.my || e.o === -2);
let lastTap = { t: 0, k: '' };
function pick(x, y) { // what is under the finger: units first, and enemies are easier to hit when soldiers are picked
  const fight = mineSel().some(e => e.k !== 'worker'); let best = null, bd = Math.max(0.65, 24 / world.cam.z);
  for (const e of world.ents.values()) if (e.u) { const d = Math.hypot(e.rx - x, e.ry - 0.4 - y) - (e.o === -1 && fight ? 0.6 : 0); if (d < bd) { bd = d; best = e; } }
  return best || world.ents.get(world.at[Math.floor(y) * N + Math.floor(x)]) || world.ents.get(world.at[Math.floor(y + 0.8) * N + Math.floor(x)]) || null;
}
function resourceAt(x, y) { for (const [dx, dy] of [[0, 0], [0, 0.7], [0, 1.2], [0.5, 0], [-0.5, 0]]) { const X = Math.floor(x + dx), Y = Math.floor(y + dy), i = Y * N + X; if (X >= 0 && Y >= 0 && X < N && Y < N && isResource(world.t[i])) return i; } return -1; }
function order(x, y, e) {
  const us = mineSel(), ws = us.filter(u => u.k === 'worker'), army = us.filter(u => u.k !== 'worker'); if (!us.length) return false; play('order');
  if (e && e.o === -1) { game.cmd({ t: 'attack', ids: ids(us), id: e.id }); world.mark(x, y, '#ff5a45'); return true; }
  if (e && !e.u && ws.length && (e.prog < 100 || e.hp < e.max && e.k !== 'auto')) { game.cmd({ t: 'help', ids: ids(ws), id: e.id }); world.mark(x, y, '#ffd890'); return true; }
  const i = ws.length ? resourceAt(x, y) : -1;
  if (i >= 0) { game.cmd({ t: 'gather', ids: ids(ws), i }); world.mark(i % N + 0.5, Math.floor(i / N) + 0.6, '#ffd890'); if (!army.length) return true; }
  else if (ws.length) game.cmd({ t: 'move', ids: ids(ws), x, y });
  if (army.length) game.cmd({ t: 'amove', ids: ids(army), x, y }); // soldiers fight what they meet
  world.mark(x, y, '#a8e08a'); return true;
}
function tap(sx, sy) {
  const [x, y] = world.toWorld(sx, sy); if (x < 0 || y < 0 || x >= N || y >= N) return;
  if (placing) { centre(x, y); return; }
  if (casting) { throwSpell(x, y); return; }
  if (trapping) { game.cmd({ t: 'trap', k: trapping, x: Math.floor(x), y: Math.floor(y) }); return; }
  if (razing) { mark(x, y); return; }
  if (rallying) { game.cmd({ t: 'rally', id: rallying, x, y }); world.mark(x, y, '#f3e3b0'); rallying = false; says = [];
    if (after) { ask = after; after = ''; pl()[12] = [x, y]; act.flag(); } else say('Rally point set'); return; }
  let e = pick(x, y); const us = mineSel(), now = performance.now();
  // Tapping the one unit you already picked reaches the building it stands in front of.
  if (e?.u && us.length === 1 && us[0] === e && now - lastTap.t >= 380) { const b = [0, 0.5].map(d => world.ents.get(world.at[Math.floor(y + d) * N + Math.floor(x)])).find(Boolean); if (b && usable(b)) { choose([b]); answer([b]); return; } }
  if (e && e.u && e.o === world.my && !e.lone) {
    if (now - lastTap.t < 380 && lastTap.k === e.k) choose(mine(o => { if (o.k !== e.k) return false; const [a, b] = world.toScreen(o.rx, o.ry); return a > 0 && b > 0 && a < W && b < H; })); else choose([e]);
    lastTap = { t: now, k: e.k }; answer(selected()); return;
  }
  if (us.length && !(e && usable(e) && e.prog === 100 && (e.hp === e.max || !us.some(u => u.k === 'worker')))) { order(x, y, e); return; }
  if (e) { choose([e]); answer([e]); } else choose([]);
}

// --- demolish tool -------------------------------------------------------------
// razing holds what is marked: map tiles by number, and your own buildings by id.
const vein = i => { // ore and springs are marked whole; trees and rocks one at a time
  const k = world.t[i], out = [i]; if (k !== GOLD && k !== ELIXIR) return out;
  for (let n = 0; n < out.length; n++) for (const d of [1, -1, N, -N, N + 1, N - 1, 1 - N, -N - 1]) if (world.t[out[n] + d] === k && !out.includes(out[n] + d)) out.push(out[n] + d);
  return out;
};
function mark(x, y) {
  const b = [0, 0.8].map(d => world.ents.get(world.at[Math.floor(y + d) * N + Math.floor(x)])).find(Boolean);
  if (b) { if (b.o !== world.my) { say(b.k === 'keep' ? 'The keep has to stay' : 'That is not yours', true); play('no'); return; } razing.b.delete(b.id) || razing.b.add(b.id); play('tap'); return; }
  for (const d of [0, 0.7, 1.2]) { const i = Math.floor(y + d) * N + Math.floor(x); if (y + d < N && breakable(world.t[i])) { const all = vein(i), off = razing.tiles.has(i); all.forEach(j => off ? razing.tiles.delete(j) : razing.tiles.add(j)); play('tap'); return; } }
}
function markBox(x0, y0, x1, y1) { // dragging marks trees, rocks and ore, and never buildings
  let n = 0; for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(N - 1, x1); x++) if (breakable(world.t[y * N + x])) { razing.tiles.add(y * N + x); n++; } if (n) play('tap');
}
function razeSum() {
  for (const i of razing.tiles) if (!breakable(world.t[i])) razing.tiles.delete(i); for (const id of razing.b) if (!world.ents.has(id)) razing.b.delete(id);
  const got = [0, 0, 0], add = v => v.forEach((n, i) => got[i] += n);
  for (const i of razing.tiles) add(scrap(world.t[i])); for (const id of razing.b) { const e = world.ents.get(id); add(salvage(e.k, e.prog === 100, e.hp, e.max, world.s.half)); }
  return { n: razing.tiles.size + razing.b.size, got };
}
const costs = (v, sign = '') => `<div class="cost">${['gold', 'wood', 'elixir'].map((m, i) => v[i] ? `<span><em class="${m}"></em>${sign}${v[i]} ${m}</span>` : '').join('')}</div>`;

// --- placing buildings ---------------------------------------------------------
const lineable = k => k === 'wall';
function centre(x, y) {
  const d = BUILDINGS[placing.k], s = d.size; let at = [Math.round(x - s / 2), Math.round(y - s / 2)];
  if (d.auto && !world.free(placing.k, ...at)) { let bd = 3; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const h = Math.hypot(i, j), X = Math.round(x - 0.5) + i, Y = Math.round(y - 0.5) + j; if (h < bd && world.free(placing.k, X, Y)) { bd = h; at = [X, Y]; } } } // snaps onto the nearest material
  placing.at = [at];
}
function dragLine(x0, y0, x1, y1) {
  const a = Math.floor(x0), b = Math.floor(y0), c = Math.floor(x1), d = Math.floor(y1), n = Math.min(23, Math.abs(c - a) + Math.abs(d - b)), out = [[a, b]]; let x = a, y = b;
  while (out.length <= n) { if (Math.abs(c - x) >= Math.abs(d - y) ? x !== c : y === d) x += Math.sign(c - x); else y += Math.sign(d - y); out.push([x, y]); } placing.at = out;
}
function startPlacing(k) {
  if (!mine(e => e.k === 'worker').length) return say('You need a collector', true);
  if (!lineable(k)) say(BUILDINGS[k].auto ? 'Tap gold, trees or elixir to place it' : 'Tap or drag to place it');
  placing = { k }; centre(world.cam.x, world.cam.y); const [bx, by] = placing.at[0];
  for (let r = 0; r < (BUILDINGS[k].auto ? 30 : 9); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && world.free(k, bx + i, by + j)) { placing.at = [[bx + i, by + j]]; return; }
}
function confirmPlace() {
  const good = placing.at.filter(([x, y]) => world.free(placing.k, x, y)); if (!good.length) { say('Cannot build there', true); play('no'); return; }
  // The nearest free hands go: idle collectors first, and never the whole crew.
  const [x, y] = good[0], far = e => Math.hypot(e.x - x, e.y - y) - (e.idle ? 8 : 0), all = mineSel().filter(e => e.k === 'worker'), pool = (all.length ? all : mine(e => e.k === 'worker')).sort((a, b) => far(a) - far(b));
  game.cmd({ t: 'build', ids: ids(pool.slice(0, good.length > 5 ? 3 : 2)), k: placing.k, at: good }); play('order');
  const d = named(placing.k, 0, 0), p = pl(); if (d.def && p[0] >= d.cost[0] * 2 && p[1] >= d.cost[1] * 2) { placing = { k: placing.k, at: [good[good.length - 1]] }; } else placing = null;
}
function throwSpell(x, y) {
  const d = SPELLS[casting]; says = says.filter(m => !m.text.endsWith('drop it')); game.cmd({ t: 'cast', k: casting, x, y }); tut?.did.add('cast'); world.mark(x, y, d.side === 'ally' ? '#a8f0a0' : '#ff8a6a'); casting = null; world.aim = null;
}

// --- buttons -------------------------------------------------------------------
const squad = () => { const l = mineSel().filter(e => e.k !== 'worker'); if (!l.length) say('No soldiers picked', true); return l; };
const pickRally = () => { rallying = world.ents.get([...world.sel][0])?.u ? [...world.ents.values()].find(e => e.k === 'keep').id : [...world.sel][0]; say('Tap the map to set the rally point'); };
const act = {
  idle() { const l = mine(e => e.k === 'worker' && e.idle); if (!l.length) return; const i = l.findIndex(e => world.sel.has(e.id)), e = l[(i + 1) % l.length]; choose([e]); look([e]); },
  // Bar: first tap picks them, a second tap goes to them.
  army() { group(army()); }, kind(k) { group(mine(e => e.k === k)); },
  grow() { ask = 'raise'; }, raise(k) { const one = selected()[0]; if (one && ready(one)) { game.cmd({ t: 'raise', ids: several(one, k).ids }); play('latch'); } ask = ''; }, tools() { ask = 'tools'; }, doTools() { game.cmd({ t: 'work', k: 'picks' }); ask = ''; },
  menu(m) { const was = mode; choose([]); razing = null; trapping = null; placing = null; casting = null; world.aim = null; mode = was === m ? '' : m; }, tab(t) { tab = t; },
  fetch(w) { arranging.on = arranging.on === w ? null : w; const g = arranging.on && brought(w); if (g && !g.out) { const [a, b] = boxOf(g); world.cam.x = g.x + a / 2; world.cam.y = g.y + b / 2 + 1; } }, turn() { const g = brought('walls'), [w, h] = boxOf(g); putAt(g, g.x + w / 2, g.y + h / 2, g.up ? 0 : 1); },
  placeRest() { const l = waiting(); game.cmd({ t: 'place' }); arranging.on = null; goUp(l); play('built'); if (waiting().length) say('No room for the rest', true); }, unplace() { game.cmd({ t: 'unplace' }); arranging.on = null; }, ready() { waiting().length ? sureSkip() : setOut(); },
  trap(k) { choose([]); razing = null; placing = null; casting = null; world.aim = null; mode = ''; trapping = k; },
  clear() { choose([]); trapping = null; placing = null; casting = null; world.aim = null; says = []; }, // the X: nothing selected, nothing open
  raze() { if (razing) { razing = null; return; } choose([]); trapping = null; placing = null; casting = null; world.aim = null; razing = { tiles: new Set(), b: new Set() }; },
  razeAll() { razeSum(); if (!razing.tiles.size && !razing.b.size) return; game.cmd({ t: 'raze', tiles: [...razing.tiles], b: [...razing.b] }); razing = { tiles: new Set(), b: new Set() }; play('order'); },
  // Attack and Defend each ask where first.
  chief() { const l = mineSel().filter(e => e.cap && !e.due); if (l.length) { game.cmd({ t: 'chief', ids: ids(l) }); play('order'); } },
  attack() { ask = 'attack'; }, defend() { ask = 'defend'; }, unask() { ask = ''; }, guard() { ask = 'guard'; }, fitGuard() { game.cmd({ t: 'guard', id: [...world.sel][0] }); ask = ''; },
  near() {
    const us = squad(); if (!us.length) return; ask = '';
    const x = us.reduce((a, e) => a + e.x, 0) / us.length, y = us.reduce((a, e) => a + e.y, 0) / us.length, foe = [...world.ents.values()].filter(e => e.o === -1).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (!foe) return say('No monsters on the map yet'); game.cmd({ t: 'amove', ids: ids(us), x: foe.x, y: foe.y }); world.mark(foe.x, foe.y, '#ff5a45'); play('order'); shoutOut(us); tut?.did.add('fight'); say('Attacking the nearest monsters');
  },
  fort() { // spread the squad over the sides under threat, a few steps in front of the keep
    const us = squad(); if (!us.length) return; ask = '';
    const sd = world.s.sides, sorted = [...us].sort((a, b) => a.k < b.k ? -1 : 1);
    sd.forEach((d, i) => { const part = sorted.filter((_, n) => n % sd.length === i), [x, y] = guard(d); if (part.length) { game.cmd({ t: 'amove', ids: ids(part), x, y }); world.mark(x, y, '#a8e08a'); } });
    tut?.did.add('defend'); play('order'); say(`Guarding ${fronts(world.s)}`);
  },
  flag() { // the rally point: attack fights its way there, defend goes straight there and holds
    const f = pl()[12], how = ask; if (!f) { after = how; return pickRally(); } const us = squad(); if (!us.length) return; ask = '';
    game.cmd({ t: how === 'attack' ? 'amove' : 'move', ids: ids(us), x: f[0], y: f[1] }); world.mark(...f, how === 'attack' ? '#ff5a45' : '#a8e08a'); if (how === 'defend') tut?.did.add('defend'); play('order'); if (how === 'attack') shoutOut(us); say(how === 'attack' ? 'Attacking toward the rally point' : 'Guarding the rally point');
  },
  spell(k) { ask = ''; razing = null; trapping = null; placing = null; rallying = false; casting = casting === k ? null : k; world.aim = casting ? { k, x: world.cam.x, y: world.cam.y } : null; says = says.filter(m => !m.text.endsWith('drop it')); if (casting) say(`${SPELLS[k].name}: tap where to drop it`); },
  collect() {
    const l = mineSel(), c = split(l.length); game.cmd({ t: 'collect', ids: ids(l), gold: c.gold, elixir: c.elixir }); tut?.did.add('collect'); play('order');
    says = []; say(['gold', 'wood', 'elixir'].filter(k => c[k]).map(k => `${c[k]} to ${k}`).join(', '));
  },
  gate() { game.cmd({ t: 'gate', id: [...world.sel][0] }); choose([]); },
  any(k) { // train from whichever building has the shortest line
    const b = [...world.ents.values()].filter(e => usable(e) && e.prog === 100 && BUILDINGS[e.k].trains?.includes(k)).sort((a, c) => a.q.length - c.q.length)[0]; if (b) game.cmd({ t: 'train', id: b.id, k });
  },
  build: k => startPlacing(k), yes: confirmPlace, no() { after = ''; says = says.filter(m => !m.text.endsWith('place it')); if (trapping) { trapping = null; mode = 'build'; tab = 'def'; } placing = null; rallying = false; casting = null; world.aim = null; },
  train: k => game.cmd({ t: 'train', id: [...world.sel][0], k }), research(k) { if (!TECH[k]) return; techTip = k; game.cmd({ t: 'research', id: [...world.sel][0], k }); }, cancel: () => game.cmd({ t: 'cancel', id: [...world.sel][0] }),
  rally() { after = ''; pickRally(); }, demolish() { const e = selected()[0]; if (e.sure > performance.now()) { game.cmd({ t: 'demolish', id: e.id }); choose([]); } else { e.sure = performance.now() + 2500; say(`Tap again to tear it down. You get back ${salvage(e.k, e.prog === 100, e.hp, e.max, world.s.half).map((v, i) => v ? v + ' ' + ['gold', 'wood', 'elixir'][i] : '').filter(Boolean).join(', ')}`, true); } },
  back() { const us = mineSel(), [x, y] = keeps()[0] || [N / 2, N / 2]; game.cmd({ t: 'move', ids: ids(us), x, y: y + 3.4 }); play('order'); }, stop() { game.cmd({ t: 'stop', ids: ids(mineSel()) }); },
};
function group(l) { if (!l.length) return; const same = l.length === world.sel.size && l.every(e => world.sel.has(e.id)); choose(l); if (same) look(l); else answer(l); }
// The bar is swiped with a finger anywhere along it, and glides on when let go. Our own code moves it, because
// a phone does not scroll the right way when the game is turned on its side.
{ const b = $('bar'); let from = null, x = 0, speed = 0, last = 0, glide = 0; const go = v => { x = Math.max(0, Math.min(b.scrollWidth - b.clientWidth, v)); b.scrollLeft = x; };
  b.addEventListener('pointerdown', e => { if (e.button || from) return; cancelAnimationFrame(glide); from = { id: e.pointerId, at: at(e)[0], x: b.scrollLeft }; speed = 0; last = performance.now(); pressed = true; swiped = false; });
  addEventListener('pointermove', e => { if (e.pointerId !== from?.id) return; const d = at(e)[0] - from.at; if (!swiped) { if (Math.abs(d) < 8 || b.scrollWidth - b.clientWidth < 5) return; swiped = true; from.at += Math.sign(d) * 8; x = b.scrollLeft; try { b.setPointerCapture(e.pointerId); } catch { /* finger already lifted */ } }
    const was = x, now = performance.now(); go(from.x - (at(e)[0] - from.at)); speed = speed * 0.6 + (x - was) / Math.max(4, now - last) * 0.4; last = now; });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId !== from?.id) return; from = null; setTimeout(() => { pressed = false; }); if (!swiped || performance.now() - last > 80) return; let t0 = performance.now();
    const step = now => { const dt = Math.min(40, now - t0); t0 = now; go(x + speed * dt); speed *= Math.exp(-dt / 260); if (Math.abs(speed) > 0.02 && !from) glide = requestAnimationFrame(step); }; glide = requestAnimationFrame(step); });
  b.addEventListener('wheel', e => { b.scrollLeft += e.deltaY + e.deltaX; e.preventDefault(); }, { passive: false }); b.addEventListener('scroll', rail, { passive: true }); new ResizeObserver(rail).observe(b); }
$('bar').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || swiped && e.detail) return; wake(); play('tap'); act[b.dataset.a](b.dataset.k); }); // a swipe is not a tap
for (const box of [$('card'), $('powers'), $('who')]) {
  box.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); wake(); play('tap'); act[b.dataset.a](b.dataset.k); });
  box.addEventListener('click', e => { if (e.detail === 0) { const b = e.target.closest('button'); if (b) act[b.dataset.a](b.dataset.k); } }); // keyboard
}
// Drag either handle, or tap the track to bring the nearer one. A handle pushes the other along if they meet.
let sliding = -1; const KNOB = 32;
function setCut(k, v) {
  const n = world.sel.size, c = split(n), now = [c.gold, c.gold + c.wood]; v = Math.max(0, Math.min(n, v)); if (v === now[k]) return; play('tap'); now[k] = v;
  if (k === 0) now[1] = Math.max(now[1], v); else now[0] = Math.min(now[0], v);
  cuts[0] = now[0] / n; cuts[1] = now[1] / n; store.set('share', cuts[0]); store.set('share2', cuts[1]);
}
function slide(e, start) {
  const el = $('split'); if (!el) return; const r = el.getBoundingClientRect(), x = turned ? e.clientY - r.top : e.clientX - r.left, room = (turned ? r.height : r.width) - 2 * KNOB, n = world.sel.size, c = split(n);
  const mid = [KNOB / 2 + room * c.gold / n, KNOB * 1.5 + room * (c.gold + c.wood) / n];
  if (start) sliding = Math.abs(x - mid[0]) <= Math.abs(x - mid[1]) ? 0 : 1;
  setCut(sliding, Math.round((x - KNOB * (sliding + 0.5)) / room * n));
}
$('who').addEventListener('pointerdown', e => { if (!e.target.closest('#split')) return; e.preventDefault(); wake(); try { $('who').setPointerCapture(e.pointerId); } catch { /* finger already lifted */ } slide(e, true); });
$('who').addEventListener('pointermove', e => { if (sliding >= 0) slide(e); });
for (const t of ['pointerup', 'pointercancel']) $('who').addEventListener(t, () => { sliding = -1; });
$('who').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key], k = e.target.dataset?.h; if (d && k) { e.preventDefault(); e.stopPropagation(); const c = split(world.sel.size); setCut(+k, (+k ? c.gold + c.wood : c.gold) + d); } });
$('pause').addEventListener('click', () => { wake(); paused(); });
const btn = (a, k, d, poor) => `<button data-a="${a}" data-k="${k}" class="${poor ? 'poor' : ''}" aria-label="${d.name}" title="${d.name}${d.info ? '. ' + d.info : ''}" style="background-image:url(${icon(k === 'roof' ? 'ballista' : d.icon || k, d.look)})"><span>${d.short || d.name}<br>${d.cost[0] ? `<i>${d.cost[0]}</i>` : ''}${d.cost[1] ? `<i style="color:#d0a478">${d.cost[1]}</i>` : ''}${d.cost[2] ? `<i style="color:#f59be8">${d.cost[2]}</i>` : ''}</span>${a === 'train' || a === 'research' ? `<u data-p="${k}"></u>` : ''}</button>`;
const txt = (a, t, c = '') => `<button data-a="${a}" class="txt ${c}"><span>${t}</span></button>`;
// An auto collector goes by what it stands on.
const named = (k, x, y) => BUILDINGS[k].auto ? { ...BUILDINGS[k], ...RIG[world.t[y * N + x]] } : { ...BUILDINGS[k], cost: priceOf(k, world.s?.half) };
// Name, full cost and a short bio for a building.
function about(d, count = 1, note = '') {
  const cost = ['gold', 'wood', 'elixir'].map((m, i) => d.cost[i] ? `<span><em class="${m}"></em>${d.cost[i] * count} ${m}</span>` : '').join('');
  return `<div class="about ${d.research ? 'slim' : ''}"><b>${d.name}${count > 1 ? ' x' + count : ''}</b>${note ? ` ${note}` : ''}${cost ? `<div class="cost">${cost}</div>` : ''}<p>${d.info}</p></div>`;
}
// What an upgrade does, and each stat now and after the levels in line (or the next one).
function tip(one) {
  let h = ''; const t = one && BUILDINGS[one.k]?.research && one.prog === 100 && TECH[techTip];
  if (t) {
    const got = pl()[11][TECH_KEYS.indexOf(techTip)], wait = one.q.filter(q => q[0] === techTip && q[1] === world.my).length, to = Math.min(TECH_MAX, got + (wait || 1)), max = got >= TECH_MAX;
    h = `<b>${t.name}</b><p>${t.info}</p><table><tr><th>${t.stat}</th><th>${max ? 'Level 3, full' : got ? 'Level ' + got : 'Now'}</th>${max ? '' : `<th>Level ${to}</th>`}</tr>${t.units.map(u => `<tr><td>${(UNITS[u] || BUILDINGS[u]).name}</td><td>${techStat(techTip, u, got)}</td>${max ? '' : `<td class="up">${techStat(techTip, u, to)}</td>`}</tr>`).join('')}</table>`;
  }
  if (h !== tipKey) { tipKey = h; $('tip').innerHTML = h; }
}
// Upgrades are bought on the building itself. The first tap shows what the next level gives; walls and anything else you
// have several of can go up together, nearest first, for as long as the money lasts.
const ready = e => !e.u && usable(e) && e.prog === 100 && !e.rise && e.lv < WORK_MAX, kin = k => k === 'gate' ? 'wall' : k;
function stretch(one) { // the walls and gates joined to this one
  const got = new Set([one]), todo = [one]; while (todo.length) { const e = todo.pop(); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const o = world.ents.get(world.at[(e.y + j) * N + e.x + i]); if (o && !o.u && kin(o.k) === 'wall' && !got.has(o)) { got.add(o); todo.push(o); } } } return [...got];
}
function several(one, which) { // who goes up, lowest level first and then nearest, and what we can pay for
  const l = (which === 'one' ? [one] : which === 'row' ? stretch(one) : [...world.ents.values()].filter(e => !e.u && kin(e.k) === kin(one.k))).filter(ready).sort((a, b) => (b === one) - (a === one) || a.lv - b.lv || Math.hypot(a.x - one.x, a.y - one.y) - Math.hypot(b.x - one.x, b.y - one.y));
  const p = pl(), have = [p[0], p[1], p[10]], sum = [0, 0, 0], ids = []; for (const e of l) { const c = GROW[e.k].costs[e.lv]; if (c.every((v, i) => sum[i] + (v || 0) <= have[i])) { c.forEach((v, i) => { sum[i] += v || 0; }); ids.push(e.id); } }
  return { all: l.length, ids, sum, one: GROW[one.k].costs[one.lv] };
}
const INK = ['', '#d0a478', '#f59be8'], inks = c => c.map((v, i) => v ? `<i${INK[i] ? ` style="color:${INK[i]}"` : ''}>${v}</i>` : '').join('');
function raiseCard(one, d) {
  const lv = one.lv, a = several(one, 'one'), walls = kin(one.k) === 'wall', row = walls && several(one, 'row'), all = several(one, 'all'), can = a.ids.length;
  const it = { ...d, name: `${d.name}, level ${lv + 1} of ${WORK_MAX}`, cost: [0, 0], info: `${GROW[one.k].says}. ${lv ? `Now ${growth(one.k, lv)}. Next: ` : 'Gives '}${growth(one.k, lv + 1)}.` };
  const pick = (which, label, v) => `<button data-a="raise" data-k="${which}" class="txt yes"><span>${label}${v.ids.length < v.all ? ` ${v.ids.length} of ${v.all}` : v.all > 1 ? ` (${v.all})` : ''}<br>${inks(v.sum)}</span></button>`;
  const h = [can ? pick('one', walls || all.all > 1 ? 'Just this' : 'Upgrade', a) : `<button class="txt poor" data-a="unask"><span>Costs<br>${inks(a.one)}</span></button>`];
  if (row && can && row.all > 1 && row.all < all.all) h.push(pick('row', 'This wall', row)); if (can && all.all > 1) h.push(pick('all', walls ? 'All walls' : 'All', all));
  const pic = v => one.k === 'auto' ? rigIcon(world.t[one.y * N + one.x], v) : icon(one.k, v);
  return [about(it, 1, can ? '' : '<i class="warn">Not enough yet</i>') + `<div class="grow"><img src="${pic(lv)}" alt="Now"><i></i><img src="${pic(lv + 1)}" alt="Next"></div>`, txt('unask', 'Back') + h.join('')];
}
function buildCard(poor) {
  const have = new Set([...world.ents.values()].filter(e => e.prog === 100).map(e => e.k));
  return Object.entries(BUILDINGS).filter(([k, d]) => k !== 'keep' && !shut(k) && !!(d.def || d.tab) === (tab === 'def')).map(([k]) => [k, named(k, 0, 0)]).map(([k, d]) => btn('build', k, d, poor(d) || (d.needs && !have.has(d.needs)))).join('')
    + (tab === 'def' ? TRAP_KEYS.filter(k => TRAPS[k].cost).map(k => btn('trap', k, TRAPS[k], poor(TRAPS[k]))).join('') : '')
    + (([k, t]) => `<button data-a="tab" data-k="${k}" class="txt tab"><span>${t}</span></button>`)(tab === 'def' ? ['base', 'Back to base'] : ['def', 'Defenses']);
}
let pressed = false, swiped = false; // a finger on the bar, and whether it has moved along it
// The thin line under the bar shows how far along it is. It is there only while the buttons do not all fit.
function rail() {
  const b = $('bar'), el = $('rail'), over = b.scrollWidth - b.clientWidth, on = over > 4; el.hidden = !on; hud.classList.toggle('long', on); if (!on) return;
  const at = Math.max(0, Math.min(1, b.scrollLeft / over)); el.style.setProperty('--w', Math.max(0.16, b.clientWidth / b.scrollWidth)); el.style.setProperty('--at', at);
}
const trayName = g => g.kind === 'wall' ? 'Walls and gate' : g.kind === 'auto' ? 'Auto collector' : g.unit ? `${UNITS[g.kind].name}s` : named(g.kind, g.x, g.y).name;
function tray() { // in the preparation stage: everything you brought along
  const h = waiting().map(g => `<button data-a="fetch" data-k="${g.work}" class="tray ${arranging.on === g.work ? 'on' : ''}" aria-label="${trayName(g)}" style="background-image:url(${icon(g.kind, WORK_KEYS.includes(g.work) && g.work !== 'picks' ? world.s.wk[WORK_KEYS.indexOf(g.work)][0] : 0)})"><span>${g.kind === 'wall' ? 'Walls' : g.kind === 'tower' ? 'Tower' : g.unit ? UNITS[g.kind].short || UNITS[g.kind].name + 's' : BUILDINGS[g.kind].short || BUILDINGS[g.kind].name}</span></button>`).join('');
  if (h !== barKey && !pressed) { barKey = h; const x = $('bar').scrollLeft; $('bar').innerHTML = h; $('bar').scrollLeft = x; rail(); }
}
function bar() { // your whole force along the bottom, one button per kind
  if (arranging) return tray();
  const all = mine(e => e.u), idle = all.filter(e => e.k === 'worker' && e.idle).length, a = all.filter(e => e.k !== 'worker'), on = l => l.length && l.length === world.sel.size && l.every(e => world.sel.has(e.id));
  const t = (act, k, label, num, cls) => `<button data-a="${act}" data-k="${k}" class="txt ${cls} ${num !== '' ? 'num' : ''}"><span>${label}</span>${num !== '' ? `<b>${num}</b>` : ''}</button>`;
  const busy = world.sel.size || mode || trapping || placing || razing || rallying || casting;
  let h = `<button data-a="clear" class="x ${busy ? 'live' : ''}" aria-label="Clear selection and close menus"></button>` + t('menu', 'build', 'Build', '', mode === 'build' ? 'go on' : 'go') + t('menu', 'train', 'Train', '', mode === 'train' ? 'go on' : 'go') + t('raze', '', 'Demolish', '', razing ? 'on' : '') + (idle ? t('idle', '', 'Idle', idle, '') : '') + (a.length ? t('army', '', 'Select all', a.length, on(a) ? 'on' : '') : '');
  for (const k of Object.keys(UNITS)) { const l = all.filter(e => e.k === k); if (l.length) h += `<button data-a="kind" data-k="${k}" class="${l.every(e => world.sel.has(e.id)) ? 'on' : ''}" aria-label="${l.length} ${UNITS[k].name}" style="background-image:url(${icon(k)})"><b>${l.length}</b><span>${UNITS[k].short || UNITS[k].name}</span><u style="width:${Math.ceil(l.reduce((n, e) => n + e.hp, 0) / l.reduce((n, e) => n + e.max, 0) * 20) * 5}%"></u></button>`; }
  if (h !== barKey && !pressed) { barKey = h; const x = $('bar').scrollLeft; $('bar').innerHTML = h; $('bar').scrollLeft = x; rail(); }
}
function powers() {
  const p = pl(); $('manaBox').hidden = !p[7]; set('mana', String(p[6]));
  const h = Object.entries(SPELLS).filter(([k, d]) => p[13][SPELL_KEYS.indexOf(k)] || (d.needs === 'tent' ? p[8] : p[7])).map(([k, d]) => { const free = p[13][SPELL_KEYS.indexOf(k)]; return (casting === k ? '<div class="pick">' : '') + `<button data-a="spell" data-k="${k}" title="${d.name}. ${d.info}" aria-label="${d.name}" class="${d.gold ? 'au' : ''} ${casting === k ? 'on' : ''} ${(free ? d.gold && p[9] : d.gold ? p[0] < d.gold || p[9] : p[6] < d.mana) ? 'poor' : ''}" style="background-image:url(${icon(k)})"><span class="${free ? 'gift' : ''}">${d.gold && p[9] ? p[9] + 's' : free ? 'x' + free : d.gold || d.mana}</span>${casting === k ? `<b>${d.brief}</b>` : ''}</button>` + (casting === k ? '<button data-a="no" class="drop" aria-label="Put it away"></button></div>' : ''); }).join('');
  if (h !== powKey) { powKey = h; $('powers').innerHTML = h; }
}
function card() {
  const p = pl(), poor = d => p[0] < d.cost[0] || p[1] < d.cost[1] || p[10] < (d.cost[2] || 0), sel = selected(), one = sel[0]; let h = '', who = '', n = 4;
  if (arranging) { const g = arranging.on && brought(arranging.on); world.sel = new Set(g ? g.ids : []); const left = waiting().length; who = `<b>Preparation</b> ${g?.out ? `Tap where the ${trayName(g).toLowerCase()} should go.` : g ? `Tap or drag to move the ${trayName(g).toLowerCase()}.` : left ? 'Pick one below, then tap where it goes.' : 'All placed. Drag anything to move it.'}`; h = (g?.kind === 'wall' && !g.out ? txt('turn', 'Turn') : '') + (left ? txt('placeRest', 'Place all') + txt('ready', 'Skip') : txt('unplace', 'Clear') + txt('ready', 'Start', 'yes')); n = g?.kind === 'wall' && !g.out ? 3 : 2; }
  else if (razing) { const r = razeSum(); who = `<b>Demolish</b> ${r.n ? 'You get back' : 'Tap things, or drag over trees and ore'}${r.n ? r.got.some(Boolean) ? costs(r.got, '+') : ' nothing' : ''}`; h = txt('raze', r.n ? 'Cancel' : 'Done') + (r.n ? txt('razeAll', `Destroy ${r.n}`, 'no') : ''); n = r.n ? 2 : 1; }
  else if (placing) {
    const d = named(placing.k, ...placing.at[0]), c = placing.at.length, over = placing.at.flatMap(([x, y]) => Array.from({ length: d.size ** 2 }, (_, i) => world.t[(y + Math.floor(i / d.size)) * N + x + i % d.size])), ore = over.filter(k => k === GOLD || k === ELIXIR).length;
    who = about(d, c, ore && d.def ? `<i class="warn">Destroys ${ore} ore</i>` : ''); h = txt('no', 'Cancel', 'no') + txt('yes', c > 1 ? `Build ${c}` : 'Build', 'yes'); n = 2; }
  else if (trapping) { const d = TRAPS[trapping], c = d.cost, n2 = p => Math.ceil(p * HAND); who = `<div class="about"><b>${d.name}</b><div class="cost">${['gold', 'wood'].map((m, i) => c[i] ? `<span><em class="${m}"></em>${c[i]} ${m}</span>` : '').join('')}</div><p>${d.info} Works ${n2(d.uses)} times. An engineer lays better ones for free.</p><p>Tap the ground to lay it.</p></div>`; h = txt('no', 'Done', 'yes'); n = 1; }
  else if (rallying) { who = 'Tap the map to set the rally point'; h = txt('no', 'Cancel', 'no'); n = 1; }
  else if (casting) n = 1; // the spell's own square says what it does and has the X
  else if (mode === 'train') {
    const have = new Set([...world.ents.values()].filter(e => usable(e) && e.prog === 100).map(e => e.k)), ks = Object.keys(BUILDINGS).filter(b => have.has(b)).flatMap(b => BUILDINGS[b].trains || []);
    who = '<b>Train</b> Pick who joins you'; n = 5; h = ks.map(k => btn('any', k, UNITS[k], poor(UNITS[k]) || p[2] + UNITS[k].supply > p[3])).join('');
  } else if (mode === 'build') { who = '<b>Build</b> The nearest collector will do it'; n = tab === 'def' ? 4 : 5; h = buildCard(poor); }
  else if (one && one.u && one.o === world.my) {
    const kinds = {}; for (const e of sel) kinds[e.k] = (kinds[e.k] || 0) + 1; const ks = Object.entries(kinds); who = ks.length > 3 ? `<b>${sel.length} units</b>` : ks.map(([k, c]) => `${c > 1 ? c + ' ' : ''}<b>${c > 1 ? UNITS[k].many || UNITS[k].name + 's' : UNITS[k].name}</b>`).join(', ');
    if (sel.length === 1 && SQUAD[one.k]) { const n = one.up + (one.cap ? 0 : 1); who += one.cap ? ` ${n} left, ${one.due ? 'commander on the way' : 'commander lost'}` : ` ${n} of ${SQUAD[one.k]}`; }
    if (sel.every(e => e.k === 'worker')) {
      n = tab === 'def' ? 4 : 5; h = buildCard(poor);
      who = `<span>${who}</span><em class="gold"></em><b id="toGold"></b><em class="wood"></em><b id="toWood"></b><em class="elixir"></em><b id="toElixir"></b><div id="split"><i></i>${['Gold, then wood', 'Wood, then elixir'].map((t, k) => `<s data-h="${k}" role="slider" tabindex="0" aria-label="${t}" aria-valuemin="0" aria-valuemax="${sel.length}"></s>`).join('')}</div><button data-a="collect" class="act go">Collect</button>`;
    }
    else if (ask) { who = `<b>${ask === 'attack' ? 'Attack' : 'Defend'}</b> Where?`; n = 3; h = (ask === 'attack' ? txt('near', 'Closest enemy', 'no') : txt('fort', 'Main fort', 'yes')) + txt('flag', p[12] ? 'Rally point' : 'Set rally point', ask === 'attack' ? 'no' : 'yes') + txt('unask', 'Back'); }
    else { n = 5; h = txt('attack', 'Attack', 'no') + txt('defend', 'Defend', 'yes') + txt('stop', 'Hold here') + txt('back', 'Fall back'); const lost = sel.filter(e => e.cap && !e.due); h = lost.length ? `<button data-a="chief" class="txt go"><span>${lost.length > 1 ? lost.length + ' commanders' : 'New commander'}<br><i>${lost.reduce((a, e) => a + chiefCost(e.k), 0)}</i></span></button>` + h : h + txt('clear', 'Done'); }
  } else if (one && usable(one)) {
    const d = named(one.k, one.x, one.y); let note = one.prog < 100 ? 'under construction' : d.auto ? `${one.hp} left to gather` : one.hp < one.max ? Math.round(one.hp / one.max * 100) + '% health' : '';
    if (one.prog === 100) { h = (d.trains || []).map(k => btn('train', k, UNITS[k], poor(UNITS[k]) || p[2] + UNITS[k].supply > p[3])).join('') + (d.research || []).map(k => { // level reached, plus any lined up, sets the next price
        const got = p[11][TECH_KEYS.indexOf(k)], next = got + one.q.filter(q => q[0] === k).length, t = TECH[k];
        return next >= TECH_MAX ? btn('research', k, { ...t, short: `${t.short} ${got}/${TECH_MAX}`, cost: [0, 0] }, got >= TECH_MAX) : btn('research', k, { ...t, short: `${t.short} ${got}/${TECH_MAX}`, cost: t.costs[next] }, poor({ cost: t.costs[next] }));
      }).join('');
      const q = one.q.filter(x => x[1] === world.my).length; if (q) { note += `${note ? ', ' : ''}${one.q.length} in line`; h += txt('cancel', 'Undo'); } if (d.trains) h += txt('rally', one.k === 'keep' ? 'Rally point' : 'Rally'); }
    if (CREWS[one.k] && one.prog === 100) note = [CREWS[one.k][one.guard || 0].note, one.fit ? 'upgrading' : '', note].filter(Boolean).join(', ');
    if (one.prog === 100 && one.lv) note = [`level ${one.lv}`, note].filter(Boolean).join(', '); who = about(d, 1, note);
    if (one.prog === 100 && (one.k === 'keep' || CREWS[one.k])) { const g = nextCrew(one.k, one.guard);
      if (ask === 'guard' && g && !one.fit) { who = about(g); h = txt('unask', 'Not now') + (poor(g) ? '' : txt('fitGuard', 'Upgrade', 'yes')); if (poor(g)) who = about(g, 1, '<i class="warn">Not enough yet</i>'); }
      else if (g && !one.fit) h += btn('guard', one.k === 'tower' ? one.guard ? 'fire' : 'archer' : one.k === 'spire' ? one.guard ? 'frost' : 'mage' : one.guard ? 'fire' : 'ballista', g, poor(g)); }
    if (one.k === 'wall' && one.o === world.my) h = btn('gate', 'gate', { ...named('gate', 0, 0), short: 'Add gate' }, poor(named('gate', 0, 0))) + h;
    if (one.prog === 100 && ask === 'raise' && ready(one)) [who, h] = raiseCard(one, d);
    else if (one.k === 'keep' && ask === 'tools' && !world.s.wk[3][1] && world.s.wk[3][0] < WORK_MAX) {
      const w = WORKS.picks, lv = world.s.wk[3][0], it = { ...w, cost: w.costs[lv], info: `${w.info} ${lv ? `Now +${Math.round(w.gain * lv * 100)}%, then ` : ''}+${Math.round(w.gain * (lv + 1) * 100)}% ${w.stat}.` };
      who = about(it, 1, poor(it) ? '<i class="warn">Not enough yet</i>' : `level ${lv + 1} of ${WORK_MAX}`); h = txt('unask', 'Back') + (poor(it) ? '' : txt('doTools', 'Upgrade', 'yes'));
    } else if (one.prog === 100 && ask !== 'guard') {
      const c = one.lv < WORK_MAX && GROW[one.k].costs[one.lv]; if (one.rise) h = `<button class="txt poor" data-a="unask"><span>Upgrading<br>${Math.ceil(one.rise)}s</span></button>` + h; else if (c) h = `<button data-a="grow" class="txt go"><span>Upgrade<br>${inks(c)}</span></button>` + h;
      if (one.k === 'keep') { const [lv, busy] = world.s.wk[3], w = WORKS.picks, full = lv >= WORK_MAX; h += btn('tools', 'worker', { ...w, look: lv, short: busy ? `${Math.ceil(busy)}s` : `Picks ${lv}/${WORK_MAX}`, cost: full || busy ? [0, 0] : w.costs[lv] }, full || busy); }
    }
    if (one.o === world.my && !ask) h += txt('demolish', 'Tear down'); n = d.research ? 5 : Math.max(1, h.split('<button').length - 1);
  } else if (one) who = `<b>${(UNITS[one.k] || BUILDINGS[one.k]).name}</b> ${one.o === -1 ? 'Enemy' : esc(game.names[one.o] || '')}`;
  const key = who + h; if (key !== cardKey) { cardKey = key; $('who').innerHTML = who; $('card').innerHTML = h; $('card').style.setProperty('--n', Math.min(5, n)); }
  tip(one && !placing && !casting && !mode ? one : null);
  const sl = $('split'); // updated in place, so a drag is never interrupted
  if (sl) {
    const c = split(sel.length), text = `${c.gold} gold, ${c.wood} wood, ${c.elixir} elixir`; set('toGold', String(c.gold)); set('toWood', String(c.wood)); set('toElixir', String(c.elixir));
    [c.gold, c.gold + c.wood].forEach((v, k) => { sl.style.setProperty(k ? '--q' : '--p', v / sel.length); const h = sl.querySelectorAll('s')[k]; h.setAttribute('aria-valuenow', v); h.setAttribute('aria-valuetext', text); });
  }
  if (one && !one.u && one.q?.[0]) { const u = $('card').querySelector(`[data-p="${one.q[0][0]}"]`); if (u) u.style.width = one.qp + '%'; } else for (const u of $('card').querySelectorAll('u')) u.style.width = 0;
}
const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hudTick(now, dt) {
  coach(dt);
  const s = world.s, p = pl(), night = s.ph === 'night'; hud.classList.toggle('night', night);
  { const can = !!game.solo && !s.over && !(night && tut), up = night && !!s.cl; $('dusk').hidden = !can; $('clock').classList.toggle('can', can); $('dusk').classList.toggle('sure', !night && sure()); $('dusk').classList.toggle('sunny', night); $('dusk').classList.toggle('ready', up); $('dusk').setAttribute('aria-label', night ? up ? 'Skip to day' : 'Skip to day, once all monsters are dead' : 'Skip to night'); set('duskT', night ? up ? 'Day' : 'Day' : sure() ? 'Sure?' : 'Skip'); }
  { const on = !!game.solo && !tut && !s.over; $('pace').hidden = !on; if (on) { $('pace').classList.toggle('held', game.held); set('haltT', game.held ? 'Unpause' : ''); $('halt').setAttribute('aria-label', game.held ? 'Unpause' : 'Pause'); set('rate', game.speed + 'x'); $('rate').classList.toggle('on', game.speed > 1); } }
  set('phase', night ? s.of ? `Night ${s.n} of ${s.of}` : `Night ${s.n}` : s.n ? `Day ${s.n + 1}` : 'Day 1'); $('sun').style.width = Math.min(100, s.left / (night ? NIGHT : s.day || DAY) * 100) + '%';
  set('threat', offline ? 'Reconnecting' : night ? (s.left ? `Dawn in ${s.left}s` : `Slay the ${boss() === 'lich' ? game.mission?.guard ? 'Lich King and his giants' : 'Lich King' : game.mission?.guard ? 'behemoths' : 'behemoth'}`) : `Night in ${s.left}s, ${fronts(s).replace(/^the /, '')}`);
  set('gold', String(p[0])); set('wood', String(p[1])); set('elixir', String(p[10])); set('men', `${p[2]}/${p[3]}`);
  says = says.filter(x => x.until > now); const h = says.length ? '' : hint(), html = says.map(x => `<p class="${x.bad ? 'bad' : ''}">${esc(x.text)}</p>`).join('') + (h ? `<p class="hint">${h}</p>` : ''); if ($('says').innerHTML !== html) $('says').innerHTML = html;
  mini.clearRect(0, 0, 280, 280); world.mini(mini, 280, now); card(); bar(); powers();
}

// --- fingers, mouse and keys ---------------------------------------------------
const fingers = new Map(); let drag = null, pinch = null, stick = null; const keys = new Set();
cv.addEventListener('pointerdown', e => {
  if (!game || !world.s || !menu.hidden) return; wake(); cv.setPointerCapture(e.pointerId); const p = at(e);
  if (e.button === 2) { const [x, y] = world.toWorld(...p); placing || casting || trapping ? act.no() : order(x, y, pick(x, y)); return; }
  if (arranging && !fingers.size) arranging.grab = grab(...world.toWorld(...p));
  fingers.set(e.pointerId, p); if (fingers.size === 1) drag = { id: e.pointerId, a: p, b: p, far: false }; else if (fingers.size === 2) { drag = null; const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: world.cam.z, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; }
});
cv.addEventListener('pointermove', e => {
  if (casting && !fingers.size && e.pointerType === 'mouse') [world.aim.x, world.aim.y] = world.toWorld(...at(e));
  if (!fingers.has(e.pointerId)) return; const p = at(e); fingers.set(e.pointerId, p);
  if (pinch && fingers.size >= 2) { const [a, b] = [...fingers.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; world.cam.z = Math.max(22, Math.min(80, pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d)); world.cam.x -= (m[0] - pinch.m[0]) / world.cam.z; world.cam.y -= (m[1] - pinch.m[1]) / world.cam.z; pinch.m = m; return; }
  if (!drag || drag.id !== e.pointerId) return; drag.b = p; if (casting) { [world.aim.x, world.aim.y] = world.toWorld(...p); } if (Math.hypot(p[0] - drag.a[0], p[1] - drag.a[1]) > 12) drag.far = true;
  if (arranging) { const q = arranging.grab; if (!drag.far) return; if (q) { const [x, y] = world.toWorld(...p); arranging.on = q.g.work; shift(q.g, Math.round(x - q.dx), Math.round(y - q.dy), q.g.up); } else { const o = drag.last || drag.a; world.cam.x -= (p[0] - o[0]) / world.cam.z; world.cam.y -= (p[1] - o[1]) / world.cam.z; } drag.last = p; return; }
  if (placing && drag.far) { const w = world.toWorld(...p); if (lineable(placing.k)) dragLine(...world.toWorld(...drag.a), ...w); else centre(...w); }
});
function lift(e) {
  if (!fingers.delete(e.pointerId)) return; if (pinch) { if (!fingers.size) pinch = null; return; }
  const d = drag; drag = null; if (!d || e.type === 'pointercancel' || !game) return; if (arranging) { const q = arranging.grab?.g; if (d.far) { if (q && !q.unit && arranging.grab.from !== [q.x, q.y].join()) { world.rise(q.ids); play('built'); } return; } if (q && (!arranging.on || arranging.grab.d < 0.1)) arranging.on = q.work; else if (arranging.on) putAt(brought(arranging.on), ...world.toWorld(...d.b)); return; } if (!d.far || casting || trapping) return tap(...d.b); if (placing) return;
  const [x0, y0] = world.toWorld(Math.min(d.a[0], d.b[0]), Math.min(d.a[1], d.b[1])), [x1, y1] = world.toWorld(Math.max(d.a[0], d.b[0]), Math.max(d.a[1], d.b[1]));
  if (razing) { markBox(x0, y0, x1, y1); return; }
  let l = mine(u => u.u && u.rx > x0 && u.rx < x1 && u.ry > y0 && u.ry - 0.5 < y1); if (l.some(u => u.k !== 'worker')) l = l.filter(u => u.k !== 'worker'); if (l.length) { choose(l); answer(l); }
}
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); if (game) world.cam.z = Math.max(22, Math.min(80, world.cam.z * Math.exp(-e.deltaY * 0.0012))); }, { passive: false });
const sk = $('stick'), knob = $('knob');
const steer = e => { const r = sk.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2; let [x, y] = turned ? [dy, -dx] : [dx, dy]; const R = r.width / 2 - 14, d = Math.hypot(x, y), k = d > R ? R / d : 1; x *= k; y *= k; knob.style.transform = `translate(${x}px,${y}px)`; stick = d < 6 ? [0, 0] : [x / R, y / R]; };
sk.addEventListener('pointerdown', e => { e.preventDefault(); wake(); sk.setPointerCapture(e.pointerId); steer(e); }); sk.addEventListener('pointermove', e => { if (stick) steer(e); });
for (const t of ['pointerup', 'pointercancel']) sk.addEventListener(t, () => { stick = null; knob.style.transform = ''; });
const jump = e => { tut?.did.add('jump'); const m = $('mini'), r = m.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; [world.cam.x, world.cam.y] = turned ? [fy * N, (1 - fx) * N] : [fx * N, fy * N]; };
$('mini').addEventListener('pointerdown', e => { e.preventDefault(); $('mini').setPointerCapture(e.pointerId); jump(e); }); $('mini').addEventListener('pointermove', e => { if (e.buttons) jump(e); });
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys.add(e.key.toLowerCase()); if (!game || !world.s) return; if (e.key === 'Escape') { if (!menu.hidden) { if (game.started || game.solo) { menu.hidden = true; game.paused = false; } } else if (placing || rallying || casting || trapping) act.no(); else if (razing) razing = null; else if (mode) mode = ''; else if (world.sel.size) choose([]); else paused(); } if (e.key === 'Enter' && placing) confirmPlace(); if (arranging) { if (e.key === 'Enter') act.ready(); return; } if (e.key === ' ' && menu.hidden) { e.preventDefault(); act.army(); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
const away = () => { if (!game?.solo || game.done) return; if (!tut) hold(true); if (menu.hidden) paused(); else keepMatch(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) away(); }); addEventListener('pagehide', away);

// --- main loop -----------------------------------------------------------------
let prev = performance.now(), frames = 0;
function frame(now) {
  if (eyes.view.fps < 60 && now - prev < 30) return requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - prev) / 1000); prev = now; if (++frames % 20 === 0) resize();
  if (game) game.tick(dt, onSnap);
  if (world.still) { if (menu.classList.contains('full') && !menu.hidden) return requestAnimationFrame(frame); if (!eyes.view.scenes && reel.t > 1.5) return requestAnimationFrame(frame); world = reel.tick(dt, now, W, H, menu.classList.contains('shade') ? 0 : Math.min(386, W * 0.5)); } // nothing to draw behind a full screen
  else {
    let x = stick ? stick[0] : 0, y = stick ? stick[1] : 0; if (keys.has('a') || keys.has('arrowleft')) x--; if (keys.has('d') || keys.has('arrowright')) x++; if (keys.has('w') || keys.has('arrowup')) y--; if (keys.has('s') || keys.has('arrowdown')) y++;
    const v = 560 / world.cam.z * dt; world.cam.x += x * v; world.cam.y += y * v;
  }
  world.ghost = placing; world.raze = razing; world.draw(g, W, H, dpr, now, dt, drag?.far && !placing && !casting && !trapping && !arranging ? [...drag.a, ...drag.b] : null);
  if (world.still && reel.cut > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = `rgba(8,7,10,${reel.cut})`; g.fillRect(0, 0, cv.width, cv.height); }
  if (game && world.s && !world.still && !hud.hidden) hudTick(now, menu.hidden ? dt : 0);
  { const mid = game && world.s && !world.still; airs(!mid || world.s.ph === 'night', !mid || !(game.paused || game.held || world.s.over) || (!menu.hidden && !!menu.querySelector('.slide'))); }
  requestAnimationFrame(frame);
}
home(); requestAnimationFrame(frame);
keepFresh(() => !!game);
window.nightwall = { get world() { return world; }, get game() { return game; } }; // for tests
