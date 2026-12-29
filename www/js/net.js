// Two ways to run a match behind one interface: on this device, or on the server.
import { Sim, DT } from './sim.js';
import { SERVER } from './config.js';
import { freeze, thaw } from './save.js';
export const SPEEDS = [1, 2, 3];

export class LocalGame {
  constructor(level, seed = (Math.random() * 1e9) | 0, mission = null, endless = false, boons = null) { this.level = level; this.mission = mission; this.sim = new Sim(seed, 1, level, mission, endless, boons); this.held = false; this.speed = 1; this.endless = endless; this.acc = 0; this.n = 0; this.paused = false; this.names = ['You']; this.solo = true; }
  get map() { return this.sim.map(); }
  // Orders still count while time stands still; the picture is brought up to date at once.
  cmd(c) { this.sim.cmd(0, c); if (this.held) { this.sim.countSupply(); this.stale = true; } }
  get still() { return this.paused || this.held; }
  // A match as plain data, and back again. It always comes back with time standing still.
  save() { return { level: this.level, mission: this.mission?.i ?? null, endless: this.endless, speed: this.speed, won: this.won || 0, record: !!this.record, match: freeze(this.sim) }; }
  static load(d) { const sim = thaw(d.match, d.level); if (!sim || sim.over) return null; const g = Object.create(LocalGame.prototype); return Object.assign(g, { level: d.level, mission: sim.plan, sim, endless: d.endless, acc: 0, n: 0, paused: false, held: true, stale: true, speed: SPEEDS.includes(d.speed) ? d.speed : 1, won: d.won, record: d.record, names: ['You'], solo: true }); }
  tick(dt, onSnap) {
    if (this.paused || this.done) return; if (this.held) { if (this.stale) { this.stale = false; onSnap(this.sim.snapshot()); } return; }
    this.acc = Math.min(0.25, this.acc + dt * this.speed);
    while (this.acc >= DT) { this.acc -= DT; this.sim.step(); if (++this.n % (2 * this.speed) === 0 || this.sim.over) { const s = this.sim.snapshot(); onSnap(s); if (s.over) { this.done = true; return; } } }
  }
  leave() { this.done = true; }
}

export function defaultServer() {
  if (SERVER) return SERVER;
  return !window.Capacitor && /^https?:$/.test(location.protocol) ? location.origin.replace(/^http/, 'ws') + '/play' : '';
}

export class OnlineGame {
  // on: { room, start, snap, error, link }
  constructor(url, hello, on) { this.url = url; this.on = on; this.names = []; this.open(hello); }
  open(hello) {
    let ws; try { ws = this.ws = new WebSocket(this.url); } catch { this.on.error('That server address does not work.'); return; }
    const timer = setTimeout(() => ws.close(), 8000);
    ws.onopen = () => { clearTimeout(timer); ws.send(JSON.stringify(hello)); };
    ws.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.s) { this.on.snap(m.s); if (m.s.over) this.done = true; return; }
      if (m.r === 'room') { this.token = m.token; this.code = m.code; this.names = m.names; this.on.link(true); this.on.room(m); }
      else if (m.r === 'start') { this.map = m.map; this.you = m.you; this.names = m.names; this.started = true; this.on.link(true); this.on.start(this); }
      else if (m.r === 'err') { this.done = true; this.on.error(m.text); ws.close(); }
    };
    ws.onclose = () => {
      clearTimeout(timer); if (this.done) return;
      if (!this.token) { this.done = true; this.on.error('Could not reach the game server.'); return; }
      this.on.link(false); setTimeout(() => { if (!this.done) this.open({ j: 'join', code: this.code, token: this.token }); }, 1500);
    };
  }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  cmd(c) { this.send({ c }); }
  tick() {}
  leave() { this.send({ j: 'leave' }); this.done = true; this.ws?.close(); }
}
