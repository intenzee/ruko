// Runs the app on this computer: files from public/, plus the same handler Cloudflare uses.
// The free AI also works here if CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN are set. Without them the rules answer alone.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './api/handler.js';
const here = fileURLToPath(new URL('.', import.meta.url)), root = join(here, 'public');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.gz': 'application/octet-stream' };
// Same headers as on Cloudflare, from the one place they are written down.
const rules = []; for (const l of readFileSync(join(root, '_headers'), 'utf8').split('\n')) { if (/^\S/.test(l)) rules.push([l.replace('*', ''), []]); else if (l.trim()) rules.at(-1)[1].push([l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]); }

const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env;
const run = account && token ? async (model, input) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${model}`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(input) });
  if (!r.ok) throw new Error('status ' + r.status); return (await r.json()).result;
} : undefined;
const seen = new Map();
const allow = async (ip) => { const now = Date.now(), list = (seen.get(ip) || []).filter((t) => now - t < 60_000); list.push(now); if (seen.size > 5000) seen.clear(); seen.set(ip, list); return list.length <= 10; };

let scams = 0; const tally = { get: async () => scams, add: async () => ++scams }; // starts again at zero whenever this program does

const port = Number(process.env.PORT ?? 5190), MAX = 4_000_000;
const server = createServer(async (req, res) => {
  const stop = (code, text) => { res.statusCode = code; res.end(text); };
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return stop(400, 'Bad address'); }
  for (const [start, list] of rules) if (path.startsWith(start)) for (const [k, v] of list) res.setHeader(k, v);
  try {
    if (path.startsWith('/api/') || path === '/share') {
      const parts = []; let size = 0;
      if (path === '/share') req.resume(); else for await (const c of req) { size += c.length; if (size <= MAX) parts.push(c); }
      if (size > MAX) return stop(413, 'Too big');
      const r = await handle(new Request('http://x' + path, { method: req.method, headers: { 'content-type': 'application/json' }, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(parts) }), { run, allow, tally, ip: String(req.headers['cf-connecting-ip'] || req.socket.remoteAddress) });
      r.headers.forEach((v, k) => res.setHeader(k, v));
      if (path === '/share') res.setHeader('connection', 'close');
      return stop(r.status, Buffer.from(await r.arrayBuffer()));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return stop(405, 'Not allowed');
    const file = normalize(join(root, path === '/' ? 'index.html' : /^\/[\w-]+$/.test(path) ? path + '.html' : path));
    if (!file.startsWith(root + sep)) return stop(403, 'Not allowed');
    let data;
    try { if (path === '/_headers') throw 0; data = await readFile(file); } catch { return stop(404, 'Not found'); }
    const etag = `"${createHash('sha1').update(data).digest('base64url')}"`;
    res.setHeader('etag', etag);
    res.setHeader('content-type', types[extname(file)] || 'application/octet-stream');
    if (!res.hasHeader('cache-control')) res.setHeader('cache-control', 'no-cache');
    if (req.headers['if-none-match'] === etag) return stop(304);
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (e) { console.error('server', e?.name); if (!res.headersSent) stop(500, 'Something went wrong'); else res.end(); }
});
server.listen(port, '127.0.0.1', () => console.log(`Ruko on http://localhost:${server.address().port}`));
