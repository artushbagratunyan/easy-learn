import {pythonPreflight,pyBound} from '../frontend/src/services/pythonLex.js';
import {runPythonModel,compilePython,PythonModelError,PythonMachine} from '../frontend/src/services/pythonModel.js';
function runGeneral(c){
 const p=compilePython(c.mission,c.code,{general:true}),m=new PythonMachine(p,{trace:c.options?.trace??false,overrides:c.options?.overrides||{}}).start();
 const r=c.options?.arguments?m.invoke('plan_trip',c.options.arguments.map((v,i)=>m.input(v,`arg${i}`))):null;
 const snapshot=m.capture(r);return {snapshot,trace:m.trace,steps:m.steps,iterations:m.iterations,metrics:p.metrics};
}
let input='';for await(const chunk of process.stdin)input+=chunk;
const results=[];for(const c of JSON.parse(input)){
 try{results.push({status:'ok',model:c.stage==='guard'?pyBound(c.resource,c.value):c.stage==='preflight'?pythonPreflight(c.code):c.stage==='compile'?compilePython(c.mission,c.code,{general:c.general===true}).metrics:c.general?runGeneral(c):runPythonModel(c.mission,c.code,c.options||{})});}
 catch(e){if(!(e instanceof PythonModelError))throw e;results.push({status:e.kind,...(c.diagnostic?{resource:e.resource??null,value:e.value??null,limit:e.limit??null}:{})});}
}
process.stdout.write(JSON.stringify(results));
