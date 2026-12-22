import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '../frontend/node_modules/playwright/index.mjs';

const base = process.env.WAVE30_BASE || 'http://127.0.0.1:5174';
const executablePath = process.env.WAVE21_CHROMIUM_PATH || chromium.executablePath();
const screenshots = process.env.WAVE30_SCREENSHOTS;
if (screenshots) await mkdir(screenshots, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath });
const metrics = [];
try {
  // Requested physical screen sizes, with a conservative browser-chrome reserve.
  for (const [width, screenHeight, chrome] of [[1366,768,88],[1920,1080,88],[390,844,144]]) {
    const height = screenHeight - chrome;
    const reducedMotion = width !== 1920;
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(`${base}/missions/html-01`);
    const input = page.getByRole('textbox', { name: 'HTML-код решения' });
    await input.waitFor();
    await page.evaluate(() => document.fonts.ready);
    const check = page.getByRole('button', { name: 'Проверить решение', exact: true });
    const start = page.getByRole('button', { name: 'Начать гостевую сессию' });
    await start.waitFor();
    const startBox = await start.boundingBox();
    assert.ok(startBox.y + startBox.height <= height - 8, `${width}: active guest action visible above fold`);
    await start.click();
    await page.getByText('Миссия доступна.', { exact: false }).waitFor();
    assert.ok(await check.isEnabled());
    assert.equal(await input.evaluate(el => document.activeElement === el), true);
    assert.equal(await page.evaluate(() => window.scrollY), 0);
    const button = await check.boundingBox();
    const editor = await page.locator('.code-editor').boundingBox();
    const theory = await page.locator('.first-words-theory').boundingBox();
    const task = await page.locator('.code-zone').boundingBox();
    console.log('Layout', { width, screenHeight, chrome, height, buttonBottom: button.y + button.height, editorHeight: editor.height });
    assert.ok(theory.y + theory.height <= task.y, 'visual theory precedes task');
    assert.ok(button.y + button.height <= height - 8, `${width}: check visible above fold after browser chrome`);
    assert.ok(button.y >= editor.y + editor.height && button.y - editor.y - editor.height < 65, 'check immediately below editor');
    assert.ok(editor.height >= 72 && editor.height <= 115, 'short code has a compact editor');
    assert.equal(await input.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, 'greeting wraps on mobile');
    assert.equal(await page.locator('.tag-part').count(), 3);
    for (const selector of ['.syntax-tag', '.syntax-text', '.syntax-tag-close']) {
      assert.ok(await page.locator(`.editor-highlight ${selector}`).count() > 0);
    }
    assert.equal(await page.locator('.mission-notes').getAttribute('open'), null);
    for (const selector of ['.first-words-theory', '.code-zone', '.result-zone']) {
      const region = await page.locator(selector).evaluate(el => ({ overflow: getComputedStyle(el).overflowY,
        maxHeight: getComputedStyle(el).maxHeight, clipped: el.scrollHeight > el.clientHeight + 1 }));
      assert.equal(region.overflow, 'visible', `${selector}: one page scroll`);
      assert.equal(region.maxHeight, 'none');
      assert.equal(region.clipped, false);
    }
    assert.ok(await page.locator('.first-words-summary p').evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 15));
    assert.ok(await page.locator('.code-zone > .content-text p').evaluate(el => parseFloat(getComputedStyle(el).fontSize) >= 16));
    assert.equal(await page.getByRole('link', { name: /Продолжить обучение/ }).count(), 0);
    const save = async label => { if (screenshots) await page.screenshot({ path: path.join(screenshots, `${width}x${screenHeight}-${label}.png`) }); };
    await save('dark');
    await page.getByRole('button', { name: 'Включить светлую тему' }).click();
    await save('light');
    await page.getByRole('button', { name: 'Включить тёмную тему' }).click();


    // Each reveal adds one hint, stays focusable, and never submits code.
    await page.getByRole('button', { name: 'Показать подсказку' }).focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('.mission-hints li').count(), 1);
    await page.getByRole('button', { name: 'Следующая подсказка' }).click();
    assert.equal(await page.locator('.mission-hints li').count(), 2);
    const initialHeight = editor.height;
    await input.fill(Array.from({ length: 6 }, () => '<p>Строка</p>').join('\n'));
    assert.ok((await page.locator('.code-editor').boundingBox()).height > initialHeight, 'editor grows for more code');
    await input.fill('<p>Добро пожаловать на остров!</p>');
    await check.click();
    await page.locator('.mission-scene-success').waitFor();
    await page.getByRole('heading', { name: 'Остров тебя услышал!' }).waitFor();
    const continuation = page.getByRole('link', { name: /Продолжить обучение/ });
    assert.equal(await continuation.getAttribute('href'), '/worlds/html/lessons/html-foundations');
    await page.getByRole('link', { name: 'Следующая доступная миссия →' }).waitFor();
    assert.equal(await page.locator('a[href="/missions/html-02"]').count(), 1);
    assert.equal((await page.request.get(`${base}/api/challenges/html-02/`)).status(), 200);
    if (!reducedMotion) await page.waitForTimeout(750);
    await save('success');
    const beacon = await page.locator('.island-beacon').evaluate(el => ({ opacity: getComputedStyle(el).opacity, animation: getComputedStyle(el).animationName }));
    assert.equal(beacon.opacity, '1');
    assert.equal(beacon.animation, reducedMotion ? 'none' : 'island-welcome', 'motion preference is respected');
    await input.fill('<p>Добро пожаловать на остров!</p> ');
    assert.equal(await page.locator('.mission-scene-success, .island-arrival').count(), 0);
    await input.fill('<p>Добро пожаловать на остров!</p>');
    assert.equal(await continuation.count(), 0, 'undo does not restore success or continuation');
    assert.deepEqual(pageErrors, []);
    metrics.push({ width, screenHeight, chrome, viewportHeight: height, editorHeight: editor.height, checkBottom: button.y + button.height });
    await context.close();
  }
  if (screenshots) await writeFile(path.join(screenshots, 'metrics.json'), JSON.stringify(metrics, null, 2));
  console.log('PASS Wave 3.0 UX: theory, first-screen check, adaptive editor, one scroll, hints, real-server scene and server-controlled continuation.');
} finally {
  await browser.close();
}
