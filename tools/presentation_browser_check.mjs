import { chromium } from '../frontend/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const out = process.env.PRESENTATION_SCREENSHOTS || '.wave30-qa/presentation/screenshots';
await mkdir(out, { recursive: true });
const windowsChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const executablePath = process.env.PRESENTATION_CHROMIUM_PATH ||
  (process.platform === 'win32' && existsSync(windowsChrome) ? windowsChrome : undefined);
const browser = await chromium.launch({ headless: true, executablePath });
const errors = [], results = [];
const base = process.env.PRESENTATION_BASE || 'http://127.0.0.1:5173';
const page = await browser.newPage({ viewport: { width: 1366, height: 594 } });
page.on('pageerror', error => errors.push(error.message));
page.setDefaultTimeout(15000);

const home = async () => {
  await page.getByRole('link', { name: 'Easy Learn — главная' }).click();
  await page.locator('.course-stop').first().waitFor();
};
const theme = async value => {
  if (await page.locator('.app-shell').getAttribute('data-theme') !== value) await page.locator('.theme-control').click();
  assert.equal(await page.locator('.app-shell').getAttribute('data-theme'), value);
};
const readyHome = async () => {
  await page.locator('.network-hero a.network-station').first().waitFor();
  assert.equal(await page.locator('.network-hero a.network-station').count(), 4);
  assert.equal(await page.locator('.course-stop').count(), 4);
  await page.evaluate(() => document.fonts.ready);
};
const fit = async (name, { firstScreen = false } = {}) => {
  const metrics = await page.evaluate(() => ({
    wide: document.documentElement.scrollWidth - innerWidth,
    tall: document.documentElement.scrollHeight - innerHeight,
    cut: [...document.querySelectorAll('.network-station .station-label, .course-stop, .departure-actions a')].some(el => {
      const r = el.getBoundingClientRect();
      return r.left < -1 || r.right > innerWidth + 1 || r.width < 1 || r.height < 1;
    })
  }));
  assert.ok(metrics.wide <= 1, name + ': horizontal overflow ' + metrics.wide);
  assert.equal(metrics.cut, false, name + ': inaccessible control');
  if (firstScreen) assert.ok(metrics.tall <= 1, name + ': home must fit the first screen (' + metrics.tall + ')');
};
const screenshots = async (label) => {
  await page.mouse.move(1, 1);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(900);
  await page.screenshot({ path: out + '/' + label + '.png', animations: 'disabled', fullPage: true });
};

try {
  await page.goto(base);
  await readyHome();
  await theme('dark');
  // Pointer response, reset and theme persistence are actual UI behavior.
  const network = page.locator('.network-hero');
  await network.hover({ position: { x: 20, y: 60 } });
  await page.waitForTimeout(400);
  assert.notEqual(await network.evaluate(el => el.style.getPropertyValue('--camera-x')), '0px');
  await page.locator('.motion-control').click();
  assert.equal(await page.locator('.app-shell').getAttribute('data-paused'), 'true');
  assert.equal(await page.locator('.network-plane').evaluate(el => getComputedStyle(el).transform), 'none');
  await page.locator('.motion-control').click();
  await page.mouse.move(1,1);
  await fit('home dark 1366x594', { firstScreen:true });
  await screenshots('home-dark-1366x594');
  await theme('light');
  await page.reload();
  await readyHome();
  assert.equal(await page.locator('.app-shell').getAttribute('data-theme'), 'light');
  await fit('home light 1366x594', { firstScreen:true });
  await screenshots('home-light-1366x594');
  results.push('theme persistence, hero motion/paused, first screen: PASS');

  // Enter the first mission by the primary CTA, remaining missions from the
  // actual hero world links and the world mission lists. No direct mission URLs.
  await page.getByRole('link', { name: 'Начать с HTML' }).click();
  await page.getByRole('button', { name: 'Начать гостевую сессию' }).click();
  const solutions = {
    'html-01': '<p>Добро пожаловать на остров!</p>',
    'css-01': '.portal {\n  background: #8b5cf6;\n  border-radius: 16px;\n}',
    'javascript-01': 'console.log("Привет, JavaScript!");',
    'python-01': 'print("Привет, Python!")',
  };
  for (const [id, solution] of Object.entries(solutions)) {
    if (id !== 'html-01') {
      await home(); await readyHome();
      const slug = id.slice(0,-3);
      await page.locator('.network-hero a[href="/worlds/' + slug + '"]').click();
      await page.locator('.mission-list a[href="/missions/' + id + '"]').click();
    }
    assert.ok(page.url().endsWith('/missions/' + id));
    const input = page.getByRole('textbox');
    await input.waitFor();
    const check = page.getByRole('button', { name: 'Проверить решение', exact: true });
    await check.waitFor();
    await check.click();
    await page.locator('.check-feedback').waitFor();
    results.push(id + ': starter rejected');
    await input.fill(solution);
    await check.click();
    await page.locator('.check-success').waitFor();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    if (id === 'css-01') {
      assert.equal(await page.locator('.portal-sample').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(139, 92, 246)');
      assert.equal(await page.locator('.portal-sample').evaluate(el => getComputedStyle(el).borderRadius), '16px');
    }
    if (id === 'javascript-01') assert.match(await page.locator('.console-preview pre').innerText(), /Привет, JavaScript!/);
    if (id === 'python-01') assert.match(await page.locator('.console-preview pre').innerText(), /Привет, Python!/);
    await screenshots(id + '-success');
    await page.reload();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    results.push(id + ': success, real navigation, completion persisted');
  }

  for (const [width,height] of [[1920,1080],[1366,594],[1366,768],[768,1024],[390,844],[320,640]]) {
    await page.setViewportSize({width,height});
    for (const mode of ['dark','light']) {
      await home(); await readyHome(); await theme(mode);
      await fit(mode+' home '+width+'x'+height);
      if (width===1920 || width===390) await screenshots('home-'+mode+'-'+width+'x'+height);
      await page.getByRole('link',{name:'Выбрать мир'}).click();
      await page.locator('.network-map a.network-station').first().waitFor();
      await fit(mode+' map '+width+'x'+height);
      await page.locator('.network-map a[href="/worlds/css"]').click();
      await page.locator('.mission-list a[href="/missions/css-01"]').waitFor();
      await fit(mode+' world '+width+'x'+height);
      await page.locator('.mission-list a[href="/missions/css-01"]').click();
      await page.getByRole('textbox').waitFor();
      await fit(mode+' mission '+width+'x'+height);
    }
    results.push('viewport '+width+'x'+height+': both themes, home/map/world/mission fit');
  }
  const reduced = await browser.newPage({ viewport: { width: 1366, height: 594 }, reducedMotion:'reduce' });
  await reduced.goto(base);
  await reduced.locator('.network-hero a.network-station').first().waitFor();
  assert.equal(await reduced.locator('.route-dash').evaluate(el => getComputedStyle(el).animationName), 'none');
  await reduced.locator('.network-hero').hover();
  assert.equal(await reduced.locator('.network-plane').evaluate(el => getComputedStyle(el).transform), 'none');
  await reduced.close();
  results.push('prefers-reduced-motion: PASS');
  assert.deepEqual(errors, []);
  await writeFile(out+'/browser-results.json', JSON.stringify({ results, errors },null,2));
  console.log(results.join('\n'));
} finally { await browser.close(); }
