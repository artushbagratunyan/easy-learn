import assert from 'node:assert/strict';
import { chromium } from '../frontend/node_modules/playwright/index.mjs';

const base = 'http://127.0.0.1:5174';
const browser = await chromium.launch({
  headless: true, executablePath: process.env.WAVE21_CHROMIUM_PATH || chromium.executablePath(),
});
const solutions = [
  '<p>Добро пожаловать на остров!</p>',
  '<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>',
  '<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>',
];
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 700 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const input = page.getByRole('textbox', { name: 'HTML-код решения' });
  const check = page.getByRole('button', { name: 'Проверить решение', exact: true });
  const progress = async () => {
    const res = await context.request.get(base + '/api/progress/');
    assert.equal(res.status(), 200);
    return await res.json();
  };
  const checkFirstScreen = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo(0, 0);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const rect = await check.boundingBox();
    assert.ok(rect && rect.y >= 0 && rect.y + rect.height <= height, JSON.stringify({ width, height, rect }));
    await check.click({ trial: true });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'no page overflow');
    console.log('PASS first-screen check', JSON.stringify({ width, height, bottom: rect.y + rect.height }));
  };
  const missionPost = slug => page.waitForResponse(r =>
    r.request().method() === 'POST' && r.url().endsWith('/api/challenges/' + slug + '/attempts/'));

  await page.goto(base + '/missions/html-03');
  assert.equal((await context.request.get(base + '/api/progress/')).status(), 401);
  const started = page.waitForResponse(r => r.request().method() === 'POST' && r.url().endsWith('/api/guest-session/'));
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
  assert.equal((await started).status(), 201);
  await page.getByText('Миссия закрыта.', { exact: false }).waitFor();
  assert.equal(await input.count(), 0);
  assert.deepEqual((await progress()).missions.map(m => m.state), ['available', 'locked', 'locked']);
  const cookie = (await context.cookies(base + '/api/progress/')).find(c => c.name === 'guest_sessionid');
  assert.ok(cookie?.httpOnly && cookie.sameSite === 'Lax' && cookie.path === '/api/');
  await page.goto(base + '/missions/html-01');
  await page.getByText('Миссия доступна.', { exact: false }).waitFor();
  await checkFirstScreen(1366, 680);
  await checkFirstScreen(390, 700);
  const preview = page.locator('.html-preview iframe');
  assert.equal(await preview.getAttribute('sandbox'), '');
  assert.equal(await preview.getAttribute('referrerpolicy'), 'no-referrer');

  // Emulate a definite server rejection without changing the published content.
  const conflictEndpoint = '**/api/challenges/html-01/attempts/';
  await page.route(conflictEndpoint, route => route.fulfill({
    status: 409, json: { error: { code: 'content_version_conflict', message: 'Версия обновилась.' } },
  }));
  await check.click();
  await page.getByRole('alert').filter({ hasText: 'Обновите страницу перед новой попыткой.' }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Повторить ту же попытку' }).count(), 0,
    'a definitive 409 must not offer replay against the same stale mission');
  assert.equal(await check.isDisabled(), true, 'reload required after a definitive conflict');
  assert.equal(await page.locator('.check-success').count(), 0);
  await page.unroute(conflictEndpoint);
  await page.reload();
  await page.getByText('Миссия доступна.', { exact: false }).waitFor();
  console.log('PASS terminal 409 requires reload and does not offer replay');

  await input.fill('<div>Обычный текст</div>');
  const failing = missionPost('html-01');
  await check.click();
  const rejected = await failing;
  assert.equal(rejected.status(), 201);
  const negative = await rejected.json();
  assert.equal(negative.passed, false);
  assert.equal(negative.completion, null);
  assert.equal(await page.locator('.check-success').count(), 0);
  assert.deepEqual((await progress()).missions.map(m => m.state), ['available', 'locked', 'locked']);

  for (const [index, code] of solutions.entries()) {
    const slug = 'html-0' + (index + 1);
    const titles = ['Первые слова', 'Название острова', 'Снаряжение'];
    await page.getByRole('heading', { name: titles[index], exact: true, level: 1 }).waitFor();
    await input.fill(code);
    await page.waitForFunction(expected =>
      document.querySelector('.editor-highlight code')?.textContent === expected + '\n', code);
    if (index === 0) {
      const url = '**/api/challenges/html-01/attempts/';
      let original;
      let replay;
      let requestData;
      await page.route(url, async route => {
        const req = route.request();
        const current = [req.headers()['idempotency-key'], req.postData()];
        const res = await route.fetch({ maxRetries: 0 });
        if (!original) {
          requestData = current;
          original = [res.status(), await res.json()];
          await route.abort('failed');
        } else {
          replay = [res.status(), await res.json(), current];
          await route.fulfill({ response: res });
        }
      });
      await check.click();
      await page.getByText('Нет соединения.', { exact: false }).waitFor();
      assert.equal(await page.locator('.check-success').count(), 0);
      await page.getByRole('button', { name: 'Повторить ту же попытку' }).click();
      await page.locator('.check-success').waitFor();
      assert.equal(original[0], 201);
      assert.equal(replay[0], 200);
      assert.deepEqual(replay[1], original[1]);
      assert.deepEqual(replay[2], requestData);
      await page.unroute(url);
      console.log('PASS lost response and idempotent retry (201 then 200 with same response)');
    } else {
      const posted = missionPost(slug);
      await check.click();
      const res = await posted;
      assert.equal(res.status(), 201);
      assert.equal(res.request().postDataJSON().code, code, slug + ' submitted the displayed editor value');
      assert.equal((await res.json()).passed, true, slug);
    }
    await page.locator('.check-success').waitFor();
    await page.getByText('Прогресс восстановлен с сервера.', { exact: false }).waitFor();
    const updated = await progress();
    assert.equal(updated.worlds.find(w => w.track === 'html').completed, index + 1);
    assert.deepEqual(updated.missions.map(m => m.state),
      [...Array(index + 1).fill('completed'), ...(index < 2 ? ['available'] : []), ...(index === 0 ? ['locked'] : [])]);
    if (index < 2) {
      await page.getByRole('link', { name: 'Следующая доступная миссия →' }).click();
      await page.waitForURL('**/missions/html-0' + (index + 2));
    }
  }
  await page.reload();
  await page.getByText('Завершено 3 из 3 опубликованных миссий.').waitFor();
  assert.notEqual(await input.inputValue(), solutions[2]);
  const other = await browser.newContext();
  assert.equal((await other.request.get(base + '/api/progress/')).status(), 401);
  await other.close();
  assert.deepEqual(errors, []);
  console.log('PASS guest start, locked deep link, unsuccessful attempt, sequential unlock, live API 3/3, reload, browser isolation');
} finally {
  await browser.close();
}
