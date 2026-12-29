// Existing owned disposable lab, real publication/Attempt API, no fabricated completions.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { chromium, firefox } from '../frontend/node_modules/playwright/index.mjs';
const name = process.env.FINAL_SPRINT_BROWSER || 'chromium', engine = name === 'firefox' ? firefox : chromium;
const executablePath = name === 'edge' ? process.env.FINAL_SPRINT_EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' :
  name === 'firefox' ? process.env.FINAL_SPRINT_FIREFOX_PATH || engine.executablePath() : process.env.WAVE21_CHROMIUM_PATH || engine.executablePath();
assert.match(process.env.DJANGO_DB_PATH || '', /easy-learn-python-lab-/);
assert.equal(process.env.FINAL_MISSION_GATE, '1');
const out = '.wave30-qa/final07-browser', base = 'http://127.0.0.1:5174';
await mkdir(out, { recursive: true });
const report = async v => { await writeFile(`${out}/${name}.json`, JSON.stringify(v, null, 2) + '\n'); console.log(v); };
if (!existsSync(executablePath)) { await report({ status: 'BLOCKED', browser: name, reason: 'Executable missing' }); process.exit(1); }
const resetRates = () => execFileSync(process.env.PYTHON_GATE_EXECUTABLE || process.env.PRESENTATION_GATE_PYTHON || (process.platform === 'win32' ? '.venv/Scripts/python.exe' : 'python'),
  ['tools/run_python_browser_gate.py', '--child', 'reset'], { env: process.env, stdio: 'pipe' });
const read = async p => JSON.parse(await readFile(p, 'utf8'));
const bundle = await read('docs/learning/final-07/final-01-v1.proposal.json');
const parts = Object.fromEntries(Object.entries(bundle.parts).map(([p, v]) => [p, v.reference_solution]));
const sources = {
  'html-01': '<p>Добро пожаловать на остров!</p>',
  'html-02': '<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>',
  'html-03': '<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>',
  'html-04': (await read('docs/learning/final-03/html-04-cases.json'))[0].code,
  'css-01': '.portal { background: #8b5cf6; border-radius: 16px; }',
  'javascript-01': 'console.log("Привет, JavaScript!");', 'python-01': 'print("Привет, Python!")',
};
for (const c of await read('docs/learning/final-03/html-05-07-cases.json')) if (c.id === 'reference') sources[c.mission] = c.code;
for (const [track, folder] of [['css', 'final-04'], ['javascript', 'final-05'], ['python', 'final-06']])
  for (let n = 2; n <= 7; n++) sources[`${track}-0${n}`] = (await read(`docs/learning/${folder}/${track}-0${n}-v1.json`)).reference_solution;
const browser = await engine.launch({ headless: true, executablePath });
let phase = 'guest', layouts = 0, oldAttempts = 0;
try {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' }), page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [], external = [], popups = [], downloads = [];
  let progressReads = 0;
  page.on('pageerror', e => errors.push(e.message));
  context.on('request', r => { if (r.url().startsWith('http') && new URL(r.url()).origin !== base) external.push(r.url()); });
  page.on('request', r => { if (new URL(r.url()).pathname === '/api/progress/') progressReads++; });
  page.on('popup', p => popups.push(p.url())); page.on('download', d => downloads.push(d.suggestedFilename()));
  await page.goto(`${base}/missions/final-01`);
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
  await page.getByText('Миссия закрыта.', { exact: false }).waitFor();
  assert.equal(await page.locator('textarea').count(), 0);
  const csrf = (await (await context.request.get(`${base}/api/csrf/`)).json()).csrf_token;
  const post = (id, code, extra = {}, headers = {}) => context.request.post(`${base}/api/challenges/${id}/attempts/`, {
    data: { code, content_version: id === 'html-01' ? 2 : 1, ...extra },
    headers: { 'X-CSRFToken': csrf, Origin: base, 'Idempotency-Key': randomUUID(), ...headers },
  });
  assert.equal((await post('final-01', JSON.stringify(parts))).status(), 403);
  phase = 'real 28-mission prerequisite path';
  for (const track of ['html', 'css', 'javascript', 'python']) for (let n = 1; n <= 7; n++) {
    if (oldAttempts % 8 === 0) resetRates();
    const id = `${track}-0${n}`, response = await post(id, sources[id]);
    assert.equal(response.status(), 201, `${id} HTTP`);
    const result = await response.json(); assert.equal(result.passed, true, `${id}: ${JSON.stringify(result.feedback)}`); oldAttempts++;
  }
  resetRates();
  const before = await (await context.request.get(`${base}/api/progress/`)).json();
  assert.equal(before.missions.length, 29); assert.equal(before.missions.filter(m => m.state === 'completed').length, 28);
  assert.equal(before.missions.find(m => m.mission_id === 'final-01').state, 'available');
  phase = 'four editors/previews';
  await page.reload(); await page.getByRole('button', { name: 'Проверить весь путеводитель', exact: true }).waitFor();
  await page.locator('textarea').nth(3).waitFor();
  assert.equal(await page.locator('textarea').count(), 4);
  for (const [p, v] of Object.entries(parts)) {
    const region = page.locator(`#final-${p}`), editor = region.locator('textarea');
    assert.equal(await editor.inputValue(), bundle.parts[p].starter_code);
    await editor.fill(v + (p === 'html' ? '\n<!-- final07-source-sentinel -->' : ''));
    await editor.focus(); await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.tagName), 'BUTTON');
  }
  await page.locator('#final-javascript').getByRole('button', { name: 'Запустить модель', exact: true }).click();
  const query = page.locator('#final-javascript input');
  await query.fill('zzz'); await page.locator('#final-javascript').getByText('Ничего не найдено', { exact: true }).waitFor();
  await query.fill('П'); await query.fill('');
  await page.locator('#final-python').getByRole('button', { name: 'Запустить модель Python' }).click();
  assert.equal(await page.getByLabel('Результат функции', { exact: true }).textContent(), '0');
  const frames = page.locator('iframe'); assert.equal(await frames.count(), 2);
  for (const frame of await frames.all()) assert.equal(await frame.getAttribute('sandbox'), '');
  phase = 'themes/responsive/keyboard/isolation';
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('.theme-control').click();
    assert.equal(await page.locator('.app-shell').getAttribute('data-theme'), theme);
    for (const width of [320, 390, 768, 1024, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `${theme}/${width} overflow`);
      assert.equal(await page.locator('textarea').count(), 4); layouts++;
      if ([390, 1366].includes(width)) await page.screenshot({ path: `${out}/${name}-${theme}-${width}.png`, fullPage: true });
    }
  }
  await page.setViewportSize({ width: 1366, height: 900 });
  // Independent safe previews retain their strict CSP; no parent/cookie access.
  for (const frame of page.frames().slice(1)) {
    assert.match(await frame.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content'), /script-src 'none'/);
    assert.equal(await frame.evaluate(() => { try { return parent.document.cookie; } catch { return 'blocked'; } }), 'blocked');
  }
  phase = 'one completion/uncertain retry/reload';
  let body, key, original, count = 0;
  await page.route('**/api/challenges/final-01/attempts/', async route => {
    const request = route.request(); assert.deepEqual(Object.keys(request.postDataJSON()).sort(), ['code', 'content_version']);
    if (count++ === 0) {
      body = request.postData(); key = request.headers()['idempotency-key'];
      const response = await route.fetch(); assert.equal(response.status(), 201); original = await response.json();
      assert.equal(original.passed, true); await route.abort('failed');
    } else {
      assert.equal(request.postData(), body); assert.equal(request.headers()['idempotency-key'], key);
      const response = await route.fetch(); assert.equal(response.status(), 200); assert.deepEqual(await response.json(), original); await route.fulfill({ response });
    }
  });
  await page.getByRole('button', { name: 'Проверить весь путеводитель', exact: true }).click();
  await page.getByRole('button', { name: 'Повторить ту же попытку', exact: true }).click();
  await page.getByRole('heading', { name: 'Путешествие завершено' }).waitFor();
  await page.unroute('**/api/challenges/final-01/attempts/');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Путешествие завершено');
  const headingBox = await page.getByRole('heading', { name: 'Путешествие завершено' }).boundingBox();
  assert.ok(headingBox.y >= 0 && headingBox.y < 900, 'completion screen is brought into view');
  await page.screenshot({ path: `${out}/${name}-completed-1366.png`, fullPage: false });
  const after = await (await context.request.get(`${base}/api/progress/`)).json();
  assert.equal(after.missions.filter(m => m.state === 'completed').length, 29);
  for (const old of before.missions.filter(m => m.state === 'completed')) assert.deepEqual(after.missions.find(m => m.mission_id === old.mission_id), old);
  await page.reload(); await page.getByRole('heading', { name: 'Путешествие завершено' }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: `${out}/${name}-completed-390.png`, fullPage: false });
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.getByRole('button', { name: 'Повторить финальную миссию' }).click();
  assert.equal(await page.getByRole('heading', { name: 'Путешествие завершено' }).count(), 0);
  await page.getByRole('button', { name: 'Проверить весь путеводитель', exact: true }).click();
  await page.locator('.check-feedback').waitFor();
  await page.reload(); await page.getByRole('heading', { name: 'Путешествие завершено' }).waitFor();
  phase = 'API rejection/rate/version/ownership'; resetRates();
  assert.equal((await post('final-01', JSON.stringify(parts), { passed: true })).status(), 400);
  assert.equal((await post('final-01', JSON.stringify(parts), { content_version: 2 })).status(), 409);
  assert.equal((await post('final-01', 'x'.repeat(32769))).status(), 413);
  assert.equal((await post('final-01', JSON.stringify(parts), {}, { Origin: 'https://evil.invalid' })).status(), 403);
  assert.equal((await context.request.post(`${base}/api/challenges/final-01/attempts/`, { data: { code: JSON.stringify(parts), content_version: 1 }, headers: { 'Idempotency-Key': randomUUID() } })).status(), 403);
  assert.equal((await post('final-01', JSON.stringify({ ...parts, python: 'x'.repeat(8193) }))).status(), 201);
  const foreign = await browser.newContext();
  const token = (await (await foreign.request.get(`${base}/api/csrf/`)).json()).csrf_token;
  await foreign.request.post(`${base}/api/guest-session/`, { data: {}, headers: { 'X-CSRFToken': token, Origin: base } });
  assert.equal((await foreign.request.post(`${base}/api/challenges/final-01/attempts/`, { data: { code: JSON.stringify(parts), content_version: 1 },
    headers: { 'X-CSRFToken': token, Origin: base, 'Idempotency-Key': randomUUID() } })).status(), 403); await foreign.close();
  resetRates();
  for (let i = 0; i < 10; i++) assert.equal((await post('final-01', '{}')).status(), 201);
  assert.equal((await post('final-01', '{}')).status(), 429); resetRates();
  phase = 'map/final summary'; await page.goto(`${base}/worlds`);
  await page.getByRole('link', { name: 'Открыть завершённый путеводитель', exact: false }).waitFor();
  const readsBeforeIndex = progressReads;
  await page.getByRole('button', { name: 'Миссии', exact: true }).click();
  await page.getByRole('dialog').getByRole('link', { name: 'Открыть завершённый путеводитель', exact: false }).waitFor();
  assert.ok(progressReads - readsBeforeIndex <= 2, 'final index card shares the existing progress request, including StrictMode mount');
  await page.getByRole('dialog').getByRole('link', { name: 'Открыть завершённый путеводитель', exact: false }).click();
  await page.getByRole('heading', { name: 'Путешествие завершено' }).waitFor();
  assert.equal(await page.getByRole('dialog').count(), 0, 'mission index closes after final navigation');
  await page.route('**/api/progress/', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":{"code":"unavailable","message":"Недоступно"}}' }));
  await page.reload(); await page.getByText('Сервер не подтвердил сохранение.', { exact: false }).waitFor();
  assert.equal(await page.getByRole('heading', { name: 'Путешествие завершено' }).count(), 0, 'failed fresh progress cannot authorize completion screen');
  await page.unroute('**/api/progress/');
  assert.deepEqual(errors, []); assert.deepEqual(external, []); assert.deepEqual(popups, []); assert.deepEqual(downloads, []);
  await report({ browser: name, version: browser.version(), status: 'PASS', publication: '29/29 normal registry', oldAttempts,
    final: 'one Attempt/Completion, replay/reload/retry', layouts, themes: ['light', 'dark'], keyboard: 'PASS', security: 'PASS',
    physicalDevice: 'NOT RUN', sha256: createHash('sha256').update(await readFile('backend/apps/learning/final_check.py')).digest('hex') });
} catch (error) {
  await report({ browser: name, status: 'FAIL', phase, error: String(error), stack: error.stack }); throw error;
} finally { await browser.close(); }
