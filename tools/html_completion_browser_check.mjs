import assert from 'node:assert/strict';
import { chromium, firefox } from '../frontend/node_modules/playwright/index.mjs';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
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
const out = '.wave30-qa/final03/completion';
await mkdir(out, { recursive: true });
const report = async result => {
  await writeFile(`${out}/${name}-html-island.json`, JSON.stringify(result, null, 2));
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
const base = process.env.HTML_ISLAND_BASE || 'http://127.0.0.1:5174';
const cases = JSON.parse(await readFile('docs/learning/final-03/html-05-07-cases.json', 'utf8'));
const reference = Object.fromEntries(cases.filter(c => c.id === 'reference').map(c => [c.mission, c.code]));
reference['html-07'] += '\n<!-- final03-document-source-sentinel -->';
reference['html-04'] = JSON.parse(await readFile('docs/learning/final-03/html-04-cases.json', 'utf8'))[0].code;
const solutions = {
  'html-01': '<p>Добро пожаловать на остров!</p>',
  'html-02': '<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>',
  'html-03': '<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>',
  'html-04': reference['html-04'],
};
let phase = 'locked';
try {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [], external = [], downloads = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('download', download => downloads.push(download.suggestedFilename()));
  context.on('request', request => { if (request.url().startsWith('http') && new URL(request.url()).origin !== base) external.push(request.url()); });
  await context.route('**/evil.invalid/**', route => route.abort());
  await page.goto(`${base}/missions/html-07`);
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
  await page.getByText('Миссия закрыта.', { exact: false }).waitFor();
  assert.equal(await page.getByRole('textbox').count(), 0);
  for (const [id, code] of Object.entries(solutions)) {
    await page.goto(`${base}/missions/${id}`);
    await page.getByRole('textbox').fill(code);
    await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
    await page.locator('.check-success').waitFor();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
  }
  const before = await (await context.request.get(`${base}/api/progress/`)).json();
  let original, body, key;
  for (const id of ['html-05', 'html-06', 'html-07']) {
    phase = `${id} starter/hints/corpus`;
    await page.goto(`${base}/worlds/html`);
    await page.locator(`.mission-list a[href="/missions/${id}"]`).click();
    const input = page.getByRole('textbox');
    await input.waitFor();
    await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
    await page.locator('.check-feedback').waitFor();
    assert.equal(await page.locator('.check-success').count(), 0);
    await page.locator('.hint-trigger').click();
    await page.getByRole('button', { name: 'Следующая подсказка' }).click();
    await page.getByRole('button', { name: 'Следующая подсказка' }).click();
    assert.equal(await page.locator('.mission-hints li').count(), 3);
    for (const item of cases.filter(c => c.mission === id)) {
      await input.fill(item.code);
      const frame = page.locator('.html-preview iframe');
      assert.equal(await frame.getAttribute('sandbox'), '');
      const srcdoc = await frame.getAttribute('srcdoc');
      assert.match(srcdoc, /img-src 'none'/);
      assert.doesNotMatch(srcdoc, /<(?:script|style|link|base|form|svg|math|a|img|iframe)\b/i, item.id);
      for (const image of await page.locator('.html-media-model img').all()) {
        assert.equal(await image.getAttribute('src'), '/learning-assets/html-04/island-map-v1.svg');
        assert.equal(await image.getAttribute('alt'), 'Карта острова: тропа от берега к маяку.');
      }
    }
    assert.deepEqual(external, []);
    assert.equal(await page.locator('body').getAttribute('data-compromised'), null);
    await input.fill(reference[id]);
    if (id === 'html-07') {
      phase = 'HTML-07 lost-response/retry';
      await page.route('**/api/challenges/html-07/attempts/', async route => {
        const request = route.request();
        if (!original) {
          body = request.postData(); key = request.headers()['idempotency-key'];
          const response = await route.fetch();
          assert.equal(response.status(), 201); original = await response.json();
          await route.abort('failed');
        } else {
          assert.equal(request.postData(), body);
          assert.equal(request.headers()['idempotency-key'], key);
          const response = await route.fetch();
          assert.equal(response.status(), 200);
          assert.deepEqual(await response.json(), original);
          await route.fulfill({ response });
        }
      });
    }
    await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
    if (id === 'html-07') {
      await page.getByText('Нет соединения.', { exact: false }).waitFor();
      await page.getByRole('button', { name: 'Повторить ту же попытку' }).click();
    }
    await page.locator('.check-success').waitFor();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    if (id === 'html-07') await page.unroute('**/api/challenges/html-07/attempts/');
    await page.reload();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    assert.equal(await page.locator('.mission-validated').count(), 0);
  }
  phase = 'real API progress and identity/version guards';
  const progress = await (await context.request.get(`${base}/api/progress/`)).json();
  assert.equal(progress.missions.length, 10);
  assert.equal(progress.missions.filter(m => m.mission_id.startsWith('html-') && m.state === 'completed').length, 7);
  for (const prior of before.missions.filter(m => m.state === 'completed')) {
    assert.deepEqual(progress.missions.find(m => m.mission_id === prior.mission_id), prior);
  }
  const csrf = (await (await context.request.get(`${base}/api/csrf/`)).json()).csrf_token;
  const replay = await context.request.post(`${base}/api/challenges/html-07/attempts/`, {
    headers: { 'X-CSRFToken': csrf, 'Idempotency-Key': key, 'Content-Type': 'application/json' }, data: body });
  assert.equal(replay.status(), 200); assert.deepEqual(await replay.json(), original);
  const stale = await context.request.post(`${base}/api/challenges/html-07/attempts/`, {
    headers: { 'X-CSRFToken': csrf, 'Idempotency-Key': randomUUID() }, data: { code: reference['html-07'], content_version: 2 } });
  assert.equal(stale.status(), 409);
  phase = 'document iframe isolation and long-editor layouts';
  const input = page.getByRole('textbox');
  await input.fill(reference['html-07']);
  await page.frameLocator('.html-preview iframe').getByRole('heading', { name: 'База исследователя' }).waitFor();
  const frame = page.frames().find(f => f !== page.mainFrame());
  assert.equal(await frame.evaluate(() => { try { void parent.document.body; return false; } catch (e) { return e.name === 'SecurityError'; } }), true);
  assert.equal(await frame.locator('a,img,script,style,base,link,form,iframe,svg,math').count(), 0);
  assert.equal(await frame.locator('main').count(), 1);
  for (const [width, height] of [[1366, 768], [390, 844], [320, 640], [390, 460]]) {
    await page.setViewportSize({ width, height });
    for (const theme of ['dark', 'light']) {
      if (await page.locator('.app-shell').getAttribute('data-theme') !== theme) await page.locator('.theme-control').click();
      await input.focus(); await page.keyboard.press('Tab');
      const check = page.getByRole('button', { name: 'Проверить решение', exact: true });
      assert.ok(await check.evaluate(el => el === document.activeElement));
      await check.scrollIntoViewIfNeeded();
      const rect = await check.boundingBox(); assert.ok(rect.y >= 0 && rect.y + rect.height <= height + 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      await page.locator('.html-preview iframe').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${out}/${name}-html07-${theme}-${width}x${height}.png`, fullPage: true });
    }
  }
  await page.locator('.html-media-model a[href="/worlds/html"]').click();
  await page.locator('.mission-list a[href="/missions/html-07"]').waitFor();
  assert.deepEqual(errors, []); assert.deepEqual(external, []); assert.deepEqual(downloads, []);
  assert.equal(context.pages().length, 1);
  if (process.env.DJANGO_DB_PATH) {
    const directory = path.dirname(process.env.DJANGO_DB_PATH);
    for (const file of await readdir(directory)) {
      if (file.startsWith('gate.sqlite3') || file.startsWith('server-')) {
        let bytes;
        try { bytes = await readFile(path.join(directory, file)); }
        catch (error) {
          // SQLite removes its rollback journal when a concurrent transaction ends.
          // Only that exact transient file may disappear; DB/log read errors still fail.
          if (error.code === 'ENOENT' && file === `${path.basename(process.env.DJANGO_DB_PATH)}-journal`) continue;
          throw error;
        }
        assert.equal(bytes.includes(Buffer.from('final03-document-source-sentinel')), false,
          'synthetic submitted document must not persist in DB/logs');
      }
    }
  }
  await report({ browser: name, version: browser.version(), status: 'PASS',
    corpusCases: cases.length, runtime: 'HTML 7/7, catalog 10/29',
    checks: 'locked/unlock01–07, new starters/hints/corpus, real API acceptance, old completion preservation, reload, exact lost-response retry/replay/409, empty sandbox and unchanged CSP, no active learner a/img or external requests/popups/downloads, parent isolation, two themes/four widths including keyboard-height simulation',
    humanPC: 'NOT RUN (owner-deferred)', physicalAndroid: 'NOT RUN (owner-deferred)' });
} catch (error) {
  await report({ browser: name, status: 'FAIL', phase, reason: error.stack }); throw error;
} finally { await browser.close(); }
