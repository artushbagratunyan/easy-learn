// Developer-only isolated parser gate. No Python evaluator or learner execution.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {parsePythonCst} from './python_cst_research.mjs';
import {pythonPreflight} from './python_lex_research.mjs';
const document=await readFile('docs/final-sprint/22-python-universe-contract.md','utf8');
const sources=[...document.matchAll(/```python\r?\n([\s\S]*?)\r?\n```/g)].map(m=>m[1]);
const pad='x=1'+' '.repeat(508)+'\n';
const sourceN=pad+' '.repeat(511)+'\n'.repeat(1); // extended below to8192
const bytesN=pad+(' '.repeat(511)+'\n').repeat(15);
assert.equal(Buffer.byteLength(bytesN),8192);
const tokenN=('x = '+ '('.repeat(11)+'1'+')'.repeat(11)+'\n').repeat(39)+'x = (((0)))\n';
assert.equal(pythonPreflight(tokenN).tokens,1024);
const balanced=items=>items.length===1?'1':`(${balanced(items.slice(0,items.length>>1))}+${balanced(items.slice(items.length>>1))})`;
const boundaries=[
 ['bytes',bytesN,bytesN+' '],
 ['tokens',tokenN,tokenN.replace('(((0)))','(((+0)))')],
 ['line','x=1'+' '.repeat(509),'x=1'+' '.repeat(510)],
 ['lines','x=1\n'+'\n'.repeat(127),'x=1\n'+'\n'.repeat(128)],
 ['comments','#'+'x'.repeat(511)+'\n#'+'x'.repeat(511),'#'+'x'.repeat(511)+'\n#'+'x'.repeat(512)],
 ['nesting','x='+'('.repeat(12)+'1'+')'.repeat(12),'x='+'('.repeat(13)+'1'+')'.repeat(13)],
 ['unary','x='+'- '.repeat(8)+'1','x='+'- '.repeat(9)+'1'],
 ['operators','x='+balanced(Array(32).fill(0)),'x='+balanced(Array(33).fill(0))],
 ['identifier','x'.repeat(32)+'=0','x'.repeat(33)+'=0'],
 ['integer','x=1000000','x=1000001'],
 ['string','x="'+'😀'.repeat(128)+'"','x="'+'😀'.repeat(129)+'"'],
];
for(const [name,n,np]of boundaries){pythonPreflight(n);assert.throws(()=>pythonPreflight(np),e=>e.kind==='complexity',name);sources.push(n);}
const malformed=['if True\n    print(1)','x = [1,','def f(:\n    return 1','print(1)\n    print(2)'];
for(const code of malformed)assert.throws(()=>parsePythonCst(code));
const outside=['import os','x = "a"*1000000000','x = 1e100','x=01','x = 1; print(x)','x=1\\\n+2','x="\\u1234"','x="""a"""','x="\ud800"'];
for(const code of outside)assert.throws(()=>pythonPreflight(code));
let maximumTime=0,maximumHeap=0,runs=0;
for(let repeat=0;repeat<3;repeat++)for(const code of sources){
 try{parsePythonCst(code);}catch(e){if(e.kind==='complexity')continue;throw e;}
 global.gc?.();const heap=process.memoryUsage().heapUsed,start=performance.now();parsePythonCst(code);
 maximumTime=Math.max(maximumTime,performance.now()-start);maximumHeap=Math.max(maximumHeap,process.memoryUsage().heapUsed-heap);runs++;
}
assert.ok(maximumTime<=50,{maximumTime});assert.ok(maximumHeap<=16*1024*1024,{maximumHeap});
const result={status:'PASS',boundary_pairs:boundaries.length,malformed_rejected:malformed.length,
 outside_rejected:outside.length,runs,node_parse_adapter_max_ms:maximumTime,node_heap_delta_max_bytes:maximumHeap,
 note:'Node resource probe only; browser heap and full evaluator resource proof are separate gates.'};
await writeFile('.wave30-qa/final06-parser-research/resources-result.json',JSON.stringify(result,null,2)+'\n');console.log(result);
