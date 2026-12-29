// Real candidate UI/API on the orchestrator's owned temporary DB only.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {chromium,firefox} from '../frontend/node_modules/playwright/index.mjs';
import {runPythonModel} from '../frontend/src/services/pythonModel.js';
import manifest from '../frontend/src/services/pythonManifest.json' with {type:'json'};
const name=process.env.FINAL_SPRINT_BROWSER||'chromium',engine=name==='firefox'?firefox:chromium;
const executablePath=name==='edge'?process.env.FINAL_SPRINT_EDGE_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':name==='firefox'?process.env.FINAL_SPRINT_FIREFOX_PATH||engine.executablePath():process.env.WAVE21_CHROMIUM_PATH||engine.executablePath();
assert.match(process.env.DJANGO_DB_PATH||'',/easy-learn-python-lab-/);
const out='.wave30-qa/final06b-browser';await mkdir(out,{recursive:true});
const report=async value=>{await writeFile(`${out}/${name}.json`,JSON.stringify(value,null,2)+'\n');console.log(value);};
if(!existsSync(executablePath)){await report({browser:name,status:'BLOCKED',reason:'Executable absent'});process.exit(1);}
const browser=await engine.launch({headless:true,executablePath}),base='http://127.0.0.1:5174';
let phase='guest',fixtures=0,layouts=0;
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'}),page=await context.newPage();page.setDefaultTimeout(12000);
 const errors=[],external=[],popups=[],downloads=[];page.on('pageerror',e=>errors.push(e.message));context.on('request',r=>{if(r.url().startsWith('http')&&new URL(r.url()).origin!==base)external.push(r.url());});page.on('popup',p=>popups.push(p.url()));page.on('download',d=>downloads.push(d.suggestedFilename()));
 await page.goto(`${base}/missions/python-07`);await page.getByRole('button',{name:'Начать гостевую сессию'}).click();await page.getByText('Миссия закрыта.',{exact:false}).waitFor();assert.equal(await page.locator('textarea').count(),0);
 await page.goto(`${base}/missions/python-01`);await page.locator('textarea').fill('print("Привет, Python!")');await page.getByRole('button',{name:'Проверить решение',exact:true}).click();await page.locator('.check-success').waitFor();
 const before=await(await context.request.get(`${base}/api/progress/`)).json();
 const packets={};for(let n=2;n<=7;n++){const id=`python-0${n}`;packets[id]=JSON.parse(await readFile(`docs/learning/final-06/${id}-v1.json`,'utf8'));}
 let lastBody,lastKey,lastResponse;
 for(const[id,packet]of Object.entries(packets)){
  phase=`${id} learning`;await page.goto(`${base}/missions/${id}`);const editor=page.locator('textarea'),run=page.getByRole('button',{name:'Запустить модель Python',exact:true});await run.waitFor();
  assert.equal(await editor.inputValue(),packet.mission.starter_code);await editor.fill(packet.reference_solution);
  for(const[i,options]of manifest[id].cases.entries()){
   await page.getByLabel('Набор входных данных',{exact:true}).selectOption(String(i));await run.click();fixtures++;
   if(id==='python-02'&&i===7){await page.locator('.python-model-status').filter({hasText:manifest[id].messages.runtime}).waitFor();continue;}
   const expected=runPythonModel(id,packet.reference_solution,options).snapshot;
   assert.equal(await page.getByLabel('Вывод Python',{exact:true}).textContent(),expected.stdout.map(x=>x===true?'True':x===false?'False':String(x)).join('\n'));
   if(id==='python-07')assert.equal(await page.getByLabel('Результат функции',{exact:true}).textContent(),String(expected.returned));
  }
  await page.getByLabel('Набор входных данных',{exact:true}).selectOption('0');if(manifest[id].cases.length>1)assert.equal(await page.locator('.python-model-stdout').count(),0,'fixture changes clear stale output');
  await run.click();await editor.fill(packet.reference_solution+'\n# changed');assert.equal(await page.locator('.python-model-stdout').count(),0,'code changes clear stale output');await editor.fill(packet.reference_solution);
  await editor.fill(packet.reference_solution+'\n# final06-python-source-sentinel');
  if(id==='python-07')await page.route('**/api/challenges/python-07/attempts/',async route=>{
   const request=route.request();assert.deepEqual(Object.keys(request.postDataJSON()).sort(),['code','content_version']);
   if(!lastResponse){lastBody=request.postData();lastKey=request.headers()['idempotency-key'];const response=await route.fetch();assert.equal(response.status(),201);lastResponse=await response.json();await route.abort('failed');}
   else{assert.equal(request.postData(),lastBody);assert.equal(request.headers()['idempotency-key'],lastKey);const response=await route.fetch();assert.equal(response.status(),200);assert.deepEqual(await response.json(),lastResponse);await route.fulfill({response});}
  });
  await page.getByRole('button',{name:'Проверить решение',exact:true}).click();
  if(id==='python-07'){await page.getByRole('button',{name:'Повторить ту же попытку'}).click();}
  await page.locator('.check-success').waitFor();if(id==='python-07')await page.unroute('**/api/challenges/python-07/attempts/');await page.reload();await page.getByText('Эта версия миссии завершена.',{exact:false}).waitFor();
 }
 phase='HTTP and progress';const progress=await(await context.request.get(`${base}/api/progress/`)).json();assert.equal(progress.missions.length,28);assert.equal(progress.missions.filter(m=>m.mission_id.startsWith('python-')&&m.state==='completed').length,7);
 for(const old of before.missions.filter(m=>m.state==='completed'))assert.deepEqual(progress.missions.find(m=>m.mission_id===old.mission_id),old);
 const csrf=(await(await context.request.get(`${base}/api/csrf/`)).json()).csrf_token;
 const post=async(data,headers={})=>context.request.post(`${base}/api/challenges/python-07/attempts/`,{headers:{'X-CSRFToken':csrf,'Idempotency-Key':randomUUID(),...headers},data});
 assert.equal((await post(lastBody,{'Content-Type':'application/json','Idempotency-Key':lastKey})).status(),200);
 assert.equal((await post({code:packets['python-07'].reference_solution,content_version:2})).status(),409);
 assert.equal((await post({code:'x'.repeat(32769),content_version:1})).status(),413);
 assert.equal((await post({code:'x',content_version:1,trace:[]})).status(),400);
 assert.equal((await post({code:'x',content_version:1},{Origin:'https://evil.invalid'})).status(),403);
 phase='themes responsive keyboard and escaped data';const editor=page.locator('textarea'),run=page.getByRole('button',{name:'Запустить модель Python',exact:true});
 await editor.fill(packets['python-07'].reference_solution);
 for(const[width,height]of[[1366,900],[768,900],[390,844],[320,640],[390,460]])for(const theme of['light','dark']){
  await page.setViewportSize({width,height});if(await page.locator('.app-shell').getAttribute('data-theme')!==theme)await page.locator('.theme-control').press('Enter');await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
  const select=page.getByLabel('Набор входных данных',{exact:true});await select.focus();await select.press('Tab');assert.ok(await run.evaluate(el=>el===document.activeElement));await run.press('Enter');
  const steps=page.getByLabel('Шаг модели',{exact:true});await run.press('Tab');assert.ok(await steps.evaluate(el=>el===document.activeElement));await steps.press('Tab');assert.ok(await page.getByRole('button',{name:'Проверить решение',exact:true}).evaluate(el=>el===document.activeElement));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:`${out}/${name}-${theme}-${width}x${height}.png`,fullPage:true});layouts++;
 }
 await editor.fill('def plan_trip(a,b,c):\n    return 0\nprint("<img src=x onerror=alert(1)>")');await run.click();assert.equal(await page.getByLabel('Вывод Python',{exact:true}).textContent(),'<img src=x onerror=alert(1)>');assert.equal(await page.locator('.python-model img,.python-model script,.python-model iframe').count(),0);
 await editor.fill('import os');await run.click();await page.locator('.python-model-status').filter({hasText:manifest['python-07'].messages.unsupported}).waitFor();
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(popups,[]);assert.deepEqual(downloads,[]);assert.equal(context.pages().length,1);
 await report({browser:name,version:browser.version(),status:'PASS',disposable_db:true,runtime:'28/29 after normal atomic publication',python:'7/7',fixtures,layouts,checks:'Real guest/unlock/7 Python completions, old progress preservation, all preview fixtures, stale-state reset, source-only Attempt, exact lost-response replay,409/413/Origin/forged trace, two themes/five viewports, keyboard, escaped markup/no external requests/popups/downloads',manual:'NOT RUN'});
}catch(error){await report({browser:name,status:'FAIL',phase,reason:error.stack});throw error;}finally{await browser.close();}
