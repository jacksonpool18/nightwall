// The hands-on tutorial: a real solo match with the clock stopped, taught one small task at a time.
// It is written for people who never play games: the text always names the one thing to tap next, and nothing can go wrong.
// Part 1 is the basics, enough to play. Part 2 is optional and covers the rest.
// `ui` is the live interface state that main.js shares: world, sim, mode, tab, placing, casting, choose(), stopAll().
import { N, BUILDINGS } from './sim.js';

export class Tutorial {
  constructor(ui, part = 1) { this.ui = ui; this.part = part; this.i = -1; this.did = new Set(); this.over = false; ui.sim.left = 99999; this.steps = script(ui, this)[part - 1]; this.next(); }
  get step() { return this.steps[this.i]; }
  next() { this.i++; this.did.clear(); if (this.i >= this.steps.length) { this.over = true; return; } this.step.begin?.(); this.wait = 0; }
  // Called every frame. Moves on shortly after a task is done, so the player sees it happen.
  tick(dt) { if (!this.over && this.step.done()) { this.wait += dt; if (this.wait > (this.step.hold || 1.1)) this.next(); } }
}

function script(ui, tut) {
  const sim = ui.sim, me = sim.players[0], all = f => [...sim.ents.values()].filter(f), own = k => all(e => e.k === k && e.o === 0), did = k => tut.did.has(k);
  const army = () => all(e => e.o === 0 && e.u && e.k !== 'worker').length, lined = k => all(e => e.q).flatMap(e => e.q).filter(q => q.k === k).length;
  const rich = () => { me.gold = Math.max(me.gold, 400); me.wood = Math.max(me.wood, 400); me.elixir = Math.max(me.elixir, 100); };
  const look = (x, y) => { ui.world.cam.x = x; ui.world.cam.y = y; };
  const gift = (k, dx, dy) => { // a finished building on the nearest free spot
    for (let r = 0; r < 14; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const x = N / 2 + dx + i, y = N / 2 + dy + j, s = BUILDINGS[k].size; if (Math.max(Math.abs(i), Math.abs(j)) !== r || x < 3 || y < 3 || x + s > N - 3 || y + s > N - 3) continue;
      let free = true; for (let b = -1; b <= s; b++) for (let a = -1; a <= s; a++) if (sim.blocked(x + a, y + b)) free = false;
      if (free) return sim.addBuilding(k, 0, x, y, true);
    }
    return null;
  };
  // What to tap next on the way to building or training something.
  const toBuild = (k, tab) => ui.placing ? (ui.placing.k === k ? '#card [data-a=yes]' : '#card [data-a=no]') : ui.mode !== 'build' ? '#bar [data-k=build]' : ui.tab !== tab ? `#card [data-k=${tab}]` : `#card [data-k=${k}]`;
  const toTrain = k => ui.mode === 'train' ? `#card [data-k=${k}]` : '#bar [data-k=train]';
  const sayBuild = (goal, k, tab) => { const name = BUILDINGS[k].name; return ui.placing?.k === k ? 'Good. Now tap the green Build button.' : ui.placing ? 'Tap Cancel.' : ui.mode !== 'build' ? `${goal} Tap the red Build button.` : ui.tab !== tab ? 'Now tap Walls, towers.' : `Now tap ${name}.`; };
  const sayTrain = (goal, name) => ui.mode === 'train' ? `Now tap ${name}.` : `${goal} Tap the red Train button.`;
  const spot = b => b && { x: b.x + b.s / 2, y: b.y + b.s / 2 }, home = () => { ui.stopAll(); look(N / 2, N / 2 + 1); };
  const troops = (...l) => { for (const k of l) sim.addUnit(k, 0, ...sim.freeSpot(N / 2 + 1, N / 2 + 4)); }, soldiers = () => army() + lined('footman') + lined('archer') + lined('knight');
  const foes = n => { me.mana = 100; sim.phase = 'night'; sim.night = 1; sim.left = 9999; sim.queue = []; sim.events.push(['night', 1]); look(N / 2, 14.5); waveOut = true; for (let i = 0; i < n; i++) sim.addUnit('ghoul', -1, N / 2 - 1.4 + (i % 4) * 0.9, 12.5 + (i >> 2)); };
  const left = () => all(e => e.o === -1), won = () => waveOut && !left().length;
  const asked = a => document.querySelector(`#card [data-a=${a}]`);
  const sayOrder = (order, a, then) => !ui.army() ? 'Tap Select all to pick your whole army.' : asked(a) ? `Now tap ${then}.` : `Now tap ${order}.`;
  const toOrder = (order, a) => !ui.army() ? '#bar [data-a=army]' : asked(a) ? `#card [data-a=${a}]` : `#card [data-a=${order}]`;
  const reserves = () => { if (!army()) troops('footman', 'footman', 'archer'); me.mana = Math.max(me.mana, 50); if (!did('fight')) sent = sim.time; else if (sim.time - sent > 12) tut.did.delete('fight'); }; // the lesson cannot be lost
  let from = null, academy = null, waveOut = false, sent = 0;
  const basics = [
    { text: () => 'This is your castle. Keep it standing. Put your thumb on the round stick and slide it to look around.', begin() { from = { ...ui.world.cam }; }, at: () => '#stick', done: () => Math.hypot(ui.world.cam.x - from.x, ui.world.cam.y - from.y) > 2.5 },
    { text: () => 'These little workers are collectors. They gather gold and wood by themselves. Tap Collector to pick them.', begin: home, at: () => '#bar [data-k=worker]', done: () => ui.world.sel.size > 1 && [...ui.world.sel].every(i => ui.world.ents.get(i)?.k === 'worker') },
    { text: () => sayTrain('More workers means more gold.', 'Collector'), begin() { rich(); ui.stopAll(); }, at: () => toTrain('worker'), done: () => own('worker').length + lined('worker') >= 5 },
    { text: () => own('barracks').length ? 'Your workers are building it. Soldiers will come from here.' : sayBuild('Next, a place to train soldiers.', 'barracks', 'base'), begin() { rich(); home(); }, at: () => own('barracks').length ? null : toBuild('barracks', 'base'), done: () => own('barracks').some(b => b.done) },
    { text: () => soldiers() >= 2 ? 'They are getting ready.' : ui.mode === 'train' ? `Now tap Knight${soldiers() ? ' once more' : ' twice'}.` : 'Time for soldiers. Tap the red Train button.', begin() { rich(); ui.stopAll(); }, at: () => soldiers() >= 2 ? null : toTrain('footman'), done: () => army() >= 2 },
    { text: () => `Monsters come at night. ${sayOrder('Defend', 'fort', 'Main fort')}`, begin() { ui.stopAll(); troops('footman', 'footman', 'archer', 'archer'); sim.sides = [0]; }, at: () => toOrder('defend', 'fort'), done: () => did('defend') },
    { clock: true, hold: 0.3, text: () => ui.sure ? 'Tap it once more to be sure.' : 'The clock shows how long until night. You are ready, so skip the wait. Tap the moon button.', begin() { ui.stopAll(); sim.left = 60; }, at: () => { sim.left = Math.max(sim.left, 40); return '#dusk'; }, done: () => did('dusk') },
    { text: () => did('fight') ? 'Your army fights by itself. Just watch.' : `Here they come! ${sayOrder('Attack', 'near', 'Closest enemy')}`, begin() { ui.stopAll(); foes(5); }, at: () => { reserves(); return did('fight') ? null : toOrder('attack', 'near'); }, done: won },
  ];
  const more = [
    { text: () => 'This small square is your map. Blue is you, red is the enemy. Tap the middle of it to jump to your castle.', begin() { rich(); if (!own('barracks').length) gift('barracks', -7, -2); troops('footman', 'footman', 'archer', 'archer'); }, at: () => '#mini', done: () => did('jump') },
    { text: () => document.getElementById('split') ? 'Slide the two handles to choose who gathers gold, wood and elixir. Then tap Collect.' : 'You decide what your workers gather. Tap Collector.', begin: home, at: () => document.getElementById('split') ? '#who [data-a=collect]' : '#bar [data-k=worker]', done: () => did('collect') },
    { text: () => own('hovel').length ? 'Your workers are building it.' : sayBuild('Every unit needs a bed. A hovel makes room for more.', 'hovel', 'base'), begin() { rich(); ui.stopAll(); }, at: () => own('hovel').length ? null : toBuild('hovel', 'base'), done: () => own('hovel').some(b => b.done) },
    { text: () => ui.placing?.k === 'wall' ? 'Slide your finger over the ground to draw a longer wall. Then tap the green Build button.' : sayBuild('Walls slow monsters down.', 'wall', 'def'), begin() { rich(); ui.stopAll(); look(N / 2, N / 2 - 4); }, at: () => toBuild('wall', 'def'), done: () => own('wall').length >= 1 },
    { text: () => [...ui.world.sel].some(i => ui.world.ents.get(i)?.k === 'wall') ? 'Now tap Add gate.' : 'Walls block your troops too, so they need a gate. Tap a piece of your wall.', begin() { rich(); ui.stopAll(); const w = own('wall')[0]; if (w) look(w.x + 0.5, w.y + 2); }, at: () => { const w = own('wall').map(b => [Math.min(9, ...all(e => e.u).map(u => Math.hypot(u.x - b.x - 0.5, u.y - b.y - 0.9))), b]).sort((a, b) => b[0] - a[0])[0]?.[1]; return [...ui.world.sel].some(i => ui.world.ents.get(i)?.k === 'wall') ? '#card [data-a=gate]' : spot(w); }, done: () => own('gate').length > 0 },
    { hold: 6, text: () => academy?.q.length ? 'Done. The panel shows each soldier now, and after the upgrade.' : academy && ui.world.sel.has(academy.id) ? 'Now tap Blades. Your soldiers will hit harder.' : 'This is an Academy. It makes your troops stronger. Tap it.', begin() { rich(); ui.stopAll(); academy = gift('academy', 6, 3); if (academy) look(academy.x + 1, academy.y + 1); }, at: () => academy && ui.world.sel.has(academy.id) ? '#card [data-k=blade]' : spot(academy), done: () => !academy || !!academy.q.length || me.blade > 0 },
    { text: () => !did('cast') ? ui.casting ? 'Now tap the monsters to drop it on them.' : 'Monsters! You can throw a fire bomb. Tap the bomb.' : did('fight') ? 'Your army fights by itself. Just watch.' : `Finish them off. ${sayOrder('Attack', 'near', 'Closest enemy')}`, begin() { ui.stopAll(); gift('altar', -7, 3); foes(8); },
      at: () => { reserves(); const foe = left()[0]; return !did('cast') ? ui.casting ? foe && { x: foe.x, y: foe.y } : '#powers [data-k=fire]' : did('fight') ? null : toOrder('attack', 'near'); }, done: won },
  ];
  return [basics, more];
}
