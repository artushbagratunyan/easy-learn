// Independent Acorn / typed data interpreter. Never evaluates source as host JS.
import { parse } from 'acorn';

export const JS_LIMITS = Object.freeze({ source:8192, tokens:1024, nesting:12, comments:1024, digits:6,
  nodes:512, depth:12, bindings:16, functions:4, parameters:2, statements:32,
  array:32, string:128, integer:1000000, steps:4096, calls:4, events:16,
  scenario_steps:65536, stdout:16, output:2048, listeners:1 });
export class ModelError extends Error { constructor(kind='unsupported') { super(kind); this.kind=kind; } }
const reject = (kind='unsupported') => { throw new ModelError(kind); };
export function jsBound(name,value) { if(value>JS_LIMITS[name])reject('complexity'); return value; }
const bytes = value => new TextEncoder().encode(value).length;
const chars = value => [...value].length;
const banned = new Set(['__proto__','prototype','constructor','window','parent','globalThis','self','eval','Function',
  'fetch','XMLHttpRequest','WebSocket','localStorage','sessionStorage','location','navigator','this','undefined','NaN','Infinity','arguments']);
const members = new Set(['length','value','textContent','log','querySelector','addEventListener','indexOf','filter','join','includes']);
const outsideKeywords=new Set(['import','export','await','yield','class','new','this','while','for','do','switch','try','throw','async','var','debugger','with','delete','typeof','void','in','instanceof','extends','super','break','continue']);
const shapes = Object.freeze({Program:['body'],VariableDeclaration:['declarations'],VariableDeclarator:['id','init'],
  Identifier:[],Literal:[],ArrayExpression:['elements'],ExpressionStatement:['expression'],AssignmentExpression:['left','right'],
  BinaryExpression:['left','right'],UnaryExpression:['argument'],IfStatement:['test','consequent','alternate'],BlockStatement:['body'],
  FunctionDeclaration:['id','params','body'],ReturnStatement:['argument'],CallExpression:['callee','arguments'],MemberExpression:['object','property']});
const id = node => node?.type==='Identifier' ? node.name : null;
const member = (node,name) => node?.type==='MemberExpression'&&!node.computed&&(name===undefined||id(node.property)===name);
const literal = (node,value) => node?.type==='Literal'&&typeof node.value===typeof value&&node.value===value;

export function jsPreflight(source) {
  if(typeof source!=='string')reject();
  jsBound('source',bytes(source));
  // TextEncoder replaces lone surrogates; do not let that hide invalid input.
  for(const c of source) { const n=c.codePointAt(0); if(n>=0xd800&&n<=0xdfff)reject(); }
  let i=0,tokens=0,comments=0;const stack=[],stream=[];
  while(i<source.length) {
    const c=source[i];
    if(' \t\r\n'.includes(c)) { i++;continue; }
    if(source.startsWith('//',i)||source.startsWith('/*',i)) {
      const start=i;
      if(source.startsWith('//',i)) { while(i<source.length&&!'\r\n\u2028\u2029'.includes(source[i]))i++; }
      else { const end=source.indexOf('*/',i+2);if(end<0)reject('syntax');i=end+2; }
      comments+=bytes(source.slice(start,i));jsBound('comments',comments);continue;
    }
    jsBound('tokens',++tokens);
    if(c==='"'||c==="'") {
      const quote=c;let length=0;i++;
      while(i<source.length&&source[i]!==quote) {
        if('\r\n'.includes(source[i]))reject('syntax');
        if(source.charCodeAt(i)<32||source.charCodeAt(i)===127)reject();
        if(source[i]==='\\') { i++;if(i>=source.length||!'\\"\''.includes(source[i]))reject(); }
        else if(source.codePointAt(i)>0xffff)i++;
        jsBound('string',++length);i++;
      }
      if(i===source.length)reject('syntax');i++;stream.push('@string');continue;
    }
    if(/[A-Za-z_$]/.test(c)) { const start=i;i++;while(i<source.length&&/[A-Za-z0-9_$]/.test(source[i]))i++;const word=source.slice(start,i);if(outsideKeywords.has(word))reject();stream.push(word);continue; }
    if(/[0-9]/.test(c)) {
      const start=i;while(i<source.length&&/[A-Za-z0-9._]/.test(source[i]))i++;
      const raw=source.slice(start,i);if(!/^[0-9]+$/.test(raw)||(raw.length>1&&raw[0]==='0'))reject();
      jsBound('digits',raw.length);stream.push('@number');continue;
    }
    const operator=['===','!==','>=','<=','+='].find(op=>source.startsWith(op,i));
    if(operator) { stream.push(operator);i+=operator.length;continue; }
    if(!'{}[]();,.=+-<>'.includes(c)||['++','--','=>','==','-=','<<','>>'].includes(source.slice(i,i+2)))reject();
    if('{[('.includes(c)) { stack.push(c);jsBound('nesting',stack.length); }
    else if('}])'.includes(c)&&(!stack.length||stack.pop()!==({'}':'{',']':'[',')':'('})[c]))reject('syntax');
    stream.push(c);i++;
  }
  if(stack.length)reject('syntax');
  let assignments=0;
  for(let j=0;j<stream.length;j++) {
    const token=stream[j];if(token===';')assignments=0;else if(['=','+='].includes(token)&&++assignments>1)reject();
    if(token==='-'&&stream.slice(Math.max(0,j-2),j+1).join(',')==='-,-,-')reject();
    if(token==='.'&&(j>=2&&stream[j-2]==='.'||j>0&&[')',']'].includes(stream[j-1])))reject();
  }
  return {tokens,comments};
}

function* walk(tree) {
  const queue=[[tree,1,null]];
  while(queue.length) {
    const [node,depth,parent]=queue.pop();
    if(!node||!Object.hasOwn(shapes,node.type))reject();
    yield [node,depth,parent];
    for(const key of [...shapes[node.type]].reverse()) {
      const child=node[key];if(child===null||child===undefined)continue;
      for(const item of (Array.isArray(child)?[...child]:[child]).reverse())queue.push([item,depth+1,node]);
    }
  }
}

export function compileJs(mission,source) {
  if(!/^javascript-0[2-7]$/.test(mission))reject();
  const metrics=jsPreflight(source),number=Number(mission.at(-1));let tree;
  try { tree=parse(source,{ecmaVersion:2022,sourceType:'script'}); }
  catch(error) { reject(error instanceof RangeError?'complexity':'syntax'); }
  const functions=new Map(),flat=[];let bindings=0,statements=0;
  for(const [n,depth,parent] of walk(tree)) {
    flat.push(n);jsBound('nodes',flat.length);jsBound('depth',depth);const kind=n.type;
    if(kind.endsWith('Statement')||['VariableDeclaration','FunctionDeclaration'].includes(kind))jsBound('statements',++statements);
    if(['VariableDeclaration','ExpressionStatement','ReturnStatement'].includes(kind)&&!source.slice(0,n.end).trimEnd().endsWith(';'))reject();
    if(kind==='Identifier') {
      if(!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(n.name)||banned.has(n.name))reject();
      if(['console','document'].includes(n.name)&&!(parent?.type==='MemberExpression'&&parent.object===n))reject();
    } else if(kind==='Literal') {
      if(!['string','number','boolean'].includes(typeof n.value)||n.regex||typeof n.value==='number'&&!Number.isInteger(n.value))reject();
      if(typeof n.value==='string')jsBound('string',chars(n.value));
      else if(typeof n.value==='number')jsBound('integer',Math.abs(n.value));
    } else if(kind==='VariableDeclaration') {
      if(!['let','const'].includes(n.kind)||n.declarations.length!==1)reject();
    } else if(kind==='VariableDeclarator') {
      if(!id(n.id)||!n.init)reject();jsBound('bindings',++bindings);
    } else if(kind==='ArrayExpression') {
      if(number<4)reject();jsBound('array',n.elements.length);
      if(n.elements.some(x=>x?.type!=='Literal'||typeof x.value!=='string'))reject();
    } else if(kind==='FunctionDeclaration') {
      if(number<5||parent!==tree||n.async||n.generator)reject();
      const name=id(n.id),params=n.params.map(id);
      if(!name||functions.has(name)||['console','document','places','query','list','count','visible'].includes(name))reject();
      jsBound('parameters',params.length);if(params.includes(null)||new Set(params).size!==params.length)reject();
      functions.set(name,n);jsBound('functions',functions.size);
      if(number===5&&functions.size>2)reject();bindings+=1+params.length;jsBound('bindings',bindings);
    } else if(kind==='IfStatement') {
      if([2,4].includes(number)||n.consequent.type!=='BlockStatement'||n.alternate&&n.alternate.type!=='BlockStatement')reject();
    } else if(kind==='AssignmentExpression') {
      if([3,5].includes(number)||!['=','+='].includes(n.operator)||parent.type!=='ExpressionStatement')reject();
      if(number>=6&&!(id(n.left)==='visible'&&number===7||member(n.left,'textContent')))reject();
    } else if(kind==='BinaryExpression') {
      if(!['+','-','===','!==','<','<=','>','>='].includes(n.operator))reject();
    } else if(kind==='UnaryExpression') {
      if(n.operator!=='-'||n.argument.type!=='Literal'||!Number.isInteger(n.argument.value))reject();
    } else if(kind==='MemberExpression') {
      if(n.optional||n.computed&&number<4||!n.computed&&!members.has(id(n.property))||n.object.type!=='Identifier')reject();
    } else if(kind==='CallExpression') {
      if(n.optional||n.arguments.length>2||!id(n.callee)&&!member(n.callee))reject();
      if(member(n.callee)) {
        const prop=id(n.callee.property),obj=id(n.callee.object);
        const allowed=new Set(['log',...(number>=5?['indexOf']:[]),...(number>=6?['filter','includes','join','querySelector','addEventListener']:[])]);
        if(!allowed.has(prop)||prop==='log'&&obj!=='console'||prop==='querySelector'&&obj!=='document')reject();
      }
    }
  }
  const declared=new Set(functions.keys());
  for(const n of flat.filter(n=>n.type==='VariableDeclarator')) {
    const name=id(n.id);if(declared.has(name)||['console','document'].includes(name))reject();declared.add(name);
  }
  for(const f of functions.values())if(f.params.some(p=>declared.has(id(p))||['console','document'].includes(id(p))))reject();
  const parameters=new Set([...functions.values()].flatMap(f=>f.params.map(id)));
  for(const [n,,parent] of walk(tree)) {
    if(n.type==='Identifier') {
      const isProperty=member(parent)&&parent.property===n;
      if(!isProperty&&!declared.has(n.name)&&!parameters.has(n.name)&&!['console','document'].includes(n.name))reject();
      if(functions.has(n.name)&&!(parent&&(parent.type==='FunctionDeclaration'&&parent.id===n||parent.type==='CallExpression'&&(parent.callee===n||member(parent.callee,'filter')||member(parent.callee,'addEventListener')))))reject();
    }
    if(member(n)) {
      const prop=id(n.property);
      if(!['length','value','textContent'].includes(prop)&&!(parent?.type==='CallExpression'&&parent.callee===n))reject();
      if(prop==='textContent'&&!(parent?.type==='AssignmentExpression'&&parent.left===n))reject();
    }
  }
  const graph=new Map([...functions.keys()].map(k=>[k,new Set()]));
  const globals=new Set([...functions.keys(),...tree.body.filter(s=>s.type==='VariableDeclaration').map(s=>id(s.declarations[0].id)),'console','document']);
  function resolve(n,allowed,parent=null) {
    if(n.type==='FunctionDeclaration') { resolve(n.body,new Set([...globals,...n.params.map(id)]),n);return; }
    if(['Program','BlockStatement'].includes(n.type))allowed=new Set([...allowed,...n.body.filter(s=>s.type==='VariableDeclaration').map(s=>id(s.declarations[0].id))]);
    if(n.type==='Identifier'&&!(member(parent)&&parent.property===n)&&!allowed.has(n.name))reject();
    for(const key of shapes[n.type]) { const child=n[key];for(const item of Array.isArray(child)?child:child?[child]:[])resolve(item,allowed,n); }
  }
  resolve(tree,globals);
  function calls(part,owner=null) {
    for(const [n] of walk(part)) {
      if(n.type!=='CallExpression')continue;
      let target=id(n.callee);const args=n.arguments;
      if(member(n.callee,'filter')) {
        target=args.length===1?id(args[0]):null;
        if(!functions.has(target)||functions.get(target).params.length!==1)reject();
      }
      if(member(n.callee,'addEventListener')) {
        if(owner!==null||args.length!==2||!literal(args[0],'input'))reject();
        target=id(args[1]);if(!functions.has(target)||functions.get(target).params.length)reject();
      }
      if(target) { if(!functions.has(target))reject();if(owner)graph.get(owner).add(target); }
    }
  }
  for(const [name,f] of functions)calls(f.body,name);
  for(const stmt of tree.body)if(stmt.type!=='FunctionDeclaration')calls(stmt);
  function visit(name,path) { if(path.includes(name))reject();jsBound('calls',path.length+1);for(const child of graph.get(name))visit(child,[...path,name]); }
  for(const name of functions.keys())visit(name,[]);
  Object.assign(metrics,{nodes:flat.length,statements,bindings,functions:functions.size});
  return {tree,functions,metrics};
}

class Control { constructor(name) { this.name=name;Object.freeze(this); } }
const control=(value,name) => value instanceof Control&&value.name===name;
class Returned { constructor(value) { this.value=value; } }
const scalar=value=>['string','number','boolean'].includes(typeof value);
const cell=(value=null,initialized=false,mutable=false)=>({value,initialized,mutable});

export class JsMachine {
  constructor(program,{overrides={},query=''}={}) {
    this.program=program;this.overrides=overrides;this.globals=new Map();this.scopes=[];
    this.stdout=[];this.writes=[];this.listeners=[];this.query=query;this.texts={list:'',count:''};
    this.steps=0;this.total=0;this.callDepth=0;this.fuel(program.metrics.nodes);this.string(query);
  }
  fuel(amount=1) { this.steps+=amount;this.total+=amount;jsBound('steps',this.steps);jsBound('scenario_steps',this.total); }
  string(value) {
    if(typeof value!=='string')reject();
    for(const c of value) { const n=c.codePointAt(0);if(n>=0xd800&&n<=0xdfff)reject(); }
    jsBound('string',chars(value));return value;
  }
  integer(value) { if(typeof value!=='number'||!Number.isInteger(value))reject();jsBound('integer',Math.abs(value));return value; }
  cell(name) {
    for(let i=this.scopes.length-1;i>=0;i--)if(this.scopes[i].has(name)) { const c=this.scopes[i].get(name);if(!c.initialized)reject();return c; }
    const c=this.globals.get(name);if(!c?.initialized)reject();return c;
  }
  value(n) {
    this.fuel();
    switch(n.type) {
      case 'Literal':return n.value;
      case 'Identifier':return this.cell(n.name).value;
      case 'ArrayExpression':return n.elements.map(x=>this.value(x));
      case 'UnaryExpression':return this.integer(-this.integer(this.value(n.argument)));
      case 'BinaryExpression': {
        const a=this.value(n.left),b=this.value(n.right),op=n.operator;
        if(['+','-'].includes(op)) { this.integer(a);this.integer(b);return this.integer(op==='+'?a+b:a-b); }
        if(typeof a!==typeof b||!scalar(a))reject();if(typeof a==='string')this.fuel(chars(a)+chars(b));
        switch(op) { case '===':return a===b;case '!==':return a!==b;case '<':return a<b;case '<=':return a<=b;case '>':return a>b;case '>=':return a>=b;default:reject(); }
        break;
      }
      case 'MemberExpression': {
        const obj=this.value(n.object);
        if(n.computed) { const index=this.integer(this.value(n.property));if(!Array.isArray(obj)||index<0||index>=obj.length)reject();return obj[index]; }
        const prop=id(n.property);if(prop==='length'&&Array.isArray(obj))return obj.length;
        if(prop==='value'&&control(obj,'query'))return this.query;reject();break;
      }
      case 'CallExpression':return this.call(n);
      case 'AssignmentExpression': {
        const right=this.value(n.right),left=n.left,name=id(left);
        if(name) {
          const c=this.cell(name);if(!c.mutable)reject();c.value=n.operator==='+='?this.integer(this.integer(c.value)+this.integer(right)):right;this.writes.push(name);this.outputBound();
        } else {
          const obj=this.value(left.object);if(n.operator!=='=')reject();
          if(left.computed) { const index=this.integer(this.value(left.property));if(!Array.isArray(obj)||index<0||index>=obj.length)reject();obj[index]=this.string(right);this.writes.push('index'); }
          else if(id(left.property)==='textContent'&&obj instanceof Control&&['list','count'].includes(obj.name)) { if(!scalar(right))reject();this.texts[obj.name]=String(right);this.outputBound(); }
          else reject();
        }
        return right;
      }
      default:reject();
    }
  }
  call(n) {
    const c=n.callee,args=n.arguments,target=id(c);
    if(target)return this.invoke(target,args.map(x=>this.value(x)));
    const prop=id(c.property),objName=id(c.object);
    if(prop==='log'&&objName==='console') {
      if(args.length!==1)reject();const v=this.value(args[0]);if(!scalar(v))reject();
      jsBound('stdout',this.stdout.length+1);this.stdout.push(v);this.outputBound();return null;
    }
    if(prop==='querySelector'&&objName==='document') {
      if(args.length!==1)reject();const selector=this.value(args[0]);if(!['#query','#list','#count'].includes(selector))reject();return new Control(selector.slice(1));
    }
    const obj=this.value(c.object);
    if(prop==='addEventListener') {
      if(!control(obj,'query')||args.length!==2||this.value(args[0])!=='input')reject();
      const handler=id(args[1]);if(!this.program.functions.has(handler))reject();jsBound('listeners',this.listeners.length+1);this.listeners.push(handler);return null;
    }
    if(args.length!==1)reject();
    if(prop==='filter') {
      if(!Array.isArray(obj))reject();const result=[],callback=id(args[0]);
      for(const item of obj) { this.fuel();const keep=this.invoke(callback,[item]);if(typeof keep!=='boolean')reject();if(keep)result.push(item); }return result;
    }
    const arg=this.value(args[0]);
    if(prop==='indexOf'&&Array.isArray(obj)) { this.string(arg);for(let i=0;i<obj.length;i++) { this.fuel(1+chars(obj[i])+chars(arg));if(obj[i]===arg)return i; }return -1; }
    if(prop==='includes'&&typeof obj==='string') { this.string(arg);this.fuel(chars(obj)+chars(arg));return obj.includes(arg); }
    if(prop==='join'&&Array.isArray(obj)&&arg===', ') {
      jsBound('output',obj.reduce((sum,s)=>sum+bytes(s),0)+Math.max(0,obj.length-1)*2);
      jsBound('string',obj.reduce((sum,s)=>sum+chars(s),0)+Math.max(0,obj.length-1)*2);
      this.fuel(obj.reduce((sum,s)=>sum+chars(s),0)+obj.length);return obj.join(', ');
    }
    reject();
  }
  outputBound() {
    let size=this.stdout.reduce((n,v)=>n+bytes(String(v)),0)+Object.values(this.texts).reduce((n,s)=>n+bytes(s),0);
    for(const [name,c] of this.globals)if(c.initialized) { if(scalar(c.value))size+=bytes(name)+bytes(String(c.value));else if(Array.isArray(c.value))size+=bytes(name)+c.value.reduce((n,s)=>n+bytes(s),0); }
    jsBound('output',size);
  }
  invoke(name,values) {
    const f=this.program.functions.get(name);if(!f||values.length!==f.params.length)reject();jsBound('calls',++this.callDepth);
    const saved=this.scopes;this.scopes=[new Map(f.params.map((p,i)=>[id(p),cell(values[i],true,true)]))];
    try { this.block(f.body.body); }
    catch(error) { if(error instanceof Returned)return error.value;throw error; }
    finally { this.callDepth--;this.scopes=saved; }return null;
  }
  block(statements,top=false) {
    const scope=top?this.globals:new Map();
    for(const n of statements)if(n.type==='VariableDeclaration') {
      const name=id(n.declarations[0].id);if(scope.has(name))reject();scope.set(name,cell(null,false,n.kind==='let'));
    }
    if(!top)this.scopes.push(scope);
    try { for(const n of statements)this.statement(n,top); }
    finally { if(!top)this.scopes.pop(); }
  }
  statement(n,top=false) {
    this.fuel();
    switch(n.type) {
      case 'FunctionDeclaration':return;
      case 'VariableDeclaration': {
        const d=n.declarations[0],name=id(d.id);let v=this.value(d.init);
        if(top&&Object.hasOwn(this.overrides,name)) {
          v=this.overrides[name];if(Array.isArray(v)) { jsBound('array',v.length);v=v.map(x=>this.string(x)); }
          else if(typeof v==='number')this.integer(v);else reject();
        }
        const c=(top?this.globals:this.scopes.at(-1)).get(name);c.value=v;c.initialized=true;this.outputBound();return;
      }
      case 'ExpressionStatement':this.value(n.expression);return;
      case 'IfStatement': {
        const value=this.value(n.test);if(typeof value!=='boolean')reject();const branch=value?n.consequent:n.alternate;if(branch)this.block(branch.body);return;
      }
      case 'BlockStatement':this.block(n.body);return;
      case 'ReturnStatement':if(!this.callDepth)reject();throw new Returned(n.argument?this.value(n.argument):null);
      default:reject();
    }
  }
  start() { this.block(this.program.tree.body,true);return this; }
  event(query) { this.query=this.string(query);this.steps=0;for(const handler of this.listeners)this.invoke(handler,[]);this.outputBound(); }
  snapshot() {
    this.outputBound();
    const values=Object.fromEntries([...this.globals].filter(([,c])=>c.initialized&&(scalar(c.value)||Array.isArray(c.value))).map(([name,c])=>[name,Array.isArray(c.value)?[...c.value]:c.value]));
    return {stdout:[...this.stdout],values,list:this.texts.list,count:this.texts.count,listeners:this.listeners.length};
  }
}

export function runJsModel(mission,source,{query='',events=[],overrides={},program}={}) {
  jsBound('events',events.length);program??=compileJs(mission,source);
  const machine=new JsMachine(program,{query,overrides}).start(),trace=[machine.snapshot()];
  for(const text of events) { machine.event(text);trace.push(machine.snapshot()); }
  return {trace,steps:machine.total,metrics:program.metrics};
}
