// Names the offline copies in sw.js after their contents, so phones pick up a new version exactly when something changed.
// `node scripts/stamp.js --check` only reports whether that is up to date.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const pub = new URL('../public/', import.meta.url).pathname.replaceAll('%20', ' ');
const hash = (files) => { const h = createHash('sha256'); for (const f of files) h.update(f).update(readFileSync(join(pub, f))); return h.digest('hex').slice(0, 10); };
const before = readFileSync(join(pub, 'sw.js'), 'utf8');
const shell = [...before.match(/const FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1] === '/' ? 'index.html' : m[1].slice(1));
const vendor = readdirSync(join(pub, 'vendor'), { recursive: true }).map(String).filter((f) => /\.(js|gz)$/.test(f)).sort().map((f) => 'vendor/' + f);
const after = before.replace(/const SHELL = '[^']*'/, `const SHELL = 'shell-${hash(shell)}'`).replace(/VENDOR = '[^']*'/, `VENDOR = 'vendor-${hash(vendor)}'`);
if (process.argv.includes('--check')) { if (before !== after) { console.error('sw.js is out of date: run `node scripts/stamp.js`'); process.exit(1); } console.log('stamp: up to date'); }
else if (before !== after) { writeFileSync(join(pub, 'sw.js'), after); console.log('stamp: new version'); }
