// node test/challenge.js <twist number>: the test player on a daily challenge with that twist
globalThis.document ??= { createElement: () => ({ getContext: () => null }) };
const { challenge } = await import('../www/js/daily.js'), { play } = await import('./bot.js'), { starsFor } = await import('../www/js/campaign.js');
const want = +process.argv[2], seen = []; let n = 0;
for (let i = 0; i < 400 && n < (+process.argv[3] || 1); i++) { const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), m = challenge(d); if (!seen.includes(m.twist)) seen.push(m.twist); if (seen.indexOf(m.twist) !== want) continue; n++; const s = play(m.seed, 1, true, m, false, 'normal', 30); console.log(m.twist, m.map, JSON.stringify(s.over), starsFor(s.over) + ' stars'); }
