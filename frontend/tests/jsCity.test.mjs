import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {compileJs,runJsModel,jsPreflight,JsMachine,ModelError} from '../src/services/jsModel.js';
import {missionCapability} from '../src/services/missionCapabilities.js';
import {parseMission} from '../src/services/catalogSchema.js';
import {prepareAttempt} from '../src/services/progressApi.js';
const load=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const corpus=await load('../../docs/learning/final-05/js-corpus.json');
const boundaries=await load('../../docs/learning/final-05/js-boundaries.json');

test('JavaScript pairs use public schema, unchanged attempt API and explicit version guard',async()=>{
  for(let n=2;n<=7;n++) {
    const p=await load(`../../docs/learning/final-05/javascript-0${n}-v1.json`),m=parseMission(p.mission),support=missionCapability(m);
    assert.deepEqual(m,p.mission);assert.equal(support.previewProfile,'js_bounded_v1');
    assert.equal(missionCapability({...m,content_version:2}),null);assert.equal(missionCapability({...m,check_type:'js_greeting'}),null);
    const body=prepareAttempt(m,p.reference_solution).body;
    assert.deepEqual(Object.keys(JSON.parse(body)).sort(),['code','content_version']);
    assert.equal(JSON.parse(body).code,p.reference_solution);
  }
});
test('all trusted positive alternatives compile and every reference has finite data output',()=>{
  for(const c of corpus.filter(c=>c.passed===true))assert.ok(runJsModel(c.mission,c.code),c.id);
});
test('all N/N+1 lexical, AST, value and event limits fail closed in the independent client',()=>{
  for(const c of boundaries) {
    const run=()=>c.stage==='preflight'?jsPreflight(c.code):c.stage==='compile'?compileJs(c.mission,c.code):runJsModel(c.mission,c.code,{events:c.events||[]});
    if(c.accepted) { const r=run();if(c.id==='nodes512/N')assert.equal(r.metrics.nodes,512); }
    else assert.throws(run,e=>e instanceof ModelError&&e.kind==='complexity',c.id);
  }
});
test('virtual model events preserve order, count, data and reset between runs',()=>{
  const c=corpus.find(c=>c.mission==='javascript-07'&&c.id==='P-reference');
  const r=runJsModel(c.mission,c.code,{events:['П','Му','zzz','','П']});
  assert.deepEqual(r.trace.map(s=>s.count),['3','2','1','0','3','2']);
  assert.equal(r.trace[3].list,'Ничего не найдено');
  assert.deepEqual(r.trace[5].values.places,['Парк','Музей','Порт']);
  assert.equal(runJsModel(c.mission,c.code).trace[0].count,'3');
  assert.throws(()=>runJsModel(c.mission,c.code,{events:['x'.repeat(129)]}),e=>e.kind==='complexity');
});
test('standard lexical scopes, TDZ, const and UTF16 comparison are preserved',()=>{
  assert.throws(()=>runJsModel('javascript-04','console.log(x);const x=1;'),ModelError);
  assert.throws(()=>runJsModel('javascript-04','const x=1;x=2;'),ModelError);
  assert.deepEqual(runJsModel('javascript-05','console.log("😀" < "\uffff");').trace[0].stdout,[true]);
  const code='const x=1;function f() { return x; }function g() { const local=2;return f(); }console.log(g());';
  assert.deepEqual(runJsModel('javascript-05',code).trace[0].stdout,[1]);
});
test('exact per-run fuel and independent scenario/call counter boundaries',()=>{
  const source='function findPlace(items,query) { return items.indexOf(query); }';
  const p=compileJs('javascript-05',source),baseline=new JsMachine(p).start();baseline.invoke('findPlace',[[],'']);const base=baseline.total;
  const needed=4096-base-32,lengths=Array(32).fill(1);
  for(let i=0;i<32;i++)lengths[i]+=Math.min(127,needed-lengths.reduce((a,b)=>a+b,0));
  const entries=lengths.map(n=>'x'.repeat(n));
  const result=new JsMachine(p).start();result.invoke('findPlace',[entries,'']);assert.equal(result.total,4096);
  entries[lengths.indexOf(Math.min(...lengths))]+='x';
  assert.throws(()=>new JsMachine(p).start().invoke('findPlace',[entries,'']),e=>e.kind==='complexity');
  const program=compileJs('javascript-05','function f() { return 0; }'),m=new JsMachine(program);
  m.total=0;for(let i=0;i<16;i++) { m.steps=0;m.fuel(4096); }assert.equal(m.total,65536);m.steps=0;
  assert.throws(()=>m.fuel(),e=>e.kind==='complexity');
  const depth=new JsMachine(program);depth.callDepth=3;assert.equal(depth.invoke('f',[]),0);depth.callDepth=4;
  assert.throws(()=>depth.invoke('f',[]),e=>e.kind==='complexity');
});
test('unsupported valid syntax remains distinct from malformed code and cannot reach host objects',()=>{
  for(const code of ['const f = () => 1;','while(true){}','console.log(0)','if(false){globalThis;}','console.constructor;','document.cookie;'])
    assert.throws(()=>compileJs('javascript-07',code),e=>e.kind==='unsupported',code);
  assert.throws(()=>compileJs('javascript-07','let x = ;'),e=>e.kind==='syntax');
});
