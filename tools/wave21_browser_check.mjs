import assert from 'node:assert/strict';
import { chromium } from '../frontend/node_modules/playwright/index.mjs';

const base = process.env.WAVE21_BASE || 'http://127.0.0.1:5174';
const executablePath = process.env.WAVE21_CHROMIUM_PATH || chromium.executablePath();
const browser = await chromium.launch({ headless: true, executablePath });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: /Не просто учи код/ }).waitFor();
  console.log('landing ready');
  assert.equal(await page.locator('.app-shell').getAttribute('data-theme'), 'dark');
  await page.getByRole('button', { name: 'Включить светлую тему' }).click();
  assert.equal(await page.locator('.app-shell').getAttribute('data-theme'), 'light');
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('.app-shell').getAttribute('data-theme'), 'light');
  await page.getByRole('link', { name: 'Выбрать мир' }).click();
  await page.getByRole('heading', { name: 'Четыре мира. Твой путь.' }).waitFor();
  await page.locator('.atlas-pin').first().waitFor();
  console.log('worlds ready');
  assert.equal(await page.locator('.app-shell').getAttribute('data-theme'), 'light');
  assert.equal(await page.locator('.atlas-pin').count(), 4);
  assert.ok(await page.locator('.atlas-art').evaluate(img => img.complete && img.naturalWidth > 0));
  for (const slug of ['html', 'css', 'javascript', 'python']) {
    assert.ok(await page.locator(`a[href="/worlds/${slug}"]`).count() >= 2);
  }
  await page.locator('a.world-card[href="/worlds/html"]').click();
  await page.getByRole('heading', { name: 'HTML Island' }).waitFor();
  console.log('world ready');
  await page.getByRole('link', { name: /Открыть мини-курс/ }).click();
  await page.getByRole('heading', { name: 'Основы HTML' }).waitFor();
  console.log('lesson ready');
  await page.getByRole('link', { name: /Начать первую доступную миссию/ }).click();
  await page.getByRole('textbox', { name: 'HTML-код решения' }).waitFor();
  console.log('mission ready');
  assert.equal(await page.locator('.mission-workspace > section').count(), 3);
  assert.equal(await page.locator('.html-preview iframe').getAttribute('sandbox'), '');
  assert.deepEqual(errors, []);
  await page.close();

  for (const [width, height] of [[1920,1080],[1440,900],[1366,768],[1024,768],[768,1024],[390,844]]) {
    const viewport = await browser.newPage({ viewport: { width, height } });
    await viewport.goto(`${base}/missions/html-01`, { waitUntil: 'domcontentloaded' });
    await viewport.getByRole('textbox', { name: 'HTML-код решения' }).waitFor();
    assert.equal(await viewport.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width}x${height} overflow`);
    assert.ok((await viewport.locator('.code-editor').boundingBox()).width >= 300, `${width}x${height} editor width`);
    if (width === 390) {
      const menu = viewport.getByRole('button', { name: 'Открыть меню' });
      await menu.click();
      assert.equal(await viewport.locator('.mobile-menu').getAttribute('aria-expanded'), 'true');
      await viewport.getByRole('link', { name: /Миры/ }).first().click();
      await viewport.getByRole('heading', { name: 'Четыре мира. Твой путь.' }).waitFor();
      assert.equal(await viewport.locator('.sidebar').evaluate(el => el.classList.contains('sidebar-open')), false);
    }
    await viewport.close();
  }
  console.log('PASS routes, source art, theme persistence, mobile menu, 6 viewport widths, preview sandbox');
} finally {
  await browser.close();
}
