import assert from 'node:assert/strict';
import {test,mock} from 'node:test';
import {readFile} from 'node:fs/promises';
import {parseMission} from '../src/services/catalogSchema.js';
import {missionCapability} from '../src/services/missionCapabilities.js';
import {prepareAttempt} from '../src/services/progressApi.js';
import {compilePython,runPythonModel,PythonModelError,PythonMachine} from '../src/services/pythonModel.js';
import {pythonPreflight} from '../src/services/pythonLex.js';
import manifest from '../src/services/pythonManifest.json' with {type:'json'};
const load=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const corpus=await load('../../docs/learning/final-06/python-corpus.json');

test('real fixture clock guard has inclusive50ms boundary and rejects next tick',()=>{
 let clock=0;const timer=mock.method(performance,'now',()=>clock);
 try{const p=compilePython('python-07','x=0'),m=new PythonMachine(p,{trace:false}).start();clock=50;m.fuel(0);clock=50.001;assert.throws(()=>m.fuel(0),e=>e.kind==='complexity'&&e.resource==='fixture_ms');}
 finally{timer.mock.restore();}
});
test('fixture controls and recursive operands respect safe data boundaries',()=>{
 for(const x of ['\x00','\t','\r','\u202e','\u2066'])assert.throws(()=>runPythonModel('python-07','x=0',{overrides:{x}}),PythonModelError);
 assert.deepEqual(runPythonModel('python-07','def f():\n    return 1\nprint([0,2][f()])\nprint(1 <= f() < 3)').snapshot.stdout,[2,true]);
 assert.deepEqual(runPythonModel('python-07','def f():\n    f=3\n    return f\nprint(f())').snapshot.stdout,[3]);
});

test('retained print values count toward live memory after rebinding and fixture lists reject non-scalars',()=>{
 const literal=JSON.stringify('a'.repeat(128));
 const kept=new PythonMachine(compilePython('python-07',`x=${literal}\nprint(x)\nx=0`),{trace:false}).start();
 const dropped=new PythonMachine(compilePython('python-07',`x=${literal}\nx=0`),{trace:false}).start();
 assert.ok(kept.heap()-dropped.heap()>128);assert.deepEqual(kept.stdout,['a'.repeat(128)]);
 for(const v of [[null],[[1]],[{}]])assert.throws(()=>kept.input(v,'fixture'),PythonModelError);
});
test('Python public mission schema, version gates and source-only Attempt API',async()=>{
 for(let n=2;n<=7;n++){const p=await load(`../../docs/learning/final-06/python-0${n}-v1.json`),m=parseMission(p.mission),support=missionCapability(m);
  assert.deepEqual(m,p.mission);assert.equal(support.previewProfile,'python_bounded_v1');assert.equal(missionCapability({...m,content_version:2}),null);assert.equal(missionCapability({...m,check_type:'python_greeting'}),null);
  assert.deepEqual(Object.keys(JSON.parse(prepareAttempt(m,p.reference_solution).body)).sort(),['code','content_version']);
 }
});
test('every approved reference and alternative runs independently as typed data',()=>{
 for(const c of corpus.filter(c=>c.passed===true))assert.ok(runPythonModel(c.mission,c.code,c.options),`${c.mission}/${c.id}`);
});
test('all preview fixture choices accept references except the labelled zero-divisor demo',async()=>{
 for(let n=2;n<=7;n++){const p=await load(`../../docs/learning/final-06/python-0${n}-v1.json`),m=p.mission.id;
  for(const [i,options]of manifest[m].cases.entries()){
   if(n===2&&i===7)assert.throws(()=>runPythonModel(m,p.reference_solution,options),e=>e instanceof PythonModelError&&e.kind==='runtime');
   else assert.ok(runPythonModel(m,p.reference_solution,options),`${m}/${i}`);
  }
 }
});
test('real Python bool/int distinctions, scalar Unicode order and floor division',()=>{
 assert.deepEqual(runPythonModel('python-07','print(-7 // 3)\nprint(-7 % 3)\nprint(7 % -3)\nprint("😀" > "\uffff")').snapshot.stdout,[-3,2,-2,true]);
 for(const code of ['print(True+1)','x=[1]\nprint(x[True])','print(True==1)','print(True in [1])'])assert.throws(()=>runPythonModel('python-07',code),PythonModelError);
 assert.deepEqual(runPythonModel('python-07','print("\u2028" == "\u2028")').snapshot.stdout,[true]);
});
test('aliasing, negative indexes and ordered dictionaries have data-only semantics',()=>{
 assert.deepEqual(runPythonModel('python-04','pack=["a","b"]\nbag=pack\nbag[-1]="c"\nprint(pack[1])').snapshot.stdout,['c']);
 assert.deepEqual(runPythonModel('python-07','x={"2":2,"1":1}\nx["2"]=3').snapshot.values.x,{dict:[['2',3],['1',1]]});
});
test('loop/call fuel is shared and short circuit never evaluates a skipped expression',()=>{
 assert.deepEqual(runPythonModel('python-07','print(True or (1//0))\nprint(False and (1//0))').snapshot.stdout,[true,false]);
 const p=compilePython('python-07','x=0'),m=new PythonMachine(p,{trace:false});m.steps=8191;m.fuel();assert.equal(m.steps,8192);assert.throws(()=>m.fuel(),e=>e.kind==='complexity');
 assert.throws(()=>compilePython('python-07','if False:\n    print(unknown)'),e=>e.kind==='unsupported');
 assert.throws(()=>compilePython('python-07','def f():\n    return f()'),e=>e.kind==='unsupported');
});
test('invalid syntax, profile restrictions, Unicode and explicit continuations fail closed',()=>{
 for(const code of ['import os','print(eval("1"))','x="a" "b"','x=1\\\n+2','x="\ud800"'])assert.throws(()=>compilePython('python-07',code),PythonModelError);
 assert.throws(()=>pythonPreflight('x'.repeat(8193)),e=>e.kind==='complexity');
 assert.throws(()=>compilePython('python-07','print(1)\n    print(2)'),e=>e.kind==='syntax');
});
