// node tools/pages.mjs: makes dist/, the web page version for GitHub Pages: www/ plus the offline worker.
import { cpSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true }); cpSync(join(root, 'www'), dist, { recursive: true });
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dist).sort(), hash = createHash('sha256'); for (const f of files) hash.update(relative(dist, f)).update(readFileSync(f));
const worker = readFileSync(join(root, 'tools/sw.js'), 'utf8'); hash.update(worker);
const list = ['./', ...files.map(f => relative(dist, f).replaceAll('\\', '/')).filter(f => f !== 'index.html')];
const version = hash.digest('hex').slice(0, 12); writeFileSync(join(dist, 'sw.js'), worker.replace('__VERSION__', version).replace('__FILES__', JSON.stringify(list)));
console.log(`dist/ ready: version ${version}, ${list.length} files`);
