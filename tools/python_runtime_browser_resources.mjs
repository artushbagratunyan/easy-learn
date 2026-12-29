// Isolated trusted bundle, not learner source execution or a CSP bypass in app.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {build} from '../frontend/node_modules/esbuild/lib/main.js';
import {chromium} from '../frontend/node_modules/playwright/index.mjs';
await mkdir('.wave30-qa/final06b-runtime-resources',{recursive:true});
const bundle=await build({entryPoints:['tools/python_resource_entry.mjs'],bundle:true,format:'iife',globalName:'PythonResource',write:false});
const all=JSON.parse(await readFile('.wave30-qa/final06b-all-quota-cases.json','utf8'));
const wanted=new Set(['objects-N','slots-N','live_bytes-N','memory-N','trace-N','steps-N','nodes-N','source-N','tokens-N','output-N','snapshots-N']);
const cases=all.filter(c=>wanted.has(c.id)),browser=await chromium.launch({headless:true,...(process.env.WAVE21_CHROMIUM_PATH?{executablePath:process.env.WAVE21_CHROMIUM_PATH}:{})});
try{
 const page=await browser.newPage(),cdp=await page.context().newCDPSession(page);
 await page.addScriptTag({content:bundle.outputFiles[0].text});
 const rows=[];
 for(let round=0;round<3;round++)for(const c of cases){
  await page.evaluate(()=>{globalThis.measuredResult=null;});await cdp.send('HeapProfiler.collectGarbage');const before=await cdp.send('Runtime.getHeapUsage');
  const actual=await page.evaluate(c=>{const t=performance.now();globalThis.measuredResult=PythonResource.runCase(c);return {status:globalThis.measuredResult.status,elapsed:performance.now()-t,diagnostic:globalThis.measuredResult.resource};},c);
  const after=await cdp.send('Runtime.getHeapUsage'),delta=Math.max(0,after.usedSize-before.usedSize);
  assert.equal(actual.status,'ok',JSON.stringify({id:c.id,...actual}));assert.ok(actual.elapsed<=50,JSON.stringify({id:c.id,...actual}));assert.ok(delta<=16*1024*1024,JSON.stringify({id:c.id,delta}));
  rows.push({id:c.id,round,ms:actual.elapsed,heap_delta_bytes:delta});
 }
 const sorted=rows.map(x=>x.ms).sort((a,b)=>a-b),report={status:'PASS',browser:browser.version(),runs:rows.length,p50_ms:sorted[Math.floor(sorted.length*.5)],p95_ms:sorted[Math.floor(sorted.length*.95)],max_ms:Math.max(...sorted),max_heap_delta_bytes:Math.max(...rows.map(x=>x.heap_delta_bytes)),rows,scope:'Full client parser+typed fixture on worst boundary sources; post-run retained and uncollected heap delta after initial GC; <=50ms and <=16MiB. No native learner source, no changed caps.'};
 await writeFile('docs/final-sprint/evidence/final06b-browser-worst-resources.json',JSON.stringify(report,null,2)+'\n');console.log(report);
}finally{await browser.close();}
