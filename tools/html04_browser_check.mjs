import assert from 'node:assert/strict';
import { chromium, firefox } from '../frontend/node_modules/playwright/index.mjs';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

const name = process.env.FINAL_SPRINT_BROWSER || 'chromium';
const engine = name === 'firefox' ? firefox : chromium;
const firefoxBuild = path.basename(path.dirname(path.dirname(firefox.executablePath())));
const cachedFirefox = process.platform === 'win32' && process.env.USERPROFILE
  ? path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright', firefoxBuild, 'firefox/firefox.exe') : undefined;
const executablePath = name === 'edge' ? process.env.FINAL_SPRINT_EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  : name === 'firefox' ? process.env.FINAL_SPRINT_FIREFOX_PATH || (existsSync(engine.executablePath()) ? engine.executablePath() : cachedFirefox)
  : process.env.WAVE21_CHROMIUM_PATH || engine.executablePath();
const out = '.wave30-qa/final03';
await mkdir(out, { recursive: true });
const report = async result => {
  await writeFile(`${out}/${name}-html04.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
};
if (!executablePath || !existsSync(executablePath)) {
  await report({ browser: name, status: 'BLOCKED', reason: 'Browser executable not installed' });
  process.exit(name === 'chromium' ? 1 : 0);
}
let browser;
try { browser = await engine.launch({ headless: true, executablePath }); }
catch (error) {
  await report({ browser: name, status: 'BLOCKED', reason: error.message.split('\n')[0] });
  process.exit(name === 'chromium' ? 1 : 0);
}
const base = process.env.HTML04_BASE || 'http://127.0.0.1:5174';
const cases = JSON.parse(await readFile('docs/learning/final-03/html-04-cases.json', 'utf8'));
const solutions = {
  'html-01': '<p>Добро пожаловать на остров!</p>',
  'html-02': '<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>',
  'html-03': '<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>',
};
const endpoint = '**/api/challenges/html-04/attempts/';
let phase = 'locked';
try {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [], external = [];
  page.on('pageerror', error => errors.push(error.message));
  context.on('request', request => { if (request.url().startsWith('http') && new URL(request.url()).origin !== base) external.push(request.url()); });
  await context.route('**/evil.invalid/**', route => route.abort());
  await page.goto(`${base}/missions/html-04`);
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
  await page.getByText('Миссия закрыта.', { exact: false }).waitFor();
  assert.equal(await page.getByRole('textbox').count(), 0);
  for (const [id, source] of Object.entries(solutions)) {
    await page.goto(`${base}/missions/${id}`);
    await page.getByRole('textbox').fill(source);
    await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
    await page.locator('.check-success').waitFor();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
  }
  phase = 'new mission';
  await page.goto(`${base}/worlds/html`);
  await page.locator('.mission-list a[href="/missions/html-04"]').click();
  const input = page.getByRole('textbox');
  await input.waitFor();
  await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
  await page.locator('.check-feedback').waitFor();
  await page.locator('.hint-trigger').click();
  await page.getByRole('button', { name: 'Следующая подсказка' }).click();
  await page.getByRole('button', { name: 'Следующая подсказка' }).click();
  assert.equal(await page.locator('.mission-hints li').count(), 3);
  phase = 'model corpus isolation';
  for (const item of cases) {
    await input.fill(item.code);
    assert.equal(await page.locator('.html-media-model img').count(), item.passed ? 1 : 0, item.id);
    assert.equal(await page.locator('.html-preview iframe').getAttribute('sandbox'), '');
    assert.match(await page.locator('.html-preview iframe').getAttribute('srcdoc'), /img-src 'none'/);
  }
  assert.deepEqual(external, []);
  assert.equal(await page.locator('body').getAttribute('data-compromised'), null);
  assert.equal(context.pages().length, 1);
  phase = 'lost response and immutable retry';
  await input.fill(cases[0].code);
  let original, originalBody, originalKey;
  await page.route(endpoint, async route => {
    const request = route.request();
    if (!original) {
      originalBody = request.postData(); originalKey = request.headers()['idempotency-key'];
      const response = await route.fetch();
      assert.equal(response.status(), 201);
      original = await response.json();
      await route.abort('failed');
    } else {
      assert.equal(request.postData(), originalBody);
      assert.equal(request.headers()['idempotency-key'], originalKey);
      const response = await route.fetch();
      assert.equal(response.status(), 200);
      assert.deepEqual(await response.json(), original);
      await route.fulfill({ response });
    }
  });
  await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
  await page.getByText('Нет соединения.', { exact: false }).waitFor();
  await page.getByRole('button', { name: 'Повторить ту же попытку' }).click();
  await page.locator('.check-success').waitFor();
  await page.getByText('Завершено 4 из 4 опубликованных миссий.', { exact: false }).waitFor();
  await page.unroute(endpoint);
  assert.ok(original.passed && original.completion.id);
  const csrf = (await (await context.request.get(`${base}/api/csrf/`)).json()).csrf_token;
  const replay = await context.request.post(`${base}/api/challenges/html-04/attempts/`, {
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf, 'Idempotency-Key': originalKey }, data: originalBody,
  });
  assert.equal(replay.status(), 200);
  assert.deepEqual(await replay.json(), original);
  const stale = await context.request.post(`${base}/api/challenges/html-04/attempts/`, {
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrf, 'Idempotency-Key': randomUUID() },
    data: { code: cases[0].code, content_version: 2 },
  });
  assert.equal(stale.status(), 409);
  const asset = await context.request.get(`${base}/learning-assets/html-04/island-map-v1.svg`);
  assert.equal(asset.status(), 200);
  assert.match(asset.headers()['content-type'], /image\/svg\+xml/);
  assert.equal(createHash('sha256').update(await asset.body()).digest('hex'), '0e7633e8a01cdab826e1c8272d301c9a7da532c674c84f1369490cf2af117aa4');
  const progress = await (await context.request.get(`${base}/api/progress/`)).json();
  assert.equal(progress.missions.length, 7);
  assert.ok(progress.missions.filter(m => m.mission_id.startsWith('html-')).every(m => m.state === 'completed'));
  await page.reload();
  await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
  assert.equal(await page.locator('.html-media-model img').count(), 0, 'reloaded starter is not an accepted preview');
  phase = 'viewports/themes/keyboard';
  for (const [width, height] of [[1366, 768], [390, 844], [320, 640]]) {
    await page.setViewportSize({ width, height });
    for (const theme of ['dark', 'light']) {
      if (await page.locator('.app-shell').getAttribute('data-theme') !== theme) await page.locator('.theme-control').click();
      await input.fill(cases[0].code);
      await page.locator('.html-media-model img').waitFor();
      await page.frameLocator('.html-preview iframe').getByRole('heading', { name: 'Путеводитель' }).waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await input.focus();
      await page.keyboard.press('Tab');
      assert.ok(await page.getByRole('button', { name: 'Проверить решение', exact: true }).evaluate(el => el === document.activeElement));
      assert.equal(await page.locator('.html-media-model img').getAttribute('alt'), 'Карта острова: тропа от берега к маяку.');
      await page.screenshot({ path: `${out}/${name}-html04-${theme}-${width}.png`, fullPage: true });
    }
  }
  await page.locator('.html-media-model a[href="/worlds/html"]').click();
  await page.locator('.mission-list a[href="/missions/html-04"]').waitFor();
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  await report({ browser: name, version: browser.version(), status: 'PASS',
    checks: 'locked/unlock, starter/hints, P01–P06/N01–N16 preview corpus, no external URLs/active learner a/img, CSP/sandbox, live acceptance/lost-response/replay/409, 4 HTML completions preserved, 7 total runtime, approved asset hash/MIME, reload, both themes/3 widths/keyboard/reduced motion',
    physicalAndroid: 'NOT RUN' });
} catch (error) {
  await report({ browser: name, status: 'FAIL', phase, reason: error.stack });
  throw error;
} finally { await browser.close(); }
