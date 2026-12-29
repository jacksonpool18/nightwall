import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';

const boot = () => new Promise(done => { const p = spawn(process.execPath, ['server/server.js'], { env: { ...process.env, PORT: '0' } }); p.stdout.on('data', d => { const m = /port (\d+)/.exec(d); if (m) done([p, m[1]]); }); });
function client(port, hello) {
  const ws = new WebSocket(`ws://localhost:${port}/play`), got = [], waits = []; ws.on('open', () => ws.send(JSON.stringify(hello)));
  ws.on('message', d => { got.push(JSON.parse(d)); for (const w of [...waits]) w(); });
  const until = f => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), 5000), go = () => { const i = got.findIndex(f); if (i >= 0) { clearTimeout(t); waits.splice(waits.indexOf(go), 1); ok(got.splice(0, i + 1).pop()); } }; waits.push(go); go(); });
  return { ws, until, send: m => ws.send(JSON.stringify(m)) };
}
test('two players meet, play, and one reconnects', async () => {
  const [srv, port] = await boot();
  try {
    assert.equal((await fetch(`http://localhost:${port}/`)).status, 200); assert.equal((await fetch(`http://localhost:${port}/..%2fpackage.json`)).status, 404);
    const a = client(port, { j: 'create', name: 'Ada' }), ra = await a.until(m => m.r === 'room'), b = client(port, { j: 'join', code: ra.code, name: 'Bo' }), rb = await b.until(m => m.r === 'room');
    assert.deepEqual(rb.names, ['Ada', 'Bo']); b.send({ j: 'start' }); a.send({ j: 'start' });
    const sb = await b.until(m => m.r === 'start'); assert.equal(sb.you, 1); assert.equal(sb.map.t.length, 56 * 56);
    const s1 = (await b.until(m => m.s)).s, keep = s1.e.find(e => e[2] === -2)[0]; b.send({ c: { t: 'train', id: keep, k: 'worker' } });
    const s2 = await b.until(m => m.s && m.s.pl[1][0] === 195); assert.equal(s2.s.pl[0][0], 220, 'the other purse is untouched');
    b.ws.terminate(); const b2 = client(port, { j: 'join', code: ra.code, token: rb.token }); assert.equal((await b2.until(m => m.r === 'start')).you, 1); await b2.until(m => m.s);
    const c = client(port, { j: 'join', code: ra.code, name: 'Late' }); assert.match((await c.until(m => m.r === 'err')).text, /already started/);
    for (const x of [a, b2, c]) x.ws.terminate();
  } finally { srv.kill(); }
});
