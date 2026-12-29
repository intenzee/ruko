// Writes the plain reading pages that people can find on Google, plus robots.txt and sitemap.xml.
// Change the words here, then run `npm run pages`. `node scripts/pages.js --check` only reports whether they are up to date.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const SITE = 'https://ruko.ruko-scam-check.workers.dev';
const pub = fileURLToPath(new URL('../public/', import.meta.url)), UPDATED = '2026-12-29';
const MHA = ['Ministry of Home Affairs alert on "digital arrest"', 'https://pib.gov.in/PressReleasePage.aspx?PRID=2020570'], NPCI = ['NPCI: UPI Safety Shield', 'https://npci.org.in/what-we-do/upi/upi-safety-shield'], CYBER = ['National Cyber Crime Reporting Portal', 'https://cybercrime.gov.in'];
const W = {
  en: { check: 'Check a message now', free: 'Free. No login. Works in English, Hindi and Bengali.', lost: 'Already sent money?', call: 'Call 1930 now', more: 'More to read', from: 'Where this comes from', about: 'Ruko is a free project. It is not a government service, and it can make mistakes.' },
  hi: { check: 'अभी मैसेज जाँचें', free: 'मुफ़्त। लॉगिन नहीं चाहिए। हिंदी, अंग्रेज़ी और बांग्ला में।', lost: 'पैसे भेज चुके हैं?', call: 'अभी 1930 पर कॉल करें', more: 'और पढ़ें', from: 'यह जानकारी कहाँ से है', about: 'Ruko एक मुफ़्त प्रोजेक्ट है। यह सरकारी सेवा नहीं है और इससे गलती हो सकती है।' },
  bn: { check: 'এখনই মেসেজ যাচাই করুন', free: 'বিনামূল্যে। লগইন লাগে না। বাংলা, হিন্দি ও ইংরেজিতে।', lost: 'টাকা পাঠিয়ে ফেলেছেন?', call: 'এখনই 1930 নম্বরে ফোন করুন', more: 'আরও পড়ুন', from: 'এই তথ্য কোথা থেকে', about: 'Ruko একটি বিনামূল্যের প্রকল্প। এটি সরকারি পরিষেবা নয়, আর এর ভুল হতে পারে।' },
};
// path: [language, title for Google, description for Google, heading, first line, [section heading, points][], sources]
export const PAGES = {
  scams: ['en', 'Is this message a scam? How to tell if it is real or fake', 'Six simple signs that a WhatsApp message, SMS or Facebook post is fake, and a free way to check it.', 'Is this message real or fake?', 'Most scams in India use the same few tricks. If you see even one of these, stop and ask someone you trust.', [
    ['Signs of a scam', ['It hurries you: "today only", "your account will be blocked".', 'It asks for an OTP, PIN, password or card number.', 'It asks you to pay a small fee to get a prize, parcel, job or loan.', 'It asks you to open a link or install an app.', 'It frightens you with police, court, customs or a cut electricity line.', 'It promises easy money or a quick cure.']],
    ['What to do', ['Do not reply, pay or open the link.', 'Call the person or company on a number you already have, not the one in the message.', 'Paste the message, link or screenshot into Ruko for a quick check.']]], [CYBER]],
  'digital-arrest': ['en', 'Digital arrest scam: is the police video call real?', 'Police, CBI, ED and customs do not arrest people on a video call. How the digital arrest scam works and what to do if you get the call.', 'Got a "digital arrest" call? It is a scam.', 'Police, CBI, customs, ED and judges do not arrest anyone on a video call. Put the phone down.', [
    ['How the scam goes', ['A caller says a parcel, SIM card or bank account in your name is linked to a crime.', 'You are moved to a video call with someone in uniform, or a room made to look like a police station.', 'They tell you to stay on the call and not tell your family.', 'They ask you to transfer money to "check" it or to clear your name.']],
    ['What to do', ['Cut the call. Nothing will happen to you for hanging up.', 'Tell someone in your family straight away.', 'Do not send money, Aadhaar, PAN or bank details.', 'Call 1930, or report it at cybercrime.gov.in.']]], [MHA, CYBER]],
  'upi-scam': ['en', 'UPI scam: do you need a PIN or QR code to receive money?', 'You never need your UPI PIN or a QR scan to receive money. Common UPI and QR code scams in India and how to stay safe.', 'You never need a PIN to receive money', 'Your UPI PIN only sends money out. If someone says to enter it, or to scan a QR code, to receive money, it is a scam.', [
    ['Common UPI scams', ['A buyer for your sofa or phone sends a QR code "to pay you".', 'A "refund" or "cashback" request that asks for your PIN.', '"I sent you money by mistake, please return it." Check your bank balance first, not the SMS.', 'A caller from the "bank" asks you to install a screen sharing app.']],
    ['What to do', ['Read the screen before you enter your PIN. If it says Pay, money is leaving.', 'Check the name shown before you pay.', 'Say no to payment requests you were not expecting.']]], [NPCI, CYBER]],
  'facebook-scams': ['en', 'Is this Facebook post fake? Common Facebook scams in India', 'Fake investment ads, copied friend profiles, army sellers and miracle cures: how to spot common Facebook scams, and check a post by its link.', 'Is this Facebook post fake?', 'Anyone can put an advert or a video on Facebook. A famous face or many likes does not make it true.', [
    ['Common Facebook scams', ['A minister, actor or businessperson "recommends" an investment. These videos are often made with AI.', 'A friend asks for urgent money. Their profile may be copied, so phone them.', 'A seller says they are in the army and wants a fee before delivery.', 'A cure for sugar, knee pain or cancer that "doctors hide".', 'A very cheap sale from a shop you have never heard of.', '"Your page will be deleted today", with a link to log in.']],
    ['How to check a post', ['On the post, press Share, then Copy link.', 'Open Ruko and press Paste message or link.', 'If the post is private, take a screenshot and choose the picture.']]], [CYBER]],
  'lost-money': ['en', 'Sent money to a scammer? What to do first in India', 'Lost money to online fraud in India? Call 1930 right away, then your bank, then report it at cybercrime.gov.in. Simple steps in order.', 'Sent money to a scammer? Call 1930 now.', 'It is not your fault. Act fast: the sooner you report it, the better the chance of stopping the money.', [
    ['Do these in order', ['Call 1930, the national cyber crime helpline.', 'Call your bank on the number printed on your card or passbook. Ask them to block the card, UPI or account.', 'Report it at cybercrime.gov.in.', 'Keep everything: messages, phone numbers, screenshots and the payment number (UTR).', 'If you installed an app they sent, turn off the internet on that phone and ask someone to remove it.']],
    ['Watch out for a second scam', ['Someone may offer to get your money back for a fee. That is another scam.', 'Never share an OTP or PIN with anyone who says they are helping.']]], [CYBER]],
  hi: ['hi', 'यह मैसेज असली है या फ्रॉड? मुफ़्त में जाँचें', 'WhatsApp मैसेज, SMS या Facebook पोस्ट असली है या नकली? धोखे की पहचान और मुफ़्त जाँच, हिंदी में।', 'यह मैसेज असली है या नकली?', 'ज़्यादातर धोखे एक जैसे होते हैं। इनमें से एक भी बात दिखे, तो रुकें और घर में किसी से पूछें।', [
    ['धोखे की पहचान', ['जल्दी मचाना: "सिर्फ़ आज", "खाता बंद हो जाएगा"।', 'OTP, PIN, पासवर्ड या कार्ड नंबर माँगना।', 'इनाम, पार्सल, नौकरी या लोन के लिए पहले पैसे माँगना।', 'लिंक खोलने या ऐप डालने को कहना।', 'वीडियो कॉल पर "डिजिटल अरेस्ट"। पुलिस, CBI या जज वीडियो कॉल पर गिरफ़्तार नहीं करते।', 'पैसे पाने के लिए UPI PIN माँगना। पैसे पाने के लिए PIN कभी नहीं लगता।']],
    ['क्या करें', ['जवाब न दें, पैसे न भेजें, लिंक न खोलें।', 'उस व्यक्ति या कंपनी को अपने पास पहले से मौजूद नंबर पर फ़ोन करें।', 'मैसेज, लिंक या स्क्रीनशॉट Ruko में डालकर जाँचें।']]], [MHA, NPCI, CYBER]],
  bn: ['bn', 'এই মেসেজ আসল না প্রতারণা? বিনামূল্যে যাচাই করুন', 'WhatsApp মেসেজ, SMS বা Facebook পোস্ট আসল না নকল? প্রতারণা চেনার উপায় ও বিনামূল্যে যাচাই, বাংলায়।', 'এই মেসেজ আসল না নকল?', 'বেশিরভাগ প্রতারণা একই রকম হয়। এর একটাও দেখলে থামুন, আর বাড়ির কাউকে জিজ্ঞেস করুন।', [
    ['প্রতারণা চেনার উপায়', ['তাড়া দেওয়া: "শুধু আজ", "অ্যাকাউন্ট বন্ধ হয়ে যাবে"।', 'OTP, PIN, পাসওয়ার্ড বা কার্ড নম্বর চাওয়া।', 'পুরস্কার, পার্সেল, চাকরি বা লোনের জন্য আগে টাকা চাওয়া।', 'লিঙ্ক খুলতে বা অ্যাপ বসাতে বলা।', 'ভিডিও কলে "ডিজিটাল অ্যারেস্ট"। পুলিশ, CBI বা বিচারক ভিডিও কলে গ্রেপ্তার করেন না।', 'টাকা পেতে UPI PIN চাওয়া। টাকা পেতে PIN কখনও লাগে না।']],
    ['কী করবেন', ['উত্তর দেবেন না, টাকা পাঠাবেন না, লিঙ্ক খুলবেন না।', 'আপনার কাছে আগে থেকে থাকা নম্বরে সেই ব্যক্তি বা সংস্থাকে ফোন করুন।', 'মেসেজ, লিঙ্ক বা স্ক্রিনশট Ruko-তে দিয়ে যাচাই করুন।']]], [MHA, NPCI, CYBER]],
};
const SAME = { en: 'scams', hi: 'hi', bn: 'bn' }; // one page in three languages
const e = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const page = (path, [lang, title, about, h1, lead, parts, sources]) => {
  const w = W[lang], url = `${SITE}/${path}`, others = Object.entries(PAGES).filter(([p, v]) => p !== path && (v[0] === lang || SAME[v[0]] === p));
  const same = SAME[lang] === path ? Object.entries(SAME).map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${SITE}/${p}">\n`).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE}/scams">\n` : '';
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(title)}</title>
<meta name="description" content="${e(about)}">
<link rel="canonical" href="${url}">
${same}<meta property="og:type" content="article">
<meta property="og:site_name" content="Ruko">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(about)}">
<meta property="og:image" content="${SITE}/share.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#00573a">
<meta name="color-scheme" content="light">
<link rel="icon" href="/icon-192.png">
<link rel="apple-touch-icon" href="/icon-192.png">
<link rel="stylesheet" href="/app.css">
</head>
<body>
<main class="read">
<div class="top"><a class="logo" href="/"><img src="/icon-192.png" alt="" width="40" height="40">Ruko</a></div>
<h1>${e(h1)}</h1>
<p>${e(lead)}</p>
<a class="big lead" href="/${lang === 'en' ? '' : '?lang=' + lang}">${e(w.check)}</a>
<p class="small">${e(w.free)}</p>
${parts.map(([h, list]) => `<section class="bubble">\n<h2>${e(h)}</h2>\n<ul>\n${list.map((x) => `<li>${e(x)}</li>`).join('\n')}\n</ul>\n</section>`).join('\n')}
<section class="bubble">
<h2>${e(w.lost)}</h2>
<a class="big" href="tel:1930">${e(w.call)}</a>
</section>
<nav class="bubble">
<h2>${e(w.more)}</h2>
<ul>
${others.map(([p, v]) => `<li><a href="/${p}" lang="${v[0]}" hreflang="${v[0]}">${e(v[3])}</a></li>`).join('\n')}
</ul>
</nav>
<footer class="small"><p>${e(w.from)}: ${sources.map(([n, u]) => `<a href="${u}" lang="en" rel="noopener">${e(n)}</a>`).join(', ')}.</p><p>${e(w.about)}</p><p class="made" lang="en">Made by <a href="https://tanmayroy.vercel.app" rel="author noopener">Tanmoy Roy</a></p></footer>
</main>
</body>
</html>
`;
};
const files = Object.fromEntries(Object.entries(PAGES).map(([p, v]) => [`${p}.html`, page(p, v)]));
files['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;
files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...Object.keys(PAGES)].map((p) => `<url><loc>${SITE}/${p}</loc><lastmod>${UPDATED}</lastmod></url>`).join('\n')}\n</urlset>\n`;
const old = Object.entries(files).filter(([f, s]) => !existsSync(pub + f) || readFileSync(pub + f, 'utf8') !== s);
if (process.argv[1] !== fileURLToPath(import.meta.url)) {} // only being read by a test
else if (process.argv.includes('--check')) { if (old.length) { console.error('run `npm run pages`: out of date: ' + old.map(([f]) => f)); process.exit(1); } console.log('pages: up to date'); }
else { for (const [f, s] of old) writeFileSync(pub + f, s); console.log(`pages: ${old.length} written`); }
