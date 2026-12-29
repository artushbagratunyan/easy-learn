import {runJsModel,compileJs,jsPreflight} from '../frontend/src/services/jsModel.js';
let input='';for await(const chunk of process.stdin)input+=chunk;
const result=JSON.parse(input).map(c=>{
  try {
    if(c.stage==='preflight')return {status:'ok',metrics:jsPreflight(c.code)};
    if(c.stage==='compile')return {status:'ok',metrics:compileJs(c.mission,c.code).metrics};
    return {status:'ok',model:runJsModel(c.mission,c.code,{query:c.query||'',events:c.events||[],overrides:c.overrides||{}})};
  }
  catch(e) { return {status:e.kind||'exception'}; }
});
process.stdout.write(JSON.stringify(result));
