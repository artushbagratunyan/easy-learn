// Test-only mock API. Never imported by the application or production build.
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
const fixture = JSON.parse(await readFile(new URL('../src/features/learning/fixtures/html-01.json', import.meta.url)));
const mission = fixture.mission;
const server = await createServer({ server: { host: '127.0.0.1', port: 5187, strictPort: true } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.WAVE2_CHROMIUM_PATH, headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let mode = 'guest', completed = false, posts = [], lose = true;
  const id = '00000000-0000-4000-8000-000000000002';
  await page.route('**/api/**', async route => {
    const request = route.request(), path = new URL(request.url()).pathname;
    const reply = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/challenges/html-01/') return reply(mission);
    if (path === '/api/csrf/') return reply({ csrf_token: 'A'.repeat(64) });
    if (path === '/api/guest-session/') { assert.equal(request.postData(), '{}'); mode = 'available'; completed = false; return reply({ actor: 'guest', expires_at: '2026-12-31T00:00:00Z' }, 201); }
    if (path === '/api/progress/') {
      if (mode === 'guest') return reply({}, 401);
      if (mode === 'offline') return route.abort('failed');
      if (mode === 'legacy') return reply({}, 404);
      return reply({ worlds: [{ track: 'html', completed: +completed, published_total: 2, planned_total: 7 }],
        missions: [{ mission_id: 'html-01', content_version: 2, state: completed ? 'completed' : mode === 'locked' ? 'locked' : 'available' },
          { mission_id: 'html-02', content_version: 1, state: completed ? 'available' : 'locked', requires: ['html-01'] }] });
    }
    if (path === '/api/challenges/html-01/attempts/') {
      posts.push({ key: request.headers()['idempotency-key'], body: request.postData() });
      assert.ok(request.headers()['x-csrftoken']);
      completed = true;
      if (lose) { lose = false; return route.abort('failed'); }
      return reply({ attempt_id: id, mission_id: 'html-01', content_version: 2, passed: true, feedback: [],
        completion: { id, created: false }, world_progress: { track: 'html', completed: 1, published_total: 2, next_mission_id: 'html-02' } }, 200);
    }
    return reply({}, 404);
  });
  await page.goto('http://127.0.0.1:5187/missions/html-01');
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Проверить решение', exact: true }).count(), 0);
  assert.equal(posts.length, 0);
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).focus();
  await page.keyboard.press('Enter');
  await page.getByText('Миссия доступна.', { exact: false }).waitFor();
  await page.getByRole('textbox').fill('<p>Добро пожаловать на остров!</p>');
  await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
  await page.getByText('Нет соединения.', { exact: false }).waitFor();
  await page.getByRole('button', { name: 'Повторить ту же попытку' }).click();
  await page.getByText('Прогресс восстановлен с сервера.', { exact: false }).waitFor();
  assert.equal(posts.length, 2); assert.deepEqual(posts[0], posts[1]);
  await page.getByRole('link', { name: 'Следующая доступная миссия →' }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Следующая миссия готовится' }).count(), 0);
  assert.equal(await page.getByText('«Название острова» пока недоступно.', { exact: true }).count(), 0);
  await page.reload();
  await page.getByText('Прогресс восстановлен с сервера.', { exact: false }).waitFor();
  assert.equal(await page.getByRole('textbox').inputValue(), mission.starter_code);
  assert.equal(posts.length, 2);
  completed = false; mode = 'locked';
  await page.getByRole('button', { name: 'Обновить прогресс' }).click();
  await page.getByText('Миссия закрыта.', { exact: false }).waitFor();
  assert.ok(await page.getByRole('button', { name: 'Проверить решение', exact: true }).isDisabled());
  mode = 'guest'; await page.getByRole('button', { name: 'Обновить прогресс' }).click();
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).waitFor();
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
  await page.getByText('Миссия доступна.', { exact: false }).waitFor();
  lose = true;
  await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
  await page.getByText('Нет соединения.', { exact: false }).waitFor();
  const abandonedKey = posts.at(-1).key;
  mode = 'guest'; await page.getByRole('button', { name: 'Обновить прогресс' }).click();
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
  await page.getByText('Миссия доступна.', { exact: false }).waitFor();
  await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
  await page.getByText('Прогресс восстановлен с сервера.', { exact: false }).waitFor();
  assert.notEqual(posts.at(-1).key, abandonedKey, 'new guest must not replay previous identity key');
  mode = 'offline'; await page.getByRole('button', { name: 'Обновить прогресс' }).click();
  await page.getByText('Нет соединения.', { exact: false }).waitFor();
  mode = 'legacy'; await page.getByRole('button', { name: 'Обновить прогресс' }).click();
  await page.getByText('Проверка без сохранения прогресса.', { exact: true }).waitFor();
  assert.ok(await page.getByRole('button', { name: 'Проверить решение', exact: true }).isEnabled());
  console.log('PASS browser mock integration: keyboard guest start, CSRF, immutable retry, non-contradictory server next mission, server reload without code persistence, locked, expired, offline/retry, legacy 404; viewport 390x844. Chromium', browser.version());
} finally { await browser?.close(); await server.close(); }
