// Strict P-A CST adapter for the client model and parser gate.
import {parser} from '@lezer/python';
import {pythonPreflight,pyBound} from './pythonLex.js';
const strict=parser.configure({strict:true});
const node=(type,fields={})=>({type,...fields});
const enumNode=type=>node(type);
const ops={'+':'Add','-':'Sub','*':'Mult','//':'FloorDiv','%':'Mod','==':'Eq','!=':'NotEq','<':'Lt','<=':'LtE','>':'Gt','>=':'GtE','in':'In','not in':'NotIn'};
const invalid=()=>{throw new Error('unsupported');};
export function parsePythonCst(source,metrics=null) {
 const checked=pythonPreflight(source);
 if(metrics)Object.assign(metrics,checked);
 // Python treats EOF as an implicit final newline, including after a blank
 // whitespace-only line. Lezer strict mode needs that terminator explicitly.
 // Preflight still measures the original source; lexeme offsets stay unchanged.
 const tree=strict.parse(source.endsWith('\n')?source:source+'\n');
 const text=n=>source.slice(n.from,n.to);
 const children=n=>{const out=[];for(let c=n.firstChild;c;c=c.nextSibling){if(c.type.isError)throw Error('syntax');if(c.name!=='Comment')out.push(c);}return out;};
 const names=parts=>parts.map(n=>n.name);
 const context=(n,kind)=>{if(!['Name','List','Subscript'].includes(n.type))invalid();return {...n,ctx:enumNode(kind)};};
 const body=n=>children(n).filter(x=>x.name!==':').map(convert);
 const operator=n=>{const c=children(n);return c.slice(1,-1).map(text).join(' ');};
 // Lezer supplies a concrete token tree, not Python AST precedence. Rebuild
 // expression grouping from its operator/atom sequence; parentheses stay atoms.
 const expression=n=>{
  const flat=[];
  const flatten=x=>{const a=children(x);if(x.name==='BinaryExpression'){flatten(a[0]);flat.push(operator(x));flatten(a.at(-1));}
   else if(x.name==='UnaryExpression'){flat.push(text(a[0]));flatten(a[1]);}else flat.push(convert(x));};
  flatten(n);let position=0;
  const precedence={or:1,and:2,'==':4,'!=':4,'<':4,'<=':4,'>':4,'>=':4,in:4,'not in':4,'+':5,'-':5,'*':6,'//':6,'%':6};
  const read=min=>{
   let first=flat[position++],left;
   if(typeof first==='string'){
    if(!['not','+','-'].includes(first))invalid();
    left=node('UnaryOp',{op:enumNode({not:'Not','+':'UAdd','-':'USub'}[first]),operand:read(first==='not'?3:7)});
   }else left=first;
   if(!left)invalid();
   while(typeof flat[position]==='string'&&(precedence[flat[position]]||0)>=min){
    const op=flat[position++],rank=precedence[op];if(!rank)invalid();
    if(rank===4){const cmpOps=[enumNode(ops[op])],comparators=[read(5)];
     while(precedence[flat[position]]===4){cmpOps.push(enumNode(ops[flat[position++]]));comparators.push(read(5));}
     left=node('Compare',{left,ops:cmpOps,comparators});
    }else if(rank<=2){const values=[left,read(rank+1)];
     while(flat[position]===op){position++;values.push(read(rank+1));}
     left=node('BoolOp',{op:enumNode(op==='and'?'And':'Or'),values});
    }else left=node('BinOp',{left,op:enumNode(ops[op]),right:read(rank+1)});
   }
   return left;
  };
  const result=read(1);if(position!==flat.length)invalid();return result;
 };
 const string=raw=>{
  if(!['"',"'"].includes(raw[0])||raw.slice(0,3)==='"""'||raw.slice(0,3)==="'''")invalid();
  let result='';for(let i=1;i<raw.length-1;i++){let c=raw[i];if(c==='\\'){c=raw[++i];if(!['\\','"',"'",'n'].includes(c))invalid();if(c==='n')c='\n';}result+=c;}return result;
 };
 function convert(n) {
  const c=children(n),raw=text(n);
  switch(n.name) {
   case 'Script':return node('Module',{body:c.map(convert),type_ignores:[]});
   case 'VariableName':return node('Name',{id:raw,ctx:enumNode('Load')});
   case 'Number':if(!/^(0|[1-9][0-9]*)$/.test(raw))invalid();return node('Constant',{value:Number(raw),kind:null});
   case 'String':return node('Constant',{value:string(raw),kind:null});
   case 'Boolean':return node('Constant',{value:raw==='True',kind:null});
   case 'ParenthesizedExpression':if(c.length!==3)invalid();return convert(c[1]);
   case 'ArrayExpression':return node('List',{elts:c.filter(x=>!['[',']',','].includes(x.name)).map(convert),ctx:enumNode('Load')});
   case 'DictionaryExpression': {
    const data=c.filter(x=>!['{','}',','].includes(x.name)),keys=[],values=[];
    for(let i=0;i<data.length;i+=3){if(data[i+1]?.name!==':')invalid();keys.push(convert(data[i]));values.push(convert(data[i+2]));}
    return node('Dict',{keys,values});
   }
   case 'AssignStatement':if(c.length!==3||c[1].name!=='AssignOp')invalid();return node('Assign',{targets:[context(convert(c[0]),'Store')],value:convert(c[2]),type_comment:null});
   case 'UpdateStatement':if(c.length!==3||text(c[1])!=='+=')invalid();return node('AugAssign',{target:context(convert(c[0]),'Store'),op:enumNode('Add'),value:convert(c[2])});
   case 'ExpressionStatement':if(c.length!==1)invalid();return node('Expr',{value:convert(c[0])});
   case 'UnaryExpression':case 'BinaryExpression':return expression(n);
   case 'MemberExpression':
    if(c.length===4&&c[1].name==='['&&c[3].name===']')return node('Subscript',{value:convert(c[0]),slice:convert(c[2]),ctx:enumNode('Load')});
    if(c.length===3&&c[1].name==='.'&&text(c[2])==='get')return node('Attribute',{value:convert(c[0]),attr:'get',ctx:enumNode('Load')});
    invalid();break;
   case 'CallExpression': {
    if(c.length!==2||c[1].name!=='ArgList')invalid();
    const args=children(c[1]).filter(x=>!['(',')',','].includes(x.name));
    return node('Call',{func:convert(c[0]),args:args.map(convert),keywords:[]});
   }
   case 'IfStatement': {
    let cursor=0;
    const branch=()=>{if(!['if','elif'].includes(c[cursor]?.name))invalid();cursor++;const test=convert(c[cursor++]);const b=c[cursor++];if(b?.name!=='Body')invalid();const result=node('If',{test,body:body(b),orelse:[]});
     if(c[cursor]?.name==='elif')result.orelse=[branch()];else if(c[cursor]?.name==='else'){cursor++;const e=c[cursor++];if(e?.name!=='Body')invalid();result.orelse=body(e);}return result;};
    const result=branch();if(cursor!==c.length)invalid();return result;
   }
   case 'ForStatement':if(c.length!==5||names(c).join(',')!=='for,VariableName,in,VariableName,Body'&&!(c[0].name==='for'&&c[2].name==='in'&&c[4].name==='Body'))invalid();return node('For',{target:context(convert(c[1]),'Store'),iter:convert(c[3]),body:body(c[4]),orelse:[],type_comment:null});
   case 'FunctionDefinition': {
    if(c.length!==4||c[0].name!=='def'||c[1].name!=='VariableName'||c[2].name!=='ParamList'||c[3].name!=='Body')invalid();
    const params=children(c[2]).filter(x=>!['(',')',','].includes(x.name));if(params.some(x=>x.name!=='VariableName'))invalid();
    return node('FunctionDef',{name:text(c[1]),args:node('arguments',{posonlyargs:[],args:params.map(x=>node('arg',{arg:text(x),annotation:null,type_comment:null})),vararg:null,kwonlyargs:[],kw_defaults:[],kwarg:null,defaults:[]}),body:body(c[3]),decorator_list:[],returns:null,type_comment:null,type_params:[]});
   }
   case 'ReturnStatement':if(c.length>2)invalid();return node('Return',{value:c.length===2?convert(c[1]):null});
   default:invalid();
  }
 }
 const result=convert(tree.topNode),pending=[[result,1]];let total=0;
 while(pending.length){const [n,depth]=pending.pop();pyBound('nodes',++total);pyBound('depth',depth);
  for(const v of Object.values(n))if(v&&typeof v==='object'){if(Array.isArray(v)){for(const x of v)if(x&&typeof x==='object')pending.push([x,depth+1]);}else pending.push([v,depth+1]);}}
 return result;
}

