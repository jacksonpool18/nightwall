// node test/maps.js [mission]: draws each campaign map as text (K keep, # rock, T tree, $ gold, * elixir, w building)
import { MISSIONS } from '../www/js/missions.js';
import { Sim, N } from '../www/js/sim.js';
MISSIONS.forEach((m, i) => { if (process.argv[2] && +process.argv[2] !== i + 1) return; const s = new Sim(4000 + i * 97, 1, 'normal', m); console.log(i + 1, m.name, 'open tiles per side', [...new Set(m.sides.flat())].map(d => d + ':' + s.frontTiles(d).length).join(' '));
  for (let y = 0; y < N; y += process.argv[2] ? 1 : 2) console.log([...Array(N)].map((_, x) => { const b = s.at[y * N + x]; return b ? (s.ents.get(b).k === 'keep' ? 'K' : 'w') : ' T$#-*'[s.t[y * N + x]] ?? '?'; }).join('')); });
