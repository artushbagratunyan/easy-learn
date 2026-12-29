import {compilePython,PythonMachine,PythonModelError} from '../frontend/src/services/pythonModel.js';
import {pythonPreflight} from '../frontend/src/services/pythonLex.js';
export function runCase(c){
 try{
  if(c.stage==='preflight')return {status:'ok',model:pythonPreflight(c.code)};
  const p=compilePython(c.mission,c.code,{general:c.general===true});
  if(c.stage==='compile')return {status:'ok',model:p.metrics};
  const m=new PythonMachine(p,{trace:c.options?.trace??false,overrides:c.options?.overrides||{}}).start();
  const returned=c.options?.arguments?m.invoke('plan_trip',c.options.arguments.map((v,i)=>m.input(v,`arg${i}`))):null;
  const snapshot=m.capture(returned);
  return {status:'ok',model:{snapshot,trace:m.trace,steps:m.steps,iterations:m.iterations,metrics:p.metrics}};
 }catch(e){if(!(e instanceof PythonModelError))throw e;return {status:e.kind,resource:e.resource??null,value:e.value??null,limit:e.limit??null};}
}
