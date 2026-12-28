// Technical learning-cycle acceptance. Human comprehension and devices remain separate.
import assert from 'node:assert/strict';
import { chromium } from '../frontend/node_modules/playwright/index.mjs';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.PILOT_BASE || 'http://127.0.0.1:5174';
const out = '.wave30-qa/final02/automated';
await mkdir(out, { recursive: true });
const solutions = {
  'html-01': '<p>Добро пожаловать на остров!</p>',
  'html-02': '<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>',
  'html-03': '<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>',
  'css-01': '.portal { background: #8b5cf6; border-radius: 16px; }',
  'javascript-01': 'console.log("Привет, JavaScript!");',
  'python-01': 'print("Привет, Python!")',
};
const browser = await chromium.launch({ headless: true, executablePath: process.env.WAVE21_CHROMIUM_PATH || undefined });
const rows = [], errors = [];
let phase = 'start';
try {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  let posts = 0;
  page.on('request', request => { if (request.method() === 'POST' && /\/attempts\/$/.test(new URL(request.url()).pathname)) posts++; });
  const normalize = text => text.replace(/`/g, '').replace(/\s+/g, ' ').trim();
  const openFromWorld = async id => {
    const slug = id.slice(0, -3);
    await page.goto(base);
    await page.locator(`.network-hero a[href="/worlds/${slug}"]`).click();
    await page.locator(`.mission-list a[href="/missions/${id}"]`).click();
    await page.getByRole('textbox').waitFor();
  };
  const submit = async (id, passed) => {
    const responsePromise = page.waitForResponse(response => new URL(response.url()).pathname === `/api/challenges/${id}/attempts/` && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Проверить решение', exact: true }).click();
    const response = await responsePromise;
    assert.equal(response.status(), 201);
    const result = await response.json();
    assert.equal(result.passed, passed);
    assert.equal(result.mission_id, id);
    if (passed) assert.ok(result.completion?.id);
    else { assert.equal(result.completion, null); assert.ok(result.feedback.length); }
    return result;
  };
  for (const [index, [id, solution]] of Object.entries(solutions).entries()) {
    phase = id;
    // HTML and intro cycles are independent acceptance groups, with real progress retained.
    if (index === 3) {
      assert.equal(process.env.PILOT_DISPOSABLE_GATE, '1', 'Pilot gate requires its owned disposable DB');
      assert.ok(process.env.PILOT_GATE_PYTHON && process.env.DJANGO_DB_PATH);
      execFileSync(process.env.PILOT_GATE_PYTHON, ['backend/manage.py', 'shell', '-c',
        'from apps.learning.models import CheckRateWindow; CheckRateWindow.objects.all().delete()'], { stdio: 'inherit' });
    }
    await openFromWorld(id);
    if (index === 0) await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
    const missionResponse = await context.request.get(`${base}/api/challenges/${id}/`);
    assert.equal(missionResponse.status(), 200);
    const mission = await missionResponse.json();
    const input = page.getByRole('textbox');
    assert.equal(await input.inputValue(), mission.starter_code);
    const theory = page.locator(id === 'html-01' ? '.first-words-theory' : '.theory-zone');
    assert.ok(normalize(await theory.innerText()).length > 0);
    assert.ok(normalize(await page.locator('.code-zone').innerText()).includes(normalize(mission.instructions)));
    await submit(id, false);
    await page.locator('.check-feedback').waitFor();
    const countBeforeHints = posts;
    const trigger = page.locator('.editor-actions .hint-trigger');
    assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
    await trigger.click();
    for (let hint = 0; hint < mission.hints.length; hint++) {
      if (hint > 0) await page.getByRole('button', { name: 'Следующая подсказка' }).click();
      assert.equal(await page.locator('.mission-hints li').count(), hint + 1);
      assert.equal(normalize(await page.locator('.mission-hints li').nth(hint).innerText()), normalize(mission.hints[hint]));
    }
    assert.equal(posts, countBeforeHints, 'hints do not submit attempts');
    await input.fill(solution);
    const result = await submit(id, true);
    await page.locator('.check-success').waitFor();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    const next = result.world_progress.next_mission_id;
    if (next) {
      assert.equal(next, id === 'html-01' ? 'html-02' : 'html-03');
      await page.locator(`.island-arrival a[href="/missions/${next}"]`).click();
      await page.getByRole('textbox').waitFor();
      assert.ok(page.url().endsWith(`/missions/${next}`));
    } else {
      await page.locator('.island-arrival .continue-lesson').click();
      await page.locator('h1').waitFor();
      assert.ok(page.url().endsWith(`/worlds/${mission.track}/lessons/${mission.lesson}`));
    }
    await openFromWorld(id);
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    assert.equal(await input.inputValue(), mission.starter_code, 'source resets, completion persists');
    await page.reload();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    assert.equal(await page.locator('.mission-validated').count(), 0, 'read/reload is not a new accepted attempt');
    await page.screenshot({ path: `${out}/${id}-reopened.png`, fullPage: true });
    assert.equal(posts, (index + 1) * 2);
    rows.push({ mission: id, status: 'PASS', checks: 'world link, theory/instruction present, starter, all hints, rejected starter, accepted solution, feedback, next/lesson link, reopen and reload' });
  }
  const response = await context.request.get(`${base}/api/progress/`);
  assert.equal(response.status(), 200);
  const progress = await response.json();
  assert.equal(progress.missions.length, 6);
  assert.ok(progress.missions.every(mission => mission.state === 'completed'));
  assert.deepEqual(errors, []);
  await writeFile(`${out}/pilot-results.json`, JSON.stringify({ status: 'PASS', browser: browser.version(), posts, rows, humanAcceptance: 'NOT RUN' }, null, 2));
  console.log(JSON.stringify({ status: 'PASS', posts, rows, humanAcceptance: 'NOT RUN' }, null, 2));
} catch (error) {
  await writeFile(`${out}/pilot-results.json`, JSON.stringify({ status: 'FAIL', phase, rows, reason: error.stack }, null, 2));
  throw error;
} finally {
  await browser.close();
}
