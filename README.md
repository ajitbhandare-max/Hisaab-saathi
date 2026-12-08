# Hisaab Saathi (हिसाब साथी)

**Track 3: Product Build.** Be10X Build for Good hackathon.

A daily-wage or contract worker whose contractor has not paid them speaks or types what happened (Hindi, Marathi, English or a mix) and adds a photo of their pocket diary. Gemini reads it all and pulls out the facts. The worker checks and corrects them. **Plain code, not AI, does the sum.** Gemini then drafts a polite WhatsApp message, a formal complaint letter to the Labour Officer, an evidence checklist and the next steps. Reminders download as a calendar file. A human signs and decides.

## What is AI and what is code

| Step | Who does it | Why |
|---|---|---|
| Read handwriting, ticks, Hindi/Marathi speech text, mixed language | Gemini (vision + language) | A form cannot do this. The input is a messy photo and free speech. |
| Count days, resolve "you said 20, diary shows 17" | Gemini, with its reasoning shown to the worker | Needs reading judgment |
| Worker checks and edits every fact | **Human** | The worker owns the facts |
| days × wage − received = unpaid | **Plain code** (`computeDues`) | Money must be exact and repeatable |
| Draft message, letter, checklist, translated steps | Gemini | Needs fluent, polite, local-language writing |
| Check the letter carries the code-computed amount; add the line if it does not | **Plain code** (`ensureAmounts`) | Guards against AI changing a number |
| Escalation ladder, helpline, disclaimers | **Fixed text** (AI only translates it) | No invented legal advice |
| Calendar reminders | **Plain code** (`buildIcs`) | Deterministic |

The app never says wages are owed. It says what the worker's own numbers add up to, and the Labour Officer decides.

## Run it on your computer (2 minutes)

You need [Node.js 20+](https://nodejs.org) and a free Gemini key from <https://aistudio.google.com/apikey>.

```bash
cd hisaab-saathi
GEMINI_API_KEY=your_key_here node dev-server.mjs      # Windows PowerShell:  $env:GEMINI_API_KEY="your_key_here"; node dev-server.mjs
# open http://localhost:3000 and click "Try with sample data"
```

If you start it without a key, the page asks you to paste one. It is kept in that browser tab only. Use **Change API key** at the bottom of the page to replace it (saving an empty box clears it). A key Google rejects is forgotten and the box reopens.

On Vercel the key is the `GEMINI_API_KEY` environment variable: change it in Project Settings → Environment Variables, then redeploy.

## Put it on the public internet (required: "localhost doesn't count")

**Option A: Vercel (recommended, key stays secret on the server)**
1. Put this folder in a new GitHub repo (github.com → New → upload files).
2. vercel.com → Add New Project → import the repo. No build settings needed.
3. Settings → Environment Variables → add `GEMINI_API_KEY` = your key. Redeploy.
4. Open the `.vercel.app` link on your phone, on mobile data, to confirm it works for others.

Or from a terminal in this folder: `npx vercel --prod`, then `npx vercel env add GEMINI_API_KEY production` and `npx vercel --prod` again.

**Option B: Netlify Drop (no GitHub, no server)**
Drag this folder onto <https://app.netlify.com/drop>. It has no server, so the page shows the "paste your Gemini key" box. Good enough to give judges a live link, but then visitors need their own free key. Prefer Option A.

If the model name errors, set `GEMINI_MODEL` to the newest Flash model. The default is the alias `gemini-flash-latest`.

## Tests

```bash
npm test            # 22 unit tests: maths, validation, retries, quota, blocked input, bad JSON, letter-amount guard, calendar file
node test/e2e.mjs   # browser end-to-end through the real UI (needs Playwright)
```

These run against a **mock Gemini** (`test/mock-gemini.mjs`). They prove everything around the model works. They do **not** prove how well real Gemini reads real handwriting. Do 3 live runs with your key before recording (see `submission/DEMO_CHECKLIST.md`).

## Files

```
index.html  style.css  app.js     the site (mobile-first, English / हिन्दी / मराठी)
lib/core.mjs                      prompts, schemas, maths, validation, Gemini caller, calendar file
api/analyze.js                    serverless function; holds the key, rate-limits, never stores anything
dev-server.mjs                    local server
samples/sample-ledger.jpg         made-up diary page for the demo (17 ticks, 3 Sundays off)
test/                             unit tests, mock Gemini, browser test
submission/                       form answers, video script, LinkedIn post, explainer PDF, checklist
```

## Privacy and responsible use

- Demo with made-up data only (handbook rule). The sample is fictional.
- Text and photos go to Google's Gemini API to be read. This site stores nothing and logs nothing. Free-tier Gemini terms may let Google use inputs to improve its products, so do not use real workers' details with a free key.
- Drafts only. The disclaimer is shown in the worker's language on the results page and inside the calendar reminders.

## Known limits

- Handwriting quality varies. The confidence badge and the "how the AI read it" notes exist so the worker catches mistakes. The worker must confirm numbers before anything is drafted.
- Daily wage and days are taken from the worker's own records. Statutory minimum wage varies by state and is not checked in this version.
- Voice typing uses the browser's speech recognition (best in Chrome). It is untested for Marathi on every device.
