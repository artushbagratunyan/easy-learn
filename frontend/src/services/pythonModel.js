// Independent P-A typed-data evaluator. No source-to-JS translation or host calls.
import {parsePythonCst} from './pythonParser.js';
import {PY_LIMITS,pyBound,pyBytes,pyChars,pythonPreflight,PythonModelError,rejectPython as reject} from './pythonLex.js';
export {PY_LIMITS,PythonModelError};
const builtins=new Set(['print','len','range']);
const types=new Set(['Module','Assign','AugAssign','Expr','Constant','Name','List','Dict','Subscript',
 'BinOp','UnaryOp','Compare','BoolOp','If','For','FunctionDef','arguments','arg','Return','Call',
 'Attribute','Load','Store','Add','Sub','Mult','FloorDiv','Mod','UAdd','USub','Not','Eq','NotEq',
 'Lt','LtE','Gt','GtE','In','NotIn','And','Or']);
const children=n=>Object.values(n).flatMap(x=>Array.isArray(x)?x.filter(v=>v&&typeof v==='object'):x&&typeof x==='object'?[x]:[]);
const EMPTY=new Set();
const merge=(...sets)=>{const out=new Set();for(const set of sets)for(const v of set)out.add(v);return out;};
const value=(tag,data,deps=EMPTY,operations=EMPTY,encodedSize=null)=>{
 let size=encodedSize;
 if(size===null)size=tag==='str'?(data===''?2:pyBytes(JSON.stringify(data))):tag==='int'?String(data).length:tag==='bool'?(data?4:5):tag==='none'?4:0;
 let logicalSize=16+size;for(const s of deps)logicalSize+=1+s.length;for(const s of operations)logicalSize+=1+s.length;
 return {tag,data,deps,operations,encodedSize:size,logicalSize,owner:0,stringBytes:tag==='str'?(data===''?0:pyBytes(data)):0};
};
const wire=v=>pyBytes(JSON.stringify(v));
export function compilePython(mission,source,{general=false}={}){
 const started=performance.now();
 if(!/^python-0[2-7]$/.test(mission))reject();
 const metrics={};let tree;try{tree=parsePythonCst(source,metrics);}catch(e){if(e instanceof PythonModelError)throw e;reject(e.message==='unsupported'?'unsupported':'syntax');}
 const number=Number(mission.at(-1)),functions=new Map(),scopes=new Map([[tree,new Set()]]),calls=new Map();
 let statements=0,nodes=0,maxDepth=0;const referenceNodes=[];
 function walk(n,owner=null,loops=0,parent=null,depth=1){
  if(n.type==='Name'||n.type==='Call')referenceNodes.push([n,owner,parent]);
  if(!types.has(n.type))reject();pyBound('nodes',++nodes);pyBound('depth',depth);maxDepth=Math.max(maxDepth,depth);
  if(['Assign','AugAssign','Expr','If','For','FunctionDef','Return'].includes(n.type))pyBound('statements',++statements);
  if(n.type==='FunctionDef'){
   if(number!==7||parent!==tree||functions.has(n.name)||builtins.has(n.name))reject();
   pyBound('functions',functions.size+1);if(!general&&functions.size>=2)reject('complexity');pyBound('parameters',n.args.args.length);
   const params=n.args.args.map(p=>p.arg);if(params.some(p=>builtins.has(p)))reject();if(new Set(params).size!==params.length)reject('syntax');
   functions.set(n.name,n);calls.set(n.name,new Set());scopes.get(tree).add(n.name);scopes.set(n,new Set(params));
   // Count arguments/arg nodes just as CPython does, while statements use this owner.
   walk(n.args,n,0,n,depth+1);for(const child of n.body)walk(child,n,0,n,depth+1);return;
  }
  const scope=scopes.get(owner||tree);
  if(n.type==='Name'&&n.ctx.type==='Store'){if(builtins.has(n.id))reject();scope.add(n.id);}
  if(n.type==='Assign'&&(n.targets.length!==1||!['Name','Subscript'].includes(n.targets[0].type)))reject();
  if(n.type==='AugAssign'&&(n.target.type!=='Name'||n.op.type!=='Add'))reject();
  if(n.type==='List'){if(![4,5,6,7].includes(number)||n.ctx.type!=='Load'||n.elts.some(e=>['List','Dict'].includes(e.type)))reject();pyBound('collection',n.elts.length);}
  if(n.type==='Dict'){if(![6,7].includes(number))reject();pyBound('collection',n.keys.length);const keys=n.keys.filter(k=>k.type==='Constant'&&typeof k.value==='string').map(k=>k.value);if(new Set(keys).size!==keys.length||n.values.some(v=>['List','Dict'].includes(v.type)))reject();}
  if(n.type==='If'&&![3,6,7].includes(number))reject();
  if(n.type==='For'){if(![5,7].includes(number)||n.target.type!=='Name'||n.orelse.length)reject();pyBound('loop_depth',++loops);}
  if(n.type==='Return'&&!owner)reject('syntax');
  if(n.type==='Attribute'&&(n.attr!=='get'||n.value.type!=='Name'||parent?.type!=='Call'||parent.func!==n))reject();
  if(n.type==='Call'){
   if(n.keywords.length||!['Name','Attribute'].includes(n.func.type))reject();pyBound('parameters',n.args.length);
   if(n.func.type==='Name'&&(n.func.id==='len'&&number<4||n.func.id==='range'&&![5,7].includes(number)))reject();
   if(owner&&n.func.type==='Name'&&!builtins.has(n.func.id))calls.get(owner.name).add(n.func.id);
  }
  if(n.type==='Subscript'&&![4,5,6,7].includes(number))reject();
  for(const child of children(n))walk(child,owner,loops,n,depth+1);
 }
 walk(tree);
 for(const s of scopes.values())pyBound('bindings',s.size);pyBound('total_bindings',[...scopes.values()].reduce((a,s)=>a+s.size,0));
 function visit(name,path){if(path.includes(name)||!functions.has(name))reject();pyBound('calls',path.length+1);for(const child of calls.get(name))visit(child,[...path,name]);}
 for(const name of functions.keys())visit(name,[]);
 const allowedScopes=new Map([...scopes].map(([scope,names])=>[scope,new Set([...scopes.get(tree),...builtins,...names])]));
 for(const [n,owner,parent] of referenceNodes){
  if(n.type==='Call'&&n.func.type==='Name'&&((owner&&scopes.get(owner).has(n.func.id))||!builtins.has(n.func.id)&&!functions.has(n.func.id)))reject();
  if(n.type==='Name'){const allowed=allowedScopes.get(owner||tree);if(!allowed.has(n.id))reject();if(builtins.has(n.id)&&!(parent?.type==='Call'&&parent.func===n))reject();if(functions.has(n.id)&&!(owner&&scopes.get(owner).has(n.id))&&!(parent?.type==='Call'&&parent.func===n))reject();}
 }
 const memory=pyBytes(source)+wire(tree);pyBound('memory',memory);
 return {tree,functions,scopes,memory,metrics:{...metrics,nodes,depth:maxDepth},compile_ms:performance.now()-started};
}
class Returned{constructor(result){this.result=result;}}
export class PythonMachine{
 constructor(program,{overrides={},trace=true}={}){
  this.started=performance.now()-program.compile_ms;
  this.program=program;this.overrides=overrides;this.globals=new Map([...program.scopes.get(program.tree)].sort().map(n=>[n,null]));this.frames=[];this.defined=new Map();this.scopeStrings=0;this.scopeMemory=32;for(const n of this.globals.keys()){this.scopeStrings+=n.length;this.scopeMemory+=5+n.length;}
  this.stdout=[];this.outputs=[];this.writes=[];this.executed={};this.executedSize=2;this.conditionsSize=2;this.steps=0;this.iterations=0;this.auditBytes=2;this.conditions=new Set();this.inputCache=new Map();
  this.pureLenHeap=null;this.collectionMetadata=new WeakMap();this.nextObject=0;this.trace=[];this.traceBytes=0;this.traceEnabled=trace;this.temporaries=[];this.iterables=[];this.loopDepth=0;this.fuel(program.metrics.nodes);this.heap();
 }
 fuel(amount=1){this.steps+=amount;pyBound('steps',this.steps);const elapsed=performance.now()-this.started;if(elapsed>50){const e=new PythonModelError('complexity');e.resource='fixture_ms';e.value=elapsed;e.limit=50;throw e;}}
 scalar(data,deps=EMPTY,operations=EMPTY){
  const tag=data===null?'none':typeof data==='boolean'?'bool':typeof data==='number'?'int':typeof data==='string'?'str':null;
  if(!tag)reject('runtime');if(tag==='int'){if(!Number.isInteger(data))reject('runtime');pyBound('integer',Math.abs(data));if(Object.is(data,-0))data=0;}
  if(tag==='str'){for(const c of data){const p=c.codePointAt(0);if(p>=0xd800&&p<=0xdfff||p<32&&c!=='\n'||p>=127&&p<=159||p>=0x202a&&p<=0x202e||p>=0x2066&&p<=0x2069)reject();}pyBound('string',pyChars(data));pyBound('string_bytes',pyBytes(data));}
  return value(tag,data,deps,operations);
 }
 collection(tag,items,deps=EMPTY,operations=EMPTY){
  pyBound('collection',tag==='range'?items[3]:items.length);
  const obj={identifier:++this.nextObject,tag,items};this.ownElements(obj);const v=value(tag,obj,deps,operations);this.heap([v]);return v;
 }
 ownElements(obj){if(obj.tag==='range')return;for(const v of obj.tag==='list'?obj.items:obj.items.map(([,v])=>v)){if(v.owner&&v.owner!==obj.identifier)throw Error('Scalar allocation owner invariant');v.owner=obj.identifier;}}
 heap(extra=[],replacements=null){
  const pending=[],seen=new Set(),seenValues=new Set();
  for(const v of this.globals.values())if(v)pending.push(v);for(const f of this.frames)for(const v of f.values())if(v)pending.push(v);
  for(const v of this.inputCache.values())pending.push(v);for(const group of [this.outputs,this.temporaries,this.iterables,extra])for(const v of group)pending.push(v);
  let strings=this.scopeStrings,slots=0,memory=this.scopeMemory+4*(this.temporaries.length+this.iterables.length+this.inputCache.size+this.outputs.length)+this.executedSize+this.conditionsSize;
  const collections=[],ownedRoots=new Map();
  for(const v of pending){if(seenValues.has(v))continue;seenValues.add(v);
   if(['str','int','bool','none'].includes(v.tag)){memory+=v.logicalSize;strings+=v.stringBytes;if(v.owner){let group=ownedRoots.get(v.owner);if(!group)ownedRoots.set(v.owner,group=[]);group.push(v);}}
   else collections.push(v);
  }
  while(collections.length){const v=collections.pop();memory+=v.logicalSize+4;const obj=v.data;if(seen.has(obj.identifier))continue;seen.add(obj.identifier);pyBound('objects',seen.size);const items=replacements?.get(obj.identifier)||obj.items;
    if(obj.tag==='range'){slots+=3;memory+=32;}
    else{
     let meta=this.collectionMetadata.get(obj);
     if(!meta||meta.items!==items){
      const values=new Map((obj.tag==='list'?items:items.map(([,v])=>v)).map(v=>[v,v]));
      const keyBytes=obj.tag==='dict'?items.reduce((n,[k])=>n+pyBytes(k),0):0;
      meta={items,values,keyBytes,slots:items.length*(obj.tag==='dict'?2:1),base:32+items.length*(obj.tag==='dict'?6:4)+keyBytes,
       memory:[...values.keys()].reduce((n,v)=>n+v.logicalSize,0),strings:[...values.keys()].reduce((n,v)=>n+v.stringBytes,0)};
      if(items===obj.items)this.collectionMetadata.set(obj,meta);
     }
     slots+=meta.slots;strings+=meta.keyBytes+meta.strings;memory+=meta.base+meta.memory;
     const overlaps=items===obj.items?(ownedRoots.get(obj.identifier)||[]):[...meta.values.keys()].filter(v=>seenValues.has(v));
     for(const v of overlaps)if(meta.values.has(v)){memory-=v.logicalSize;strings-=v.stringBytes;}
    }
  }pyBound('slots',slots);pyBound('live_bytes',strings);pyBound('memory',this.program.memory+memory+this.traceBytes+this.auditBytes);this.lastHeapStrings=strings;return memory;
 }
 lookup(name){const local=this.frames.at(-1),v=local?.has(name)?local.get(name):this.globals.get(name);if(!v)reject('runtime');return value(v.tag,v.data,merge(v.deps,[name]),v.operations,v.encodedSize);}
 store(name,v){this.pureLenHeap=null;const scope=this.frames.at(-1)||this.globals;if(!scope.has(name)||builtins.has(name)||!this.frames.length&&this.program.functions.has(name))reject();const old=scope.get(name);scope.set(name,v);let measured;try{measured=this.heap();}catch(e){scope.set(name,old);throw e;}
  this.audit({kind:'name',name,deps:[...v.deps].sort(),operations:[...v.operations].sort()},null,measured);
 }
 audit(event,replacements=null,measured=null){const projected=this.auditBytes+wire(event)+(this.writes.length?1:0);pyBound('memory',this.program.memory+(measured??this.heap([],replacements))+this.traceBytes+projected);this.writes.push(event);this.auditBytes=projected;}
 integer(v){if(v.tag!=='int')reject('runtime');return v.data;}
 boolean(v){if(v.tag!=='bool')reject('runtime');return v.data;}
 hold(nodes,callback){const base=this.temporaries.length,values=[];try{
  const constants=nodes.every(n=>n.type==='Constant');let projected=constants?this.heap():0,strings=this.lastHeapStrings;
  for(const n of nodes){const v=this.evaluate(n);if(constants){projected+=4+v.logicalSize;strings+=v.stringBytes;pyBound('live_bytes',strings);pyBound('memory',this.program.memory+projected+this.traceBytes+this.auditBytes);}
   values.push(v);this.temporaries.push(v);if(!constants)this.heap();}return callback(values);
 }finally{this.temporaries.length=base;}}
 plain(v){this.fuel();if(['int','bool','str','none'].includes(v.tag)){if(v.tag==='str')this.fuel(pyChars(v.data));return v.data;}
  if(v.tag==='list')return v.data.items.map(x=>this.plain(x));if(v.tag==='dict')return {dict:v.data.items.map(([k,x])=>{this.fuel(pyChars(k));return [k,this.plain(x)];})};return {range:v.data.items.slice(0,3)};
 }
 snapshot(returned=null){
  const sized=v=>{if(['str','int','bool','none'].includes(v.tag))return v.encodedSize;if(v.tag==='range')return wire({range:v.data.items.slice(0,3)});let size=v.tag==='list'?2:11;v.data.items.forEach((item,i)=>{size+=(i?1:0)+(v.tag==='list'?sized(item):3+wire(item[0])+sized(item[1]));pyBound('wire',size);});return size;};
  const mapping=pairs=>{let size=2;[...pairs].forEach(([name,v],i)=>{size+=(i?1:0)+wire(name)+1+sized(v);pyBound('wire',size);});return size;};
  const globalsSize=mapping([...this.globals].filter(([,v])=>v)),localValues=[...(this.frames.at(-1)||[])].filter(([,v])=>v&&['int','str','bool'].includes(v.tag)),localsSize=mapping(localValues),stdoutSize=2+this.outputs.reduce((n,v)=>n+sized(v),0)+Math.max(0,this.outputs.length-1),returnSize=returned?sized(returned):4;
  const projected=wire({stdout:[],values:{},locals:{},returned:null})-10+globalsSize+localsSize+stdoutSize+returnSize;
  const visible=this.stdout.reduce((n,v)=>n+pyBytes(v===true?'True':v===false?'False':String(v))+1,0)+globalsSize+localsSize+(returned?returnSize:0);
  pyBound('output',visible);pyBound('wire',projected);pyBound('memory',this.program.memory+this.heap(returned?[returned]:[])+projected+this.traceBytes+this.auditBytes);
  const values=Object.fromEntries([...this.globals].filter(([,v])=>v).map(([k,v])=>{this.fuel(pyChars(k));return [k,this.plain(v)];})),stdout=this.outputs.map(v=>this.plain(v));
  const locals=Object.fromEntries([...(this.frames.at(-1)||[])].filter(([,v])=>v&&['int','str','bool'].includes(v.tag)).map(([k,v])=>{this.fuel(pyChars(k));return [k,this.plain(v)];}));
  const result={stdout,values,locals,returned:returned?this.plain(returned):null};
  if(wire(result)!==projected)throw Error('Public Python wire accounting mismatch');return result;
 }
 capture(returned=null){const result=this.snapshot(returned);if(this.traceEnabled){pyBound('snapshots',this.trace.length+1);const size=wire(result);pyBound('trace',this.traceBytes+size);pyBound('memory',this.program.memory+this.heap(returned?[returned]:[])+this.traceBytes+size*2+this.auditBytes);this.trace.push(result);this.traceBytes+=size;}return result;}
 evaluate(n){
  this.fuel();switch(n.type){
   case 'Constant':return this.scalar(n.value);
   case 'Name':return this.lookup(n.id);
   case 'List':return this.hold(n.elts,values=>{if(new Set(values.map(v=>v.tag)).size>1||values.some(v=>!['str','int','bool'].includes(v.tag)))reject();return this.collection('list',values);});
   case 'Dict':return this.hold(n.keys.flatMap((k,i)=>[k,n.values[i]]),items=>{const entries=[];for(let i=0;i<items.length;i+=2){const k=items[i],v=items[i+1];if(k.tag!=='str'||v.tag!=='int'||entries.some(([key])=>key===k.data))reject();entries.push([k.data,v]);}return this.collection('dict',entries);});
   case 'UnaryOp':{const v=this.evaluate(n.operand),result=n.op.type==='Not'?!this.boolean(v):this.integer(v)*(n.op.type==='USub'?-1:1);return this.scalar(result,v.deps,merge(v.operations,[n.op.type]));}
   case 'BinOp':return this.hold([n.left,n.right],([left,right])=>{
    const a=this.integer(left),b=this.integer(right),op=n.op.type;this.fuel();
    if(['FloorDiv','Mod'].includes(op)&&b===0)reject('runtime');let result;
    if(op==='Add')result=a+b;else if(op==='Sub')result=a-b;
    else if(op==='Mult'){if(a&&Math.abs(b)>Math.floor(PY_LIMITS.integer/Math.abs(a)))reject('complexity');result=a*b;}
    else if(op==='FloorDiv')result=Math.floor(a/b);else if(op==='Mod')result=a-Math.floor(a/b)*b;else reject();
    return this.scalar(result,merge(left.deps,right.deps),merge(left.operations,right.operations,[op]));
   });
   case 'BoolOp':{let deps=EMPTY,operations=EMPTY,result;for(const p of n.values){const v=this.evaluate(p);result=this.boolean(v);deps=merge(deps,v.deps);operations=merge(operations,v.operations);if(n.op.type==='And'&&!result||n.op.type==='Or'&&result)break;}return this.scalar(result,deps,merge(operations,[n.op.type]));}
   case 'Compare':{
    const base=this.temporaries.length;try{let left=this.evaluate(n.left),deps=left.deps,operations=left.operations,result;this.temporaries.push(left);this.heap();
    for(let i=0;i<n.ops.length;i++){const right=this.evaluate(n.comparators[i]),op=n.ops[i].type;this.temporaries.push(right);this.heap();deps=merge(deps,right.deps);operations=merge(operations,right.operations,[op]);this.fuel();
     if(['In','NotIn'].includes(op)){this.mark('Membership');
      let found=false;
      if(right.tag==='dict'&&left.tag==='str'){for(const[k]of right.data.items){this.fuel(pyChars(k)+pyChars(left.data)+1);if(k===left.data){found=true;break;}}}
      else if(right.tag==='list'&&['str','int','bool'].includes(left.tag)){for(const v of right.data.items){if(v.tag!==left.tag)reject('runtime');this.fuel(1+(v.tag===left.tag&&v.tag==='str'?pyChars(v.data)+pyChars(left.data):0));if(v.tag===left.tag&&v.data===left.data){found=true;break;}}}
      else if(right.tag==='str'&&left.tag==='str'){this.fuel(pyChars(left.data)+pyChars(right.data));found=right.data.includes(left.data);}else reject('runtime');result=op==='NotIn'?!found:found;
     }else{
      if(left.tag!==right.tag||!['str','int','bool'].includes(left.tag))reject('runtime');let order;
      if(left.tag==='str'){this.fuel(pyChars(left.data)+pyChars(right.data));const a=[...left.data].map(c=>c.codePointAt(0)),b=[...right.data].map(c=>c.codePointAt(0));order=0;for(let j=0;j<Math.min(a.length,b.length);j++)if(a[j]!==b[j]){order=a[j]<b[j]?-1:1;break;}if(!order)order=Math.sign(a.length-b.length);}
      else order=left.data===right.data?0:left.data<right.data?-1:1;
      result=op==='Eq'?order===0:op==='NotEq'?order!==0:op==='Lt'?order<0:op==='LtE'?order<=0:op==='Gt'?order>0:order>=0;
     }if(!result)break;left=right;this.temporaries.splice(base,this.temporaries.length-base,left);
    }return this.scalar(result,deps,operations);}finally{this.temporaries.length=base;}
   }
   case 'Subscript':return this.hold([n.value,n.slice],([obj,key])=>this.read(obj,key));
   case 'Call':return this.call(n);
   default:reject();
  }
 }
 read(obj,key,fallback=null){this.fuel();let v;
  if(obj.tag==='list'&&key.tag==='int'){let i=key.data;if(i<0)i+=obj.data.items.length;if(i<0||i>=obj.data.items.length)reject('runtime');v=obj.data.items[i];}
  else if(obj.tag==='dict'&&key.tag==='str'){for(const[k,x]of obj.data.items){this.fuel(1+pyChars(k)+pyChars(key.data));if(k===key.data){v=x;break;}}if(!v){if(!fallback)reject('runtime');v=fallback;}}
  else reject('runtime');return value(v.tag,v.data,merge(v.deps,obj.deps,key.deps),merge(v.operations,obj.operations,key.operations,['Subscript']),v.encodedSize);
 }
 call(n){return this.hold(n.args,args=>this.callValues(n,args));}
 callValues(n,args){
  if(n.func.type==='Attribute'){this.mark('Get');const obj=this.lookup(n.func.value.id);if(obj.tag!=='dict'||args.length!==2||args[0].tag!=='str'||args[1].tag!=='int')reject('runtime');return this.read(obj,args[0],args[1]);}
  const name=n.func.id;
  if(name==='print'){if(args.length!==1||!['str','int','bool'].includes(args[0].tag))reject();pyBound('stdout',this.stdout.length+1);const v=args[0];pyBound('output',[...this.stdout,v.data].reduce((n,x)=>n+pyBytes(x===true?'True':x===false?'False':String(x))+1,0));pyBound('memory',this.program.memory+this.heap([v])+this.traceBytes+this.auditBytes+4);this.stdout.push(v.data);this.outputs.push(v);return this.scalar(null);}
  if(name==='len'){if(args.length!==1||!['str','list','dict','range'].includes(args[0].tag))reject('runtime');const v=args[0],size=v.tag==='str'?pyChars(v.data):v.tag==='range'?v.data.items[3]:v.data.items.length;return this.scalar(size,v.deps,merge(v.operations,['len']));}
  if(name==='range'){if(args.length<1||args.length>3)reject();const nums=args.map(v=>this.integer(v)),[start,stop,step]=nums.length===1?[0,nums[0],1]:nums.length===2?[nums[0],nums[1],1]:nums;if(!step)reject('runtime');const length=step>0?Math.max(0,Math.floor((stop-start+step-1)/step)):Math.max(0,Math.floor((start-stop-step-1)/(-step)));pyBound('collection',length);return this.collection('range',[start,stop,step,length],merge(...args.map(v=>v.deps)),merge(...args.map(v=>v.operations),['range']));}
  return this.invoke(name,args);
 }
 invoke(name,args){this.pureLenHeap=null;const fn=this.defined.get(name);if(!fn||fn.args.args.length!==args.length)reject('runtime');pyBound('calls',this.frames.length+1);
  const frame=new Map([...this.program.scopes.get(fn)].sort().map(n=>[n,null]));fn.args.args.forEach((p,i)=>frame.set(p.arg,args[i]));let strings=0,bytes=32;for(const key of frame.keys()){strings+=key.length;bytes+=5+key.length;}this.frames.push(frame);this.scopeStrings+=strings;this.scopeMemory+=bytes;
  try{this.heap();this.block(fn.body);}catch(e){if(e instanceof Returned)return e.result;throw e;}finally{this.frames.pop();this.pureLenHeap=null;this.scopeStrings-=strings;this.scopeMemory-=bytes;}return this.scalar(null);
 }
 block(body){for(const statement of body)this.statement(statement);}
 mark(kind){const old=this.executed[kind]||0;this.executedSize+=old?String(old+1).length-String(old).length:kind.length+4+(Object.keys(this.executed).length?1:0);this.executed[kind]=old+1;}
 statement(n){this.fuel();this.mark(n.type);
  if(n.type==='Expr'&&n.value.type==='Call'&&n.value.func.type==='Name'&&n.value.func.id==='len'&&n.value.args.length===1&&n.value.args[0].type==='Constant'&&typeof n.value.args[0].value==='string'){
   // Pure discarded primitive: preserve exact Call/Constant fuel and quota
   // projections while avoiding an unobservable boxed return allocation.
   this.fuel();this.fuel();const s=n.value.args[0].value,count=s===''?0:pyChars(s),bytes=s===''?0:pyBytes(s),encoded=s===''?2:wire(s);
   pyBound('string',count);pyBound('string_bytes',bytes);
   if(!this.pureLenHeap){const base=this.heap();this.pureLenHeap={structural:base-this.executedSize-this.conditionsSize,strings:this.lastHeapStrings};}
   pyBound('live_bytes',this.pureLenHeap.strings+bytes);pyBound('memory',this.program.memory+this.pureLenHeap.structural+this.executedSize+this.conditionsSize+4+16+encoded+this.traceBytes+this.auditBytes);pyBound('integer',count);return;
  }
  this.pureLenHeap=null;
  switch(n.type){
   case 'FunctionDef':this.defined.set(n.name,n);return;
   case 'Assign':{const t=n.targets[0];if(t.type==='Name'){const v=!this.frames.length&&Object.hasOwn(this.overrides,t.id)?this.input(this.overrides[t.id],t.id):this.evaluate(n.value);this.store(t.id,v);return;}
    return this.hold([n.value,t.value,t.slice],([v,obj,index])=>{if(this.frames.length&&[...this.globals.values()].some(v=>v&&['list','dict'].includes(v.tag)&&v.data===obj.data))reject();let key;const items=['list','dict'].includes(obj.tag)?[...obj.data.items]:[];
    if(obj.tag==='list'&&index.tag==='int'){let i=index.data;if(i<0)i+=obj.data.items.length;if(i<0||i>=obj.data.items.length||!['str','int','bool'].includes(v.tag)||obj.data.items.length&&obj.data.items[0].tag!==v.tag)reject('runtime');items[i]=v;key=i;}
    else if(obj.tag==='dict'&&index.tag==='str'&&v.tag==='int'){key=index.data;const indexOld=obj.data.items.findIndex(([k])=>k===key);if(indexOld<0){pyBound('collection',obj.data.items.length+1);items.push([key,v]);}else items[indexOld]=[key,v];}else reject('runtime');
    this.audit({kind:'index',identifier:obj.data.identifier,key},new Map([[obj.data.identifier,items]]));obj.data.items=items;this.ownElements(obj.data);return;});
   }
   case 'AugAssign':{const a=this.lookup(n.target.id),b=this.evaluate(n.value);this.store(n.target.id,this.scalar(this.integer(a)+this.integer(b),merge(a.deps,b.deps),merge(a.operations,b.operations,['Add'])));return;}
   case 'Expr':if(n.value.type!=='Call')reject();this.evaluate(n.value);return;
   case 'If':{const c=this.evaluate(n.test);for(const name of c.deps)if(!this.conditions.has(name)){this.conditionsSize+=name.length+2+(this.conditions.size?1:0);this.conditions.add(name);}this.block(this.boolean(c)?n.body:n.orelse);return;}
   case 'For':{pyBound('loop_depth',this.loopDepth+1);this.loopDepth++;try{const iterable=this.evaluate(n.iter);if(!['list','range'].includes(iterable.tag))reject('runtime');this.iterables.push(iterable);try{const count=iterable.tag==='list'?iterable.data.items.length:iterable.data.items[3];pyBound('collection',count);
    for(let i=0;i<count;i++){pyBound('iterations',this.iterations+1);this.iterations++;this.fuel();const v=iterable.tag==='list'?iterable.data.items[i]:this.scalar(iterable.data.items[0]+i*iterable.data.items[2]);this.store(n.target.id,v);this.block(n.body);if(this.traceEnabled)this.capture();}}finally{this.iterables.pop();}}finally{this.loopDepth--;}return;}
   case 'Return':throw new Returned(n.value?this.evaluate(n.value):this.scalar(null));
   default:reject();
  }
 }
 input(raw,name){this.pureLenHeap=null;this.fuel();const deps=new Set([name]);if(raw&&typeof raw==='object'&&this.inputCache.has(raw)){const old=this.inputCache.get(raw);return value(old.tag,old.data,merge(old.deps,deps),old.operations);}
  if(Array.isArray(raw)){pyBound('collection',raw.length);if(new Set(raw.map(v=>typeof v)).size>1||raw.some(v=>!['string','number','boolean'].includes(typeof v)))reject('runtime');this.fuel(raw.length+raw.reduce((n,v)=>n+(typeof v==='string'?pyChars(v):0),0));const v=this.collection('list',raw.map(v=>this.scalar(v,deps)),deps);this.inputCache.set(raw,v);return v;}
  if(raw&&typeof raw==='object'){const entries=Object.entries(raw);pyBound('collection',entries.length);this.fuel(entries.length+entries.reduce((n,[k])=>n+pyChars(k),0));for(const[k,v]of entries){this.scalar(k);if(typeof v!=='number'||!Number.isInteger(v))reject('runtime');}const v=this.collection('dict',entries.map(([k,v])=>[k,this.scalar(v,deps)]),deps);this.inputCache.set(raw,v);return v;}if(typeof raw==='string')this.fuel(pyChars(raw));return this.scalar(raw,deps);}
 start(){this.block(this.program.tree.body);return this;}
}
export function runPythonModel(mission,source,{overrides={},arguments:args=null,trace=true}={}){
 const program=compilePython(mission,source),machine=new PythonMachine(program,{overrides,trace}).start();
 const returned=args?machine.invoke('plan_trip',args.map((v,i)=>machine.input(v,`arg${i}`))):null;
 const snapshot=machine.capture(returned);return {snapshot,trace:machine.trace,steps:machine.steps,iterations:machine.iterations,metrics:program.metrics};
}
