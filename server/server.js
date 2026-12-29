// Nightwall game server: serves the game and runs every online match.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { randomInt, randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { Sim, LEVELS } from '../www/js/sim.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../www');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const MAX_ROOMS = 200, MAX_PLAYERS = 4, EMPTY_MS = 60_000, STEP_MS = 50;
const rooms = new Map();

const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/') p = '/index.html';
    const file = path.join(ROOT, p); if (!file.startsWith(ROOT + path.sep)) throw 0;
    const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }); res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
});
const wss = new WebSocketServer({ server, path: '/play', maxPayload: 8192, perMessageDeflate: { threshold: 1024 } });

const send = (ws, m) => { if (ws?.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m)); };
const names = r => r.slots.map(s => s.name);
const newCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c; do c = Array.from({ length: 4 }, () => L[randomInt(L.length)]).join(''); while (rooms.has(c)); return c; };
const tellRoom = r => r.slots.forEach((s, i) => send(s.ws, { r: 'room', code: r.code, you: i, names: names(r), token: s.token, started: !!r.sim }));
const startMsg = (r, i) => ({ r: 'start', map: r.sim.map(), you: i, names: names(r) });
const close = r => { clearInterval(r.timer); rooms.delete(r.code); };

function begin(r) {
  r.sim = new Sim(randomInt(1e9), r.slots.length, r.level); r.slots.forEach((s, i) => send(s.ws, startMsg(r, i)));
  let last = Date.now(), acc = 0, n = 0;
  r.timer = setInterval(() => {
    const now = Date.now(); acc = Math.min(500, acc + now - last); last = now;
    if (r.slots.some(s => s.ws)) r.empty = 0; else if (!r.empty) r.empty = now; else if (now - r.empty > EMPTY_MS) return close(r);
    try {
      while (acc >= STEP_MS) {
        acc -= STEP_MS; r.sim.step();
        if (++n % 2 && !r.sim.over) continue;
        const s = JSON.stringify({ s: r.sim.snapshot() });
        // skip a client that is far behind instead of queueing without limit
        for (const p of r.slots) if (p.ws && (p.ws.bufferedAmount < 400_000 || r.sim.over)) send(p.ws, s);
        if (r.sim.over) return close(r);
      }
    } catch (e) { console.error('match', r.code, e); r.slots.forEach(p => send(p.ws, { r: 'err', text: 'The match hit a problem and had to end.' })); close(r); }
  }, STEP_MS);
}

wss.on('connection', ws => {
  let room = null, slot = null, budget = 60; ws.alive = true;
  const refill = setInterval(() => { budget = Math.min(60, budget + 15); }, 500);
  ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {});
  const fail = text => send(ws, { r: 'err', text });
  const enter = (r, s) => { room = r; slot = s; if (s.ws && s.ws !== ws) s.ws.terminate(); s.ws = ws; };
  const gone = left => {
    if (!room || slot.ws !== ws) return; slot.ws = null;
    if (!room.sim) { room.slots = room.slots.filter(s => s !== slot); room.slots.length ? tellRoom(room) : close(room); }
    else if (left) slot.token = randomUUID();
    room = null;
  };
  ws.on('message', raw => {
    if (--budget < 0) return; let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.c) { if (room?.sim) try { room.sim.cmd(room.slots.indexOf(slot), m.c); } catch (e) { console.error('command', e); } return; }
    const name = (typeof m.name === 'string' && m.name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 14)) || 'Warden';
    if (m.j === 'create' && !room) {
      if (rooms.size >= MAX_ROOMS) return fail('The server is full. Try again soon.');
      const r = { code: newCode(), slots: [], sim: null, level: Object.hasOwn(LEVELS, m.level) ? m.level : 'normal' }; rooms.set(r.code, r);
      const s = { name, token: randomUUID() }; r.slots.push(s); enter(r, s); tellRoom(r);
    } else if (m.j === 'join' && !room) {
      const r = rooms.get(String(m.code).toUpperCase()); if (!r) return fail('No game has that code.');
      const back = m.token && r.slots.find(s => s.token === m.token);
      if (back) { enter(r, back); tellRoom(r); if (r.sim) send(ws, startMsg(r, r.slots.indexOf(back))); return; }
      if (r.sim) return fail('That game has already started.'); if (r.slots.length >= MAX_PLAYERS) return fail('That game is full.');
      const s = { name, token: randomUUID() }; r.slots.push(s); enter(r, s); tellRoom(r);
    } else if (m.j === 'start') { if (room && !room.sim && room.slots[0] === slot) begin(room); } else if (m.j === 'leave') gone(true);
  });
  ws.on('close', () => { clearInterval(refill); gone(false); });
});
const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15_000);
server.on('close', () => clearInterval(beat));
const port = Number(process.env.PORT ?? 8080);
server.listen(port, () => console.log('Nightwall is running on port ' + server.address().port));
