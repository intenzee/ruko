// Opens a pasted link and reads what the post says, the same few lines any chat app shows as a link preview.
// It visits under its own name and without a login, so it only ever sees what is public. Nothing is kept.
const SOCIAL = /(^|\.)(facebook\.com|fb\.watch|fb\.com|instagram\.com|youtube\.com|youtu\.be)$/i;
const PRIVATE = /(^|\.)(localhost|local|internal|lan|home|arpa)$|^[\d.]+$|:|^[^.]+$/i;
const visit = { 'user-agent': 'RukoLinkCheck/1.0', 'accept-language': 'en-US,en;q=0.9' }; // in English, so a "please log in" page is recognised
const MAX_PAGE = 300_000, MAX_PICTURE = 1_500_000;

export const isSocial = (url) => { try { return SOCIAL.test(new URL(url).hostname); } catch { return false; } };

function address(raw, base) {
  let u; try { u = new URL(raw, base); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.port || PRIVATE.test(u.hostname)) return null;
  u.protocol = 'https:'; u.hash = '';
  if (/^(m|mbasic|web|touch|l|lm)\.facebook\.com$/i.test(u.hostname)) u.hostname = 'www.facebook.com'; // the phone pages ask for a login
  if (/(^|\.)facebook\.com$/i.test(u.hostname)) { // "Copy link" leads to an address full of tracking, which asks servers to log in. The plain address of the same post does not.
    const q = u.searchParams, post = q.get('story_fbid'), owner = q.get('id');
    if (/^\/(story|permalink)\.php$/.test(u.pathname) && /^\w+$/.test(post) && /^\d+$/.test(owner)) { u.pathname = `/${owner}/posts/${post}`; u.search = ''; }
    else for (const k of [...q.keys()]) if (!['v', 'fbid', 'set', 'story_fbid', 'id'].includes(k)) q.delete(k);
  }
  if (/(^|\.)instagram\.com$/i.test(u.hostname)) u.search = '';
  return u;
}
const VIDEO = /^\/(share\/)?(r|v|reels?|tv|watch|shorts)(\/|$)|\/(reels?|videos)\//i;

// The preview lines sit in the page's head, so the rest is not downloaded.
async function head(r) {
  const reader = r.body.getReader(), decoder = new TextDecoder(); let seen = '';
  for (;;) {
    const { done, value } = await reader.read(); if (done) return seen;
    const from = Math.max(0, seen.length - 10); seen += decoder.decode(value, { stream: true });
    if (seen.length > MAX_PAGE || seen.indexOf('</head>', from) >= 0) { reader.cancel().catch(() => {}); return seen; }
  }
}
async function picture(r) {
  const reader = r.body.getReader(), parts = []; let size = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) return Buffer.concat(parts);
    parts.push(value); if ((size += value.length) > MAX_PICTURE) { reader.cancel().catch(() => {}); return null; }
  }
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = (s) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => { try { return hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(+dec) : NAMED[name] ?? all; } catch { return all; } }).trim();
function preview(html) {
  const meta = {};
  for (const [tag] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const key = tag.match(/(?:property|name)=["']([^"']+)["']/i)?.[1]?.toLowerCase(), value = tag.match(/content="([^"]*)"/i)?.[1] ?? tag.match(/content='([^']*)'/i)?.[1];
    if (key && value && !meta[key]) meta[key] = plain(value);
  }
  return { title: meta['og:title'] || plain(html.match(/<title[^>]*>([^<]*)/i)?.[1] || ''), text: meta['og:description'] || meta.description || '', image: meta['og:image'] };
}

// What Facebook and Instagram show when the post is private, deleted or needs a login.
const LOGIN = /^(log ?in|sign up)\b/i, NO_TITLE = /^(|error.*|facebook|instagram|discover popular videos.*)$/i, NO_TEXT = /^(|see posts, photos and more.*|video is the place to enjoy.*|create an account or log in.*)$/i;
const PAGE_ONLY = /^[^\n]{1,120}\d[\d,.]*[KM]? (followers|likes) · /;

// Gives { from, text, image } or null. `any` allows every public website and is only used on Cloudflare, which has no private network to protect.
export async function readLink(raw, { any = false, get = fetch, wantImage = true } = {}) {
  let url = address(raw); const signal = AbortSignal.timeout(8000), social = url && isSocial(url), asked = url;
  const allowed = (u) => u && (any || SOCIAL.test(u.hostname));
  try {
    if (/(^|\.)(youtube\.com|youtu\.be)$/i.test(url?.hostname)) { // its own small lookup, because its pages are huge
      const r = await get('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url.href), { headers: visit, signal });
      if (!r.ok) return null;
      const v = await r.json(); return { from: String(v.author_name || ''), text: String(v.title || '').slice(0, 300), site: 'youtube.com', video: true };
    }
    let r;
    for (let hop = 0; ; hop++) {
      if (!allowed(url) || hop > 5) return null;
      r = await get(url.href, { headers: visit, redirect: 'manual', signal });
      const next = r.status >= 300 && r.status < 400 && r.headers.get('location');
      if (!next) break;
      r.body?.cancel().catch(() => {}); url = address(next, url);
    }
    if (!r.ok || !/text\/html/i.test(r.headers.get('content-type') || '')) { r.body?.cancel().catch(() => {}); return null; }
    const page = preview(await head(r));
    if (social && (LOGIN.test(page.title) || NO_TITLE.test(page.title) && NO_TEXT.test(page.text) || PAGE_ONLY.test(page.text) && /\/(share|posts|permalink|reel|videos|story)/i.test(asked.pathname))) return null;
    if (/(^|\.)instagram\.com$/i.test(url.hostname)) { // 'Name on Instagram: "words"' and '5 likes, 2 comments - name on date: "words"'
      page.title = page.title.replace(/ on Instagram: "[\s\S]*$/, ''); page.text = page.text.replace(/^[^"\n]{0,200}?: "/, '').replace(/"\.?\s*$/, '');
      page.text = page.text.split('\n').filter((l) => /[\p{L}\p{N}]/u.test(l)).join('\n'); // people put rows of dots between the words and the hashtags
    }
    const title = NO_TITLE.test(page.title) ? '' : page.title.replace(/ \| Facebook$/, ''), text = page.text.slice(0, 3000);
    if (!title && !text) return null;
    const same = (a, b) => b.replace(/\W+/g, '').startsWith(a.replace(/[\W…]+/g, '').slice(0, 60));
    const post = { from: same(title, text) ? '' : title.slice(0, 300), text, site: url.hostname.replace(/^www\./, '') };
    if (social && (VIDEO.test(asked.pathname) || VIDEO.test(url.pathname) || /fb\.watch$/i.test(asked.hostname))) post.video = true;
    if (wantImage && page.image) {
      const pic = address(page.image, url), picHost = any || /(^|\.)(fbcdn\.net|cdninstagram\.com|ytimg\.com|fbsbx\.com)$/i.test(pic?.hostname);
      if (pic && picHost) try {
        const p = await get(pic.href, { headers: visit, redirect: any ? 'follow' : 'error', signal: AbortSignal.timeout(4000) }), type = p.headers.get('content-type')?.match(/^image\/(jpeg|png|webp)/)?.[0];
        const data = p.ok && type ? await picture(p) : null;
        if (data) { post.image = data.toString('base64'); post.imageType = type; } else if (!p.bodyUsed) p.body?.cancel().catch(() => {});
      } catch {} // the words are enough
    }
    return post;
  } catch { return null; }
}
