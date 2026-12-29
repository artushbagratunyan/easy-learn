import { readFile, writeFile } from 'node:fs/promises';
const manifest={};
for(let n=2;n<=7;n++) {
  const p=JSON.parse(await readFile(`docs/learning/final-05/javascript-0${n}-v1.json`,'utf8'));
  manifest[p.mission.id]={title:p.mission.title,criteria:p.feedback_criteria,messages:p.feedback_messages};
}
const file='frontend/src/services/jsManifest.json',text=JSON.stringify(manifest,null,2)+'\n';
if(process.argv.includes('--check')) { if(await readFile(file,'utf8')!==text)throw Error('JavaScript manifest drift'); }
else await writeFile(file,text);
console.log('PASS JavaScript presentation manifest consistency');
