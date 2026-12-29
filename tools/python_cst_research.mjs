// Parser-gate CLI using the locked application parser.
import {parsePythonCst} from '../frontend/src/services/pythonParser.js';
import {pythonPreflight} from '../frontend/src/services/pythonLex.js';
export {parsePythonCst};
if(typeof process!=='undefined'&&process.argv?.[1]?.endsWith('python_cst_research.mjs')) {
 awaitCli();
}
async function awaitCli(){
 let input='';for await(const chunk of process.stdin)input+=chunk;
 const cases=JSON.parse(input),results=[];
 for(const item of cases){try{results.push({status:'ok',tree:parsePythonCst(item.code),lex:pythonPreflight(item.code)});}catch(e){results.push({status:['unsupported','complexity'].includes(e.message)?e.message:'syntax'});}}
 process.stdout.write(JSON.stringify(results));
}
