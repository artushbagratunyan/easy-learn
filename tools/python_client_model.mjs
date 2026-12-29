import {runPythonModel,compilePython,PythonModelError} from '../frontend/src/services/pythonModel.js';
let input='';for await(const chunk of process.stdin)input+=chunk;
const results=[];for(const c of JSON.parse(input)){
 try{results.push({status:'ok',model:c.stage==='compile'?compilePython(c.mission,c.code,{general:c.general===true}).metrics:runPythonModel(c.mission,c.code,c.options||{})});}
 catch(e){if(!(e instanceof PythonModelError))throw e;results.push({status:e.kind,...(c.diagnostic?{resource:e.resource??null,value:e.value??null,limit:e.limit??null}:{})});}
}
process.stdout.write(JSON.stringify(results));
