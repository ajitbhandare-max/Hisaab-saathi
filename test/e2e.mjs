// Browser end-to-end test against a MOCK Gemini (needs Playwright + Chromium). Run: node test/e2e.mjs [outDir]
import { createRequire } from 'node:module';
import { startMock } from './mock-gemini.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const out = process.argv[2] || '.';
const mock = await startMock();
process.env.GEMINI_API_KEY = 'test';
process.env.GEMINI_BASE_URL = mock.baseUrl;
const { start } = await import('../dev-server.mjs');
const server = await start(0);
const url = `http://localhost:${server.address().port}/`;

let fails = 0;
const check = (name, cond, extra = '') => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  ' + extra)); if (!cond) fails++; };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true, locale: 'en-IN' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
// ignore: Google Fonts blocked in the sandbox, and the 429 we trigger on purpose
page.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL|ERR_NAME|status of 429/.test(m.text())) errors.push('console: ' + m.text()); });

await page.goto(url);
await page.waitForSelector('#readBtn');
await page.screenshot({ path: `${out}/01-start-mobile.png`, fullPage: true });

// empty input is refused without spending an AI call
await page.click('#readBtn');
check('empty input shows a clear message', /Write or speak/.test(await page.textContent('#msg1')));
check('no AI call for empty input', mock.calls.length === 0);

// sample data -> read
await page.click('#sampleBtn');
await page.waitForSelector('#thumbs img');
check('sample photo attached', (await page.locator('#thumbs img').count()) === 1);
await page.click('#readBtn');
await page.waitForSelector('#s2:not([hidden])');
check('step 2 fields filled from AI', (await page.inputValue('#f_days_worked')) === '17' && (await page.inputValue('#f_daily_rate')) === '700' && (await page.inputValue('#f_total_paid')) === '3000');
check('live calculation uses code maths', /₹8,900/.test(await page.textContent('#calc')));
check('AI notes explain the 17 vs 20 day difference', /17/.test(await page.textContent('#notes')));
const sent = mock.calls[0].body.contents[0].parts;
check('photo reached the model as inlineData', sent.some((p) => p.inlineData?.mimeType === 'image/jpeg'));
await page.screenshot({ path: `${out}/02-review-mobile.png`, fullPage: true });

// human edits a number -> calc updates, draft button guards
await page.fill('#f_total_paid', '');
check('blank "received" blocks drafting', await page.locator('#draftBtn').isDisabled());
await page.fill('#f_total_paid', '3000');
await page.fill('#f_days_worked', '18');
check('editing days updates the total live', /₹9,600/.test(await page.textContent('#calc')));
await page.fill('#f_days_worked', '17');

// draft
await page.click('#draftBtn');
await page.waitForSelector('#s3:not([hidden])');
check('verdict shows ₹8,900', /₹8,900/.test(await page.textContent('#verdict')));
check('contractor message present', (await page.inputValue('#contractorMsg')).length > 20);
check('english letter shown (UI is English)', /Labour Officer/.test(await page.inputValue('#letter')));
check('checklist rendered', (await page.locator('#checklist li').count()) === 5);
check('5 next steps rendered', (await page.locator('#steps li').count()) === 5);
check('disclaimer visible', /not legal advice/.test(await page.textContent('#disclaimer')));
check('WhatsApp link encodes message', (await page.getAttribute('#waLink', 'href')).startsWith('https://wa.me/?text='));
check('AI time shown', /AI time: [\d.]+ seconds/.test(await page.textContent('#timer')));
await page.screenshot({ path: `${out}/03-papers-mobile.png`, fullPage: true });

// reminders download
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#icsBtn')]);
check('calendar file downloads', dl.suggestedFilename().endsWith('.ics'));

// print area gets the letter
await page.evaluate(() => { window.print = () => {}; });
await page.click('#printBtn');
check('print area holds the letter', /Labour Officer/.test(await page.textContent('#printArea')));

// language switch to Hindi re-renders the UI and keeps results
await page.click('.langs button[data-lang="hi"]');
check('UI switches to Hindi', /बाकी मज़दूरी/.test(await page.textContent('#verdict')));
check('Hindi disclaimer', /कानूनी सलाह नहीं/.test(await page.textContent('#disclaimer')));
check('Hindi tab appears', await page.locator('#tabLocal').isVisible());
await page.screenshot({ path: `${out}/04-papers-hindi.png`, fullPage: true });

// error path: quota
await page.click('#restartBtn');
await page.fill('#story', 'मैंने 5 दिन काम किया');
mock.queue.push({ status: 429, body: '{}' }, { status: 429, body: '{}' }, { status: 429, body: '{}' });
await page.click('#readBtn');
await page.waitForFunction(() => /सीमा पूरी/.test(document.getElementById('msg1').textContent), null, { timeout: 20000 });
check('quota error is shown in Hindi, button re-enabled', !(await page.locator('#readBtn').isDisabled()));

// not-a-wage-issue path
mock.queue.push(mock.ok({ relevance: 'not_wage_dispute', relevance_note: 'यह बिजली का बिल है।', evidence_seen: [], missing_questions: [], source_notes: '', confidence: 'low' }));
await page.click('#readBtn');
await page.waitForFunction(() => /बिजली का बिल/.test(document.getElementById('msg1').textContent), null, { timeout: 20000 });
check('off-topic input stays on step 1 with the AI reason', await page.locator('#s1').isVisible());

// desktop look
const desk = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await desk.goto(url);
await desk.screenshot({ path: `${out}/05-start-desktop.png` });

check('no browser errors', errors.length === 0, errors.join(' | '));
await browser.close(); server.close(); await mock.close();
console.log(fails ? `\n${fails} FAILED` : '\nALL E2E CHECKS PASSED');
process.exit(fails ? 1 : 0);
