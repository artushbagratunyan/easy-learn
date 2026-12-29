import {useEffect,useState} from 'react';
import {runPythonModel,PythonModelError} from '../services/pythonModel.js';
import manifest from '../services/pythonManifest.json' with {type:'json'};
const text=value=>value===true?'True':value===false?'False':value===null?'None':String(value);
const show=value=>Array.isArray(value)?`[${value.map(show).join(', ')}]`:value&&typeof value==='object'&&Array.isArray(value.dict)?`{${value.dict.map(([k,v])=>`${JSON.stringify(k)}: ${show(v)}`).join(', ')}}`:value&&typeof value==='object'&&Array.isArray(value.range)?`range(${value.range.join(', ')})`:typeof value==='string'?JSON.stringify(value):text(value);
export default function PythonPreview({mission,code}){
 const profile=manifest[mission.id];
 const [fixture,setFixture]=useState('0'),[result,setResult]=useState(null),[error,setError]=useState(null),[step,setStep]=useState('0');
 const key=JSON.stringify([mission.id,mission.content_version,code,fixture]);
 useEffect(()=>{setResult(null);setError(null);setStep('0');},[code,mission.id,mission.content_version,fixture]);
 const current=result?.key===key?result.model:null,selected=current?.trace[Number(step)]||current?.snapshot;
 const run=()=>{try{const model=runPythonModel(mission.id,code,profile.cases[Number(fixture)]);setResult({key,model});setError(null);setStep(String(Math.max(0,model.trace.length-1)));}
  catch(e){setResult(null);setError({key,message:profile.messages[e instanceof PythonModelError?e.kind:'unsupported']||profile.messages.unsupported});}};
 return <div className="python-model" role="region" aria-label="Учебная модель Python">
  <p>Ограниченная модель стандартных конструкций Python. Зачёт подтверждает отдельная серверная проверка.</p>
  <p>До 8192 UTF-8 байт исходника, 128 символов строки и 32 элементов коллекции. Циклы и вызовы ограничены общим бюджетом. Импорты, сеть, файлы, while и рекурсия не поддерживаются.</p>
  <label>Набор входных данных <select aria-label="Набор входных данных" value={fixture} onChange={e=>setFixture(e.target.value)}>
   {profile.cases.map((c,i)=><option key={i} value={i}>Пример {i+1}{mission.id==='python-02'&&i===7?' — деление на ноль':''}</option>)}
  </select></label>
  <pre className="python-model-inputs" aria-label="Входные данные">{JSON.stringify(profile.cases[Number(fixture)].arguments||profile.cases[Number(fixture)].overrides||{},null,2)}</pre>
  <button className="button button-quiet python-model-run" type="button" onClick={run}>Запустить модель Python</button>
  <div role="status" className="python-model-status">{error?.key===key?error.message:current?'Модель обновлена. Завершение подтверждает сервер.':'Нажми «Запустить модель Python». Изменение кода или входов сбрасывает результат.'}</div>
  {current&&<>
   <pre className="python-model-stdout" aria-label="Вывод Python" aria-live="polite">{current.snapshot.stdout.map(text).join('\n')}</pre>
   {mission.id==='python-07'&&<p>Возвращённое значение: <output aria-label="Результат функции">{text(current.snapshot.returned)}</output></p>}
   <label>Шаг модели <select aria-label="Шаг модели" value={step} onChange={e=>setStep(e.target.value)}>
    {current.trace.map((_,i)=><option key={i} value={i}>Шаг {i+1}</option>)}
   </select></label>
   <dl className="python-model-state" aria-label="Состояние Python">{Object.entries({...selected?.values,...selected?.locals}).map(([name,value])=><div key={name}><dt><code>{name}</code></dt><dd><pre>{show(value)}</pre></dd></div>)}</dl>
   <small>Вычислительных шагов: {current.steps}. Итераций: {current.iterations}. Trace остаётся только в памяти модели.</small>
  </>}
 </div>;
}
