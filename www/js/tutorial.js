// The hands-on tutorial: a real solo match with the clock stopped, taught one small task at a time.
// `ui` is the live interface state that main.js shares: world, sim, mode, tab, placing, casting, choose(), stopAll().
import { N, BUILDINGS } from './sim.js';

export class Tutorial {
  constructor(ui) { this.ui = ui; this.i = -1; this.did = new Set(); this.over = false; ui.sim.left = 99999; this.steps = script(ui, this); this.next(); }
  get step() { return this.steps[this.i]; }
  next() { this.i++; this.did.clear(); if (this.i >= this.steps.length) { this.over = true; return; } this.step.begin?.(); this.wait = 0; }
  // Called every frame. Moves on shortly after a task is done, so the player sees it happen.
  tick(dt) { if (!this.over && this.step.done()) { this.wait += dt; if (this.wait > (this.step.hold || 0.7)) this.next(); } }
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
  const spot = b => b && { x: b.x + b.s / 2, y: b.y + b.s / 2 };
  let from = null, academy = null, waveOut = false;
  return [
    { text: () => 'Your keep is in the middle. Drag the round stick with your left thumb to look around.', begin() { from = { ...ui.world.cam }; }, at: () => '#stick', done: () => Math.hypot(ui.world.cam.x - from.x, ui.world.cam.y - from.y) > 4 },
    { text: () => 'This is your map. Blue is you, red is the enemy. Tap the middle to jump back to your keep.', at: () => '#mini', done: () => did('jump') },
    { text: () => 'Your units live in the bar at the bottom. Tap Collector to pick all of them.', at: () => '#bar [data-k=worker]', done: () => ui.world.sel.size > 1 && [...ui.world.sel].every(i => ui.world.ents.get(i)?.k === 'worker') },
    { text: () => 'Slide the two handles to share them between gold, wood and elixir. Then tap Collect.', at: () => document.getElementById('split') ? '#who [data-a=collect]' : '#bar [data-k=worker]', done: () => did('collect') },
    { text: () => 'More collectors means more of everything. Tap Train, then Collector twice.', begin: rich, at: () => toTrain('worker'), done: () => own('worker').length + lined('worker') >= 6 },
    { text: () => own('hovel').length ? 'Your nearest collectors are on it. Hovels make room for more units.' : 'Tap Build, then Hovel. Move it where you like, then tap the green Build button.', begin: rich, at: () => own('hovel').length ? null : toBuild('hovel', 'base'), done: () => own('hovel').some(b => b.done) },
    { text: () => own('barracks').length ? 'Good. A barracks trains knights, archers and cavalry.' : 'Now build a Barracks the same way.', begin: rich, at: () => own('barracks').length ? null : toBuild('barracks', 'base'), done: () => own('barracks').some(b => b.done) },
    { text: () => army() + lined('footman') + lined('archer') + lined('knight') >= 3 ? 'They are on their way.' : 'Tap Train and pick three soldiers. Mix knights and archers.', begin: rich, at: () => army() + lined('footman') + lined('archer') + lined('knight') >= 3 ? null : toTrain('footman'), done: () => army() >= 3 },
    { text: () => 'Tap Build, then Walls, towers, then Wall. Drag your finger to draw a line, then tap Build.', begin() { rich(); ui.stopAll(); look(N / 2, N / 2 - 4); }, at: () => toBuild('wall', 'def'), done: () => own('wall').length >= 3 },
    { text: () => 'Walls block your troops too. Tap a piece of the wall, then Add gate.', begin() { rich(); ui.stopAll(); const w = own('wall')[0]; if (w) look(w.x + 0.5, w.y + 2); }, at: () => { const w = own('wall').map(b => [Math.min(9, ...all(e => e.u).map(u => Math.hypot(u.x - b.x - 0.5, u.y - b.y - 0.9))), b]).sort((a, b) => b[0] - a[0])[0]?.[1]; return [...ui.world.sel].some(i => ui.world.ents.get(i)?.k === 'wall') ? '#card [data-a=gate]' : spot(w); }, done: () => own('gate').length > 0 },
    { hold: 6, text: () => academy?.q.length ? 'Done. The panel shows each soldier now, and after the upgrade.' : academy && ui.world.sel.has(academy.id) ? 'Tap Blades to make your soldiers hit harder.' : 'Here is a free Academy, where you upgrade your troops. Tap it.', begin() { rich(); ui.stopAll(); academy = gift('academy', 6, 3); if (academy) look(academy.x + 1, academy.y + 1); }, at: () => academy && ui.world.sel.has(academy.id) ? '#card [data-k=blade]' : spot(academy), done: () => !academy || !!academy.q.length || me.blade > 0 },
    { text: () => 'Monsters come at night, from the side marked red on your map. Tap Select all, Defend, then Main fort.', begin() { rich(); ui.stopAll(); gift('altar', -7, 3); for (const k of ['footman', 'footman', 'archer', 'archer']) sim.addUnit(k, 0, ...sim.freeSpot(N / 2 + 1, N / 2 + 4)); sim.sides = [0]; }, at: () => army() && ui.army() ? (document.querySelector('#card [data-a=fort]') ? '#card [data-a=fort]' : '#card [data-a=defend]') : '#bar [data-a=army]', done: () => did('defend') },
    { text: () => did('cast') ? 'Tap Select all, Attack, then Closest enemy to finish them.' : 'Here they come! Tap the fire bomb, then tap the monsters.', begin() {
      ui.stopAll(); me.mana = 100; sim.phase = 'night'; sim.night = 1; sim.left = 600; sim.queue = []; sim.events.push(['night', 1]); look(N / 2, 14.5); waveOut = true;
      for (let i = 0; i < 8; i++) sim.addUnit('ghoul', -1, N / 2 - 1.4 + (i % 4) * 0.9, 12.5 + (i >> 2));
    }, at: () => { const foe = all(e => e.o === -1)[0]; return did('cast') ? (ui.army() ? (document.querySelector('#card [data-a=near]') ? '#card [data-a=near]' : '#card [data-a=attack]') : '#bar [data-a=army]') : ui.casting ? foe && { x: foe.x, y: foe.y } : '#powers [data-k=fire]'; }, done: () => waveOut && !all(e => e.o === -1).length },
  ];
}
