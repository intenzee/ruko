# Ruko: is this a scam?

For parents and grandparents. They press **Share** on a message or picture, tap **Ruko**, and get one clear answer in English, Hindi or Bengali, with the suspicious words marked in their own message.

**Try it:** https://ruko.ruko-scam-check.workers.dev

## Run it
```
npm install
npm run dev     # http://localhost:5190
npm test
```

`npm run test:browser` walks through every screen in Chrome at phone size. After changing anything in `public/`, `npm run stamp` gives phones the new version (`npm run dev` does it for you).

### Put it online for free
Ruko runs on Cloudflare's free plan: hosting, a permanent address and the AI, with no card and no key.
```
npx wrangler login      # opens the browser; sign up or log in there
npm run deploy          # prints the address
```
The free plan gives [10,000 units of AI a day](https://developers.cloudflare.com/workers-ai/platform/pricing/), measured at about 5 for a message and 5 to 8 for a small screenshot, so somewhere around 1,000 checks a day. After that the AI stops until the next day and the rules answer alone. **Stay on the free plan:** on Workers Paid, extra use is charged.

When run locally the AI is off and the rules answer alone, unless `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` are set.

## Facebook, Instagram and YouTube
People press **Share**, then **Copy link**, and paste the link into Ruko. `api/link.js` opens it under its own name (`RukoLinkCheck`), without a login, and reads the same few preview lines a chat app would show, plus the main picture when the AI is on. It works the same on Android and iPhone.

- Only public posts can be read. Of 12 old public links tried on 29 December 2026, 6 could be read. For the rest Ruko says so and asks for a picture; it never guesses.
- Long posts are cut short by Facebook after a few lines, and a video is judged by its words and cover picture only. Ruko then says in one sentence what the video seems to be about, whether it warns about a scam, and that it has not seen the whole video. On 30 December 2026 the real model judged 16 of 16 made-up and real captions correctly, including two fake "scam alerts" that wanted money or an OTP.
- These preview lines are not a promised service, so Facebook could stop them.
- On Cloudflare any public website can be opened. When run locally only the three sites above can, so a link can never reach the home network.

## How a check works
1. Android hands the shared text or picture to `public/sw.js`, which passes it to the page and deletes its copy.
2. `public/engine.js` looks for scam tactics on the phone. Clear text scams are answered at once.
3. If the free AI is on, everything else goes to `/api/check` (`api/ai.js`), where an open model (Gemma 4) reads the text or picture. If it is off, used up, slow or offline, the phone answers alone, reading pictures itself with Tesseract.
4. If nothing is found, the app asks four one-tap questions (money, OTP, link, stranger), because the rules miss many new scams.
5. Unless it is a clear scam, they can tap **Ask ChatGPT** for a second opinion (`public/ask.js`). That opens the app or the website with the question filled in, using whatever login they already have. No keys, and it costs this app nothing. For a picture, the words read from it are sent.

The app never says a message is safe.

## Accuracy so far
All messages were written for this project, so these numbers are a sanity check and not proof of real-world accuracy.

| Set | Scams caught | False alarms |
|---|---|---|
| Held out, never tuned on | 20 of 20 | 0 of 16 |
| Harder set, **first run** | **3 of 14** | **5 of 14** |
| Fresh set, **first run** | **9 of 20** | **0 of 16** |
| Unseen set, **first run**, after tuning on all the others | **6 of 14** | **0 of 10** |
| Harder and fresh sets, after tuning on them | 34 of 34 | 0 of 30 |
| Facebook set, **first run** | **6 of 12** | **0 of 6** |
| Facebook unseen, before the Facebook rules | **2 of 14** | **0 of 10** |
| Facebook unseen, after them | **6 of 14** | **0 of 10** |
| **With the free AI:** both unseen sets | **28 of 28** | **0 of 20** |
| With the free AI: Facebook, held out, harder and fresh sets | 66 of 66 | 0 of 52 |

The first runs are the honest figures: on scams it has not seen, the phone checker alone catches 18 of 48, well under half. Adding rules fixes the messages they were written for and little else. The free AI is meant to close that gap. `node test/fresh.js` shows what is still missed; do not tune on `unseen` or `facebookUnseen`, write a new set instead. The AI was measured on 29 December 2026 with the real model. It also judged six made-up Facebook screenshots correctly (three scams, three ordinary, in three languages). Half the replies came within 1 second; the slowest took 10.

## Limits
- iPhones do not let web apps appear in the Share list. There, people copy the message or link and press Paste.
- The `?q=` link that fills in ChatGPT is not officially documented and could change. The question is also copied, so it can be pasted. The message is part of the link, so it can stay in the browser's history. Long messages are shortened in the middle.
- Voice notes and live calls are not checked yet.
- Each visitor gets about 10 AI checks a minute.
- **Scams caught so far** goes up by one when a check ends in "Fake!". One number is kept (`Tally` in `worker.js`) and nothing about the message or the person. The same message checked twice in one visit counts once, but two people checking it count as two, so it counts warnings and not different scams. It started at zero on 30 December 2026.
- Checked messages are not stored by this app, and [Cloudflare does not keep them](https://developers.cloudflare.com/workers-ai/platform/data-usage/) after answering, apart from the limited exceptions listed there.
- Hindi and Bengali wording needs a read-through by native speakers.

## Being found on Google
`scripts/pages.js` holds the words of seven short reading pages (five English, one Hindi, one Bengali) and writes them into `public/` with `robots.txt` and `sitemap.xml`. Run `npm run pages` after changing them; `npm run deploy` does it too. If the address ever changes, change `SITE` there and the address in `public/index.html`. `public/share.png` is the picture shown when the link is shared.

---
Made by [Tanmoy Roy](https://tanmayroy.vercel.app)
