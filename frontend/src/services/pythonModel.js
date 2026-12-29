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
const merge=(...sets)=>new Set(sets.flatMap(x=>[...x]));
const value=(tag,data,deps=new Set(),operations=new Set(),encodedSize=null)=>({tag,data,deps,operations,encodedSize:encodedSize??(['str','int','bool','none'].includes(tag)?pyBytes(JSON.stringify(data)):0)});
const wire=v=>pyBytes(JSON.stringify(v));
export function compilePython(mission,source,{general=false}={}){
 if(!/^python-0[2-7]$/.test(mission))reject();
 let tree;try{tree=parsePythonCst(source);}catch(e){if(e instanceof PythonModelError)throw e;reject(e.message==='unsupported'?'unsupported':'syntax');}
 const number=Number(mission.at(-1)),functions=new Map(),scopes=new Map([[tree,new Set()]]),calls=new Map();
 let statements=0,nodes=0,maxDepth=0;
 function walk(n,owner=null,loops=0,parent=null,depth=1){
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
 function references(n,owner=null,parent=null){if(n.type==='FunctionDef'){for(const c of n.body)references(c,n,n);return;}
  if(n.type==='Name'){const allowed=new Set([...scopes.get(tree),...builtins,...(owner?scopes.get(owner):[])]);if(!allowed.has(n.id))reject();if(builtins.has(n.id)&&!(parent?.type==='Call'&&parent.func===n))reject();}
  for(const c of children(n))references(c,owner,n);
 }references(tree);
 const stack=[[tree,null]];while(stack.length){const[n,parent]=stack.pop();if(n.type==='Call'&&n.func.type==='Name'&&!builtins.has(n.func.id)&&!functions.has(n.func.id))reject();if(n.type==='Name'&&functions.has(n.id)&&!(parent?.type==='Call'&&parent.func===n))reject();for(const c of children(n))stack.push([c,n]);}
 const memory=pyBytes(source)+wire(tree);pyBound('memory',memory);
 return {tree,functions,scopes,memory,metrics:{...pythonPreflight(source),nodes,depth:maxDepth}};
}
class Returned{constructor(result){this.result=result;}}
export class PythonMachine{
 constructor(program,{overrides={},trace=true}={}){
  this.program=program;this.overrides=overrides;this.globals=new Map([...program.scopes.get(program.tree)].sort().map(n=>[n,null]));this.frames=[];this.defined=new Map();
  this.stdout=[];this.outputs=[];this.writes=[];this.executed={};this.steps=0;this.iterations=0;this.auditBytes=2;this.conditions=new Set();this.inputCache=new Map();
  this.nextObject=0;this.trace=[];this.traceBytes=0;this.traceEnabled=trace;this.temporaries=[];this.iterables=[];this.loopDepth=0;this.fuel(program.metrics.nodes);this.heap();
 }
 fuel(amount=1){this.steps+=amount;pyBound('steps',this.steps);}
 scalar(data,deps=new Set(),operations=new Set()){
  const tag=data===null?'none':typeof data==='boolean'?'bool':typeof data==='number'?'int':typeof data==='string'?'str':null;
  if(!tag)reject('runtime');if(tag==='int'){if(!Number.isInteger(data))reject('runtime');pyBound('integer',Math.abs(data));if(Object.is(data,-0))data=0;}
  if(tag==='str'){for(const c of data){const p=c.codePointAt(0);if(p>=0xd800&&p<=0xdfff)reject();}pyBound('string',pyChars(data));pyBound('string_bytes',pyBytes(data));}
  return value(tag,data,deps,operations);
 }
 collection(tag,items,deps=new Set(),operations=new Set()){
  pyBound('collection',tag==='range'?items[3]:items.length);
  const v=value(tag,{identifier:++this.nextObject,tag,items},deps,operations);this.heap([v]);return v;
 }
 heap(extra=[],replacements=null){
  const pending=[...this.globals.values()].filter(Boolean).concat(this.frames.flatMap(f=>[...f.values()].filter(Boolean)),[...this.inputCache.values()],this.outputs,this.temporaries,this.iterables,extra),seen=new Set(),seenValues=new Set(),groups=[this.globals,...this.frames];
  let strings=groups.reduce((sum,g)=>sum+[...g.keys()].reduce((n,k)=>n+pyBytes(k),0),0),slots=0,memory=32*groups.length+groups.reduce((sum,g)=>sum+[...g.keys()].reduce((n,k)=>n+5+pyBytes(k),0),0)+4*(this.temporaries.length+this.iterables.length+this.inputCache.size+this.outputs.length)+wire(this.executed)+wire([...this.conditions].sort());
  while(pending.length){const v=pending.pop();if(seenValues.has(v))continue;seenValues.add(v);memory+=16+[...v.deps,...v.operations].reduce((n,s)=>n+1+pyBytes(s),0);
   if(v.tag==='str'){strings+=pyBytes(v.data);memory+=v.encodedSize;}
   else if(['int','bool','none'].includes(v.tag))memory+=v.encodedSize;
   else{memory+=4;const obj=v.data;if(seen.has(obj.identifier))continue;seen.add(obj.identifier);pyBound('objects',seen.size);const items=replacements?.get(obj.identifier)||obj.items;
    if(obj.tag==='list'){slots+=items.length;memory+=4*items.length;pending.push(...items);}
    else if(obj.tag==='dict'){slots+=items.length*2;strings+=items.reduce((n,[k])=>n+pyBytes(k),0);memory+=items.reduce((n,[k])=>n+6+pyBytes(k),0);pending.push(...items.map(([,v])=>v));}
    else slots+=3;memory+=32;
   }
   pyBound('slots',slots);pyBound('live_bytes',strings);pyBound('memory',this.program.memory+memory+this.traceBytes+this.auditBytes);
  }pyBound('live_bytes',strings);pyBound('memory',this.program.memory+memory+this.traceBytes+this.auditBytes);return memory;
 }
 lookup(name){const local=this.frames.at(-1),v=local?.has(name)?local.get(name):this.globals.get(name);if(!v)reject('runtime');return value(v.tag,v.data,merge(v.deps,[name]),v.operations,v.encodedSize);}
 store(name,v){const scope=this.frames.at(-1)||this.globals;if(!scope.has(name)||builtins.has(name)||this.program.functions.has(name))reject();const old=scope.get(name);scope.set(name,v);try{this.heap();}catch(e){scope.set(name,old);throw e;}
  this.audit({kind:'name',name,deps:[...v.deps].sort(),operations:[...v.operations].sort()});
 }
 audit(event,replacements=null){const projected=this.auditBytes+wire(event)+(this.writes.length?1:0);pyBound('memory',this.program.memory+this.heap([],replacements)+this.traceBytes+projected);this.writes.push(event);this.auditBytes=projected;}
 integer(v){if(v.tag!=='int')reject('runtime');return v.data;}
 boolean(v){if(v.tag!=='bool')reject('runtime');return v.data;}
 hold(nodes,callback){const base=this.temporaries.length,values=[];try{for(const n of nodes){const v=this.evaluate(n);values.push(v);this.temporaries.push(v);this.heap();}return callback(values);}finally{this.temporaries.length=base;}}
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
   case 'BinOp':{
    const left=this.evaluate(n.left),right=this.evaluate(n.right),a=this.integer(left),b=this.integer(right),op=n.op.type;this.fuel();
    if(['FloorDiv','Mod'].includes(op)&&b===0)reject('runtime');let result;
    if(op==='Add')result=a+b;else if(op==='Sub')result=a-b;
    else if(op==='Mult'){if(a&&Math.abs(b)>Math.floor(PY_LIMITS.integer/Math.abs(a)))reject('complexity');result=a*b;}
    else if(op==='FloorDiv')result=Math.floor(a/b);else if(op==='Mod')result=a-Math.floor(a/b)*b;else reject();
    return this.scalar(result,merge(left.deps,right.deps),merge(left.operations,right.operations,[op]));
   }
   case 'BoolOp':{let deps=new Set(),operations=new Set(),result;for(const p of n.values){const v=this.evaluate(p);result=this.boolean(v);deps=merge(deps,v.deps);operations=merge(operations,v.operations);if(n.op.type==='And'&&!result||n.op.type==='Or'&&result)break;}return this.scalar(result,deps,merge(operations,[n.op.type]));}
   case 'Compare':{
    let left=this.evaluate(n.left),deps=left.deps,operations=left.operations,result;
    for(let i=0;i<n.ops.length;i++){const right=this.evaluate(n.comparators[i]),op=n.ops[i].type;deps=merge(deps,right.deps);operations=merge(operations,right.operations,[op]);this.fuel();
     if(['In','NotIn'].includes(op)){
      let found=false;
      if(right.tag==='dict'&&left.tag==='str'){for(const[k]of right.data.items){this.fuel(pyChars(k)+pyChars(left.data)+1);if(k===left.data){found=true;break;}}}
      else if(right.tag==='list'&&['str','int','bool'].includes(left.tag)){for(const v of right.data.items){if(v.tag!==left.tag)reject('runtime');this.fuel(1+(v.tag===left.tag&&v.tag==='str'?pyChars(v.data)+pyChars(left.data):0));if(v.tag===left.tag&&v.data===left.data){found=true;break;}}}
      else if(right.tag==='str'&&left.tag==='str'){this.fuel(pyChars(left.data)+pyChars(right.data));found=right.data.includes(left.data);}else reject('runtime');result=op==='NotIn'?!found:found;
     }else{
      if(left.tag!==right.tag||!['str','int','bool'].includes(left.tag))reject('runtime');let order;
      if(left.tag==='str'){this.fuel(pyChars(left.data)+pyChars(right.data));const a=[...left.data].map(c=>c.codePointAt(0)),b=[...right.data].map(c=>c.codePointAt(0));order=0;for(let j=0;j<Math.min(a.length,b.length);j++)if(a[j]!==b[j]){order=a[j]<b[j]?-1:1;break;}if(!order)order=Math.sign(a.length-b.length);}
      else order=left.data===right.data?0:left.data<right.data?-1:1;
      result=op==='Eq'?order===0:op==='NotEq'?order!==0:op==='Lt'?order<0:op==='LtE'?order<=0:op==='Gt'?order>0:order>=0;
     }if(!result)break;left=right;
    }return this.scalar(result,deps,operations);
   }
   case 'Subscript':return this.read(this.evaluate(n.value),this.evaluate(n.slice));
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
  if(n.func.type==='Attribute'){const obj=this.lookup(n.func.value.id);if(obj.tag!=='dict'||args.length!==2||args[0].tag!=='str'||args[1].tag!=='int')reject('runtime');return this.read(obj,args[0],args[1]);}
  const name=n.func.id;
  if(name==='print'){if(args.length!==1||!['str','int','bool'].includes(args[0].tag))reject();pyBound('stdout',this.stdout.length+1);const v=args[0];pyBound('output',[...this.stdout,v.data].reduce((n,x)=>n+pyBytes(x===true?'True':x===false?'False':String(x))+1,0));pyBound('memory',this.program.memory+this.heap([v])+this.traceBytes+this.auditBytes+4);this.stdout.push(v.data);this.outputs.push(v);return this.scalar(null);}
  if(name==='len'){if(args.length!==1||!['str','list','dict','range'].includes(args[0].tag))reject('runtime');const v=args[0],size=v.tag==='str'?pyChars(v.data):v.tag==='range'?v.data.items[3]:v.data.items.length;return this.scalar(size,v.deps,merge(v.operations,['len']));}
  if(name==='range'){if(args.length<1||args.length>3)reject();const nums=args.map(v=>this.integer(v)),[start,stop,step]=nums.length===1?[0,nums[0],1]:nums.length===2?[nums[0],nums[1],1]:nums;if(!step)reject('runtime');const length=step>0?Math.max(0,Math.floor((stop-start+step-1)/step)):Math.max(0,Math.floor((start-stop-step-1)/(-step)));pyBound('collection',length);return this.collection('range',[start,stop,step,length],merge(...args.map(v=>v.deps)),merge(...args.map(v=>v.operations),['range']));}
  return this.invoke(name,args);
 }
 invoke(name,args){const fn=this.defined.get(name);if(!fn||fn.args.args.length!==args.length)reject('runtime');pyBound('calls',this.frames.length+1);
  const frame=new Map([...this.program.scopes.get(fn)].sort().map(n=>[n,null]));fn.args.args.forEach((p,i)=>frame.set(p.arg,args[i]));this.frames.push(frame);
  try{this.heap();this.block(fn.body);}catch(e){if(e instanceof Returned)return e.result;throw e;}finally{this.frames.pop();}return this.scalar(null);
 }
 block(body){for(const statement of body)this.statement(statement);}
 statement(n){this.fuel();this.executed[n.type]=(this.executed[n.type]||0)+1;
  switch(n.type){
   case 'FunctionDef':this.defined.set(n.name,n);return;
   case 'Assign':{const t=n.targets[0];const v=t.type==='Name'&&!this.frames.length&&Object.hasOwn(this.overrides,t.id)?this.input(this.overrides[t.id],t.id):this.evaluate(n.value);if(t.type==='Name'){this.store(t.id,v);return;}
    const obj=this.evaluate(t.value),index=this.evaluate(t.slice);if(this.frames.length&&[...this.globals.values()].some(v=>v&&['list','dict'].includes(v.tag)&&v.data===obj.data))reject();let key;const items=['list','dict'].includes(obj.tag)?[...obj.data.items]:[];
    if(obj.tag==='list'&&index.tag==='int'){let i=index.data;if(i<0)i+=obj.data.items.length;if(i<0||i>=obj.data.items.length||!['str','int','bool'].includes(v.tag)||obj.data.items.length&&obj.data.items[0].tag!==v.tag)reject('runtime');items[i]=v;key=i;}
    else if(obj.tag==='dict'&&index.tag==='str'&&v.tag==='int'){key=index.data;const indexOld=obj.data.items.findIndex(([k])=>k===key);if(indexOld<0){pyBound('collection',obj.data.items.length+1);items.push([key,v]);}else items[indexOld]=[key,v];}else reject('runtime');
    this.audit({kind:'index',identifier:obj.data.identifier,key},new Map([[obj.data.identifier,items]]));obj.data.items=items;return;
   }
   case 'AugAssign':{const a=this.lookup(n.target.id),b=this.evaluate(n.value);this.store(n.target.id,this.scalar(this.integer(a)+this.integer(b),merge(a.deps,b.deps),merge(a.operations,b.operations,['Add'])));return;}
   case 'Expr':if(n.value.type!=='Call')reject();this.evaluate(n.value);return;
   case 'If':{const c=this.evaluate(n.test);for(const name of c.deps)this.conditions.add(name);this.block(this.boolean(c)?n.body:n.orelse);return;}
   case 'For':{pyBound('loop_depth',this.loopDepth+1);this.loopDepth++;try{const iterable=this.evaluate(n.iter);if(!['list','range'].includes(iterable.tag))reject('runtime');this.iterables.push(iterable);try{const count=iterable.tag==='list'?iterable.data.items.length:iterable.data.items[3];pyBound('collection',count);
    for(let i=0;i<count;i++){pyBound('iterations',this.iterations+1);this.iterations++;this.fuel();const v=iterable.tag==='list'?iterable.data.items[i]:this.scalar(iterable.data.items[0]+i*iterable.data.items[2]);this.store(n.target.id,v);this.block(n.body);if(this.traceEnabled)this.capture();}}finally{this.iterables.pop();}}finally{this.loopDepth--;}return;}
   case 'Return':throw new Returned(n.value?this.evaluate(n.value):this.scalar(null));
   default:reject();
  }
 }
 input(raw,name){const deps=new Set([name]);if(raw&&typeof raw==='object'&&this.inputCache.has(raw)){const old=this.inputCache.get(raw);return value(old.tag,old.data,merge(old.deps,deps),old.operations);}
  if(Array.isArray(raw)){pyBound('collection',raw.length);if(new Set(raw.map(v=>typeof v)).size>1||raw.some(v=>!['string','number','boolean'].includes(typeof v)))reject('runtime');const v=this.collection('list',raw.map(v=>this.scalar(v,deps)),deps);this.inputCache.set(raw,v);return v;}
  if(raw&&typeof raw==='object'){const entries=Object.entries(raw);pyBound('collection',entries.length);for(const[k,v]of entries){this.scalar(k);if(typeof v!=='number'||!Number.isInteger(v))reject('runtime');}const v=this.collection('dict',entries.map(([k,v])=>[k,this.scalar(v,deps)]),deps);this.inputCache.set(raw,v);return v;}return this.scalar(raw,deps);}
 start(){this.block(this.program.tree.body);return this;}
}
export function runPythonModel(mission,source,{overrides={},arguments:args=null,trace=true}={}){
 const program=compilePython(mission,source),machine=new PythonMachine(program,{overrides,trace}).start();
 const returned=args?machine.invoke('plan_trip',args.map((v,i)=>machine.input(v,`arg${i}`))):null;
 const snapshot=machine.capture(returned);return {snapshot,trace:machine.trace,steps:machine.steps,iterations:machine.iterations,metrics:program.metrics};
}
