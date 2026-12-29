import {readFile,writeFile} from 'node:fs/promises';
const manifest={};
const trips=[{arguments:[[],{},0]},{arguments:[['Порт'],{'Порт':4},4]},{arguments:[['Порт'],{'Порт':4},3]},
 {arguments:[['Порт','Музей'],{'Порт':4,'Музей':2},6]},{arguments:[['Порт','Музей'],{'Порт':4,'Музей':2},5]},
 {arguments:[['Озеро'],{'Порт':4},100]},{arguments:[['Порт','Озеро'],{'Порт':4},100]},
 {arguments:[['Порт','Порт'],{'Порт':4},8]},{arguments:[['Музей','Порт'],{'Порт':4,'Музей':2},6]},
 {arguments:[['Лагерь'],{'Лагерь':0},0]},{arguments:[[],{'Порт':4},10]},{arguments:[Array(32).fill('Лагерь'),{'Лагерь':1},32]}];
const cases={2:[[17,5],[0,5],[5,5],[2,5],[23,4],[-7,3],[7,-3],[17,0]].map(([water,travelers])=>({overrides:{water,travelers}})),
 3:[-20,-1,0,1,12,19,20,21,40].map(temperature=>({overrides:{temperature}})),4:[{}],
 5:[[],[0],[7],[2,3,4],[1,1,1],[-2,5,-3],Array(32).fill(1)].map(supplies=>({overrides:{supplies}})),
 6:['Порт','Музей','Озеро','','порт','__class__'].map(query=>({overrides:{query}})),7:trips};
for(let n=2;n<=7;n++){const p=JSON.parse(await readFile(`docs/learning/final-06/python-0${n}-v1.json`,'utf8'));
 manifest[p.mission.id]={title:p.mission.title,criteria:p.feedback_criteria,messages:p.feedback_messages,cases:cases[n]};}
const path='frontend/src/services/pythonManifest.json',text=JSON.stringify(manifest,null,2)+'\n';
if(process.argv.includes('--check')){if(await readFile(path,'utf8')!==text)throw Error('Python manifest drift');}else await writeFile(path,text);
console.log('PASS Python manifest/cases consistency');
