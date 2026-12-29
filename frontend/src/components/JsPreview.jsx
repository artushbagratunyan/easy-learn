import { useEffect, useRef, useState } from 'react';
import { compileJs, JsMachine, ModelError } from '../services/jsModel.js';
import manifest from '../services/jsManifest.json' with { type:'json' };

const searchCases=[{items:['Парк','Музей'],query:'Парк'},{items:['Парк','Музей'],query:'Музей'},
  {items:['Парк','Музей'],query:'Озеро'},{items:[],query:'Парк'},{items:['Парк','Парк'],query:'Парк'},
  {items:[''],query:''},{items:['Парк'],query:'парк'},{items:['Озеро','Парк','Музей'],query:'Музей'}];

export default function JsPreview({mission,code}) {
  const active=useRef(null),events=useRef(0);
  const [snapshot,setSnapshot]=useState(null),[query,setQuery]=useState(''),[error,setError]=useState('');
  const [water,setWater]=useState('5'),[search,setSearch]=useState('0'),[returned,setReturned]=useState(null);
  const profile=manifest[mission.id],interactive=['javascript-06','javascript-07'].includes(mission.id);
  useEffect(()=>{if(active.current?.source===code)return;active.current=null;events.current=0;setSnapshot(null);setError('');setQuery('');setReturned(null);},[code,mission.id,mission.content_version]);
  const report=err=>{active.current=null;setSnapshot(null);setReturned(null);setError(profile.messages[err instanceof ModelError?err.kind:'unsupported']||profile.messages.unsupported);};
  const start=(nextWater=water,nextSearch=search)=>{
    try {
      const program=compileJs(mission.id,code);
      const machine=new JsMachine(program,{overrides:mission.id==='javascript-03'?{water:Number(nextWater)}:{}}).start();
      let value=null;
      if(mission.id==='javascript-05') { const fixture=searchCases[Number(nextSearch)];value=machine.invoke('findPlace',[[...fixture.items],fixture.query]); }
      active.current={source:code,machine};events.current=0;setQuery('');setError('');setReturned(value);setSnapshot({source:code,data:machine.snapshot()});
    } catch(err) { report(err); }
  };
  const input=text=>{
    setQuery(text);
    if(!active.current||active.current.source!==code)return;
    try {
      if(++events.current>16)throw new ModelError('complexity');
      active.current.machine.event(text);setSnapshot({source:code,data:active.current.machine.snapshot()});
    } catch(err) { report(err); }
  };
  const current=active.current?.source===code&&snapshot?.source===code&&snapshot.data;
  return <div className="js-model" role="region" aria-label="Учебная модель JavaScript">
    <p>Ограниченная учебная модель JavaScript. Она поддерживает только конструкции задания.
      Валидный JavaScript за пределами профиля здесь не поддерживается. Завершение подтверждает сервер.</p>
    <p className="js-model-limits">Без циклов, объектов, стрелочных функций, async, сети, cookie/storage и произвольного DOM.
      До 8192 UTF-8 байт кода, 128 символов в строке, 32 элементов массива и 2048 UTF-8 байт результата/состояния.
      Есть ограничения вложенности и числа вычислений. После 16 событий запусти модель заново.</p>
    <button type="button" className="button button-quiet js-model-run" onClick={()=>start()}>Запустить модель</button>
    {mission.id==='javascript-03'&&<label>Запас воды <select aria-label="Запас воды" value={water} onChange={e=>{setWater(e.target.value);start(e.target.value);}}>
      {[0,2,3,4,5,10].map(n=><option key={n} value={n}>{n}</option>)}
    </select></label>}
    {mission.id==='javascript-05'&&<label>Пример поиска <select aria-label="Пример поиска" value={search} onChange={e=>{setSearch(e.target.value);start(water,e.target.value);}}>
      {searchCases.map((f,i)=><option key={i} value={i}>{JSON.stringify(f.items)} → {JSON.stringify(f.query)}</option>)}
    </select></label>}
    {interactive&&<div className="js-virtual-controls">
      <p>Готовый шаблон: #query — поле, #list — текст{mission.id==='javascript-07'?' и #count — количество':''}.
        Это виртуальные элементы, а не доступ к странице Easy Learn.</p>
      <label htmlFor="js-model-query">Поиск находок</label>
      <input id="js-model-query" type="text" value={query} disabled={!current} onChange={e=>input(e.target.value)} aria-describedby="js-model-query-help" autoComplete="off" />
      <small id="js-model-query-help">Регистр важен. Пустой запрос показывает все находки.</small>
      <p className="js-model-list" aria-live="polite" aria-label="Список находок">{current?current.list:''}</p>
      {mission.id==='javascript-07'&&<p>Найдено: <output className="js-model-count" aria-label="Найдено" aria-live="polite">{current?current.count:''}</output></p>}
    </div>}
    <div role="status" className="js-model-status">{error||(!current?'Нажми «Запустить модель», чтобы посмотреть результат. При изменении кода прежний результат сбрасывается.':'Модель обновлена. Зачёт подтверждает отдельная серверная проверка.')}</div>
    {current&&!interactive&&<>
      <pre className="js-model-stdout" aria-label="Вывод модели" aria-live="polite">{current.stdout.map(String).join('\n')}</pre>
      {mission.id==='javascript-02'&&<p>В условии: steps = 4. После твоей программы: <output>{String(current.values.steps)}</output>.</p>}
      {mission.id==='javascript-04'&&<p>В условии: Карта, Камень, Фонарь. После твоей программы: <output>{JSON.stringify(current.values.finds)}</output>.</p>}
      {mission.id==='javascript-05'&&<p>Возвращённое значение: <output aria-label="Результат поиска">{returned===null?'Нет значения':String(returned)}</output>.</p>}
    </>}
  </div>;
}
