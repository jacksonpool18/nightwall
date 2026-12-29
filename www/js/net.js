// Two ways to run a match behind one interface: on this device, or on the server.
import { Sim, DT } from './sim.js';
import { SERVER } from './config.js';

export class LocalGame {
  constructor(level, seed = (Math.random() * 1e9) | 0, mission = null, endless = false, boons = null) { this.level = level; this.mission = mission; this.sim = new Sim(seed, 1, level, mission, endless, boons); this.endless = endless; this.acc = 0; this.n = 0; this.paused = false; this.names = ['You']; this.solo = true; }
  get map() { return this.sim.map(); }
  cmd(c) { this.sim.cmd(0, c); }
  tick(dt, onSnap) {
    if (this.paused || this.done) return;
    this.acc = Math.min(0.25, this.acc + dt);
    while (this.acc >= DT) { this.acc -= DT; this.sim.step(); if (++this.n % 2 === 0 || this.sim.over) { const s = this.sim.snapshot(); onSnap(s); if (s.over) { this.done = true; return; } } }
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
