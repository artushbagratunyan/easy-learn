import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium, firefox } from '../frontend/node_modules/playwright/index.mjs';

const base = 'http://127.0.0.1:5174';
const valid = '<p>Добро пожаловать на остров!</p>';
const root = process.env.LOCALAPPDATA;
const installed = chromium.executablePath();
const cached = `${root}\\ms-playwright\\chromium-1234\\chrome-win64\\chrome.exe`;
const chromiumPath = process.env.WAVE2_CHROMIUM_PATH || (existsSync(installed) ? installed : cached);
const browser = await chromium.launch({ headless: true, executablePath: chromiumPath });
console.log('Chromium version:', browser.version());
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const external = [];
const externalFailed = [];
const externalFinished = [];
const thirdParty = [];
const csrfPosts = [];
page.on('request', request => {
  if (/^https?:/.test(request.url()) && !request.url().startsWith('http://127.0.0.1:')) thirdParty.push(request.url());
  if (request.url().includes(':8765/')) external.push(request.url());
  if (request.url().endsWith('/api/challenges/html-01/attempts/')) csrfPosts.push(request.headers());
});
page.on('requestfailed', request => { if (request.url().includes(':8765/')) externalFailed.push({ url: request.url(), error: request.failure()?.errorText }); });
page.on('requestfinished', request => { if (request.url().includes(':8765/')) externalFinished.push(request.url()); });
await page.goto(`${base}/missions/html-01`);
const input = page.getByRole('textbox', { name: 'HTML-код решения' });
await input.waitFor();
await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
await page.getByText('Миссия доступна.', { exact: false }).waitFor();
const check = page.getByRole('button', { name: /^(Проверить решение|Повторить ту же попытку)$/ });
const starter = await input.inputValue();
assert.equal(starter, '<div>Добро пожаловать на остров!</div>');
assert.equal(await page.locator('.mission-hints li').count(), 0);
await page.getByRole('button', { name: 'Показать подсказку' }).click();
assert.equal(await page.locator('.mission-hints li').count(), 1);
await page.getByRole('button', { name: 'Следующая подсказка' }).click();
assert.equal(await page.locator('.mission-hints li').count(), 2);
await page.getByRole('button', { name: 'Следующая подсказка' }).click();
assert.equal(await page.locator('.mission-hints li').count(), 3);
await page.evaluate(() => document.fonts.load('600 14px Manrope'));
await page.evaluate(() => document.fonts.ready);
assert.equal(await page.evaluate(() => document.fonts.check('600 14px Manrope')), true);
assert.ok((await page.evaluate(() => performance.getEntriesByType('resource').map(entry => entry.name))).some(url => url.includes('/fonts/') && /\.ttf$/.test(url)));
assert.deepEqual(thirdParty, []);
console.log('PASS local fonts loaded without third-party requests');
const iframe = page.locator('.html-preview iframe');
assert.equal(await iframe.getAttribute('sandbox'), '');
assert.equal(await iframe.getAttribute('referrerpolicy'), 'no-referrer');
const frame = page.frames().find(f => f !== page.mainFrame());
assert.ok(frame);
const csp = await frame.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
assert.ok(csp.includes("default-src 'none'") && csp.includes("script-src 'none'") && csp.includes("connect-src 'none'"));
assert.equal(await page.evaluate(() => document.querySelector('.html-preview iframe').contentDocument), null);
const isolation = await frame.evaluate(() => {
  let parent = 'accessible', storage = 'accessible', cookie = 'accessible';
  try { void window.parent.document.body; } catch (e) { parent = e.name; }
  try { localStorage.setItem('wave2', 'bad'); } catch (e) { storage = e.name; }
  try { cookie = document.cookie; } catch (e) { cookie = e.name; }
  return { parent, storage, cookie, origin: location.origin };
});
assert.equal(isolation.parent, 'SecurityError');
assert.equal(isolation.storage, 'SecurityError');
assert.equal(isolation.cookie, 'SecurityError');
assert.equal(isolation.origin, 'null');
console.log('PASS iframe sandbox/CSP and parent DOM, cookie, storage isolation', isolation);

const attack = '<header><h1>Тест 🧭</h1></header><main><script>parent.document.body.dataset.pwned="yes";fetch("http://127.0.0.1:8765/script")</script><img src="http://127.0.0.1:8765/image"><iframe src="http://127.0.0.1:8765/frame"></iframe><form action="http://127.0.0.1:8765/form"><button>Go</button></form><ul><li>Тропа</li></ul></main>';
await input.fill(attack);
await page.waitForTimeout(300);
const previewBody = await frame.locator('body').innerHTML();
assert.ok(previewBody.includes('Тест 🧭'));
assert.ok(!/<(?:script|img|iframe|form|button)\b/i.test(previewBody));
assert.equal(await page.evaluate(() => document.body.dataset.pwned || null), null);
assert.deepEqual(external, []);
assert.ok((await page.locator('.editor-highlight .syntax-tag').count()) > 0);
assert.ok((await page.locator('.editor-lines').innerText()).includes('1'));
assert.ok((await page.locator('.editor-meta').innerText()).includes('байт'));
console.log('PASS unsafe HTML escaped, Unicode, highlighting, lines, byte counter, no external requests');

// Probe the actual iframe's browser policy with active markup injected after the app filter.
const probe = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${csp}"><script>parent.document.body.dataset.pwned='yes';fetch('http://127.0.0.1:8765/script');window.open('http://127.0.0.1:8765/popup');top.location='http://127.0.0.1:8765/nav'</script><img src="http://127.0.0.1:8765/image"><iframe src="http://127.0.0.1:8765/frame"></iframe><form action="http://127.0.0.1:8765/form"><button>Submit</button></form>`;
await iframe.evaluate((el, html) => { el.srcdoc = html; }, probe);
await page.waitForTimeout(400);
assert.deepEqual(externalFinished, []);
assert.ok(external.every(url => externalFailed.some(item => item.url === url && /csp/i.test(item.error))), JSON.stringify({ external, externalFailed }));
assert.equal(await page.evaluate(() => document.body.dataset.pwned || null), null);
assert.equal(page.url(), `${base}/missions/html-01`);
const probeFrame = page.frames().find(f => f !== page.mainFrame());
const attempts = await probeFrame.evaluate(() => {
  let popup, form, nav;
  try { popup = window.open('http://127.0.0.1:8765/popup') === null ? 'blocked' : 'opened'; } catch(e) { popup = e.name; }
  try { document.querySelector('form').submit(); form = 'attempted'; } catch(e) { form = e.name; }
  try { top.location.href = 'http://127.0.0.1:8765/nav'; nav = 'attempted'; } catch(e) { nav = e.name; }
  return { popup, form, nav };
});
await page.waitForTimeout(300);
assert.equal(attempts.popup, 'blocked');
assert.deepEqual(externalFinished, []);
assert.equal(page.url(), `${base}/missions/html-01`);
console.log('PASS CSP blocks active loads; sandbox blocks popup, form submission, top navigation', attempts);

await input.fill(valid);
await check.click();
await page.getByText('Миссия пройдена! Твоё приветствие оживило остров.').waitFor();
assert.ok(csrfPosts.at(-1)['x-csrftoken']);
await input.fill(valid.replace('остров', 'маяк'));
await page.getByText('Код изменён после проверки. Проверьте новую версию.').waitFor();
await check.click();
await page.getByText(/Сохрани текст/).waitFor();
console.log('PASS real Django check, targeted feedback, stale result, CSRF through Vite proxy');

// A delayed response after an edit cannot restore success, even after undo.
let releaseResponse;
let observedRequest;
const requestSeen = new Promise(resolve => { observedRequest = resolve; });
const responseReady = new Promise(resolve => { releaseResponse = resolve; });
await page.route('**/api/challenges/html-01/attempts/', async route => {
  observedRequest();
  await responseReady;
  await route.fulfill({ contentType: 'application/json', body: JSON.stringify({
    mission_id: 'html-01', content_version: 2, passed: true, feedback: [],
    attempt_id: '00000000-0000-4000-8000-000000000001', completion: { id: '00000000-0000-4000-8000-000000000002', created: false },
    world_progress: { track: 'html', completed: 1, published_total: 3, next_mission_id: 'html-02' },
  }) }).catch(() => {}); // canceled fetch may close before fulfillment
});
await input.fill(valid);
await check.click();
await requestSeen;
await input.fill(valid + ' ');
await input.fill(valid);
releaseResponse();
await page.waitForTimeout(200);
assert.equal(await page.locator('.check-success, .mission-scene-success').count(), 0);
await page.unroute('**/api/challenges/html-01/attempts/');

for (const [status, message] of [[403, /Нет доступа к миссии/], [413, /Код или запрос слишком большой/],
  [409, /Конфликт версии/]]) {
  await page.route('**/api/challenges/html-01/attempts/', route => route.fulfill({ status, contentType: 'application/json', body: '{}' }));
  await check.click();
  await page.getByRole('alert').filter({ hasText: message }).waitFor();
  await page.unroute('**/api/challenges/html-01/attempts/');
}
assert.equal(await check.isDisabled(), true, 'HTTP 409 blocks another check until reload');
assert.equal(await page.getByRole('button', { name: 'Повторить ту же попытку', exact: true }).count(), 0,
  'a rejected attempt is not replayable');
console.log('PASS progressive hints, canceled stale response, 403/409/413 states');

await page.reload();
await page.getByText(/Прогресс восстановлен с сервера/).waitFor();
await input.fill(valid);

await page.route('**/api/csrf/', route => route.abort());
await check.click();
await page.getByText(/Нет соединения/).waitFor();
await page.unroute('**/api/csrf/');
await page.route('**/api/challenges/html-01/attempts/', route => route.fulfill({ status: 429, headers: { 'Retry-After': '17', 'Content-Type': 'application/json' }, body: '{}' }));
await check.click();
await page.getByText(/Повторите через 17 сек/).waitFor();
await page.unroute('**/api/challenges/html-01/attempts/');
console.log('PASS network and rate-limit states');

await page.route('**/api/challenges/html-01/attempts/', route => route.fulfill({
  status: 200, contentType: 'application/json', body: JSON.stringify({
    mission_id: 'html-01', content_version: 2, passed: false, completion: null,
    attempt_id: '00000000-0000-4000-8000-000000000001', world_progress: { track: 'html', completed: 1, published_total: 3, next_mission_id: 'html-02' },
    feedback: [{ criterion: 'text', message: '<img src="http://127.0.0.1:8765/feedback" onerror="alert(1)">' }],
  }),
}));
await check.click();
await page.getByText(/<img src=/).waitFor();
assert.equal(await page.locator('.check-feedback img').count(), 0);
assert.deepEqual(externalFinished, []);
await page.unroute('**/api/challenges/html-01/attempts/');
console.log('PASS untrusted feedback rendered as text');

page.once('dialog', dialog => dialog.accept());
await page.getByRole('button', { name: 'Восстановить заготовку' }).click();
assert.equal(await input.inputValue(), starter);
for (const width of [1440, 768, 375]) {
  await page.setViewportSize({ width, height: 900 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `no page overflow at ${width}`);
}
await page.setViewportSize({ width: 375, height: 420 });
await input.focus();
await input.fill('<p>Текст с клавиатуры</p>');
assert.equal(await input.inputValue(), '<p>Текст с клавиатуры</p>');
assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
assert.ok((await page.locator('.code-editor').boundingBox()).height >= 72);
console.log('PASS narrow viewport with reduced height and focused editor (keyboard simulation only)');
console.log('PASS reset and desktop/tablet/mobile viewport widths without page overflow');
await browser.close();

const cookieClient = await chromium.launch({ headless: true, executablePath: chromiumPath });
const apiContext = await cookieClient.newContext();
const csrfResponse = await apiContext.request.get(`${base}/api/csrf/`);
const token = (await csrfResponse.json()).csrf_token;
const foreign = await apiContext.request.post(`${base}/api/challenges/html-01/check/`, {
  headers: { Origin: 'http://evil.invalid', 'X-CSRFToken': token, 'Content-Type': 'application/json' },
  data: { code: valid },
});
assert.equal(foreign.status(), 403);
await cookieClient.close();
console.log('PASS foreign Origin remains rejected by Django CSRF');

const fixtureBrowser = await chromium.launch({ headless: true, executablePath: chromiumPath });
const fixturePage = await fixtureBrowser.newPage();
await fixturePage.goto('http://127.0.0.1:5175/missions/html-01');
await fixturePage.getByRole('textbox', { name: 'HTML-код решения' }).waitFor();
assert.equal(await fixturePage.getByRole('button', { name: 'Проверить решение' }).isDisabled(), true);
assert.equal(await fixturePage.locator('.html-preview iframe').getAttribute('sandbox'), '');
await fixtureBrowser.close();
console.log('PASS fixture preview available and server check disabled');

if (process.env.WAVE2_EXTRA_BROWSERS !== '0') {
try {
  const edge = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', timeout: 10000 });
  const ep = await edge.newPage(); await ep.goto(`${base}/missions/html-01`); await ep.getByRole('textbox', { name: 'HTML-код решения' }).waitFor();
  assert.equal(await ep.locator('.html-preview iframe').getAttribute('sandbox'), '');
  console.log('PASS Edge page smoke', edge.version()); await edge.close();
} catch (error) { console.log('Edge unavailable for Playwright:', error.message.split('\n')[0]); }

try {
  const fb = await firefox.launch({ headless: true, executablePath: 'C:\\Program Files\\Mozilla Firefox\\firefox.exe', timeout: 10000 });
  const fp = await fb.newPage(); await fp.goto(`${base}/missions/html-01`); await fp.getByRole('textbox', { name: 'HTML-код решения' }).waitFor();
  assert.equal(await fp.locator('.html-preview iframe').getAttribute('sandbox'), '');
  console.log('PASS Firefox page smoke'); await fb.close();
} catch (error) { console.log('Firefox unavailable for Playwright:', error.message.split('\n')[0]); }
} else {
  console.log('NOT RUN Edge/Firefox optional smoke; Chromium security gate completed');
}
