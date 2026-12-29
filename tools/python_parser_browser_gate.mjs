// Isolated trusted parser probe before application integration; no Python execution.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from '../frontend/node_modules/playwright/index.mjs';
const document=await readFile('docs/final-sprint/22-python-universe-contract.md','utf8');
const codes=[...document.matchAll(/```python\r?\n([\s\S]*?)\r?\n```/g)].map(m=>m[1]);
codes.push(('x = '+ '('.repeat(11)+'1'+')'.repeat(11)+'\n').repeat(39)+'x = (((0)))\n');
const browser=await chromium.launch({headless:true,executablePath:process.env.WAVE21_CHROMIUM_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
try{
 const page=await browser.newPage(),cdp=await page.context().newCDPSession(page);
 await page.addScriptTag({content:await readFile('.wave30-qa/final06-parser-research/parser-browser.js','utf8')});
 let maxTime=0,maxHeap=0,runs=0;
 for(let round=0;round<3;round++)for(const code of codes){
  await cdp.send('HeapProfiler.collectGarbage');const before=await cdp.send('Runtime.getHeapUsage');
  const elapsed=await page.evaluate(source=>{const start=performance.now();const tree=PythonParser.parsePythonCst(source);if(tree.type!=='Module')throw Error('not Module');return performance.now()-start;},code);
  const after=await cdp.send('Runtime.getHeapUsage');maxTime=Math.max(maxTime,elapsed);maxHeap=Math.max(maxHeap,after.usedSize-before.usedSize);runs++;
 }
 assert.ok(maxTime<=50,{maxTime});assert.ok(maxHeap<=16*1024*1024,{maxHeap});
 const result={status:'PASS',browser:browser.version(),runs,parser_adapter_max_ms:maxTime,heap_delta_max_bytes:maxHeap,source_execution:false,scope:'Isolated parser only, no application integration/evaluator'};
 await writeFile('.wave30-qa/final06-parser-research/browser-resource-result.json',JSON.stringify(result,null,2)+'\n');console.log(result);
}finally{await browser.close();}
