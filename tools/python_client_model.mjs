import {runPythonModel,compilePython,PythonModelError} from '../frontend/src/services/pythonModel.js';
let input='';for await(const chunk of process.stdin)input+=chunk;
const results=[];for(const c of JSON.parse(input)){
 try{results.push({status:'ok',model:c.stage==='compile'?compilePython(c.mission,c.code).metrics:runPythonModel(c.mission,c.code,c.options||{})});}
 catch(e){results.push({status:e instanceof PythonModelError?e.kind:'unsupported'});}
}
process.stdout.write(JSON.stringify(results));
