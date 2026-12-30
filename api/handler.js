// Everything the server does, written once for Cloudflare (worker.js) and for this computer (server.js).
//   /api/check  a second opinion on a message or picture
//   /api/link   opens a pasted link, reads the post, and gives a second opinion on it
//   /api/count  how many scams Ruko has caught: one number, with nothing about the message or the person
//   /share      only reached when the phone could not catch a share itself
import { S } from '../public/strings.js';
import { askModel } from './ai.js';
import { isSocial, readLink } from './link.js';

const MAX_BODY = 4_000_000;
const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json' } });

async function readBody(request) {
  if (Number(request.headers.get('content-length')) > MAX_BODY) return null;
  try {
    const raw = await request.text(); if (raw.length > MAX_BODY) return null;
    const b = JSON.parse(raw), str = (v, max) => typeof v === 'string' ? v.slice(0, max).trim() : '', image = str(b?.image, MAX_BODY);
    return { lang: Object.hasOwn(S, b?.lang) ? b.lang : 'en', text: str(b?.text, 6000), url: str(b?.url, 2000), image: /^[A-Za-z0-9+/]+=*$/.test(image) ? image : null };
  } catch { return null; }
}

export async function handle(request, { run, allow = async () => true, ip = '', any = false, get, tally } = {}) {
  const { pathname } = new URL(request.url);
  if (pathname === '/share') return new Response(null, { status: 303, headers: { ...headers, location: '/?again=1' } });
  if (pathname === '/api/count') {
    if (!['GET', 'POST'].includes(request.method)) return json(405, { error: 'get_or_post' });
    if (!tally) return json(503, { error: 'count_off' });
    const from = request.headers.get('sec-fetch-site');
    if (request.method === 'POST' && ((from && from !== 'same-origin') || !(await allow('count ' + ip)))) return json(429, { error: 'not_counted' });
    try { return json(200, { scams: await (request.method === 'POST' ? tally.add() : tally.get()) }); } catch { return json(503, { error: 'count_off' }); }
  }
  if (pathname !== '/api/check' && pathname !== '/api/link') return json(404, { error: 'not_found' });
  if (pathname === '/api/check' && request.method === 'GET') return json(200, { ai: !!run }); // the page asks first, so nothing is sent when this is off
  if (request.method !== 'POST') return json(405, { error: 'post_only' });
  if (pathname === '/api/check' && !run) return json(503, { error: 'ai_off' });
  if (!(await allow(ip))) return json(429, { error: 'slow_down' });
  const body = await readBody(request);

  if (pathname === '/api/check') {
    if (!body || (!body.text && !body.image)) return json(400, { error: 'bad_request' });
    const ai = await askModel(run, body);
    return ai ? json(200, ai) : json(502, { error: 'no_answer' });
  }

  if (!body?.url) return json(400, { error: 'bad_request' });
  const post = await readLink(body.url, { any, get, wantImage: !!run });
  if (!post) return json(200, { post: null, social: isSocial(body.url), ai: null });
  const { from, text, site, image, imageType, video } = post;
  const ai = await askModel(run, { lang: body.lang, text: `${video ? 'Words under a video, and its cover picture,' : 'Post or page'} on ${site}\n${from}\n${text}`, image, imageType, isVideo: !!video });
  return json(200, { post: { from, text, video: !!video }, social: isSocial(body.url), ai });
}
