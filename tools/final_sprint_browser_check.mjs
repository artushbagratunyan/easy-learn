// Live API checks: no fabricated success, progress or fallback fixtures.
import assert from 'node:assert/strict';
import { chromium, firefox } from '../frontend/node_modules/playwright/index.mjs';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const base = process.env.FINAL_SPRINT_BASE || 'http://127.0.0.1:5174';
const out = '.wave30-qa/final-sprint';
await mkdir(out, { recursive: true });
const solutions = {
  'html-01': '<p>Добро пожаловать на остров!</p>',
  'html-02': '<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>',
  'html-03': '<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>',
  'css-01': '.portal { background: #8b5cf6; border-radius: 16px; }',
  'javascript-01': 'console.log("Привет, JavaScript!");',
  'python-01': 'print("Привет, Python!")',
};
// Desktop sandbox LOCALAPPDATA may differ from the user's installed browser cache.
const cache = process.platform === 'win32' && process.env.USERPROFILE
  ? path.join(process.env.USERPROFILE, 'AppData', 'Local', 'ms-playwright') : null;
const expectedFirefoxBuild = path.basename(path.dirname(path.dirname(firefox.executablePath())));
const cachedFirefox = cache ? path.join(cache, expectedFirefoxBuild, 'firefox', 'firefox.exe') : undefined;
const firefoxPath = process.env.FINAL_SPRINT_FIREFOX_PATH || (existsSync(firefox.executablePath()) ? undefined : cachedFirefox);
const engines = [
  ['chromium', chromium, { executablePath: process.env.WAVE21_CHROMIUM_PATH || undefined }],
  ['firefox', firefox, { executablePath: firefoxPath }],
  ['edge', chromium, { executablePath: process.env.FINAL_SPRINT_EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' }],
];
const results = [];
let failures = 0;
for (const [name, engine, options] of engines.filter(([name]) => name === (process.env.FINAL_SPRINT_BROWSER || 'chromium'))) {
  const executable = options.executablePath || engine.executablePath();
  if (!existsSync(executable)) {
    results.push({ browser: name, status: 'BLOCKED', reason: 'Browser executable not installed' });
    continue;
  }
  let browser;
  let page;
  let phase = 'browser startup';
  const transportErrors = [];
  try {
    browser = await engine.launch({ headless: true, ...options });
  } catch (error) {
    results.push({ browser: name, status: 'BLOCKED', reason: error.message.split('\n')[0] });
    continue;
  }
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).pathname.startsWith('/api/')) {
        transportErrors.push({ path: new URL(response.url()).pathname, status: response.status() });
      }
    });
    await page.goto(`${base}/missions/html-03`);
    await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
    await page.getByText('Миссия закрыта.', { exact: false }).waitFor();
    assert.equal(await page.getByRole('textbox').count(), 0, 'locked editor hidden');
    for (const [id, solution] of Object.entries(solutions)) {
      phase = id;
      await page.goto(`${base}/missions/${id}`);
      const input = page.getByRole('textbox');
      await input.waitFor();
      const check = page.getByRole('button', { name: 'Проверить решение', exact: true });
      if (!['html-02', 'html-03'].includes(id)) {
        await check.click();
        await page.locator('.check-feedback').waitFor();
        assert.equal(await page.locator('.check-success').count(), 0, `${id}: starter rejected`);
      }
      await input.fill(solution);
      await check.click();
      await page.locator('.check-success').waitFor();
      await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
      await page.reload();
      await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
      assert.equal(await page.locator('.mission-validated').count(), 0, 'reload does not invent fresh success');
      if (id.startsWith('html')) {
        const frame = page.locator('.html-preview iframe');
        assert.equal(await frame.getAttribute('sandbox'), '');
        await input.fill('<script>parent.document.body.dataset.compromised="1"</script><img src="https://evil.invalid/test">');
        assert.equal(await page.locator('body').getAttribute('data-compromised'), null);
        assert.equal(await frame.contentFrame().locator('script, img').count(), 0);
      }
    }
    const response = await context.request.get(`${base}/api/progress/`);
    assert.equal(response.status(), 200);
    const progress = await response.json();
    assert.equal(progress.missions.length, 6);
    assert.ok(progress.missions.every(mission => mission.state === 'completed'));
    // Each browser uses its own native guest cookie. No source is stored here.
    const cookie = (await context.cookies()).find(cookie => cookie.name === 'guest_sessionid');
    assert.ok(cookie.httpOnly);
    assert.equal(cookie.sameSite, 'Lax');
    for (const theme of ['dark', 'light']) {
      for (const [width, height] of [[1366, 768], [390, 844]]) {
        await page.setViewportSize({ width, height });
        for (const route of ['/', '/worlds', ...Object.keys(solutions).map(id => `/missions/${id}`)]) {
          await page.goto(base + route);
          await page.locator('h1').first().waitFor();
          if (route.startsWith('/missions')) await page.getByRole('textbox').waitFor();
          if (await page.locator('.app-shell').getAttribute('data-theme') !== theme) await page.locator('.theme-control').click();
          await page.evaluate(() => document.fonts.ready);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${name} ${theme} ${width} ${route}: overflow`);
          assert.equal(await page.locator('h1').count(), 1);
          const unnamed = await page.locator('button').evaluateAll(nodes => nodes.filter(node => !node.disabled && !node.textContent.trim() && !node.getAttribute('aria-label') && !node.getAttribute('aria-labelledby')).length);
          assert.equal(unnamed, 0, 'buttons have names');
          assert.equal(await page.locator('img:not([alt])').count(), 0, 'images have text alternatives');
        }
        await page.screenshot({ path: `${out}/${name}-${theme}-${width}.png`, fullPage: true });
      }
    }
    await page.goto(base);
    await page.locator('.network-hero a.network-station').first().waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'main-content');
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('.start-quest').evaluate(node => document.activeElement === node), 'keyboard reaches the first learning action');
    await page.keyboard.press('Enter');
    await page.getByRole('textbox').waitFor();
    assert.deepEqual(errors, []);
    results.push({ browser: name, version: browser.version(), status: 'PASS', checks: 'six live missions, starter rejection, unlock, reload 6/6, HTML sandbox, two themes, eight routes, desktop/mobile, keyboard/names/alt smoke' });
    await context.close();
  } catch (error) {
    failures++;
    const progressMessages = page ? await page.locator('.mission-progress').allTextContents().catch(() => []) : [];
    results.push({ browser: name, version: browser.version(), status: 'FAIL', phase, transportErrors, progressMessages, reason: error.stack });
  } finally {
    await browser.close();
  }
}
await writeFile(`${out}/${process.env.FINAL_SPRINT_BROWSER || 'chromium'}-browser-results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
assert.equal(failures, 0, 'available browser regression failed');
if (!process.env.FINAL_SPRINT_BROWSER || process.env.FINAL_SPRINT_BROWSER === 'chromium') {
  assert.ok(results.some(result => result.browser === 'chromium' && result.status === 'PASS'));
}
