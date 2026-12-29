// Development-only oracle. Executes ONLY checked-in trusted positive fixtures in
// disposable Node processes. Never reads submissions, negative/fuzz inputs or DB.
// No eval, Function or VM; Node runs a temporary .mjs file containing reviewed tests.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {compileJs,JsMachine} from '../frontend/src/services/jsModel.js';
const corpus=JSON.parse(await readFile('docs/learning/final-05/js-corpus.json','utf8'));
const fixtures=corpus.filter(c=>c.passed===true&&c.id.startsWith('P-'));
const queries=['П','Му','zzz','','<img>','п','П'];
const searchCases=[[['Парк','Музей'],'Парк'],[['Парк','Музей'],'Музей'],[['Парк','Музей'],'Озеро'],[[],'Парк'],[['Парк','Парк'],'Парк'],[[''],''],[['Парк'],'парк'],[['Озеро','Парк','Музей'],'Музей']];
const temp=await mkdtemp(path.join(tmpdir(),'easy-learn-trusted-js-'));let checked=0;
try {
  for(const fixture of fixtures) {
    const n=Number(fixture.mission.at(-1)),program=compileJs(fixture.mission,fixture.code);
    const variants=n===3?[0,2,3,4,5,10].map(water=>({water})):
      n>=6?[['Парк','Музей','Порт'],['Озеро','Музей','Парк'],[],['Парк'],['Парк','Парк']].map(places=>({places})):[{}];
    for(const overrides of variants) {
      let source=fixture.code;
      for(const [key,value] of Object.entries(overrides)) {
        const declaration=program.tree.body.find(s=>s.type==='VariableDeclaration'&&s.declarations[0].id.name===key).declarations[0];
        source=source.slice(0,declaration.init.start)+JSON.stringify(value)+source.slice(declaration.init.end);
      }
      const names=program.tree.body.filter(s=>s.type==='VariableDeclaration').map(s=>s.declarations[0].id.name);
      const capture=names.map(name=>`if(['string','number','boolean'].includes(typeof ${name})||Array.isArray(${name}))values[${JSON.stringify(name)}]=Array.isArray(${name})?[...${name}]:${name};`).join('\n');
      const prefix=`const logs=[],handlers=[];class Output { constructor(){this.text='';}set textContent(v){this.text=String(v);}get textContent(){return this.text;}}const controls={query:{value:'',addEventListener(type,handler){if(type!=='input')throw Error('event');handlers.push(handler);}},list:new Output(),count:new Output()};const document={querySelector(selector){return controls[selector.slice(1)];}};const console={log(value){logs.push(value);}};\n`;
      const suffix=`\nfunction capture(){const values={};${capture}return {stdout:[...logs],values,list:controls.list.textContent,count:controls.count.textContent,listeners:handlers.length};}const trace=[capture()];for(const text of ${JSON.stringify(n>=6?queries:[])}){controls.query.value=text;for(const handler of handlers)handler();trace.push(capture());}const searchResults=${n===5?JSON.stringify(searchCases)+'.map(([items,query])=>findPlace(items,query))':'[]'};process.stdout.write(JSON.stringify({trace,searchResults}));`;
      const file=path.join(temp,'trusted-fixture.mjs');await writeFile(file,prefix+source+suffix);
      const native=spawnSync(process.execPath,[file],{encoding:'utf8',timeout:2000,maxBuffer:16384,env:{PATH:process.env.PATH}});
      assert.equal(native.status,0,`${fixture.id}: ${native.stderr}`);
      const actual=JSON.parse(native.stdout),machine=new JsMachine(program,{overrides}).start(),trace=[machine.snapshot()];
      for(const q of n>=6?queries:[]) { machine.event(q);trace.push(machine.snapshot()); }
      const results=n===5?searchCases.map(([items,query])=>machine.invoke('findPlace',[[...items],query])):[];
      assert.deepEqual({trace,searchResults:results},actual,`${fixture.mission}/${fixture.id}`);checked++;
    }
  }
  process.stdout.write(`PASS standard JavaScript semantic oracle: ${fixtures.length} trusted references/alternatives, ${checked} fresh-process scenarios\n`);
} finally {
  const target=path.resolve(temp);assert.equal(path.dirname(target),path.resolve(tmpdir()));
  assert.ok(path.basename(target).startsWith('easy-learn-trusted-js-'));
  await rm(target,{recursive:true,force:true});
}
