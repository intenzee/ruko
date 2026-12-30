import { check, tidy } from './engine.js';
import { S } from './strings.js';
import { askLink, question, unwrap } from './ask.js';

const app = document.getElementById('app');
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
const guess = (navigator.language || 'en').slice(0, 2);
const asked = new URLSearchParams(location.search).get('lang'); // from a Hindi or Bengali reading page
let lang = Object.hasOwn(S, asked) ? asked : S[store.get('lang')] ? store.get('lang') : S[guess] ? guess : 'en';
let t = S[lang];
let run = 0;               // goes up whenever a check starts or is left, so late answers are dropped
let installPrompt = null;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const within = (promise, ms) => Promise.race([promise, nap(ms).then(() => { throw new Error('too slow'); })]);

// ---------- drawing ----------
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.startsWith('on') ? n.addEventListener(k.slice(2), v) : v === true ? n.setAttribute(k, '') : v != null && v !== false && n.setAttribute(k, v);
  n.append(...kids.flat().filter((k) => k != null && k !== false));
  return n;
}
function icon(id) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
  u.setAttribute('href', '#' + id); s.setAttribute('aria-hidden', 'true');
  if (id.startsWith('i-')) for (const [k, v] of [['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) s.setAttribute(k, v);
  s.append(u); return s;
}
const big = (label, pic, props, lead) => el(props.href ? 'a' : 'button', { type: props.href ? null : 'button', class: 'big' + (lead ? ' lead' : ''), ...props }, pic && icon(pic), label);
const row = (label, pic, onclick, cls = '') => el('button', { type: 'button', class: 'row ' + cls, onclick }, icon(pic), label, icon('i-next'));
const title = (text) => el('h1', { tabindex: '-1' }, text);
const topBack = () => el('div', { class: 'top' }, el('button', { type: 'button', class: 'back', onclick: leave }, icon('i-back'), t.back));

let drawn = false;
function screen(cls, ...kids) {
  const draw = () => {
    document.body.className = cls;
    document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
    app.replaceChildren(...kids.flat().filter(Boolean)); scrollTo(0, 0);
    if (drawn) app.querySelector('h1')?.focus({ preventScroll: true }); // so a screen reader starts at the new heading
    drawn = true;
  };
  if (!drawn || !document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return draw();
  const v = document.startViewTransition(draw); v.ready.catch(() => {}); v.finished.catch(() => {});
}
// The phone's Back button goes to the first screen instead of closing the app.
const enter = () => { if (!history.state?.deep) history.pushState({ deep: true }, ''); };
function leave() { history.state?.deep ? history.back() : home(); }
addEventListener('popstate', () => home());

function setLang(l) { lang = l; t = S[l]; store.set('lang', l); document.documentElement.lang = l; }

// ---------- first screen ----------
function picker(lead) {
  const file = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: (e) => e.target.files[0] && start('', e.target.files[0]) });
  return [big(t.picture, 'i-picture', { onclick: () => { reader().catch(() => {}); file.click(); } }, lead), file]; // loads the picture reader while they choose
}
function home(note) {
  run++;
  screen('home',
    el('div', { class: 'top' }, el('div', { class: 'logo' }, icon('s-danger'), 'Ruko'),
      el('div', { class: 'langs', role: 'group', 'aria-label': 'Language' }, Object.entries(S).map(([k, v]) => el('button', { type: 'button', lang: k, 'aria-pressed': String(k === lang), onclick: () => { setLang(k); home(); } }, v.name)))),
    title(t.ask),
    typeof note === 'string' && el('p', { class: 'note', role: 'alert' }, note),
    el('button', { type: 'button', class: 'bubble slot', onclick: paste }, icon('i-paste'), el('b', {}, t.paste), el('span', {}, t.pasteHint)),
    picker(), counter(),
    el('div', { class: 'sheet' },
      installed() ? !isIOS && el('div', { class: 'row' }, icon('i-share'), t.shareTip) : row(t.install, 'i-add', install),
      row(t.paid, 'i-rupee', paid, 'alarm'),
      row(t.setup, 'i-family', setup),
      el('a', { class: 'learn', href: { en: '/scams', hi: '/hi', bn: '/bn' }[lang] }, t.learn)),
    el('p', { class: 'made', lang: 'en' }, 'Made by ', el('a', { href: 'https://tanmayroy.vercel.app', target: '_blank', rel: 'author noopener' }, 'Tanmoy Roy')));
}

// How many scams Ruko has caught for everyone. The page sends "one more" and nothing else.
let scams = 0, looks = 0; const counted = new Set();
function counter() {
  looks = 0; count('GET');
  return el('p', { class: 'count' + (scams ? ' on' : '') }, el('span', { class: 'dot' }), t.count, el('b', {}, scams.toLocaleString('en-IN')));
}
async function count(method) {
  try {
    const r = await fetch('/api/count', { method, keepalive: true, signal: AbortSignal.timeout(6000) }); if (!r.ok) return;
    scams = Math.max(scams, (await r.json()).scams || 0);
  } catch { return; }
  const p = document.querySelector('.count'); if (!p || !scams) return;
  p.classList.add('on'); p.querySelector('b').textContent = scams.toLocaleString('en-IN');
}
setInterval(() => { if (document.body.className === 'home' && !document.hidden && looks++ < 20) count('GET'); }, 15_000);

async function install() {
  if (!installPrompt) return setup();
  const p = installPrompt; installPrompt = null; await p.prompt();
}

async function paste() {
  let empty = false;
  try {
    for (const item of await navigator.clipboard.read()) {
      // Some apps copy a link as a web address and not as text, or add a small picture to it. The link matters more than that picture.
      const words = {};
      for (const type of ['text/plain', 'text/uri-list']) if (item.types.includes(type)) words[type] = (await (await item.getType(type)).text().catch(() => '')).trim();
      const link = [words['text/uri-list'], words['text/plain']].find((s) => s && linkIn(s)), pic = item.types.find((x) => x.startsWith('image/'));
      if (link) return start(link);
      if (pic) return start('', await item.getType(pic));
      if (words['text/plain']) return start(words['text/plain']);
    }
    empty = true;
  } catch { try { const s = await navigator.clipboard.readText(); if (s.trim()) return start(s); empty = true; } catch {} }
  write(empty ? t.nothing : t.blocked);
}
// If the phone will not hand over the copied text, they can still put it in by hand.
function write(note) {
  run++; enter();
  const box = el('textarea', { 'aria-label': t.writeTitle, placeholder: t.writeHint, maxlength: '6000' });
  const go = () => box.value.trim() ? start(box.value) : box.focus();
  screen('write', topBack(), title(t.writeTitle), el('p', { class: 'note', role: 'alert' }, note),
    el('div', { class: 'bubble' }, box), big(t.checkNow, null, { onclick: go }, true));
}
addEventListener('paste', (e) => {
  if (/^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return;
  const pic = [...e.clipboardData.files].find((f) => f.type.startsWith('image/')), s = e.clipboardData.getData('text/plain') || e.clipboardData.getData('text/uri-list');
  if (pic || s.trim()) { e.preventDefault(); start(pic ? '' : s, pic); }
});

// ---------- reading pictures ----------
async function shrink(blob) {
  let src;
  try { src = await createImageBitmap(blob); }
  catch { src = new Image(); src.src = URL.createObjectURL(blob); await src.decode(); }
  const k = Math.min(1, 1600 / Math.max(src.width, src.height)), c = document.createElement('canvas');
  c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); src.close?.(); return c;
}
let engine, onRead = () => {};
function reader() {
  engine ??= (async () => {
    const { createWorker } = (await import('/vendor/tesseract.esm.min.js')).default;
    return createWorker(['eng', 'hin', 'ben'], 1, { workerPath: '/vendor/worker.min.js', corePath: '/vendor/core', langPath: '/vendor/lang', workerBlobURL: false, logger: (m) => onRead(m), errorHandler: () => {} });
  })();
  engine.catch(() => { engine = null; });
  return engine;
}
async function readPicture(canvas) {
  const work = (async () => (await (await reader()).recognize(canvas)).data.text)();
  try { return await within(work, 120_000); } catch (e) { engine?.then((w) => w.terminate()).catch(() => {}); engine = null; throw e; }
}

// ---------- checking ----------
// Whether the server offers the second opinion. When it does not, nothing they share ever leaves the phone.
const aiOn = fetch('/api/check', { signal: AbortSignal.timeout?.(4000) }).then((r) => r.json()).then((x) => x.ai === true).catch(() => false);
async function askAI(text, canvas) {
  if (!navigator.onLine || !(await aiOn)) return null;
  try {
    const image = canvas ? canvas.toDataURL('image/jpeg', 0.85).split(',')[1] : undefined;
    const r = await fetch('/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, image, lang }), signal: AbortSignal.timeout(16_000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

// A link on its own, or with the few words an app adds when sharing it.
function linkIn(text) {
  const link = text.match(/https?:\/\/[^\s<>"]+/i)?.[0] ?? (/^(www\.|m\.)?(facebook\.com|fb\.watch|instagram\.com|youtu\.be|youtube\.com)\/\S+$/i.test(text) ? 'https://' + text : null);
  return link && text.replace(link, '').trim().length < 80 ? link : null;
}
const isPost = (link) => /^https?:\/\/([\w-]+\.)*(facebook\.com|fb\.watch|fb\.com|instagram\.com|youtube\.com|youtu\.be)\//i.test(link);
async function openLink(url) {
  try {
    const r = await fetch('/api/link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url, lang }), signal: AbortSignal.timeout(28_000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

let picURL;
// Clear-cut text scams are answered on the phone at once. Everything else gets the second opinion if there is one, and the phone's own answer is the backup.
async function start(text, blob) {
  const me = ++run, began = Date.now();
  enter();
  if (picURL) { URL.revokeObjectURL(picURL); picURL = null; }
  text = unwrap(tidy(text).trim()).slice(0, 6000);
  if (blob) picURL = URL.createObjectURL(blob);
  const link = !blob && linkIn(text), msg = { text, pic: picURL, blob, read: text, shown: text };
  const bar = blob && el('progress', { max: '100', value: '2', 'aria-label': t.reading }), status = el('span', { role: 'status' }, blob ? t.ready : '');
  screen('work', topBack(), title(blob ? t.reading : link ? t.opening : t.checking),
    el('div', { class: 'bubble' }, el('div', { class: 'got' }, icon('i-tick'), blob ? t.gotPic : t.got),
      blob ? el('img', { class: 'shot', src: picURL, alt: '' }) : el('p', { class: 'said' + (text.length < 220 ? ' short' : '') }, text), el('div', { class: 'pen' })),
    blob && el('div', { class: 'status' }, bar, status));
  onRead = ({ status: s, progress = 0 }) => {
    if (!bar || me !== run) return;
    const [from, to] = /recogniz/.test(s) ? [45, 100] : /language/.test(s) ? [12, 40] : /api/.test(s) ? [40, 45] : [2, 12];
    bar.value = Math.max(bar.value, from + (to - from) * progress);
    if (/recogniz/.test(s)) status.textContent = '';
  };

  let local = check(text), canvas = null, result;
  try {
    if (blob) canvas = await shrink(blob);
    if (link && local.verdict !== 'danger') {
      const page = await openLink(link);
      if (me !== run) return;
      if (page?.post) {
        msg.post = true; msg.video = page.post.video; msg.shown = msg.read = [page.post.from, page.post.text].filter(Boolean).join('\n');
        local = check(msg.read + '\n' + text); local.empty = false;
        result = page.ai ? merge(page.ai, local) : fromPhone(local);
        if (msg.video) { msg.about = page.ai?.about; msg.warns = page.ai?.warns; }
        if (msg.video && result.verdict === 'none') result.action = t.aVideo; // the words may be fine while the video is not
      } else if (isPost(link)) { msg.read = ''; msg.closed = true; result = { verdict: 'unread', reasons: [], action: t.aLink }; } // never guess about a post nobody could open
    }
    if (!result && !canvas && local.verdict === 'danger' && local.score >= 7) result = fromPhone(local);
    if (!result) {
      const ai = await askAI(text, canvas);
      if (me !== run) return;
      if (canvas && !ai) local = check(msg.read = (text + '\n' + (await readPicture(canvas))).trim());
      result = ai ? merge(ai, canvas ? null : local) : fromPhone(local);
    }
  } catch { result = { verdict: 'unread', reasons: [], action: t.aUnread }; }
  const same = blob ? blob.type + blob.size : text;
  if (result.verdict === 'danger' && me === run && !counted.has(same)) { counted.add(same); count('POST'); }
  // Long enough to see that it is their message that is being checked.
  await nap(Math.max(0, 1500 - (Date.now() - began)));
  if (me === run) verdict(result, msg, canvas ? [] : local.quotes);
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const fromPhone = (r) => r.empty ? { verdict: 'unread', reasons: [], action: t.aUnread } : { verdict: r.verdict, reasons: r.verdict === 'none' ? [] : r.reasons.map((x) => t.r[x]), action: t['a' + cap(r.verdict)] };
function merge(ai, local) {
  if (ai.verdict === 'none' && local?.verdict === 'danger') return { ...fromPhone(local), verdict: 'caution', action: t.aCaution };
  return { verdict: ai.verdict, reasons: ai.verdict === 'none' ? [] : ai.reasons, action: t['a' + cap(ai.verdict)] };
}

// Marks the words that raised the alarm, out to the end of each word.
function marked(text, quotes) {
  const on = new Uint8Array(text.length), letter = /[\p{L}\p{M}\p{N}]/u;
  for (const q of quotes) {
    const re = new RegExp(q.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'g');
    for (const m of text.matchAll(re)) {
      let a = m.index, b = a + m[0].length;
      while (a > 0 && letter.test(text[a]) && letter.test(text[a - 1])) a--;
      while (b < text.length && letter.test(text[b - 1]) && letter.test(text[b])) b++;
      on.fill(1, a, b);
    }
  }
  const out = [];
  for (let i = 0, j; i < text.length; i = j) { for (j = i; j < text.length && on[j] === on[i]; j++); out.push(on[i] ? el('mark', {}, text.slice(i, j)) : text.slice(i, j)); }
  return out;
}

// Their own ChatGPT, with the question filled in. The question is copied too, in case it opens empty.
function second(msg) {
  const copy = () => { navigator.clipboard?.writeText(question(msg.read, lang, !!msg.pic)).catch(() => {}); };
  return el('div', { class: 'sheet ask second' }, el('h2', {}, t.second), el('p', { class: 'small' }, t.secondHint),
    el('a', { class: 'row', target: '_blank', rel: 'noreferrer', href: askLink(msg.read, lang, !!msg.pic), onclick: copy }, icon('i-ask'), t.askHelper, icon('i-open')));
}

function verdict(r, msg, quotes) {
  const look = r.verdict === 'unread' ? 'caution' : r.verdict, name = store.get('name'), phone = store.get('phone');
  const alarm = look !== 'none', calm = msg.video && !alarm; // a video with nothing wrong in its words gets one plain answer and no questions
  const said = `${t.shareAsk}\n\nRuko: ${t[r.verdict]} ${r.action}${msg.text ? `\n\n"${msg.text}"` : ''}`;
  const share = { text: said };
  if (msg.blob) { const f = new File([msg.blob], 'message.' + (msg.blob.type.split('/')[1] || 'jpg'), { type: msg.blob.type }); if (navigator.canShare?.({ files: [f] })) share.files = [f]; }
  const family = alarm && phone ? big(`${t.call} ${name || t.family}`, 'i-phone', { href: 'tel:' + phone }, true)
    : navigator.share && big(t.askFamily, 'i-family', { onclick: () => navigator.share(share).catch(() => {}) }, alarm);
  screen(look, topBack(),
    el('div', { class: 'verdict' }, icon('s-' + look), title(calm && msg.warns ? t.warnVideo : t[r.verdict]), el('p', {}, r.action)),
    msg.closed && picker(true),
    alarm && family,
    // The rules miss many new scams, so when they find nothing the person is asked the questions that matter.
    !alarm && !calm && el('div', { class: 'sheet ask' }, [[t.qMoney, 'i-rupee', 'caution', t.r.askMoney], [t.qCode, 'i-lock', 'danger', t.r.secretCode], [t.qOpen, 'i-open', 'caution', t.opens], [t.qCall, 'i-phone', 'caution', t.r.contactNumber]]
      .map(([label, pic, v, why]) => row(label, pic, () => verdict({ verdict: v, reasons: [why], action: t['a' + cap(v)] }, msg, [])))),
    look !== 'danger' && !calm && r.verdict !== 'unread' && msg.read && second(msg),
    el('div', { class: 'bubble' },
      r.reasons.length > 0 && [el('h2', {}, t.why), el('ul', { class: 'why' }, r.reasons.map((x) => el('li', {}, x)))],
      msg.about && [el('h2', {}, t.aboutVideo), el('p', { class: 'about' }, msg.about)],
      el('div', { class: 'quote' }, el('h2', {}, msg.pic ? t.yourPic : msg.post ? t.yourPost : t.yourMsg),
        msg.pic ? el('img', { class: 'shot', src: msg.pic, alt: '' }) : el('p', { class: 'said' }, alarm ? marked(msg.shown, quotes) : msg.shown))),
    el('div', { class: 'foot' }, !alarm && family, alarm && big(t.paid, 'i-rupee', { onclick: paid }), big(t.again, null, { onclick: leave })));
  if (look === 'danger' && navigator.userActivation?.hasBeenActive) navigator.vibrate?.([200, 100, 200]);
}

// ---------- money already sent, and setup ----------
function paid() {
  run++; enter();
  screen('danger', topBack(), title(t.paidTitle), el('p', {}, t.paidText), big(t.call1930, 'i-phone', { href: 'tel:1930' }, true),
    el('div', { class: 'bubble' }, el('h2', {}, t.then), el('ol', { class: 'steps' }, el('li', {}, t.paidBank), el('li', {}, t.paidKeep),
      el('li', {}, el('span', {}, t.paidReport + ' ', el('a', { href: 'https://cybercrime.gov.in', rel: 'noreferrer' }, 'cybercrime.gov.in'))))));
}
function setup() {
  run++; enter();
  const name = el('input', { id: 'name', autocomplete: 'off', maxlength: '30', value: store.get('name') || '' });
  const phone = el('input', { id: 'phone', type: 'tel', inputmode: 'tel', autocomplete: 'off', maxlength: '20', value: store.get('phone') || '' });
  const bad = el('p', { class: 'bad', role: 'alert' });
  const save = (e) => {
    e.preventDefault();
    const digits = phone.value.replace(/[^\d+]/g, '');
    if (digits && !/^\+?\d{10,14}$/.test(digits)) { bad.textContent = t.badPhone; return phone.focus(); }
    store.set('name', name.value.trim()); store.set('phone', digits); bad.textContent = '';
    saved.replaceChildren(icon('i-tick'), t.saved);
  };
  const saved = el('button', { type: 'submit', class: 'big' }, t.save);
  const privacy = el('p', { class: 'small' }, t.privacyLocal);
  aiOn.then((on) => { if (on) privacy.textContent = t.privacyAI; });
  screen('setup', topBack(), title(t.setup),
    el('div', { class: 'bubble stack' }, el('h2', {}, t.setupIntro), el('form', { onsubmit: save, novalidate: true, oninput: () => saved.replaceChildren(t.save) }, el('label', {}, t.yourName, name), el('label', {}, t.yourPhone, phone), bad, saved)),
    el('section', { class: 'stack' }, el('h2', {}, t.install),
      installed() ? el('p', {}, t.installed) : isIOS ? [el('p', {}, t.iosAdd), el('p', { class: 'small' }, t.ios)] : installPrompt ? big(t.install, 'i-add', { onclick: install }, true) : el('p', {}, t.installHint)),
    el('section', { class: 'stack' }, el('h2', {}, t.privacyTitle), privacy, el('p', { class: 'small' }, t.privacyCount)));
}

// ---------- starting up ----------
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });
addEventListener('appinstalled', () => { if (document.body.className === 'home') home(); });
setLang(lang);
if ('serviceWorker' in navigator) {
  const had = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && document.body.className === 'home') location.reload(); }); // a new version is ready
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
const query = new URLSearchParams(location.search);
history.replaceState(null, '', '/');
if (query.has('shared')) {
  let text = '', file = null;
  try {
    const inbox = await caches.open('inbox');
    const [a, b] = await Promise.all([inbox.match('/inbox/text'), inbox.match('/inbox/file')]);
    text = a ? await a.text() : ''; file = b ? await b.blob() : null;
    await Promise.all((await inbox.keys()).map((k) => inbox.delete(k)));
  } catch {}
  home();
  if (text.trim() || file) start(text, file);
} else home(query.has('again') ? t.shareAgain : undefined);
