// Actual API/UI gate on an owned disposable database. No client result is proof.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {chromium,firefox} from '../frontend/node_modules/playwright/index.mjs';
import {compileJs,JsMachine} from '../frontend/src/services/jsModel.js';

const name=process.env.FINAL_SPRINT_BROWSER||'chromium',engine=name==='firefox'?firefox:chromium;
const executablePath=name==='edge'?process.env.FINAL_SPRINT_EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':
  name==='firefox'?process.env.FINAL_SPRINT_FIREFOX_PATH||engine.executablePath():process.env.WAVE21_CHROMIUM_PATH||engine.executablePath();
const out='.wave30-qa/final05';await mkdir(out,{recursive:true});
const report=async value=>{await writeFile(`${out}/${name}-javascript-city.json`,JSON.stringify(value,null,2));console.log(JSON.stringify(value,null,2));};
if(!existsSync(executablePath)) { await report({browser:name,status:'BLOCKED',reason:'Compatible executable absent'});process.exit(name==='chromium'?1:0); }
let browser;
try { browser=await engine.launch({headless:true,executablePath}); }
catch(e) { await report({browser:name,status:'BLOCKED',reason:e.message.split('\n')[0]});process.exit(name==='chromium'?1:0); }
const base=process.env.JS_GATE_BASE||'http://127.0.0.1:5174';
const corpus=JSON.parse(await readFile('docs/learning/final-05/js-corpus.json','utf8'));
const packets={};for(let n=2;n<=7;n++)packets[`javascript-0${n}`]=JSON.parse(await readFile(`docs/learning/final-05/javascript-0${n}-v1.json`,'utf8'));
const htmlCases=JSON.parse(await readFile('docs/learning/final-03/html-05-07-cases.json','utf8'));
const html04=JSON.parse(await readFile('docs/learning/final-03/html-04-cases.json','utf8'))[0].code;
const html={
 'html-01':'<p>Добро пожаловать на остров!</p>',
 'html-02':'<h1>HTML Island</h1><h2>Первый маршрут</h2><p>Здесь начинается путешествие.</p>',
 'html-03':'<h1>Снаряжение</h1><ul><li>Карта</li><li>Фонарь</li></ul><h2>Перед выходом</h2><ol><li>Проверь рюкзак</li><li>Открой карту</li></ol>',
 'html-04':html04,'html-05':htmlCases.find(c=>c.mission==='html-05'&&c.id==='reference').code,
};
function resetRates() {
 assert.equal(process.env.JS_DISPOSABLE_GATE,'1');assert.ok(process.env.JS_GATE_PYTHON);
 execFileSync(process.env.JS_GATE_PYTHON,['manage.py','shell','-c','from apps.learning.models import CheckRateWindow; CheckRateWindow.objects.all().delete()'],{cwd:'backend',stdio:'pipe'});
}
let page,phase='session',uiCases=0,responsiveChecks=0;
try {
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'});
 page=await context.newPage();page.setDefaultTimeout(15000);
 const external=[],errors=[];context.on('request',r=>{if(r.url().startsWith('http')&&new URL(r.url()).origin!==base)external.push(r.url());});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`${base}/missions/javascript-07`);await page.getByRole('button',{name:'Начать гостевую сессию'}).click();
 await page.getByText('Миссия закрыта.',{exact:false}).waitFor();assert.equal(await page.locator('textarea').count(),0);
 async function finishOld(id,code) {
   await page.goto(`${base}/missions/${id}`);await page.locator('textarea').fill(code);
   await page.getByRole('button',{name:'Проверить решение',exact:true}).click();await page.locator('.check-success').waitFor();
 }
 await finishOld('html-01',html['html-01']);await finishOld('javascript-01','console.log("Привет, JavaScript!");');
 const before=await(await context.request.get(`${base}/api/progress/`)).json();
 let lost,body,key;
 for(const id of Object.keys(packets)) {
   resetRates();phase=`${id} learning`;
   if(id==='javascript-06') {
     await page.goto(`${base}/missions/${id}`);await page.getByText('Миссия закрыта.',{exact:false}).waitFor();
     assert.equal(await page.locator('textarea').count(),0,'HTML05 prerequisite remains server-owned');
     for(const h of ['html-02','html-03','html-04','html-05'])await finishOld(h,html[h]);
     resetRates();
   }
   await page.goto(`${base}/worlds/javascript`);await page.locator(`.mission-list a[href="/missions/${id}"]`).click();
   const input=page.getByRole('textbox',{name:'JavaScript-код решения'});await input.waitFor();
   assert.equal(await input.inputValue(),packets[id].mission.starter_code);
   await page.getByRole('button',{name:'Проверить решение',exact:true}).click();await page.locator('.check-feedback').waitFor();
   await page.locator('.hint-trigger').click();await page.getByRole('button',{name:'Следующая подсказка'}).click();await page.getByRole('button',{name:'Следующая подсказка'}).click();
   assert.equal(await page.locator('.mission-hints li').count(),3);
   for(const c of corpus.filter(c=>c.mission===id&&!c.id.startsWith('M-query'))) {
     phase=`${id} preview ${c.id}`;
     try { await input.fill(c.code); }
     catch(e) { if(!c.code.includes('\0')&&![...c.code].some(x=>x.codePointAt(0)>=0xd800&&x.codePointAt(0)<=0xdfff))throw e; }
     if(await input.inputValue()!==c.code)await input.evaluate((el,source)=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,source);el.dispatchEvent(new Event('input',{bubbles:true}));},c.code);
     assert.equal(await input.inputValue(),c.code);
     let expected,kind;
     try {
       const m=new JsMachine(compileJs(id,c.code)).start();
       if(id==='javascript-05')m.invoke('findPlace',[['Парк','Музей'],'Парк']);
       expected=m.snapshot();
     } catch(e) { kind=e.kind||'unsupported'; }
     await page.getByRole('button',{name:'Запустить модель',exact:true}).click();
     assert.equal(await input.inputValue(),c.code,'preview never resets the edited source');
     if(kind) {
       await page.locator('.js-model-status').filter({hasText:packets[id].feedback_messages[kind]}).waitFor();
       assert.equal(await page.locator('.js-model-stdout').count(),0);
     } else {
       await page.locator('.js-model-status').filter({hasText:'Модель обновлена.'}).waitFor();
       if(['javascript-06','javascript-07'].includes(id))assert.equal(await page.locator('.js-model-list').textContent(),expected.list);
       else assert.equal(await page.locator('.js-model-stdout').textContent(),expected.stdout.map(String).join('\n'));
     }
     uiCases++;
   }
   const reference=packets[id].reference_solution+(id==='javascript-07'?'\n// final05-js-source-sentinel':'');
   await input.fill(reference);await page.getByRole('button',{name:'Запустить модель',exact:true}).click();
   await page.locator('.js-model-status').filter({hasText:'Модель обновлена.'}).waitFor();
   if(id==='javascript-03') {
     await page.getByRole('combobox',{name:'Запас воды',exact:true}).selectOption('2');await page.getByText('Нужна вода',{exact:true}).waitFor();
     await page.getByRole('combobox',{name:'Запас воды',exact:true}).selectOption('3');await page.getByText('Можно идти',{exact:true}).waitFor();
   }
   if(id==='javascript-05') {
     await page.getByLabel('Пример поиска',{exact:true}).selectOption('3');assert.equal(await page.getByLabel('Результат поиска').textContent(),'-1');
   }
   if(['javascript-06','javascript-07'].includes(id)) {
     const q=page.getByRole('textbox',{name:'Поиск находок',exact:true});
     for(const text of ['П','Му','zzz','','<img>','п','П']) {
       await q.fill(text);const matches=['Парк','Музей','Порт'].filter(x=>x.includes(text));
       assert.equal(await page.locator('.js-model-list').textContent(),matches.length?matches.join(', '):id==='javascript-07'?'Ничего не найдено':'');
       if(id==='javascript-07')assert.equal(await page.getByLabel('Найдено',{exact:true}).textContent(),String(matches.length));
       assert.ok(await q.evaluate(el=>el===document.activeElement),'input retains focus');
     }
   }
   if(id==='javascript-07')await page.route('**/api/challenges/javascript-07/attempts/',async route=>{
     const request=route.request();
     if(!lost) { body=request.postData();key=request.headers()['idempotency-key'];const response=await route.fetch();assert.equal(response.status(),201);lost=await response.json();await route.abort('failed'); }
     else { assert.equal(request.postData(),body);assert.equal(request.headers()['idempotency-key'],key);const response=await route.fetch();assert.equal(response.status(),200);assert.deepEqual(await response.json(),lost);await route.fulfill({response}); }
   });
   await page.getByRole('button',{name:'Проверить решение',exact:true}).click();
   if(id==='javascript-07') { await page.getByText('Нет соединения.',{exact:false}).waitFor();await page.getByRole('button',{name:'Повторить ту же попытку'}).click(); }
   await page.locator('.check-success').waitFor();
   if(id==='javascript-07')await page.unroute('**/api/challenges/javascript-07/attempts/');
   await page.reload();await page.getByText('Эта версия миссии завершена.',{exact:false}).waitFor();
 }
 phase='progress/HTTP guards';
 const progress=await(await context.request.get(`${base}/api/progress/`)).json();assert.equal(progress.missions.length,22);
 assert.equal(progress.missions.filter(m=>m.mission_id.startsWith('javascript-')&&m.state==='completed').length,7);
 for(const old of before.missions.filter(m=>m.state==='completed'))assert.deepEqual(progress.missions.find(m=>m.mission_id===old.mission_id),old);
 const csrf=(await(await context.request.get(`${base}/api/csrf/`)).json()).csrf_token;
 const post=async(data,headers={})=>context.request.post(`${base}/api/challenges/javascript-07/attempts/`,{headers:{'X-CSRFToken':csrf,'Idempotency-Key':randomUUID(),...headers},data});
 assert.equal((await post(body,{'Content-Type':'application/json','Idempotency-Key':key})).status(),200);
 assert.equal((await post({code:packets['javascript-07'].reference_solution,content_version:2})).status(),409);
 assert.equal((await post({code:'x'.repeat(32769),content_version:1})).status(),413);
 assert.equal((await post({code:'x'.repeat(8193),content_version:1})).status(),201);
 assert.equal((await post({code:'x',content_version:1,passed:true})).status(),400);
 assert.equal((await post({code:'x',content_version:1},{Origin:'https://evil.invalid'})).status(),403);
 phase='responsive keyboard/resource/escape checks';
 const input=page.getByRole('textbox',{name:'JavaScript-код решения'});
 await input.fill(packets['javascript-07'].reference_solution);
 for(const [width,height] of [[1366,900],[768,900],[390,844],[320,640],[390,460]]) {
   await page.setViewportSize({width,height});
   for(const theme of ['light','dark']) {
     if(await page.locator('.app-shell').getAttribute('data-theme')!==theme)await page.locator('.theme-control').press('Enter');
     await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
     await page.getByRole('button',{name:'Запустить модель',exact:true}).press('Enter');
     const q=page.getByRole('textbox',{name:'Поиск находок',exact:true});await q.focus();await q.press('p');
     assert.ok(await q.evaluate(el=>el===document.activeElement));
     const run=page.getByRole('button',{name:'Запустить модель',exact:true});await run.focus();await run.press('Tab');
     assert.ok(await q.evaluate(el=>el===document.activeElement),'Run → input keyboard order');
     await q.press('Tab');assert.ok(await page.getByRole('button',{name:'Проверить решение',exact:true}).evaluate(el=>el===document.activeElement),'input → server check keyboard order');
     assert.ok(await input.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('.js-model-run'))&Node.DOCUMENT_POSITION_FOLLOWING)),'editor precedes model in DOM');
     const sizes=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth}));assert.ok(sizes.scroll<=sizes.width+1);
     await page.screenshot({path:`${out}/${name}-js07-${theme}-${width}x${height}.png`,fullPage:true});responsiveChecks++;
   }
 }
 await page.getByRole('button',{name:'Запустить модель',exact:true}).click();
 let q=page.getByRole('textbox',{name:'Поиск находок',exact:true});await q.fill('x'.repeat(128));
 await page.locator('.js-model-status').filter({hasText:'Модель обновлена.'}).waitFor();await q.fill('x'.repeat(129));
 await page.locator('.js-model-status').filter({hasText:packets['javascript-07'].feedback_messages.complexity}).waitFor();
 await page.getByRole('button',{name:'Запустить модель',exact:true}).click();
 for(let i=0;i<16;i++)await q.fill(String(i));
 await page.locator('.js-model-status').filter({hasText:'Модель обновлена.'}).waitFor();await q.fill('17');
 await page.locator('.js-model-status').filter({hasText:packets['javascript-07'].feedback_messages.complexity}).waitFor();
 await input.fill('const list=document.querySelector("#list");list.textContent="<img src=x onerror=alert(1)>";');
 await page.getByRole('button',{name:'Запустить модель',exact:true}).click();
 assert.equal(await page.locator('.js-model img,.js-model script,.js-model iframe').count(),0);
 assert.equal(await page.locator('.js-model-list').textContent(),'<img src=x onerror=alert(1)>');
 await input.fill('if(false){parent.document;}');await page.getByRole('button',{name:'Запустить модель',exact:true}).click();
 await page.locator('.js-model-status').filter({hasText:packets['javascript-07'].feedback_messages.unsupported}).waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.equal(context.pages().length,1);
 await report({browser:name,version:browser.version(),status:'PASS',runtime:'HTML7/CSS7/JS7/Python1 = 22/29',
   uiCorpusCases:uiCases,responsiveThemeChecks:responsiveChecks,
   checks:'all seven JS learning cycles, starters/hints/reference, independent preview corpus, real server completions/unlock/HTML05 prerequisite/reload, exact lost-response retry, version/CSRF/Origin/413/forged fields, input/filter/count/empty/reset/focus, 128/129 query and16/17 events, escaped markup/no host capabilities/no external requests, both themes/mobile/reduced motion',
   humanPC:'NOT RUN (owner-deferred)',physicalDevice:'NOT RUN (owner-deferred)'});
} catch(e) {
 await page?.screenshot({path:`${out}/${name}-failure.png`,fullPage:true}).catch(()=>{});
 await report({browser:name,status:'FAIL',phase,error:e.message});process.exitCode=1;
} finally { await browser.close(); }
