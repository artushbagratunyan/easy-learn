import assert from 'node:assert/strict';
import { chromium } from '../frontend/node_modules/playwright/index.mjs';

const base = 'http://127.0.0.1:5174';
const browser = await chromium.launch({ headless: true, executablePath: process.env.WAVE21_CHROMIUM_PATH || chromium.executablePath() });
const solutions = [
  '<p>Добро пожаловать на остров!</p>',
  '<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>',
  '<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>',
];
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [], external = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.url().includes('evil.invalid')) external.push(request.url()); });

  await page.goto(`${base}/missions/html-03`);
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
  await page.getByText('Миссия закрыта.', { exact: false }).waitFor();
  assert.equal(await page.getByRole('textbox', { name: 'HTML-код решения' }).count(), 0);
  await page.goto(`${base}/missions/html-01`);
  await page.getByText('Миссия доступна.', { exact: false }).waitFor();

  for (const [index, solution] of solutions.entries()) {
    const mission = `html-0${index + 1}`;
    const input = page.getByRole('textbox', { name: 'HTML-код решения' });
    await input.waitFor();
    const iframe = page.locator('.html-preview iframe');
    assert.equal(await iframe.getAttribute('sandbox'), '');
    assert.equal(await iframe.getAttribute('referrerpolicy'), 'no-referrer');
    if (index > 0) {
      await input.fill(solution + '<script>parent.document.body.dataset.pwned=1</script><img src="https://evil.invalid/x"><svg onload="alert(1)"></svg>');
      const frame = page.frameLocator('.html-preview iframe');
      await frame.locator('h1').waitFor();
      assert.equal(await frame.locator('script,img,svg').count(), 0);
      assert.equal(await page.evaluate(() => document.querySelector('.html-preview iframe').contentDocument), null);
      assert.equal(await page.evaluate(() => document.body.dataset.pwned), undefined);
    }
    await input.fill(solution);
    const endpoint = `**/api/challenges/${mission}/attempts/`;
    if (index === 0) {
      // Let Django commit the first actual request, then lose its HTTP response.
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
      await page.unroute(endpoint);
    } else {
      const response = page.waitForResponse(r => r.url().endsWith(`/api/challenges/${mission}/attempts/`) && r.request().method() === 'POST');
      await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
      assert.equal((await response).status(), 201);
      await page.locator('.check-success').waitFor();
    }
    await page.getByText('Прогресс восстановлен с сервера.', { exact: false }).waitFor();
    const result = await (await page.request.get(`${base}/api/progress/`)).json();
    assert.equal(result.worlds.find(w => w.track === 'html').completed, index + 1);
    assert.deepEqual(result.missions.map(m => m.state), ['completed', ...Array.from({ length: index }, () => 'completed'), ...(index < 2 ? ['available'] : []), ...(index === 0 ? ['locked'] : [])]);
    if (index < 2) {
      await page.getByRole('link', { name: 'Следующая доступная миссия →' }).click();
      await page.getByRole('heading', { name: index === 0 ? 'Название острова' : 'Снаряжение', exact: true }).waitFor();
    }
  }
  await page.reload();
  await page.getByText('Прогресс восстановлен с сервера.', { exact: false }).waitFor();
  await page.getByText('Завершено 3 из 3 опубликованных миссий.').waitFor();
  assert.notEqual(await page.getByRole('textbox', { name: 'HTML-код решения' }).inputValue(), solutions[2]);
  const cookies = await context.cookies(`${base}/api/progress/`);
  const guest = cookies.find(cookie => cookie.name === 'guest_sessionid');
  assert.ok(guest?.httpOnly && guest.sameSite === 'Lax');
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  const isolated = await browser.newContext();
  assert.equal((await isolated.request.get(`${base}/api/progress/`)).status(), 401);
  await isolated.close();
  await context.close();
  console.log('PASS Wave 3.1 actual API: locked deep link, three missions, lost-response retry, scoped preview isolation, cookie, reload and 3/3 progress.');
} finally {
  await browser.close();
}
