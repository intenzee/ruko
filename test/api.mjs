// Exercises the server against a stand-in for the free AI, through the same worker Cloudflare runs.
import assert from 'node:assert/strict';
import worker from '../worker.js';
import { readAnswer } from '../api/ai.js';
import { isSocial, readLink } from '../api/link.js';
console.error = () => {};
let sent = null, reply, visits = {};
const env = { AI: { run: async (model, input) => { sent = { model, input }; if (reply instanceof Error) throw reply; return reply; } }, VISITS: { limit: async ({ key }) => ({ success: (visits[key] = (visits[key] || 0) + 1) <= 10 }) } };
let n = 0;
const call = async (path, body, { method = 'POST', ip = 'ip' + ++n, e = env } = {}) => { const r = await worker.fetch(new Request('https://x' + path, { method, headers: { 'cf-connecting-ip': ip }, body: method === 'GET' ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }), e); const raw = await r.text(); return { status: r.status, raw, headers: r.headers, get out() { return JSON.parse(raw); } }; };
const says = (verdict, ...reasons) => ({ choices: [{ message: { content: JSON.stringify({ verdict, reasons }) } }] });

// the web page
reply = says('danger', 'a', 'b', 'c');
let r = await call('/api/check', { text: 'hello', lang: 'hi' });
assert.equal(r.status, 200); assert.deepEqual(r.out, { verdict: 'danger', reasons: ['a', 'b'] }); assert.match(sent.input.messages[0].content, /Devanagari/); assert.match(sent.input.messages[1].content[0].text, /hello/);
r = await call('/api/check', { image: 'aGVsbG8=', lang: 'constructor' }); assert.equal(sent.input.messages[1].content[1].image_url.url, 'data:image/jpeg;base64,aGVsbG8='); assert.match(sent.input.messages[0].content, /simple English/);
for (const bad of [{}, { image: '<script>' }, 'not json', 'null', '[]']) assert.equal((await call('/api/check', bad)).status, 400);
assert.equal((await call('/api/check', { text: 'x'.repeat(4_100_000) })).status, 400);
assert.equal((await call('/api/check', {}, { method: 'PUT' })).status, 405); assert.equal((await call('/api/nothing', {})).status, 404);
reply = new Error('daily free limit reached'); assert.equal((await call('/api/check', { text: 'x' })).status, 502);
for (let i = 0; i < 10; i++) await call('/api/check', { text: 'x' }, { ip: 'busy' }); assert.equal((await call('/api/check', { text: 'x' }, { ip: 'busy' })).status, 429);
assert.deepEqual((await call('/api/check', null, { method: 'GET' })).out, { ai: true });
const off = { VISITS: env.VISITS }; assert.deepEqual((await call('/api/check', null, { method: 'GET', e: off })).out, { ai: false }); assert.equal((await call('/api/check', { text: 'x' }, { e: off })).status, 503);
r = await call('/share', 'x'); assert.equal(r.status, 303); assert.equal(r.headers.get('location'), '/?again=1');

// pasted links
const page = (title, text, image) => `<html><head><title>x</title><meta property="og:title" content="${title}" /><meta property="og:description" content="${text}" />${image ? `<meta property="og:image" content="${image}">` : ''}</head><body>`;
const html = (body, status = 200, more = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...more } });
let asked = []; const web = (answers) => async (url, o) => { asked.push({ url, ...o }); const a = answers[url]; if (!a) throw new Error('unexpected ' + url); return a(); };
const short = 'https://www.facebook.com/share/p/abc12345/', full = 'https://www.facebook.com/61550/posts/1221';
let post = await readLink('https://m.facebook.com/share/p/abc12345/', { get: web({ [short]: () => html(null, 302, { location: '/story.php?story_fbid=1221&id=61550&rdid=track&share_url=x' }), [full]: () => html(page('Smart Money &amp; Co', 'Earn &#x20b9;1 lakh &quot;daily&quot;\nJoin', 'https://scontent.fbcdn.net/a.jpg?x=1&amp;y=2')), 'https://scontent.fbcdn.net/a.jpg?x=1&y=2': () => new Response(Buffer.from('pic'), { headers: { 'content-type': 'image/jpeg' } }) }) });
assert.deepEqual(post, { from: 'Smart Money & Co', text: 'Earn ₹1 lakh "daily"\nJoin', site: 'facebook.com', image: Buffer.from('pic').toString('base64'), imageType: 'image/jpeg' });
for (const [from, to] of [['https://www.facebook.com/groups/1/permalink/2/?rdid=x&share_url=y', 'https://www.facebook.com/groups/1/permalink/2/'], ['https://m.facebook.com/watch/?v=9&mibextid=z', 'https://www.facebook.com/watch/?v=9'], ['https://www.facebook.com/photo/?fbid=1&set=a.2&__tn__=q', 'https://www.facebook.com/photo/?fbid=1&set=a.2']]) assert.ok(await readLink(from, { get: web({ [to]: () => html(page('Someone', 'Some words')) }) }), 'opened plainly: ' + to);
assert.equal(asked[0].headers['user-agent'], 'RukoLinkCheck/1.0', 'says who it is'); assert.ok(asked.every((a) => !a.headers.cookie));
for (const [title, text] of [['Log in or sign up to view', 'See posts, photos and more on Facebook.'], ['Kodak', 'Kodak. 91,982 followers · 68 talking about this. The folks'], ['Facebook', ''], ['Error', '']]) assert.equal(await readLink(short, { get: web({ [short]: () => html(page(title, text)) }) }), null, 'nothing to read: ' + title);
assert.deepEqual(await readLink(short, { get: web({ [short]: () => html(page('Facebook', '#Alert! SBI has no link with this')) }) }), { from: '', text: '#Alert! SBI has no link with this', site: 'facebook.com' });
assert.equal((await readLink(short, { get: web({ [short]: () => html(page('My | Had a day | Facebook', 'Had a day')) }) })).text, 'Had a day');
asked = []; const never = web({});
for (const bad of ['http://localhost/x', 'http://127.0.0.1/', 'http://169.254.169.254/latest', 'http://[::1]/', 'https://router.local/', 'file:///etc/passwd', 'https://a:b@facebook.com/', 'https://facebook.com:8443/', 'not a link']) assert.equal(await readLink(bad, { get: never, any: true }), null, bad);
for (const bad of ['https://example.com/', 'https://facebook.com.evil.xyz/', 'https://notfacebook.com/']) { assert.equal(await readLink(bad, { get: never }), null, bad); assert.equal(isSocial(bad), false); }
assert.equal(asked.length, 0, 'nothing private or unlisted is ever visited');
assert.equal(await readLink(short, { get: web({ [short]: () => html(null, 302, { location: 'http://127.0.0.1/admin' }) }) }), null); assert.equal(await readLink(short, { any: true, get: web({ [short]: () => html(null, 302, { location: 'http://10.0.0.1/' }) }) }), null, 'a redirect cannot lead inside');
assert.equal(await readLink(short, { get: web({ [short]: () => html(null, 302, { location: short }) }) }), null, 'going round in circles ends');
assert.ok((await readLink('https://shop.example.com/', { any: true, get: web({ 'https://shop.example.com/': () => html(page('Sarees 90% off', 'Prepaid only')) }) })).text);
post = await readLink('https://youtu.be/x', { get: async (u) => { assert.match(u, /^https:\/\/www\.youtube\.com\/oembed/); return Response.json({ title: 'T', author_name: 'A' }); } }); assert.deepEqual(post, { from: 'A', text: 'T', site: 'youtube.com', video: true });
for (const path of ['reel/AbC_123/?igsh=MWQ1==', 'reels/AbC_123/', 'someone/reel/AbC_123/']) { const plainly = 'https://www.instagram.com/' + path.split('?')[0]; post = await readLink('https://www.instagram.com/' + path, { get: web({ [plainly]: () => html(page('Chiva on Instagram: &quot;Earn daily&quot;', '672K likes, 5,464 comments - chiva on December 11, 2026: &quot;Earn daily, say &quot;yes&quot; now&quot;. ')) }) }); assert.deepEqual(post, { from: 'Chiva', text: 'Earn daily, say "yes" now', site: 'instagram.com', video: true }); }
assert.equal(await readLink('https://www.instagram.com/reel/gone12345/', { get: web({ 'https://www.instagram.com/reel/gone12345/': () => html('<head><title>Instagram</title></head>') }) }), null, 'a deleted reel');
for (const [u, yes] of [['https://www.facebook.com/reel/1/', true], ['https://www.facebook.com/x/videos/y/1/', true], ['https://www.facebook.com/share/v/abc12345/', true], ['https://www.facebook.com/watch/?v=1', true], ['https://www.facebook.com/x/posts/1', false], ['https://www.instagram.com/p/abc/', false]]) assert.equal(!!(await readLink(u, { get: web({ [u]: () => html(page('Someone', 'Words')) }) })).video, yes, u);

post = await readLink('https://www.instagram.com/reel/dots12345/', { get: web({ 'https://www.instagram.com/reel/dots12345/': () => html(page('A on Instagram: &quot;x&quot;', '5 likes, 0 comments - a on December 29, 2026: &quot;Blinkit scam 🚨 \n•\n•\n#blinkit #scam&quot;. ')) }) }); assert.equal(post.text, 'Blinkit scam 🚨 \n#blinkit #scam', 'rows of dots are left out');

const { handle } = await import('../api/handler.js'), link = async (more, url = short) => (await handle(new Request('https://x/api/link', { method: 'POST', body: JSON.stringify({ url, lang: 'hi' }) }), more)).json();
const get = web({ [short]: () => html(page('Smart Money', 'Deposit 21,000 today')) });
reply = says('danger', 'क'); r = await link({ run: env.AI.run, get }); assert.deepEqual(r, { post: { from: 'Smart Money', text: 'Deposit 21,000 today', video: false }, social: true, ai: { verdict: 'danger', reasons: ['क'] } }); assert.match(sent.input.messages[1].content[0].text, /facebook\.com\nSmart Money\nDeposit 21,000/);
assert.ok(!sent.input.response_format.json_schema.schema.properties.about, 'only videos are described');
const reel = 'https://www.instagram.com/reel/AbC_12345/', film = web({ [reel]: () => html(page('A on Instagram: &quot;x&quot;', '5 likes, 0 comments - a on December 29, 2026: &quot;Blinkit scam&quot;. ')) });
reply = { response: { verdict: 'none', reasons: [], about: 'A man warns about a Blinkit scam.', warns: true } }; r = await link({ run: env.AI.run, get: film }, reel); assert.deepEqual(r.ai, { verdict: 'none', reasons: [], about: 'A man warns about a Blinkit scam.', warns: true }); assert.ok(sent.input.response_format.json_schema.schema.properties.about); assert.match(sent.input.messages[0].content, /This is a video/);
for (const vouch of ['This safe app pays daily.', 'यह असली है।', 'এটা নিরাপদ।']) assert.equal(readAnswer({ response: { verdict: 'none', reasons: [], about: vouch } }).about, undefined, 'never vouches: ' + vouch);
assert.equal((await link({ get })).ai, null, 'the post is still read when the AI is off');
assert.deepEqual(await link({ get: never }), { post: null, social: true, ai: null });
assert.equal((await call('/api/link', {})).status, 400);
assert.deepEqual(readAnswer({ response: { verdict: 'caution', reasons: 'x' } }), { verdict: 'caution', reasons: [] });
assert.deepEqual(readAnswer({ response: '```json\n{"verdict":"danger","reasons":["x"]}\n```' }), { verdict: 'danger', reasons: ['x'] });

// the counter
const { Tally } = await import('../worker.js'), kept = new Map(), one = new Tally({ storage: { get: async (k) => kept.get(k), put: async (k, v) => { kept.set(k, v); } } });
const counting = { ...env, TALLY: { idFromName: (x) => x, get: () => ({ fetch: (u, o) => one.fetch(new Request(u, o)) }) } };
assert.equal((await call('/api/count', null, { method: 'GET' })).status, 503, 'no counter, no number');
assert.deepEqual((await call('/api/count', null, { method: 'GET', e: counting })).out, { scams: 0 }, 'starts at nothing');
for (const n of [1, 2]) assert.deepEqual((await call('/api/count', '', { e: counting })).out, { scams: n });
assert.deepEqual((await call('/api/count', null, { method: 'GET', e: counting })).out, { scams: 2 }); assert.deepEqual([...kept], [['scams', 2]], 'one number is all that is kept');
for (let i = 0; i < 10; i++) await call('/api/count', '', { ip: 'pusher', e: counting }); assert.equal((await call('/api/count', '', { ip: 'pusher', e: counting })).status, 429, 'nobody can run the number up quickly');
assert.equal((await worker.fetch(new Request('https://x/api/count', { method: 'POST', headers: { 'sec-fetch-site': 'cross-site' } }), counting)).status, 429, 'other websites cannot add to it'); assert.equal(kept.get('scams'), 12);
assert.equal((await call('/api/count', '', { method: 'PUT', e: counting })).status, 405);

const proof = await worker.fetch(new Request('https://x/google91e6bb2f288e2b61.html'), env);
assert.equal(proof.status, 200); assert.equal(await proof.text(), 'google-site-verification: google91e6bb2f288e2b61.html', 'Google can see who owns the site');
console.log('api: all checks passed');
