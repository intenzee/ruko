// Runs Ruko on Cloudflare's free plan. Files in public/ are served by Cloudflare itself; only /api/*, /share and Google's proof file come here.
import { handle } from './api/handler.js';
// Shows Google Search Console who owns the site. Keep it: Google checks again from time to time.
// It is answered here because Cloudflare would redirect a file ending in .html.
const PROOF = 'google91e6bb2f288e2b61.html';
export default {
  fetch: (request, env) => new URL(request.url).pathname === '/' + PROOF ? new Response('google-site-verification: ' + PROOF, { headers: { 'content-type': 'text/html; charset=utf-8' } }) : handle(request, {
    run: env.AI && ((model, input) => env.AI.run(model, input)),
    allow: async (ip) => (await env.VISITS.limit({ key: ip })).success,
    any: true, // Cloudflare has no private network behind it, so any public website can be opened
    ip: request.headers.get('cf-connecting-ip') || '',
  }),
};
