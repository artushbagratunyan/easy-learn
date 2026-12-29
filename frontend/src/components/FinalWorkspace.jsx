import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCatalogResource } from '../hooks/useCatalogResource.js';
import { useCatalog } from '../app/CatalogProvider.jsx';
import { missionCapability } from '../services/missionCapabilities.js';
import { prepareAttempt, submitAttempt, progressMessage } from '../services/progressApi.js';
import { byteLength } from '../services/checkApi.js';
import { finalParts, parseFinalParts, finalSizeValid, journeyComplete } from '../services/finalMission.js';
import CodeEditor from './CodeEditor.jsx';
import ContentText from './ContentText.jsx';
import HtmlPreview from './HtmlPreview.jsx';
import CssPreview from './CssPreview.jsx';
import CheckResult from './CheckResult.jsx';
import ProgressStatus from './ProgressStatus.jsx';
const JsPreview = lazy(() => import('./JsPreview.jsx'));
const PythonPreview = lazy(() => import('./PythonPreview.jsx'));
const load = (catalog, signal) => Promise.all(finalParts.map(p => catalog.getMission(`${p}-07`, { signal })));
const names = { html: 'HTML', css: 'CSS', javascript: 'JavaScript', python: 'Python' };

export default function FinalWorkspace({ mission, progress }) {
  const { catalog } = useCatalog();
  const resource = useCatalogResource('final:parts', load);
  const [parts, setParts] = useState(() => parseFinalParts(mission.starter_code));
  const [result, setResult] = useState(null), [checked, setChecked] = useState(null);
  const [error, setError] = useState(''), [pending, setPending] = useState(false), [conflict, setConflict] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [visibleHints, setVisibleHints] = useState(1);
  const active = useRef(null), generation = useRef(0), submission = useRef(null), title = useRef(null);
  const code = JSON.stringify(parts);
  const entry = progress.status === 'ready' && progress.data.missions.find(m => m.mission_id === mission.id && m.content_version === mission.content_version);
  const allowed = ['available', 'completed'].includes(entry?.state);
  const complete = progress.status === 'ready' && journeyComplete(progress.data, mission.content_version);
  useEffect(() => {
    if (complete && !replaying) {
      title.current?.focus({ preventScroll: true });
      title.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }, [complete, replaying]);
  useEffect(() => {
    generation.current++; active.current?.abort(); active.current = null; submission.current = null;
    setPending(false); setError(''); setConflict(false); setResult(null); setChecked(null);
  }, [progress.identityGeneration]);
  useEffect(() => () => { generation.current++; active.current?.abort(); }, []);
  const edit = (p, next) => {
    generation.current++; active.current?.abort(); active.current = null; setPending(false);
    if (!conflict) setError(submission.current ? 'Код изменён. Предыдущая запись могла завершиться; обнови прогресс.' : '');
    submission.current = null; setChecked(null); setParts(old => ({ ...old, [p]: next }));
  };
  const check = async () => {
    if (active.current || !allowed || conflict || !finalSizeValid(parts) || catalog.source === 'fixtures') return;
    const controller = new AbortController(), current = ++generation.current;
    active.current = controller; setPending(true); setError(''); setResult(null); setChecked(null);
    try {
      submission.current ??= prepareAttempt(mission, code);
      const value = await submitAttempt(submission.current, { signal: controller.signal });
      if (current !== generation.current) return;
      submission.current = null; setResult(value); setChecked(code);
      if (value.passed) setReplaying(false);
      progress.reload();
    } catch (failure) {
      if (current !== generation.current || failure.name === 'AbortError') return;
      if (failure.status === 401) { submission.current = null; progress.reload(); }
      if (failure.status === 409) { submission.current = null; setConflict(true); }
      setError(progressMessage(failure));
    } finally {
      if (current === generation.current) { active.current = null; setPending(false); }
    }
  };
  return <div className="final-workspace">
    {complete && !replaying && <section className="learning-panel journey-complete" aria-label="Завершение обучения">
      <h2 ref={title} tabIndex={-1}>Путешествие завершено</h2>
      <p>Все 29/29 миссий подтверждены сервером.</p>
      <ul>{finalParts.map(p => <li key={p}>{names[p]} — 7/7</li>)}<li>Финальная миссия — 1/1</li></ul>
      <Link className="button button-primary" to="/worlds">К карте</Link>{' '}
      <button className="button button-quiet" onClick={() => { setReplaying(true); document.querySelector('.final-workspace textarea')?.focus(); }}>Повторить финальную миссию</button>
    </section>}
    <section className="learning-panel" aria-labelledby="theory-title"><h2 id="theory-title">Собери путеводитель</h2>
      <ContentText text={mission.explanation}/><ContentText text={mission.instructions}/>
      <p>Черновики остаются в памяти страницы и сбрасываются после перезагрузки. Прогресс хранится на сервере.</p>
      <details><summary>Подсказки</summary><ol>{mission.hints.slice(0, visibleHints).map((h, i) => <li key={i}>{h}</li>)}</ol>
        {visibleHints < mission.hints.length && <button className="button button-quiet" onClick={() => setVisibleHints(n => n + 1)}>Следующая подсказка</button>}</details>
    </section>
    <nav className="workspace-jump" aria-label="Части путеводителя">{finalParts.map(p => <a key={p} href={`#final-${p}`}>{names[p]}</a>)}<a href="#final-check">Общая проверка</a></nav>
    {resource.status === 'loading' ? <p role="status">Загружаем четыре части…</p> : resource.status !== 'ready' ?
      <p role="alert">Не удалось загрузить части. Обнови страницу перед проверкой.</p> : resource.data.map((part, index) => {
        const p = finalParts[index], support = missionCapability(part);
        return <section className="learning-panel final-part" id={`final-${p}`} key={p} aria-labelledby={`final-${p}-title`}>
          <h2 id={`final-${p}-title`}>{names[p]} · {part.title}</h2><ContentText text={part.instructions}/>
          <div className="final-part-grid"><div><CodeEditor value={parts[p]} onChange={v => edit(p, v)} language={names[p]} filename={support.filename || 'index.html'}
            helpId={`editor-help-${p}`} sizing={{ minRows: 6, maxRows: 22 }} maxBytes={p === 'javascript' || p === 'python' ? 8192 : 32768}/>
            <button className="button button-quiet" onClick={() => {
              if (parts[p] === part.starter_code || window.confirm(`Восстановить заготовку ${names[p]}?`)) edit(p, part.starter_code);
            }}>Сбросить {names[p]}</button>
            <Link className="continue-lesson" to={`/missions/${part.id}`} state={{ returnMission: { id: mission.id, title: mission.title } }}>Инструкция мира →</Link>
          </div><div className="final-part-preview" role="region" aria-label={`Preview ${names[p]}`}>
            <h3>Безопасное представление {names[p]}</h3>
            <Suspense fallback={<p role="status">Загружаем модель…</p>}>
              {p === 'html' ? <HtmlPreview mission={part} code={parts[p]}/> : p === 'css' ? <CssPreview mission={part} code={parts[p]}/> :
                p === 'javascript' ? <JsPreview mission={part} code={parts[p]}/> : <PythonPreview mission={part} code={parts[p]}/>}
            </Suspense>
          </div></div>
        </section>;
      })}
    <section className="learning-panel final-check" id="final-check" aria-label="Общая проверка">
      <h2>Проверить весь путеводитель</h2><p>Общий пакет: {byteLength(code)} / 32768 UTF-8 байт. JavaScript и Python — до 8192 байт каждый.</p>
      {!finalSizeValid(parts) && <p role="alert">Заполни все четыре части и сократи исходники до указанных лимитов.</p>}
      <button className="button button-primary" type="button" onClick={check} disabled={!allowed || pending || conflict || resource.status !== 'ready' || !finalSizeValid(parts)}>
        {pending ? 'Проверяем…' : submission.current ? 'Повторить ту же попытку' : 'Проверить весь путеводитель'}</button>
      <CheckResult result={result} stale={checked !== code} pending={pending} error={error} successText="Все четыре части приняты сервером."/>
      <ProgressStatus mission={mission} progress={progress}/>
    </section>
  </div>;
}
