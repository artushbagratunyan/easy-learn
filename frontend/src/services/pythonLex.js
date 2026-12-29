// Independent finite scanner used by the pre-integration parser gate.
export class PythonModelError extends Error {constructor(kind='unsupported'){super(kind);this.kind=kind;}}
export const rejectPython=(kind='unsupported')=>{throw new PythonModelError(kind);};
export const PY_LIMITS=Object.freeze({source:8192,scalars:8192,lines:128,line:512,tokens:1024,comments:1024,
 nesting:12,indent:8,operators:32,unary:8,elif_chain:8,logical:64,identifier:32,nodes:512,depth:16,
 statements:64,bindings:16,total_bindings:64,functions:4,parameters:3,calls:4,integer:1000000,digits:7,
 string:128,string_bytes:512,collection:32,objects:64,slots:2048,live_bytes:65536,loop_depth:2,
 iterations:1024,steps:8192,fixtures:16,attempt_steps:131072,stdout:16,output:4096,wire:8192,
 snapshots:64,trace:65536,memory:262144});
export const pyBound=(name,value)=>{if(value>PY_LIMITS[name]){const e=new PythonModelError('complexity');e.resource=name;e.value=value;e.limit=PY_LIMITS[name];throw e;}return value;};
const utf8Encoder=new TextEncoder();
export const pyBytes=s=>utf8Encoder.encode(s).length;
export const pyChars=s=>[...s].length;
const outside=new Set(['import','from','as','while','async','await','yield','class','try','except','finally','raise',
 'assert','global','nonlocal','with','del','lambda','match','case','pass','break','continue','None']);
const arithmetic=new Set(['=','+=','+','-','*','//','%','==','!=','<','<=','>','>=','and','or','not','in']);
export function decodePythonString(raw){
 if(!['"',"'"].includes(raw[0])||['"""',"'''"].includes(raw.slice(0,3)))rejectPython();
 let out='',count=0,bytes=0;
 for(let i=1;i<raw.length-1;i++){
  let c=raw[i];if(c==='\\'){c=raw[++i];if(!['\\','"',"'",'n'].includes(c))rejectPython();if(c==='n')c='\n';}
  else if(c==='\n'||c==='\r')rejectPython('syntax');
  else if(c.charCodeAt(0)>=0xd800&&c.charCodeAt(0)<=0xdbff){c=raw.slice(i,i+2);i++;}
  const point=c.codePointAt(0);pyBound('string',++count);bytes+=point<=0x7f?1:point<=0x7ff?2:point<=0xffff?3:4;pyBound('string_bytes',bytes);out+=c;
 }
 return out;
}
export function pythonPreflight(source){
 if(typeof source!=='string')rejectPython();
 // Count scalars without a source-sized intermediate array; stop at N+1.
 let scalarCount=0;for(const c of source)pyBound('scalars',++scalarCount);
 for(const c of source){const p=c.codePointAt(0);if(p>=0xd800&&p<=0xdfff||p<32&&!'\r\n\t'.includes(c)||p>=127&&p<=159||p>=0x202a&&p<=0x202e||p>=0x2066&&p<=0x2069)rejectPython();}
 pyBound('source',pyBytes(source));
 let lines=source.replaceAll('\r\n','\n').split('\n');if(lines.at(-1)==='')lines.pop();
 pyBound('lines',lines.length);for(const line of lines){pyBound('line',pyChars(line));if(line.includes('\t'))rejectPython();}
 const code=source.replaceAll('\r\n','\n'),delimiters=[],indents=[0],elifs=new Map();
 let i=0,tokens=0,comments=0,logical=0,operators=0,unary=0,previous=null,bol=true,content=false,lastColon=false;
 const token=raw=>{pyBound('tokens',++tokens);
  if(arithmetic.has(raw)||['(','['].includes(raw)&&previous&&(/^[A-Za-z_][A-Za-z0-9_]*$/.test(previous)||[')',']'].includes(previous)))pyBound('operators',++operators);
  unary=['+','-','not'].includes(raw)?unary+1:0;pyBound('unary',unary);previous=raw;
 };
 const marker=()=>pyBound('tokens',++tokens);
 const newline=()=>{if(content){lastColon=previous===':';marker();pyBound('logical',++logical);content=false;operators=unary=0;previous=null;}};
 // Physical position is independent from logical newline/indentation state.
 while(i<code.length){
  if(bol){let width=0;while(code[i]===' '){width++;i++;}
   if(!delimiters.length&&code[i]!==undefined&&code[i]!=='\n'&&code[i]!=='#'){
    if(width>indents.at(-1)){if(width!==indents.at(-1)+4)rejectPython();if(!lastColon)rejectPython('syntax');indents.push(width);pyBound('indent',indents.length-1);marker();}
    else if(width<indents.at(-1)){while(width<indents.at(-1)){indents.pop();marker();}if(width!==indents.at(-1))rejectPython('syntax');}
   }bol=false;
  }
  const c=code[i];if(c===undefined)break;
  if(c===' '){i++;continue;}
  if(c==='\n'){if(!delimiters.length)newline();i++;bol=true;continue;}
  if(c==='#'){const start=i;while(i<code.length&&code[i]!=='\n')i++;comments+=pyBytes(code.slice(start,i));pyBound('comments',comments);continue;}
  let raw;
  if(c==='"'||c==="'"){
   if(previous&&(previous.startsWith('"')||previous.startsWith("'")))rejectPython();
   if(code.slice(i,i+3)===c.repeat(3))rejectPython();
   const start=i,quote=c;i++;
   while(i<code.length&&code[i]!==quote){if(code[i]==='\n')rejectPython('syntax');if(code[i]==='\\')i++;i++;}
   if(i>=code.length)rejectPython('syntax');raw=code.slice(start,++i);decodePythonString(raw);
  }else if(/[A-Za-z_]/.test(c)){
   const start=i++;while(i<code.length&&/[A-Za-z0-9_]/.test(code[i]))i++;raw=code.slice(start,i);
   if(outside.has(raw)||raw.startsWith('__')||raw.endsWith('__'))rejectPython();pyBound('identifier',raw.length);
   if(code[i]==='"'||code[i]==="'")rejectPython();
   const level=indents.at(-1);if(raw==='elif'){const count=(elifs.get(level)||0)+1;elifs.set(level,count);pyBound('elif_chain',count);}else if(raw==='if')elifs.set(level,0);
  }else if(/[0-9]/.test(c)){
   const start=i++;while(i<code.length&&/[A-Za-z0-9_.]/.test(code[i]))i++;raw=code.slice(start,i);
   if(!/^(0|[1-9][0-9]*)$/.test(raw))rejectPython();pyBound('digits',raw.length);pyBound('integer',Number(raw));
  }else{
   raw=['+=','//','==','!=','<=','>='].find(x=>code.startsWith(x,i))||c;
   if(!['=','+=','+','-','*','//','%','==','!=','<','<=','>','>=','(',')','[',']','{','}',':',',','.'].includes(raw))rejectPython();
   i+=raw.length;
   if('([{'.includes(raw)){delimiters.push(raw);pyBound('nesting',delimiters.length);}
   else if(')]}'.includes(raw)&&delimiters.pop()!==({')':'(',']':'[','}':'{'})[raw])rejectPython('syntax');
  }
  token(raw);content=true;
 }
 if(delimiters.length)rejectPython('syntax');newline();while(indents.length>1){indents.pop();marker();}
 return {tokens,comments,logical};
}
