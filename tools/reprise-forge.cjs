const fs=require('node:fs');
const {parser}=require('@babel/standalone').packages;
const file='screens.jsx';let s=fs.readFileSync(file,'utf8');
let ast=parser.parse(s,{sourceType:'script',plugins:['jsx']});
const edits=[];
for(const node of ast.program.body){
 if(node.type!=='FunctionDeclaration'||!['ForgeReliques','ForgeCores'].includes(node.id.name))continue;
 edits.push([node.start,node.body.start,s.slice(node.start,node.body.start).replace('()', '({operation="summon"})')]);
 const root=node.body.body.find(x=>x.type==='ReturnStatement')?.argument;
 for(const ch of root?.children||[]){
  if(ch.type!=='JSXElement')continue;
  const name=ch.openingElement.name.name;
  const cls=ch.openingElement.attributes.find(a=>a.name?.name==='className')?.value?.value;
  let cond=null;
  if(name==='ForgeCoreSummon'||cls==='summon-grid')cond='operation==="summon"';
  if(['ForgeFragments','ForgeCoreFragments'].includes(name))cond='operation==="fragments"';
  if(['ForgeEquipement','ForgeCoreEquipement'].includes(name))cond='["fusion","disenchant"].includes(operation)';
  if(cond)edits.push([ch.start,ch.end,'{'+cond+'&&'+s.slice(ch.start,ch.end)+'}']);
 }
}
for(const [a,b,replacement] of edits.sort((x,y)=>y[0]-x[0]))s=s.slice(0,a)+replacement+s.slice(b);
fs.writeFileSync(file,s);
