// Walks through the real app in Chrome at phone size. Usage: npm run test:browser [address] [folder for screenshots]
// Needs Google Chrome; set CHROME to its path if it is not in the usual place on a Mac.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const U = (process.argv[2] || 'http://localhost:5190').replace(/\/$/, ''), out = process.argv[3];
const tmp = mkdtempSync(join(tmpdir(), 'ruko-')); if (out) mkdirSync(out, { recursive: true });
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + tmp, '--no-first-run', '--lang=en-IN', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const finish = (code) => { chrome.once('exit', () => { try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} process.exit(code); }); chrome.kill(); };
const guard = setTimeout(() => { console.error('browser: took too long'); finish(1); }, 60_000);
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const problems = [];
try {
  const port = await new Promise((ok) => { let b = ''; chrome.stderr.on('data', (d) => { const m = (b += d).match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); });
  const ws = new WebSocket((await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { waiting.get(m.id)(m.result ?? { failed: m.error }); waiting.delete(m.id); }
    else if (m.method === 'Runtime.exceptionThrown') problems.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/ERR_INTERNET_DISCONNECTED|^Warning: Parameter not found/.test(m.params.entry.text)) problems.push(m.params.entry.text);
  };
  const send = (method, params = {}, sessionId) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  const scam = 'Dear customer, your SBI account is blocked today. Update KYC now, share the OTP to 9876500000 or open http://sbi-kyc.xyz/pay';
  // Each part gets its own clean profile in the same Chrome, so they can run side by side.
  const part = async (walk) => {
  const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cmd = (method, params) => send(method, params, sessionId);
  const js = async (x) => { const r = await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
  const until = async (x, ms = U.startsWith("https") ? 18_000 : 8000) => { for (const end = Date.now() + ms; Date.now() < end; await nap(60)) if (await js(x).catch(() => false)) return; throw new Error('never happened: ' + x + ' | on screen: ' + await js('document.body.className+" "+document.body.innerText.slice(0,300)')); };
  const on = (cls, ms) => until(`document.body.className==='${cls}'`, ms);
  const press = async (text) => { await until(`[...document.querySelectorAll('button,a')].some(b=>b.textContent.includes(${JSON.stringify(text)}))`); await nap(400); await js(`[...document.querySelectorAll('button,a')].find(b=>b.textContent.includes(${JSON.stringify(text)})).click()`); };
  const shot = async (name) => { if (!out) return; await nap(600); const r = await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); writeFileSync(join(out, name + '.png'), Buffer.from(r.data, 'base64')); };
  const fits = async (where) => assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'), `${where}: nothing sticks out sideways`);
  const go = async (path = '/') => { await cmd('Page.navigate', { url: U + path }); await until('document.querySelector("h1")'); };
  const copy = (s) => js(`navigator.clipboard.writeText(${JSON.stringify(s)})`);
  for (const d of ['Page', 'Runtime', 'Log', 'DOM', 'Network']) await cmd(d + '.enable');
  await cmd('Emulation.setFocusEmulationEnabled', { enabled: true });
  const size = (width, height) => cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  await size(390, 844);
  const allow = (setting) => cmd('Browser.setPermission', { permission: { name: 'clipboard-read' }, setting, origin: U, browserContextId });
  await allow('granted'); await cmd('Browser.setPermission', { permission: { name: 'clipboard-write' }, setting: 'granted', origin: U, browserContextId });
  const put = (s) => js(`(()=>{const d=new DataTransfer();d.setData('text/plain',${JSON.stringify(s)});document.body.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))})()`);
  await walk({ browserContextId, cmd, js, until, on, press, shot, fits, go, copy, put, allow, size });
  };

  const pasting = async ({ js, until, on, press, shot, fits, go, copy, allow }) => {
  await go(); await fits('home'); await shot('1-home');
  assert.deepEqual(await js('(()=>{const p=document.querySelector("main").lastElementChild,a=p.querySelector("a");return [p.textContent,a.textContent,a.href,a.getBoundingClientRect().height>=44]})()'), ['Made by Tanmoy Roy', 'Tanmoy Roy', 'https://tanmayroy.vercel.app/', true]);
  await js('scrollTo(0,9999)'); await shot('1b-home-bottom'); await js('scrollTo(0,0)');
  await copy(scam);
  await press('Paste message or link'); await on('work');
  assert.ok((await js('document.querySelector(".bubble").innerText')).includes('Update KYC now'), 'their message is visible while it is checked'); await shot('2-checking');
  await on('danger'); assert.equal(await js('document.querySelectorAll(".second").length'), 0, 'a clear scam needs no second opinion'); await fits('danger'); await shot('3-danger');
  const marks = await js('[...document.querySelectorAll("mark")].map(m=>m.textContent)'); assert.ok(marks.length >= 3, 'suspicious words are marked: ' + marks);
  assert.equal(await js('[...document.querySelectorAll(".said")].at(-1).textContent'), scam, 'marking never changes the message');
  await js('history.back()'); await on('home');
  await until('document.querySelector(".count.on b")?.textContent>0'); assert.match(await js('document.querySelector(".count").innerText'), /Scams caught so far:\s*\d/); await fits('home with the counter'); await shot('1c-home-count');
  await copy('Beta, I reached home. Will call you after dinner.'); await press('Paste message or link'); await on('none'); await fits('none'); await shot('4-none');
  const asks = () => js('[...document.querySelectorAll(".second a")].map(a=>[a.textContent,new URL(a.href).host,new URL(a.href).searchParams.get("q").includes("I reached home"),a.target])');
  assert.deepEqual(await asks(), [['Ask ChatGPT', 'chatgpt.com', true, '_blank']]);
  await js('document.querySelector(".second").scrollIntoView({block:"center"})'); await shot('4b-second-opinion');
  await js('addEventListener("click",e=>{if(e.target.closest(".second"))e.preventDefault()})'); // look at the tap without leaving the app or sending anything
  await press('Ask ChatGPT'); await until('navigator.clipboard.readText().then(s=>s.startsWith("An older person"))');
  await js('history.back()'); await on('home'); await press('Paste message or link'); await on('none'); // the copied question goes back to being just the message
  assert.equal(await js('[...document.querySelectorAll(".said")].at(-1).textContent'), 'Beta, I reached home. Will call you after dinner.');
  await press('Money, even'); await on('caution'); await press('Check another'); await on('home');
  await copy(' '); await press('Paste message or link'); await on('write'); await shot('5-write');
  await js(`document.querySelector('textarea').value='Hi Mom, my phone is broken, this is my new number. I need 25000 urgently'`); await press('Check this'); await on('caution'); await shot('6-caution'); await press('Back'); await on('home');
  await allow('denied'); await press('Paste message or link'); await on('write'); assert.match(await js('document.querySelector(".note").innerText'), /did not let/); await press('Back'); await on('home'); await allow('granted');
  await press('I already sent'); await until('document.querySelector("a[href=\'tel:1930\']")'); await shot('7-paid'); await press('Back'); await on('home');
  await press('Family setup'); await on('setup'); await js(`document.querySelector('#name').value='Rahul';document.querySelector('#phone').value='123'`); await press('Save'); assert.ok(await js('document.querySelector(".bad").textContent'), 'a wrong number is refused');
  await js(`document.querySelector('#phone').value='98765 00000'`); await press('Save'); await until('document.body.innerText.includes("Saved")'); await shot('8-setup'); await press('Back'); await on('home');
  console.log('browser: paste, blocked paste, Back button and setup work');

  };

  const pictures = async ({ cmd, js, until, on, shot, go }) => {
  // A picture of a message, drawn here so no real one is needed.
  await go(); await js(`localStorage.setItem('phone','9876500000');localStorage.setItem('name','Rahul')`); const png = await js(`(()=>{const c=document.createElement('canvas');c.width=900;c.height=520;const x=c.getContext('2d');x.fillStyle='#e8ded2';x.fillRect(0,0,900,520);x.fillStyle='#fff';x.fillRect(40,60,820,390);x.fillStyle='#111';x.font='38px Arial';['Congratulations! You have won','Rs 25,00,000 in KBC lottery.','To claim the prize pay processing','fee 8,500 first. Do not tell anyone.'].forEach((l,i)=>x.fillText(l,75,140+i*80));return c.toDataURL('image/png').split(',')[1]})()`);
  writeFileSync(join(tmp, 'message.png'), Buffer.from(png, 'base64'));
  const { root } = await cmd('DOM.getDocument'), { nodeId } = await cmd('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file]' });
  const began = Date.now(); await cmd('DOM.setFileInputFiles', { nodeId, files: [join(tmp, 'message.png')] }); await on('work'); await shot('9-picture');
  await until('document.body.className!=="work"', 60_000); assert.equal(await js('document.body.className'), 'danger', 'the picture is read'); await shot('10-picture-result');
  assert.ok(await js('!!document.querySelector("a[href=\'tel:9876500000\']")'), 'the saved family number can be called');
  console.log(`browser: picture read in ${((Date.now() - began) / 1000).toFixed(1)}s, first time`);

  };

  const sharing = async ({ browserContextId, cmd, js, until, on, go }) => {
  // Sharing from another app, as Android does it, then the same with no internet.
  await go();
  await until('navigator.serviceWorker.controller!==null');
  const share = (text) => js(`(()=>{const f=document.createElement('form');f.method='POST';f.action='/share';f.enctype='multipart/form-data';const i=document.createElement('input');i.name='text';i.value=${JSON.stringify(text)};f.append(i);document.body.append(f);f.submit()})()`);
  await share(scam); await on('danger', 15_000); await js('history.back()'); await on('home');
  await cmd('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
  await cmd('Page.reload'); await nap(800); await on('home'); await share(scam); await on('danger', 15_000);
  // The background worker has its own connection, so that is cut as well.
  const { targetInfos } = await send('Target.getTargets'), worker = targetInfos.find((x) => x.type === 'service_worker' && x.browserContextId === browserContextId);
  const { sessionId: inWorker } = await send('Target.attachToTarget', { targetId: worker.targetId, flatten: true });
  const net = (offline) => send('Network.emulateNetworkConditions', { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, inWorker);
  await send('Network.enable', {}, inWorker); await net(true);
  await go('/hi'); await on('home'); await net(false); // no internet: a reading page gives the app instead of an error
  await cmd('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await go('/hi'); assert.equal(await js('document.documentElement.lang'), 'hi'); assert.match(await js('document.title'), /फ्रॉड/, 'a reading page is not replaced by the app');
  await js(`document.querySelector('a.lead').click()`); await on('home'); assert.equal(await js('document.documentElement.lang'), 'hi', 'the app opens in the same language');
  console.log('browser: sharing works, with and without internet');

  };

  const languages = async ({ js, on, press, shot, fits, go, put, size }) => {
  for (const [lang, name, text] of [['hi', 'हिन्दी', 'आपका बिजली कनेक्शन आज रात 9 बजे काट दिया जाएगा। तुरंत इस नंबर पर संपर्क करें और ओटीपी बता दीजिए'], ['bn', 'বাংলা', 'আমি ব্যাংক থেকে বলছি। আপনার অ্যাকাউন্ট বন্ধ হয়ে যাবে। আপনার মোবাইলে যে ওটিপি এসেছে সেটা বলুন']]) {
    await size(390, 844); await go(); await press(name); await nap(500); await fits(lang + ' home'); await shot(`11-${lang}-home`);
    await put(text); await on('danger'); await fits(lang + ' result'); assert.ok(await js('document.querySelectorAll("mark").length') > 0); await shot(`12-${lang}-danger`);
    await size(320, 568); await nap(200); await fits(lang + ' result, small phone'); await js('history.back()'); await on('home'); await fits(lang + ' home, small phone'); assert.ok(await js('document.querySelector(".top").offsetHeight') < 70, 'top bar stays on one line'); await shot(`13-${lang}-small`); await size(390, 844); await put(lang === 'hi' ? 'माँ, आज देर हो जाएगी।' : 'মা, আজ ফিরতে দেরি হবে।'); await on('none'); await fits(lang + ' none'); await shot(`14-${lang}-none`);
  }
  };

  // Pasting a link, with the server's answer played back so no real post is opened.
  const links = async ({ js, until, on, shot, fits, go, put, size }) => {
  const answer = (a) => js(`(()=>{window.asked=[];const real=window.fetch;window.fetch=(u,o)=>u==='/api/link'?(window.asked.push(JSON.parse(o.body)),new Promise((r)=>setTimeout(()=>r(new Response(${JSON.stringify(JSON.stringify(a))})),300))):real(u,o)})()`);
  const url = 'https://www.facebook.com/share/p/19zLsGZiE7/', post = { from: 'Smart Money India', text: 'Finance Minister launches new platform. Deposit ₹21,000 today and earn ₹1.5 lakh every week' };
  await go(); await answer({ post, social: true, ai: { verdict: 'danger', reasons: ['The minister’s video is fake.'] } }); await put(url); await on('work'); assert.match(await js('document.querySelector("h1").innerText'), /Opening the link/);
  await on('danger'); assert.equal(await js('asked[0].url'), url); const seen = await js('document.body.innerText'); for (const x of ['Fake!', 'The minister’s video is fake.', 'What the post says', 'Smart Money India', 'Deposit ₹21,000']) assert.ok(seen.includes(x), 'shown: ' + x); await fits('link result'); await shot('14-link-danger');
  await go(); await answer({ post, social: true, ai: null }); await put(url); await on('caution'); assert.ok(await js('document.querySelectorAll("mark").length') > 0, 'the rules still check the post without the AI');
  await go(); await answer({ post: null, social: true, ai: null }); await put(url); await on('caution'); assert.match(await js('document.body.innerText'), /could not open this post/); await until('!!document.querySelector("input[type=file]")'); await fits('closed post'); await shot('15-link-closed');
  assert.equal(await js('document.querySelectorAll(".second").length'), 0);
  await go(); await answer({ post: null, social: false, ai: null }); await put('http://sbi-kyc.xyz/pay'); await until('/caution|danger/.test(document.body.className)');
  for (const l of ['hi', 'bn']) { await size(320, 568); await js(`localStorage.setItem('lang','${l}')`); await go(); await answer({ post: null, social: true, ai: null }); await put(url); await on('caution'); await fits(l + ' closed post'); }
  // A link copied as a web address, with a small picture beside it, the way some iPhone apps do.
  await js(`localStorage.setItem('lang','en')`); await size(390, 844); await go(); await answer({ post: { from: 'Chiva', text: 'Fun in the kitchen', video: true }, social: true, ai: { verdict: 'none', reasons: [], about: 'A woman cooks dinner.' } });
  await js(`Object.defineProperty(navigator.clipboard,'read',{value:async()=>[{types:['image/png','text/uri-list'],getType:async(x)=>new Blob([x==='text/uri-list'?'https://www.instagram.com/reel/Dg0Ev6uIjuI/?igsh=x':'pic'],{type:x})}]})`);
  await js(`document.querySelector('.slot').click()`); await on('none'); assert.equal(await js('asked[0].url'), 'https://www.instagram.com/reel/Dg0Ev6uIjuI/?igsh=x'); { const seen = await js('document.body.innerText'); for (const x of ['No warning signs found', 'not the whole video', 'Never send money', 'About this video', 'A woman cooks dinner.']) assert.ok(seen.includes(x), 'video: ' + x); }
  assert.equal(await js('document.querySelectorAll(".ask").length'), 0, 'one plain answer about a video, and no questions'); await fits('video'); await shot('16-video');
  const warning = { post: { from: 'Mohit', text: 'Blinkit scam 🚨\n#blinkit #scam', video: true }, social: true };
  for (const [l, h, about] of [['en', 'This video warns about a scam.', 'A man says people are losing money through a Blinkit scam.'], ['hi', 'यह वीडियो एक धोखे से सावधान करता है।', 'एक आदमी ब्लिंकिट धोखे के बारे में बता रहा है।'], ['bn', 'এই ভিডিওটা একটা প্রতারণা নিয়ে সাবধান করছে।', 'একজন ব্লিঙ্কিট প্রতারণার কথা বলছেন।']]) {
    await size(l === 'en' ? 390 : 320, l === 'en' ? 844 : 568); await js(`localStorage.setItem('lang','${l}')`); await go(); await answer({ ...warning, ai: { verdict: 'none', reasons: [], about, warns: true } }); await put('https://www.instagram.com/reel/DhiO1zeTE63/?fqnt=x'); await on('none');
    assert.equal(await js('document.querySelector("h1").innerText'), h); assert.ok((await js('document.body.innerText')).includes(about)); await fits(l + ' warning video'); await shot('17-warning-' + l);
  }
  await js(`localStorage.setItem('lang','en')`); await size(390, 844); await go(); await answer({ ...warning, ai: { verdict: 'danger', reasons: ['Wants a fee.'], warns: true } }); await put(url); await on('danger'); assert.match(await js('document.querySelector("h1").innerText'), /Fake/, 'a warning that asks for money is still a scam');
  console.log('browser: pasted links work, open and closed');
  };

  const done = await Promise.allSettled([part(pasting), part(pictures), part(sharing), part(languages), part(links)]);
  for (const d of done) if (d.status === 'rejected') throw d.reason;
  assert.deepEqual(problems, [], 'no errors in the page');
  console.log('browser: all checks passed'); clearTimeout(guard); finish(0);
} catch (e) { console.error('browser: FAILED', e.message, problems); finish(1); }
