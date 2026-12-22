import { chromium } from '../frontend/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const out = process.env.PRESENTATION_SCREENSHOTS || '.wave30-qa/presentation/screenshots';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.on('pageerror', error => errors.push(error.message));
page.setDefaultTimeout(15000);
const base = 'http://127.0.0.1:5173';
const results = [];
try {
  await page.goto(base);
  await page.locator('.atlas-pin').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${out}/home-desktop.png`, fullPage: true });
  await page.screenshot({ path: `${out}/home-first-screen.png` });
  await page.getByRole('button', { name: 'Включить светлую тему' }).click();
  await page.screenshot({ path: `${out}/home-light.png`, fullPage: true });
  await page.reload();
  assert.equal(await page.locator('.app-shell').getAttribute('data-theme'), 'light');
  await page.getByRole('button', { name: 'Включить тёмную тему' }).click();
  await page.getByRole('link', { name: 'Начать с HTML' }).click();
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
  const solutions = {
    'html-01': '<p>Добро пожаловать на остров!</p>',
    'css-01': '.portal {\n  background: #8b5cf6;\n  border-radius: 16px;\n}',
    'javascript-01': 'console.log("Привет, JavaScript!");',
    'python-01': 'print("Привет, Python!")',
  };
  for (const [id, solution] of Object.entries(solutions)) {
    if (id !== 'html-01') await page.goto(`${base}/missions/${id}`);
    const input = page.getByRole('textbox');
    await input.waitFor();
    const check = page.getByRole('button', { name: 'Проверить решение', exact: true });
    await check.waitFor();
    await check.click();
    await page.locator('.check-feedback').waitFor();
    results.push(`${id}: starter rejected`);
    await input.fill(solution);
    await check.click();
    await page.locator('.check-success').waitFor();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${out}/${id}-success.png`, fullPage: true });
    if (id === 'css-01') {
      assert.equal(await page.locator('.portal-sample').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(139, 92, 246)');
      assert.equal(await page.locator('.portal-sample').evaluate(el => getComputedStyle(el).borderRadius), '16px');
    }
    if (id === 'javascript-01') assert.match(await page.locator('.console-preview pre').innerText(), /Привет, JavaScript!/);
    if (id === 'python-01') assert.match(await page.locator('.console-preview pre').innerText(), /Привет, Python!/);
    await page.reload();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    results.push(`${id}: success and persisted completion`);
  }
  for (const [width, height] of [[1920,1080],[1366,768],[768,1024],[390,844]]) {
    await page.setViewportSize({ width, height });
    for (const route of ['/', '/worlds', '/worlds/css', '/missions/css-01', '/missions/javascript-01', '/missions/python-01']) {
      await page.goto(base + route);
      await page.locator('h1').first().waitFor();
      if (route.startsWith('/missions/')) await page.getByRole('textbox').waitFor();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      assert.equal(overflow, false, `${width}: ${route} horizontal overflow`);
      if (width === 390 && ['/', '/missions/css-01'].includes(route)) await page.screenshot({ path: `${out}/${route === '/' ? 'home' : 'css'}-mobile.png`, fullPage: true });
    }
    results.push(`viewport ${width}x${height}: 6 routes fit`);
  }
  assert.deepEqual(errors, []);
  await writeFile(`${out}/browser-results.json`, JSON.stringify({ results, errors }, null, 2));
  console.log(results.join('\n'));
} finally { await browser.close(); }

