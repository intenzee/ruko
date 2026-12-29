// Checks the pieces around the checker: wording, marked words, offline files, and what the server will and will not hand out.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { request } from 'node:http';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { S } from '../public/strings.js';
import { check, tidy } from '../public/engine.js';
import * as sets from './messages.js';
import { HELPER, askLink, question, unwrap } from '../public/ask.js';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const app = readFileSync('public/app.js', 'utf8'), keys = Object.keys(S.en);
for (const [lang, words] of Object.entries(S)) {
  assert.deepEqual(Object.keys(words).sort(), [...keys].sort(), `${lang}: same wording keys as English`);
  assert.deepEqual(Object.keys(words.r).sort(), Object.keys(S.en.r).sort(), `${lang}: same reasons as English`);
  for (const [k, v] of Object.entries(words)) assert.ok(v, `${lang}.${k} is empty`);
}
for (const [, k] of app.matchAll(/\bt\.([a-z]\w*)/gi)) assert.ok(k in S.en, `app.js uses t.${k}`);
const ids = [...readFileSync('public/engine.js', 'utf8').matchAll(/\bid: '(\w+)'/g)].map((m) => m[1]);
for (const id of ids) assert.ok(S.en.r[id], `reason ${id} has wording`);

for (const [lang, text] of [['en', 'Pay & win? 50% #now +91'], ['hi', 'पैसे भेजो '.repeat(700) + 'अंत'], ['bn', 'টাকা দাও'], ['en', '\ud83d broken 🙂']]) {
  const url = new URL(askLink(text, lang)), q = url.searchParams.get('q');
  assert.ok(url.href.startsWith(HELPER) && url.href.length <= 6100, `link is short enough: ${url.href.length}`);
  assert.ok(q.endsWith(text.slice(-3)), 'the end of the message is kept');
}
assert.equal(new URL(askLink('Pay & win? 50% #now +91', 'en')).searchParams.get('q'), question('Pay & win? 50% #now +91', 'en'), 'nothing is lost on the way');
assert.equal(unwrap(question('hello', 'hi', true)), 'hello');

let withMarks = 0, warned = 0;
for (const [, text] of Object.values(sets).flat()) {
  const r = check(text); if (r.verdict === 'none') continue;
  warned++; if (r.quotes.some((q) => tidy(text).replace(/\s+/g, ' ').includes(q.trim().replace(/\s+/g, ' ')))) withMarks++;
}
assert.ok(withMarks / warned > 0.95, `only ${withMarks}/${warned} warnings can mark a word in the message`);

for (const [, f] of readFileSync('public/sw.js', 'utf8').match(/const FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)) assert.ok(existsSync('public' + (f === '/' ? '/index.html' : f)), `offline file ${f} exists`);
execFileSync('node', ['scripts/stamp.js', '--check'], { stdio: 'inherit' });

execFileSync('node', ['scripts/pages.js', '--check'], { stdio: 'inherit' });
const { PAGES, SITE } = await import('../scripts/pages.js'), map = readFileSync('public/sitemap.xml', 'utf8');
for (const [p, [lang, title, about]] of Object.entries(PAGES)) {
  const html = readFileSync(`public/${p}.html`, 'utf8');
  assert.ok(map.includes(`<loc>${SITE}/${p}</loc>`) && html.includes(`<html lang="${lang}">`) && html.includes(`rel="canonical" href="${SITE}/${p}"`), p + ' can be found');
  assert.ok(title.length <= 65 && about.length <= 165, `${p}: title ${title.length}, description ${about.length}: too long for Google`);
  for (const [, to] of html.matchAll(/href="\/([\w-]*)"/g)) assert.ok(to === '' || to in PAGES, `${p} links to /${to}`);
  assert.ok(!/<script|noindex/.test(html), p);
  assert.ok(html.includes('Made by <a href="https://tanmayroy.vercel.app"'), `${p} says who made it`);
}
assert.ok(!/noindex/.test(readFileSync('public/index.html', 'utf8') + readFileSync('public/_headers', 'utf8')), 'Google is allowed in');
JSON.parse(readFileSync('public/index.html', 'utf8').match(/ld\+json">(.*?)<\/script>/)[1]);

const server = spawn('node', ['server.js'], { env: { ...process.env, PORT: '0', CLOUDFLARE_API_TOKEN: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
try {
  const port = await new Promise((ok) => server.stdout.on('data', (d) => { const m = String(d).match(/:(\d+)/); if (m) ok(m[1]); }));
  const get = (path, method = 'GET', headers = {}) => new Promise((ok, no) => request({ port, host: '127.0.0.1', path, method, headers }, (r) => { r.resume(); r.on('end', () => ok(r)); }).on('error', no).end());
  const home = await get('/');
  assert.equal(home.statusCode, 200); assert.match(home.headers['content-security-policy'], /default-src 'none'/);
  assert.equal((await get('/app.js', 'GET', { 'if-none-match': (await get('/app.js')).headers.etag })).statusCode, 304);
  for (const p of ['/server.js', '/package.json', '/api/ai.js', '/api/link.js', '/worker.js', '/wrangler.jsonc', '/_headers', '/.gitignore', '/../server.js', '/..%2fserver.js', '/vendor/..%2f..%2fserver.js', '/%', '/%00', '/vendor/']) assert.ok((await get(p)).statusCode >= 400, `${p} must not be served`);
  assert.equal((await get('/', 'POST')).statusCode, 405);
  for (const p of ['/scams', '/hi', '/robots.txt', '/sitemap.xml', '/share.png']) assert.equal((await get(p)).statusCode, 200, p);
  const share = await get('/share', 'POST'); assert.equal(share.statusCode, 303); assert.equal(share.headers.location, '/?again=1');
  assert.equal((await get('/')).statusCode, 200, 'still running after bad addresses');
} finally { server.kill(); }
console.log(`site: all checks passed (${withMarks}/${warned} warnings mark the words)`);
