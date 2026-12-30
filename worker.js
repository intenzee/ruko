// Runs Ruko on Cloudflare's free plan. Files in public/ are served by Cloudflare itself; only /api/*, /share and Google's proof file come here.
import { handle } from './api/handler.js';
// Shows Google Search Console who owns the site. Keep it: Google checks again from time to time.
// It is answered here because Cloudflare would redirect a file ending in .html.
const PROOF = 'google91e6bb2f288e2b61.html';

// The number of scams caught, kept in one place so that every phone sees the same number.
export class Tally {
  constructor(ctx) { this.storage = ctx.storage; }
  async fetch(request) {
    let scams = (await this.storage.get('scams')) ?? 0;
    if (request.method === 'POST') await this.storage.put('scams', ++scams);
    return Response.json(scams);
  }
}
let last = { scams: 0, at: 0 }; // read again at most every five seconds, however many people are looking
function tally(env) {
  const ask = async (method) => { const r = await env.TALLY.get(env.TALLY.idFromName(env.TALLY_NAME || 'scams')).fetch('https://tally/', { method }); last = { scams: await r.json(), at: Date.now() }; return last.scams; };
  return { add: () => ask('POST'), get: () => Date.now() - last.at < 5000 ? last.scams : ask('GET') };
}

export default {
  fetch: (request, env) => new URL(request.url).pathname === '/' + PROOF ? new Response('google-site-verification: ' + PROOF, { headers: { 'content-type': 'text/html; charset=utf-8' } }) : handle(request, {
    run: env.AI && ((model, input) => env.AI.run(model, input)),
    allow: async (ip) => (await env.VISITS.limit({ key: ip })).success,
    tally: env.TALLY && tally(env),
    any: true, // Cloudflare has no private network behind it, so any public website can be opened
    ip: request.headers.get('cf-connecting-ip') || '',
  }),
};
