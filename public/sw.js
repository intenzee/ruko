// Keeps the app working offline, and receives whatever is shared from another app.
// SHELL and VENDOR are written by scripts/stamp.js from the contents of the files.
const SHELL = 'shell-86a3d6aaba', VENDOR = 'vendor-9ca8b5cbb0', INBOX = 'inbox';
const FILES = ['/', '/app.css', '/app.js', '/engine.js', '/strings.js', '/ask.js', '/manifest.webmanifest', '/icon-192.png',
  '/vendor/fonts/mukta-latin-400.woff2', '/vendor/fonts/mukta-latin-700.woff2', '/vendor/fonts/mukta-latin-800.woff2',
  '/vendor/fonts/mukta-devanagari-400.woff2', '/vendor/fonts/mukta-devanagari-700.woff2', '/vendor/fonts/mukta-devanagari-800.woff2',
  '/vendor/fonts/hind-siliguri-bengali-400.woff2', '/vendor/fonts/hind-siliguri-bengali-700.woff2'];

// A version is saved as a whole and used as a whole, so a slow network can never mix old and new files.
self.addEventListener('install', (e) => e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((n) => ![SHELL, VENDOR, INBOX].includes(n)).map((n) => caches.delete(n)))).then(() => self.clients.claim())));

// Shared things stay here only until the page has read them.
async function receive(request) {
  const inbox = await caches.open(INBOX);
  await Promise.all((await inbox.keys()).map((k) => inbox.delete(k)));
  const form = await request.formData();
  const text = ['title', 'text', 'url'].map((k) => form.get(k)).filter((v) => typeof v === 'string' && v.trim()).join('\n');
  const file = form.getAll('file').find((f) => f && typeof f !== 'string' && f.size);
  await inbox.put('/inbox/text', new Response(text));
  if (file) await inbox.put('/inbox/file', new Response(file, { headers: { 'content-type': file.type } }));
  return Response.redirect('/?shared=1', 303);
}
async function saved(request) {
  const cache = await caches.open(SHELL);
  return (await cache.match(request.mode === 'navigate' ? '/' : request, { ignoreSearch: true })) || fetch(request);
}
async function kept(request) {
  const cache = await caches.open(VENDOR);
  return (await cache.match(request)) || (await caches.match(request)) || fetch(request).then((r) => { if (r.ok) cache.put(request, r.clone()); return r; });
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (e.request.method === 'POST' && url.pathname === '/share') return e.respondWith(receive(e.request).catch(() => Response.redirect('/?again=1', 303)));
  if (e.request.method !== 'GET' || url.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate' && url.pathname !== '/') return e.respondWith(fetch(e.request).catch(() => saved(e.request))); // the reading pages; without internet, the app instead
  e.respondWith(url.pathname.startsWith('/vendor/') ? kept(e.request) : saved(e.request));
});
