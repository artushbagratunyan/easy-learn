import { chromium } from '../frontend/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const out = process.env.PRESENTATION_SCREENSHOTS || '.wave30-qa/presentation/screenshots';
await mkdir(out, { recursive: true });
const windowsChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const executablePath = process.env.PRESENTATION_CHROMIUM_PATH ||
  (process.platform === 'win32' && existsSync(windowsChrome) ? windowsChrome : undefined);
const browser = await chromium.launch({ headless: true, executablePath });
const errors = [], results = [];
const throttled = [];
const base = process.env.PRESENTATION_BASE || 'http://127.0.0.1:5173';
const page = await browser.newPage({ viewport: { width: 1366, height: 594 } });
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() === 429) throttled.push(response.url()); });
let attemptPosts = 0;
page.on('request', req => { if (req.method() === 'POST' && /\/api\/challenges\/[^/]+\/attempts\/$/.test(new URL(req.url()).pathname)) attemptPosts++; });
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
    overlapping: [...document.querySelectorAll('.network-plane')].some(plane => {
      const labels = [...plane.querySelectorAll('.station-label')].map(el => el.getBoundingClientRect());
      return labels.some((a,i) => labels.slice(i+1).some(b => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top));
    }),
    uneven: [...document.querySelectorAll('.network-plane')].some(plane => {
      const heights = [...plane.querySelectorAll('.station-label')].map(el => el.getBoundingClientRect().height);
      return heights.length > 1 && Math.max(...heights)-Math.min(...heights) > 1;
    }),
    truncated: [...document.querySelectorAll('.station-name,.stop-label')].some(el => el.scrollWidth > el.clientWidth + 1),
    tall: document.documentElement.scrollHeight - innerHeight,
    cut: [...document.querySelectorAll('.network-station .station-label, .course-stop, .departure-actions a')].some(el => {
      const r = el.getBoundingClientRect();
      return r.left < -1 || r.right > innerWidth + 1 || r.width < 1 || r.height < 1;
    })
  }));
  assert.ok(metrics.wide <= 1, name + ': horizontal overflow ' + metrics.wide);
  assert.equal(metrics.cut, false, name + ': inaccessible control');
  assert.equal(metrics.overlapping, false, name + ': overlapping map labels');
  assert.equal(metrics.truncated, false, name + ': clipped label text');
  assert.equal(metrics.uneven, false, name + ': unequal map label heights');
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
  // Brand artwork is local, available, and present in both sets of world models.
  const logo = page.locator('.wordmark .emblem');
  await page.waitForFunction(() => {
    const img = document.querySelector('.wordmark .emblem');
    return img?.complete && img.naturalWidth > 0;
  });
  assert.equal(await logo.getAttribute('src'), '/brand-mark.png');
  for (const mark of ['html5','css3','javascript','python']) {
    const src = '/adventure/marks/' + mark + '.svg';
    assert.equal(await page.locator('.network-hero image[href="' + src + '"]').count(), 1);
    assert.equal(await page.locator('.course-rail image[href="' + src + '"]').count(), 1);
    const response = await page.request.get(base + src);
    assert.ok(response.ok(), src);
    assert.match(response.headers()['content-type'], /image\/svg\+xml/);
  }
  results.push('local logo and all four language marks: PASS');
  await theme('dark');
  // Pointer response, reset and theme persistence are actual UI behavior.
  const network = page.locator('.network-hero');
  const firstStation = network.locator('a.network-station').first();
  await page.waitForTimeout(850);
  const before = await firstStation.boundingBox();
  await network.hover({ position: { x: 20, y: 60 } });
  await page.waitForTimeout(400);
  assert.notEqual(await network.evaluate(el => el.style.getPropertyValue('--camera-x')), '0px');
  assert.notEqual(await network.locator('.station-model').first().evaluate(el => getComputedStyle(el).transform), 'matrix(1, 0, 0, 1, 0, 0)');
  assert.deepEqual(await firstStation.boundingBox(), before, 'pointer motion must not shift the link hit area');
  await firstStation.focus();
  await page.waitForTimeout(300);
  assert.equal(await network.locator('.route-html').evaluate(el => getComputedStyle(el).strokeWidth), '3px');
  assert.equal(await network.evaluate(el => el.getAnimations({ subtree: true }).some(a => a.effect.getTiming().iterations === Infinity)), false);
  await firstStation.blur();
  await page.locator('.motion-control').click();
  assert.equal(await page.locator('.app-shell').getAttribute('data-paused'), 'true');
  assert.equal(await page.locator('.network-lines').evaluate(el => getComputedStyle(el).transform), 'none');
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

  // Every map and dock world link must remain usable in both themes.
  for (const mode of ['dark','light']) {
    await theme(mode);
    for (const slug of ['html','css','javascript','python']) {
      for (const nav of ['.network-hero','.course-rail']) {
        await home(); await readyHome();
        const link = page.locator(nav + ' a[href="/worlds/' + slug + '"]');
        await link.click();
        await page.locator('.mission-list a[href="/missions/' + slug + '-01"]').waitFor();
        assert.ok(page.url().endsWith('/worlds/' + slug));
      }
    }
    await home(); await readyHome();
  }
  results.push('all four hero and dock links in both themes: PASS');
  // All missions are reached from real controls, no direct mission URLs.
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
    await theme(id === 'html-01' || id === 'javascript-01' ? 'light' : 'dark');
    const hint = page.locator('.editor-actions .hint-trigger');
    assert.equal(await hint.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('.mission-hints li').count(), 0);
    await check.click();
    await page.locator('.check-feedback').waitFor();
    assert.equal(await page.locator('.mission-confetti, .mission-validated, .mission-hints li').count(), 0);
    results.push(id + ': starter rejected without automatic hints or celebration');
    const beforeHints = attemptPosts;
    await hint.click();
    assert.equal(await hint.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('.mission-hints li').count(), 1);
    const nextHint = page.getByRole('button', { name:'Следующая подсказка' });
    if (await nextHint.isVisible()) {
      await nextHint.click();
      assert.equal(await page.locator('.mission-hints li').count(), 2);
    }
    const revealed = await page.locator('.mission-hints li').count();
    if (id === 'html-01') await page.screenshot({path:out+'/html-hints.png',fullPage:true});
    await hint.click();
    assert.equal(await page.locator('.mission-hints li').count(), 0);
    await hint.click();
    assert.equal(await page.locator('.mission-hints li').count(), revealed);
    assert.equal(attemptPosts, beforeHints, 'opening hints must not submit code');
    await input.fill(solution);
    await check.click();
    await page.locator('.check-success').waitFor();
    assert.equal(await page.locator('.mission-validated').count(), 2);
    assert.equal(await hint.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('.mission-confetti i').count(), 28);
    assert.equal(await page.locator('.mission-confetti').isVisible(), true);
    if (id === 'html-01' || id === 'css-01') {
      await page.waitForTimeout(360);
      await page.screenshot({path:out+'/'+id+'-celebration.png',fullPage:true});
    }
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    if (id === 'css-01') {
      assert.equal(await page.locator('.portal-sample').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(139, 92, 246)');
      assert.equal(await page.locator('.portal-sample').evaluate(el => getComputedStyle(el).borderRadius), '16px');
    }
    if (id === 'javascript-01') assert.match(await page.locator('.console-preview pre').innerText(), /Привет, JavaScript!/);
    if (id === 'python-01') assert.match(await page.locator('.console-preview pre').innerText(), /Привет, Python!/);
    await page.locator('.mission-confetti').waitFor({state:'detached',timeout:3500});
    assert.equal(await page.locator('.mission-validated').count(), 2);
    await screenshots(id + '-success');
    if (id === 'html-01') {
      await input.fill(solution + ' ');
      assert.equal(await page.locator('.mission-confetti, .mission-validated').count(), 0);
    }
    await page.reload();
    await page.getByText('Эта версия миссии завершена.', { exact: false }).waitFor();
    assert.equal(await page.locator('.mission-confetti, .mission-validated').count(), 0, 'reload does not replay celebration');
    results.push(id + ': progressive hints, accepted result, one-shot confetti, completion persisted');
  }

  for (const [width,height] of [[1920,1080],[1366,594],[1366,768],[768,1024],[390,844],[320,640]]) {
    // These are independent layout cases, not a read-throttle load test. On
    // fast CI their combined navigation exceeds the unchanged 120/min cap.
    // Reset only this runner's owned disposable read window between cases;
    // backend tests still prove the real 120th/121st boundary.
    if (process.env.PRESENTATION_DISPOSABLE_GATE === '1') {
      assert.match(process.env.DJANGO_DB_PATH || '', /[\\/]easy-learn-security-[^\\/]+[\\/]gate\.sqlite3$/);
      assert.ok(process.env.PRESENTATION_GATE_PYTHON);
      execFileSync(process.env.PRESENTATION_GATE_PYTHON, ['backend/manage.py', 'shell', '-c',
        "from apps.learning.models import CheckRateWindow; CheckRateWindow.objects.filter(peer__startswith='read:').delete()"], { stdio: 'pipe' });
    }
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
  // Actual touch input on the narrow viewport, rather than mouse clicks alone.
  const touch = await browser.newPage({viewport:{width:390,height:844}, isMobile:true, hasTouch:true});
  await touch.goto(base);
  for (const slug of ['html','css','javascript','python']) {
    await touch.locator('.network-hero a[href="/worlds/' + slug + '"]').tap();
    await touch.locator('.mission-list a[href="/missions/' + slug + '-01"]').waitFor();
    await touch.getByRole('link',{name:'Easy Learn — главная'}).tap();
    await touch.locator('.course-stop[href="/worlds/' + slug + '"]').tap();
    await touch.locator('.mission-list a[href="/missions/' + slug + '-01"]').waitFor();
    await touch.getByRole('link',{name:'Easy Learn — главная'}).tap();
  }
  await touch.close();
  results.push('390x844: all four hero and dock links with actual emulated touch input');
  // Slow catalog response must not move the opening or map when the dock populates.
  for (const [width,height] of [[1366,594],[390,844]]) {
    const slow = await browser.newPage({ viewport:{width,height}, reducedMotion:'reduce' });
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await slow.route('**/api/tracks/', async route => { await gate; await route.continue(); });
    await slow.goto(base, { waitUntil:'domcontentloaded' });
    await slow.locator('.course-dock [aria-busy="true"]').waitFor();
    await slow.evaluate(() => document.fonts.ready);
    const positions = async () => slow.evaluate(() => ['.opening','.network-hero','.course-dock'].map(selector => {
      const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect();
      return [x,y,width,height];
    }));
    const loading = await positions();
    release();
    await slow.locator('.course-stop').first().waitFor();
    const loaded = await positions();
    loaded.forEach((box,i) => box.forEach((value,j) => {
      assert.ok(Math.abs(value-loading[i][j]) <= 1, 'layout shift after catalog load at ' + width + 'x' + height);
    }));
    await slow.close();
  }
  results.push('delayed catalog: stable opening, map and dock on desktop and mobile');
  // The rapid route/viewport matrix and this fresh-guest scenario are independent.
  // On fast CI their shared peer can exhaust the real 120/min read budget.
  // Only the owned disposable runner may reset its DB window, never the app limiter.
  if (process.env.PRESENTATION_DISPOSABLE_GATE === '1') {
    assert.ok(process.env.PRESENTATION_GATE_PYTHON && process.env.DJANGO_DB_PATH);
    execFileSync(process.env.PRESENTATION_GATE_PYTHON, ['backend/manage.py', 'shell', '-c',
      'from apps.learning.models import CheckRateWindow; from time import time; print("Presentation recent rate-window occupancy:", [(w.peer.split(\":\")[0], sum(t > time()-60 for t in w.timestamps)) for w in CheckRateWindow.objects.all()]); CheckRateWindow.objects.all().delete()'],
    { stdio: 'inherit' });
  }
  const reduced = await browser.newPage({ viewport: { width: 1366, height: 594 }, reducedMotion:'reduce' });
  await reduced.goto(base);
  await reduced.locator('.network-hero a.network-station').first().waitFor();
  assert.equal(await reduced.locator('.route-segment').first().evaluate(el => getComputedStyle(el).animationName), 'none');
  await reduced.locator('.network-hero').hover();
  assert.equal(await reduced.locator('.network-lines').evaluate(el => getComputedStyle(el).transform), 'none');
  await reduced.getByRole('link',{name:'Начать с HTML'}).click();
  await reduced.getByRole('button',{name:'Начать гостевую сессию'}).click();
  await reduced.getByRole('textbox').fill(solutions['html-01']);
  await reduced.getByRole('button',{name:'Проверить решение',exact:true}).click();
  await reduced.locator('.check-success').waitFor();
  assert.equal(await reduced.locator('.mission-confetti').isVisible(), false);
  assert.equal(await reduced.locator('.mission-validated').count(), 2);
  await reduced.close();
  results.push('prefers-reduced-motion: no confetti, persistent green success feedback');
  assert.deepEqual(errors, []);
  await writeFile(out+'/browser-results.json', JSON.stringify({ results, errors },null,2));
  console.log(results.join('\n'));
} catch (error) {
  console.error('Presentation failure diagnostics', { url: page.url(), throttled, text: (await page.locator('main').innerText()).slice(-2000) });
  throw error;
} finally { await browser.close(); }
