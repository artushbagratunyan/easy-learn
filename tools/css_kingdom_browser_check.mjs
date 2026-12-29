import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { cssProfile } from '../frontend/src/services/cssIR.js';
import { cssPreviewDocument, verifyCssProfile } from '../frontend/src/services/cssPreview.js';
import { chromium, firefox } from '../frontend/node_modules/playwright/index.mjs';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

const name = process.env.FINAL_SPRINT_BROWSER || 'chromium';
const engine = name === 'firefox' ? firefox : chromium;
const firefoxBuild = path.basename(path.dirname(path.dirname(firefox.executablePath())));
const cachedFirefox = process.platform === 'win32' && process.env.USERPROFILE
  ? path.join(process.env.USERPROFILE, 'AppData/Local/ms-playwright', firefoxBuild, 'firefox/firefox.exe') : undefined;
const executablePath = name === 'edge' ? process.env.FINAL_SPRINT_EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  : name === 'firefox' ? process.env.FINAL_SPRINT_FIREFOX_PATH || (existsSync(engine.executablePath()) ? engine.executablePath() : cachedFirefox)
  : process.env.WAVE21_CHROMIUM_PATH || engine.executablePath();
const out = '.wave30-qa/final04b';
await mkdir(out, { recursive: true });
const report = async result => {
  await writeFile(`${out}/${name}-css-kingdom.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
};
if (!executablePath || !existsSync(executablePath)) {
  await report({ browser: name, status: 'BLOCKED', reason: 'Browser executable not installed' });
  process.exit(name === 'chromium' ? 1 : 0);
}
let browser;
try { browser = await engine.launch({ headless: true, executablePath }); }
catch (error) {
  await report({ browser: name, status: 'BLOCKED', reason: error.message.split('\n')[0] });
  process.exit(name === 'chromium' ? 1 : 0);
}
const base = process.env.CSS_GATE_BASE || 'http://127.0.0.1:5174';
const corpus = JSON.parse(await readFile('docs/learning/final-04/css-parity-corpus.json', 'utf8'));
const packets = {};
for (let n=2; n<=7; n++) {
  const id=`css-0${n}`;
  packets[id]=JSON.parse(await readFile(`docs/learning/final-04/${id}-v1.json`,'utf8'));
  assert.ok(await verifyCssProfile(id,1));
}
const referenceIR = id => corpus.find(c=>c.mission===id && c.id==='P01-reference').ir;
function rootSelector(id,ir,theme) {
  const p=cssProfile(id,1);let selector=`.css-preview-root[data-theme="${theme}"]`;
  for (const [key,map] of Object.entries(p.preview.state_attributes)) {
    const prop=key.slice(7);const slot=Object.keys(map).find(index=>map[index]===ir.base[prop]);
    selector+=`[${key}="${slot}"]`;
  }
  for (const [key,map] of Object.entries(p.preview.media_state_attributes)) {
    const slot=Object.keys(map).find(index=>map[index]===ir.media.declarations['grid-template-columns']);
    selector+=`[${key}="${slot}"]`;
  }
  return selector;
}
function resetOwnedRateWindow() {
  assert.equal(process.env.CSS_DISPOSABLE_GATE,'1');
  assert.equal(path.basename(process.env.DJANGO_DB_PATH),'gate.sqlite3');
  assert.ok(path.basename(path.dirname(process.env.DJANGO_DB_PATH)).startsWith('easy-learn-security-'));
  execFileSync(process.env.CSS_GATE_PYTHON,['manage.py','shell','-c',
    'from apps.learning.models import CheckRateWindow; CheckRateWindow.objects.all().delete()'],
    {cwd:'backend',stdio:'pipe'});
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<=1,`${a} vs ${b}`);
async function geometry(frame,id,ir,width) {
  const p=packets[id], selector=p.grammar.selectors[0];
  const values=await frame.locator(selector).evaluateAll(elements=>elements.map(el=>{
    const c=getComputedStyle(el),r=el.getBoundingClientRect();
    return {width:r.width,x:r.x,y:r.y,display:c.display,padding:parseFloat(c.paddingLeft),border:parseFloat(c.borderLeftWidth),
      color:c.backgroundColor,radius:parseFloat(c.borderTopLeftRadius),font:parseFloat(c.fontSize),weight:c.fontWeight,line:parseFloat(c.lineHeight),
      gap:parseFloat(c.gap),direction:c.flexDirection,
      children:[...el.children].map(child=>{const r=child.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,text:child.textContent};})};}));
  const v=values[0], b=ir.base;
  if(id==='css-02') {near(v.width,parseFloat(b.width)+2*parseFloat(b.padding)+2*parseFloat(b.border));near(v.padding,parseFloat(b.padding));near(v.border,parseFloat(b.border));}
  if(id==='css-03') {assert.equal(values.length,3);for(const c of values){near(c.radius,parseFloat(b['border-radius']));near(c.padding,parseFloat(b.padding));assert.equal(c.color,b['background-color']==='#ffffff'?'rgb(255, 255, 255)':'rgb(237, 233, 254)');}}
  if(id==='css-04') {assert.equal(values.length,2);for(const c of values){near(c.font,parseFloat(b['font-size']));assert.equal(c.weight,b['font-weight']);near(c.line,parseFloat(b['line-height'])*parseFloat(b['font-size']));}}
  if(id==='css-05') {
    assert.equal(v.display,b.display);assert.equal(v.direction,b['flex-direction']);near(v.gap,parseFloat(b.gap));
    assert.deepEqual(v.children.map(c=>c.text),['Мира','Лев','Зара']);
    if(v.display==='flex')for(let i=1;i<3;i++){near(v.direction==='row'?v.children[i].y:v.children[i].x,v.direction==='row'?v.children[0].y:v.children[0].x);near(v.direction==='row'?v.children[i].x-v.children[i-1].x:v.children[i].y-v.children[i-1].y,64+parseFloat(b.gap));}
  }
  if(id==='css-06'||id==='css-07') {
    assert.equal(v.display,b.display);near(v.gap,parseFloat(b.gap));assert.equal(v.children.length,6);
    if(v.display==='grid') {
      const declaration=id==='css-07'&&width<=600?ir.media.declarations['grid-template-columns']:b['grid-template-columns'];
      const columns=Number(declaration.slice(7,8));
      const rows=new Set(v.children.map(c=>Math.round(c.y)));
      assert.equal(rows.size,Math.ceil(6/columns));
      for(let i=1;i<columns;i++){near(v.children[i].y,v.children[0].y);near(v.children[i].width,v.children[0].width);near(v.children[i].x-v.children[i-1].x,v.children[i-1].width+parseFloat(b.gap));}
      for(let i=0;i<6;i++)assert.equal(v.children[i].text,String(i+1));
    }
  }
  const viewport=await frame.locator('body').evaluate(()=>({width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight}));
  near(viewport.width,width);assert.ok(viewport.scrollWidth<=viewport.width+1);assert.ok(viewport.scrollHeight<=viewport.height+1);
}
let phase='guest/unlock', fileIndex=0, observedPage, lastCode;
try {
  const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(15000);
  observedPage=page;
  const external=[],errors=[],downloads=[];
  context.on('request',r=>{if(r.url().startsWith('http')&&new URL(r.url()).origin!==base)external.push(r.url());});
  page.on('pageerror',e=>errors.push(e.message));page.on('download',d=>downloads.push(d.suggestedFilename()));
  await context.route('**/evil.invalid/**',r=>r.abort());
  await page.goto(`${base}/missions/css-07`);
  await page.getByRole('button',{name:'Начать гостевую сессию'}).click();
  await page.getByText('Миссия закрыта.',{exact:false}).waitFor();assert.equal(await page.getByRole('textbox').count(),0);
  for(const [id,code] of Object.entries({'html-01':'<p>Добро пожаловать на остров!</p>','css-01':'.portal{background:#8b5cf6;border-radius:16px;}'})) {
    await page.goto(`${base}/missions/${id}`);await page.getByRole('textbox').fill(code);
    await page.getByRole('button',{name:'Проверить решение',exact:true}).click();await page.locator('.check-success').waitFor();
    await page.getByText('Эта версия миссии завершена.',{exact:false}).waitFor();
  }
  const before=await(await context.request.get(`${base}/api/progress/`)).json();
  let lost,body,key,uiCases=0,enumChecks=0;
  const adversarialNativeSetterCases=[];
  async function theme(value) {
    // Keyboard activation is independent of capture/scroll coordinates after resizing.
    if(await page.locator('.app-shell').getAttribute('data-theme')!==value)await page.locator('.theme-control').press('Enter');
    await page.waitForFunction(expected=>document.documentElement.dataset.theme===expected&&document.querySelector('.app-shell')?.dataset.theme===expected,value);
  }
  for(const id of ['css-02','css-03','css-04','css-05','css-06','css-07']) {
    phase=`${id} learning/corpus`;
    await page.goto(`${base}/worlds/css`);await page.locator(`.mission-list a[href="/missions/${id}"]`).click();
    const input=page.getByRole('textbox');await input.waitFor();
    await page.getByRole('button',{name:'Проверить решение',exact:true}).click();await page.locator('.check-feedback').waitFor();
    assert.equal(await page.locator('.check-success').count(),0);
    await page.locator('.hint-trigger').click();await page.getByRole('button',{name:'Следующая подсказка'}).click();await page.getByRole('button',{name:'Следующая подсказка'}).click();
    assert.equal(await page.locator('.mission-hints li').count(),3);
    await page.getByLabel('Ширина CSS-preview',{exact:true}).selectOption('240');
    await theme('light');
    for(const item of corpus.filter(c=>c.mission===id)) {
      phase=`${id} corpus ${item.id}`;lastCode=item.code;
      try { await input.fill(item.code); }
      catch(error) {
        if(!item.code.includes('\0') && !Array.from(item.code).some(c=>c.codePointAt(0)>=0xd800&&c.codePointAt(0)<=0xdfff))throw error;
      }
      // Firefox's insertText strips NUL. Inject exact adversarial DOMString as data,
      // then dispatch the real React input path; never weaken parser expectations.
      if(await input.inputValue()!==item.code) {
        await input.evaluate((element,source)=>{
          Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(element,source);
          element.dispatchEvent(new Event('input',{bubbles:true}));
        },item.code);
        adversarialNativeSetterCases.push(`${id}/${item.id}`);
      }
      assert.equal(await input.inputValue(),item.code,'raw adversarial DOMString preserved');uiCases++;
      const desired=cssPreviewDocument(id,1,item.ir,'light');
      await page.waitForFunction(html=>{const f=document.querySelector('.css-preview iframe');return html===null?!f:f?.getAttribute('srcdoc')===html;},desired);
      if(item.ir) {
        const f=page.frameLocator('.css-preview iframe');await f.locator(rootSelector(id,item.ir,'light')).waitFor();
        assert.equal(await page.locator('.css-preview iframe').getAttribute('sandbox'),'');
        if(item.id.startsWith('ENUM')) {
          await geometry(f,id,item.ir,240);enumChecks++;
          await theme('dark');await page.frameLocator('.css-preview iframe').locator(rootSelector(id,item.ir,'dark')).waitFor();
          await geometry(page.frameLocator('.css-preview iframe'),id,item.ir,240);enumChecks++;
          await theme('light');await page.frameLocator('.css-preview iframe').locator(rootSelector(id,item.ir,'light')).waitFor();
        }
      }
      assert.equal(context.pages().length,1);
    }
    assert.deepEqual(external,[]);
    const reference=packets[id].reference_solution+(id==='css-07'?'\n/* final04-css-source-sentinel */':'');
    await input.fill(reference);
    if(id==='css-07') {
      await page.route('**/api/challenges/css-07/attempts/',async route=>{
        const request=route.request();
        if(!lost){body=request.postData();key=request.headers()['idempotency-key'];const response=await route.fetch();assert.equal(response.status(),201);lost=await response.json();await route.abort('failed');}
        else{assert.equal(request.postData(),body);assert.equal(request.headers()['idempotency-key'],key);const response=await route.fetch();assert.equal(response.status(),200);assert.deepEqual(await response.json(),lost);await route.fulfill({response});}
      });
    }
    await page.getByRole('button',{name:'Проверить решение',exact:true}).click();
    if(id==='css-07'){await page.getByText('Нет соединения.',{exact:false}).waitFor();await page.getByRole('button',{name:'Повторить ту же попытку'}).click();}
    await page.locator('.check-success').waitFor();await page.getByText('Эта версия миссии завершена.',{exact:false}).waitFor();
    if(id==='css-07')await page.unroute('**/api/challenges/css-07/attempts/');
    await page.reload();await page.getByText('Эта версия миссии завершена.',{exact:false}).waitFor();
    assert.equal(await page.locator('.mission-validated').count(),0);
    if(id==='css-04')resetOwnedRateWindow(); // separate owned batch, preserve all guest/progress rows
  }
  phase='progress/replay/guards';
  const progress=await(await context.request.get(`${base}/api/progress/`)).json();assert.equal(progress.missions.length,16);
  assert.equal(progress.missions.filter(m=>m.mission_id.startsWith('css-')&&m.state==='completed').length,7);
  for(const prior of before.missions.filter(m=>m.state==='completed'))assert.deepEqual(progress.missions.find(m=>m.mission_id===prior.mission_id),prior);
  const csrf=(await(await context.request.get(`${base}/api/csrf/`)).json()).csrf_token;
  const replay=await context.request.post(`${base}/api/challenges/css-07/attempts/`,{headers:{'X-CSRFToken':csrf,'Idempotency-Key':key,'Content-Type':'application/json'},data:body});
  assert.equal(replay.status(),200);assert.deepEqual(await replay.json(),lost);
  const stale=await context.request.post(`${base}/api/challenges/css-07/attempts/`,{headers:{'X-CSRFToken':csrf,'Idempotency-Key':randomUUID()},data:{code:packets['css-07'].reference_solution,content_version:2}});
  assert.equal(stale.status(),409);
  phase='actual iframe parent/cookie/storage isolation and UI';
  const input=page.getByRole('textbox');lastCode=packets['css-07'].reference_solution;await input.fill(lastCode);
  assert.equal(await input.inputValue(),lastCode);
  await page.frameLocator('.css-preview iframe').locator('.treasure-grid').waitFor();
  await context.addCookies([{name:'css_gate_canary',value:'synthetic',url:base}]);
  const isolation=await page.frameLocator('.css-preview iframe').locator('body').evaluate(()=>{
    const blocked=fn=>{try{fn();return false;}catch(e){return e.name==='SecurityError';}};
    const cookie=()=>{try{return document.cookie==='';}catch(e){return e.name==='SecurityError';}};
    const popup=()=>{try{return window.open('about:blank')===null;}catch(e){return ['SecurityError','InvalidAccessError'].includes(e.name);}};
    return {parent:blocked(()=>parent.document.body),storage:blocked(()=>localStorage.length),cookie:cookie(),popup:popup()};
  });
  assert.deepEqual(isolation,{parent:true,storage:true,cookie:true,popup:true});
  for(const [width,height] of [[1366,900],[390,844],[320,640],[390,460]]) {
    await page.setViewportSize({width,height});
    for(const t of ['light','dark']) {
      phase=`UI ${width}x${height}/${t}`;
      await theme(t);await page.getByLabel('Ширина CSS-preview',{exact:true}).selectOption('auto');
      // Off-screen opaque frames can defer navigation/paint on headless Chromium.
      // Expose the frame before waiting for its newly themed document.
      await page.locator('.css-preview iframe').scrollIntoViewIfNeeded();
      await page.frameLocator('.css-preview iframe').locator(rootSelector('css-07',referenceIR('css-07'),t)).waitFor();
      await input.focus();await page.keyboard.press('Tab');const check=page.getByRole('button',{name:'Проверить решение',exact:true});
      assert.ok(await check.evaluate(el=>el===document.activeElement));await check.scrollIntoViewIfNeeded();const rect=await check.boundingBox();assert.ok(rect.y>=0&&rect.y+rect.height<=height+1);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      // Full-page screenshots can leave an off-screen opaque iframe unpainted.
      // Bring the actual preview into view and verify its final geometry first.
      await page.locator('.css-preview iframe').scrollIntoViewIfNeeded();
      const previewWidth=await page.locator('.css-preview iframe').evaluate(el=>el.clientWidth);
      await geometry(page.frameLocator('.css-preview iframe'),'css-07',referenceIR('css-07'),previewWidth);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await page.screenshot({path:`${out}/${name}-css07-${t}-${width}x${height}.png`,fullPage:true});
    }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(downloads,[]);
  phase='native geometry and inherited CSP matrix';
  async function nativeDoc(html,width,height,parentPolicy=null) {
    const file=path.resolve(`${out}/${name}-native-${fileIndex++}.html`);
    const escape=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
    await writeFile(file,`<!doctype html><html><head>${parentPolicy?`<meta http-equiv="Content-Security-Policy" content="${parentPolicy}">`:''}</head><body><iframe sandbox="" referrerpolicy="no-referrer" width="${width}" height="${height}" srcdoc="${escape(html)}"></iframe></body></html>`);
    const p=await context.newPage();await p.goto(pathToFileURL(file).href);return {p,f:p.frameLocator('iframe')};
  }
  for(const id of ['css-06','css-07']) {
    for(const c of corpus.filter(c=>c.mission===id&&c.id.startsWith('ENUM'))) {
      const html=cssPreviewDocument(id,1,c.ir,'light'),{p,f}=await nativeDoc(html,768,packets[id].preview.viewport_height_px);
      await f.locator(rootSelector(id,c.ir,'light')).waitFor();await geometry(f,id,c.ir,768);await p.close();
    }
  }
  for(const width of [320,390,600,601,768,1024]) {
    const ir=referenceIR('css-07'),{p,f}=await nativeDoc(cssPreviewDocument('css-07',1,ir,'light'),width,440);
    await f.locator('.treasure-grid').waitFor();await geometry(f,'css-07',ir,width);await p.close();
  }
  const typ=cssPreviewDocument('css-04',1,referenceIR('css-04'),'light'),hash=packets['css-04'].preview.stylesheet_sha256_base64;
  for(const [parentPolicy,html,size] of [["style-src 'none'",typ,16],[`style-src 'sha256-${hash}'`,typ,18],
      [`style-src 'sha256-${hash}'`,typ.replace(packets['css-04'].preview.csp,"default-src 'none'; style-src 'none'"),16]]) {
    const {p,f}=await nativeDoc(html,320,300,parentPolicy);await f.locator('.map-text').first().waitFor();
    assert.equal(await f.locator('.map-text').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize)),size);await p.close();
  }
  const {p,f}=await nativeDoc(typ,320,300);await f.locator('.map-text').first().waitFor();
  const beforeColor=await f.locator('.map-text').first().evaluate(el=>getComputedStyle(el).color);
  await f.locator('body').evaluate(()=>{const s=document.createElement('style');s.textContent='.map-text{color:red;background-image:url(https://evil.invalid/css-probe)}';document.head.append(s);});
  assert.equal(await f.locator('.map-text').first().evaluate(el=>getComputedStyle(el).color),beforeColor);await p.close();
  assert.deepEqual(external,[]);assert.equal(context.pages().length,1);
  for(const file of await readdir(path.dirname(process.env.DJANGO_DB_PATH)))if(file.startsWith('gate.sqlite3')||file.startsWith('server-')) {
    assert.equal((await readFile(path.join(path.dirname(process.env.DJANGO_DB_PATH),file))).includes(Buffer.from('final04-css-source-sentinel')),false);
  }
  await report({browser:name,version:browser.version(),status:'PASS',uiCorpusCases:uiCases,enumThemeGeometryChecks:enumChecks,adversarialNativeSetterCases,
    runtime:'CSS 7/7, catalog 16/29',checks:'live 01→07, starters/hints, whole shared corpus, all finite IR states, server completion/reload/preserved old progress, lost response exact retry/replay/409, static stylesheet hashes/empty sandbox/zero external requests, parent-cookie-storage-popup isolation, responsive 600/601 boundary, inherited CSP, both themes/keyboard/mobile-height/source privacy',
    humanPC:'NOT RUN (owner-deferred)',physicalAndroid:'NOT RUN (owner-deferred)'});
} catch(error) {
  let diagnostics;
  if(observedPage) {
    try {
      const actual=await observedPage.getByRole('textbox').inputValue();
      diagnostics={inputPreserved:actual===lastCode,actualLength:actual.length,expectedLength:lastCode?.length,
        themes:await observedPage.evaluate(()=>({document:document.documentElement.dataset.theme,app:document.querySelector('.app-shell')?.dataset.theme,
          fixedRoot:document.querySelector('.css-preview iframe')?.getAttribute('srcdoc')?.match(/<div class="css-preview-root"[^>]*>/)?.[0]})),
        previewText:await observedPage.locator('.css-preview').innerText()};
      await observedPage.screenshot({path:`${out}/${name}-failure.png`,fullPage:true});
    } catch {}
  }
  await report({browser:name,status:'FAIL',phase,reason:error.stack,diagnostics});throw error;
}
finally{await browser.close();}
