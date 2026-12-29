import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useCatalogResource } from "../hooks/useCatalogResource.js";
import { isMissionId } from "../services/catalogSchema.js";
import { worlds } from "../features/learning/worlds.js";
import { ResourceState } from "../components/CatalogStates.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import ContentText from "../components/ContentText.jsx";
import { difficultyLabels } from "../components/MissionCard.jsx";
import NotFound from "./NotFoundPage.jsx";
import { useCatalog } from "../app/CatalogProvider.jsx";
import CodeEditor from "../components/CodeEditor.jsx";
import HtmlPreview from "../components/HtmlPreview.jsx";
import CheckResult from "../components/CheckResult.jsx";
import MissionCelebration from "../components/MissionCelebration.jsx";
import ProgressStatus, { useReturnMission } from "../components/ProgressStatus.jsx";
import { useProgress } from "../hooks/useProgress.js";
import { prepareAttempt, submitAttempt, progressMessage } from "../services/progressApi.js";
import IntroPreview from "../components/IntroPreview.jsx";
import CssPreview from '../components/CssPreview.jsx';
import FinalWorkspace from '../components/FinalWorkspace.jsx';
const JsPreview = lazy(() => import('../components/JsPreview.jsx'));
const PythonPreview = lazy(() => import('../components/PythonPreview.jsx'));
import FirstWordsTheory from "../components/FirstWordsTheory.jsx";
import WorldModel from "../components/WorldModel.jsx";
import { byteLength, checkHtmlMission, MAX_CODE_BYTES } from "../services/checkApi.js";
import { missionCapability } from "../services/missionCapabilities.js";
const loadMission = (catalog, signal, key) => catalog.getMission(key.slice(8), { signal });

function useHintControls(hints) {
  const [visible, setVisible] = useState(0);
  const [open, setOpen] = useState(false);
  const toggle = () => {
    if (!open && visible === 0 && hints.length) setVisible(1);
    setOpen(!open);
  };
  return {
    open, visible, toggle, close: () => setOpen(false),
    next: () => setVisible(count => Math.min(count + 1, hints.length)),
  };
}
function HintButton({ hints, controls }) {
  if (!hints.length) return null;
  return <button className="button button-quiet hint-trigger" type="button"
    aria-label={controls.open ? "Скрыть подсказки" : "Показать подсказку"}
    aria-expanded={controls.open} aria-controls="mission-hint-panel" onClick={controls.toggle}>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18h6m-5 3h4M8.4 15.2a6.5 6.5 0 1 1 7.2 0L15 16H9zM12 1v1M3 5l1 1m16 0 1-1"/>
    </svg>
    <span>{controls.open ? "Скрыть подсказки" : "Подсказка"}</span>
  </button>;
}
function HintPanel({ hints, controls }) {
  const panel = useRef(null);
  useEffect(() => {
    if (!controls.open || !panel.current) return;
    const motionOff = window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      panel.current.closest('[data-paused="true"]');
    panel.current.scrollIntoView({ block: "nearest", behavior: motionOff ? "instant" : "smooth" });
  }, [controls.open]);
  if (!hints.length) return null;
  return <div id="mission-hint-panel" className="mission-hints hint-panel" hidden={!controls.open} ref={panel}>
    <div className="hint-panel-heading"><h3>Подсказки</h3>
      <span>{controls.visible} / {hints.length}</span></div>
    <ol id="mission-hint-list" aria-live="polite">{controls.open && hints.slice(0, controls.visible).map((hint, index) =>
      <li key={index}><ContentText text={hint} /></li>)}</ol>
    {controls.visible < hints.length ? <button className="button button-quiet hint-next" type="button"
      aria-controls="mission-hint-list" onClick={controls.next}>Следующая подсказка</button>
      : <p className="hint-end">Все подсказки показаны.</p>}
  </div>;
}
function ProgressiveHints({ hints }) {
  const controls = useHintControls(hints);
  return <><HintButton hints={hints} controls={controls} /><HintPanel hints={hints} controls={controls} /></>;
}

function checkMessage(error) {
  if (error.kind === "empty") return "Введите код перед проверкой.";
  if (error.kind === "size" || error.kind === "body_size" || error.status === 413) return "Код или запрос слишком большой. Сократите решение.";
  if (error.status === 403) return "Не удалось подтвердить запрос. Обновите страницу и попробуйте снова.";
  if (error.status === 409) return "Задание обновилось. Обновите страницу перед проверкой.";
  if (error.status === 429) return `Слишком много проверок. Повторите через ${error.retryAfter || 60} сек.`;
  if (error.kind === "network") return "Сервер проверки недоступен. Проверьте соединение и попробуйте снова.";
  if (error.kind === "format") return "Получен неожиданный ответ сервера. Попробуйте позже.";
  return "Проверка сейчас недоступна. Попробуйте позже.";
}

function MissionWorkspace({ mission, progress }) {
  const { catalog } = useCatalog();
  const support = missionCapability(mission);
  const [code, setCode] = useState(mission.starter_code);
  const hints = useHintControls(mission.hints);
  const [result, setResult] = useState(null);
  const [checkedCode, setCheckedCode] = useState(null);
  const [pending, setPending] = useState(false);
  const [requiresPageReload, setRequiresPageReload] = useState(false);
  const [error, setError] = useState("");
  const active = useRef(null);
  const sequence = useRef(0);
  const submission = useRef(null);
  const entry = progress.data?.missions.find(m => m.mission_id === mission.id && m.content_version === mission.content_version);
  const persistent = progress.status === 'ready';
  const legacy = mission.id === 'html-01' && progress.status === 'error' && progress.error.status === 404;
  const allowed = persistent && ['available', 'completed'].includes(entry?.state);
  useEffect(() => {
    sequence.current++;
    active.current?.abort(); active.current = null;
    submission.current = null;
    setPending(false); setResult(null); setCheckedCode(null); setError("");
    setRequiresPageReload(false);
  }, [progress.identityGeneration]);
  const returnMission = useReturnMission();
  const returnAvailable = returnMission && returnMission.id !== mission.id && progress.status === "ready" &&
    progress.data.missions.some(m => m.mission_id === returnMission.id && ["available", "completed"].includes(m.state));
  const next = result?.world_progress?.next_mission_id;
  const nextAvailable = progress.data?.missions.some(m => m.mission_id === next && ['available', 'completed'].includes(m.state));
  const fixture = catalog.source === "fixtures";
  const passed = result?.passed && checkedCode === code && !pending && !error;
  const arrivalTitle = useRef(null);
  const arrivalPanel = useRef(null);
  useEffect(() => {
    if (!passed) return;
    arrivalTitle.current?.focus({ preventScroll: true });
    arrivalPanel.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [passed]);
  useEffect(() => () => { sequence.current++; active.current?.abort(); }, []);
  const changeCode = (next) => {
    sequence.current++;
    active.current?.abort();
    active.current = null;
    setPending(false);
    if (!requiresPageReload) {
      setError(submission.current ? "Код изменён. Предыдущая запись могла завершиться на сервере; обновите прогресс." : "");
    }
    submission.current = null;
    setCheckedCode(null);
    setCode(next);
  };
  const reset = () => {
    if (code !== mission.starter_code && !window.confirm("Сбросить изменения и восстановить исходный код?")) return;
    changeCode(mission.starter_code);
    setResult(null);
    setCheckedCode(null);
  };
  const check = async () => {
    if (active.current || fixture || requiresPageReload || !(allowed || legacy)) return;
    const controller = new AbortController();
    active.current = controller;
    const current = ++sequence.current;
    setPending(true);
    setError("");
    setResult(null);
    setCheckedCode(null);
    try {
      let checked;
      if (persistent) {
        submission.current ??= prepareAttempt(mission, code);
        checked = await submitAttempt(submission.current, { signal: controller.signal });
        submission.current = null;
        progress.reload();
      } else {
        checked = await checkHtmlMission(mission, code, { signal: controller.signal });
      }
      if (current !== sequence.current) return;
      setResult(checked);
      setCheckedCode(code);
      if (checked.passed) hints.close();
    } catch (failure) {
      if (current !== sequence.current || failure.name === "AbortError") return;
      if (persistent && failure.status === 401) { submission.current = null; progress.reload(); }
      if (persistent && failure.status === 409) {
        // The server rejected this attempt: refresh the mission before another POST.
        submission.current = null;
        setRequiresPageReload(true);
      }
      // Retain the same immutable body/key after an uncertain outcome.
      setError(persistent ? progressMessage(failure) : checkMessage(failure));
    } finally {
      if (current === sequence.current) { active.current = null; setPending(false); }
    }
  };
  const boundedPython = support.previewProfile === 'python_bounded_v1';
  const oversized = byteLength(code) > (boundedPython ? 8192 : MAX_CODE_BYTES);
  const guest = progress.error?.status === 401;
  const boundedJs = support.previewProfile === 'js_bounded_v1';
  const checkControl = guest ? <ProgressStatus progress={progress} mission={mission} /> :
    <button className="button button-primary" type="button" onClick={check} disabled={fixture || pending || requiresPageReload || oversized || !code.trim() || !(allowed || legacy)}>
      {pending ? "Проверяем…" : submission.current ? "Повторить ту же попытку" : "Проверить решение"}</button>;
  return <>
    <section className={`learning-panel code-zone${passed ? " mission-validated" : ""}`} aria-labelledby="code-title"><span className="zone-label">02 · ПОПРОБУЙ</span>
      <h2 id="code-title">{support.codeTitle || "Преврати приветствие в абзац"}</h2>
      <ContentText text={mission.instructions} />
      <CodeEditor value={code} onChange={changeCode} sizing={support.editor} language={support.language} filename={support.filename} firstWords={support.layout === "first_words"} maxBytes={boundedJs || boundedPython ? 8192 : undefined} />
      <div className="editor-actions">
        {!boundedJs && !boundedPython && checkControl}
        <HintButton hints={mission.hints} controls={hints} />
        <button className="button button-quiet reset-code" type="button" aria-label="Восстановить заготовку"
          title="Восстановить заготовку" onClick={reset} disabled={code === mission.starter_code && !result && !error}>
          <span className="reset-label-full">Восстановить заготовку</span><span className="reset-label-short" aria-hidden="true">Сбросить код</span>
        </button></div>
      <HintPanel hints={mission.hints} controls={hints} />
      {legacy && <p role="status">Проверка без сохранения прогресса.</p>}
      {(result || pending || error) && <CheckResult result={result} stale={checkedCode !== code} pending={pending} error={error} successText={support.successText} />}
      {!guest && <ProgressStatus progress={progress} mission={mission} />}
      {fixture && <p className="fixture-check-notice">В режиме демонстрационных данных серверная проверка недоступна.</p>}
      {!code.trim() && <p role="status">Введите код перед проверкой. Можно восстановить заготовку.</p>}
    </section>
    <section className={`learning-panel result-zone${passed ? " mission-validated" : ""}`} aria-labelledby="result-title"><span className="zone-label">03 · РЕЗУЛЬТАТ</span>
      <h2 id="result-title">{mission.track === "html" ? "Твой остров" : support.previewTitle}</h2>
      <div className={`mission-scene${passed ? " mission-scene-success" : ""}`} aria-hidden="true">
        <img src={`/adventure/${mission.track === "html" ? "gate" : mission.track === "javascript" ? "js" : mission.track}.webp`} alt="" /><div className="paper-scene"><WorldModel slug={mission.track}/></div><div className="island-beacon">✓</div>{passed && <MissionCelebration />}{!passed && <span>{support.sceneInitial}</span>}
      </div>
      {passed && <div className="island-arrival" ref={arrivalPanel}>
        <h3 ref={arrivalTitle} tabIndex={-1}>{support.sceneSuccess}</h3>
        {returnAvailable ? <Link className="button button-primary return-mission" to={`/missions/${returnMission.id}`}>
          Вернуться к миссии «{returnMission.title}» →
        </Link> : next && nextAvailable && <Link className="button button-primary" to={`/missions/${next}`}
          state={returnMission ? { returnMission } : null}>Следующая доступная миссия →</Link>}
        <Link className="continue-lesson" to={`/worlds/${mission.track}/lessons/${mission.lesson}`}>Продолжить обучение →</Link>
        {mission.id.endsWith('-07') && <Link className="button button-quiet final-mission-link" to="/missions/final-01">К финальной миссии →</Link>}
      </div>}
      {mission.track === "html" ? <>
        <h3>{support.previewTitle || "Твоё приветствие на странице"}</h3>
        <HtmlPreview code={code} mission={mission} />
      </> : support.previewProfile === 'css_finite_v1' ? <CssPreview mission={mission} code={code} />
        : boundedJs ? <><Suspense fallback={<p role="status">Загружаем учебную модель…</p>}><JsPreview mission={mission} code={code} /></Suspense><div className="editor-actions">{checkControl}</div></>
        : boundedPython ? <><Suspense fallback={<p role="status">Загружаем модель Python…</p>}><PythonPreview mission={mission} code={code}/></Suspense><div className="editor-actions">{checkControl}</div></>
        : <IntroPreview mission={mission} code={code} passed={passed} support={support} />}
    </section>
  </>;
}

export function MissionContent({ mission }) {
  const support = missionCapability(mission);
  const { catalog } = useCatalog();
  const session = useProgress(catalog.source !== "fixtures");
  const focusOnStart = useRef(false);
  const progress = { ...session, start: () => {
    focusOnStart.current = true;
    session.start();
  } };
  const entry = progress.data?.missions.find(m => m.mission_id === mission.id && m.content_version === mission.content_version);
  const allowed = ['available', 'completed'].includes(entry?.state);
  useEffect(() => {
    if (!focusOnStart.current || progress.status === "loading") return;
    focusOnStart.current = false;
    const target = document.querySelector(allowed ? ".mission-page textarea" : ".mission-page .prerequisite-link");
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [progress.status, allowed]);
  const blocked = support && mission.prerequisites.length > 0 && !allowed;
  const world = worlds.find((item) => item.slug === mission.track);
  const crumbs = [{ label: "Миры", to: "/worlds" }];
  if (world) crumbs.push({ label: world.title, to: `/worlds/${world.slug}` },
    { label: "Мини-курс", to: `/worlds/${world.slug}/lessons/${mission.lesson}` });
  crumbs.push({ label: mission.title });
  return <>
    <Breadcrumbs items={crumbs} />
    <div className="mission-title-row"><h1>{mission.title}</h1><span className="difficulty">{difficultyLabels[mission.difficulty]}</span></div>
    {!support && <p className="stage-note">Для этого типа задания редактор и проверка пока недоступны.</p>}
    {mission.related_tracks && <nav className="related-worlds" aria-label="Связанные миры">{mission.related_tracks.map((slug) =>
      <Link key={slug} to={`/worlds/${slug}`}>{worlds.find((w) => w.slug === slug).title}</Link>)}</nav>}
    {support?.layout === 'final_portfolio' && !blocked ? <FinalWorkspace key={`${mission.id}:${mission.content_version}`} mission={mission} progress={progress} /> : support?.layout === "first_words" ? <div className="first-words-path">
      <FirstWordsTheory />
      <div className="mission-workspace starter-workspace"><MissionWorkspace key={`${mission.id}:${mission.content_version}`} mission={mission} progress={progress} /></div>
      <details className="learning-panel mission-notes"><summary>Подробнее о задании</summary>
        <h3>Учебная цель</h3><ContentText text={mission.objective} />
        <h3>Контекст</h3><ContentText text={mission.description} />
        <h3>Объяснение</h3><ContentText text={mission.explanation} />
        <h3>Ожидаемое поведение</h3><ContentText text={mission.expected_behavior} />
        <h3>Публичные критерии</h3><ul className="criteria-list">{mission.public_criteria.map((criterion, i) => <li key={i}><ContentText text={criterion} /></li>)}</ul>
      </details>
    </div> : blocked ? <div className="mission-locked">
      <div className="mission-locked-copy">
        <h2>{mission.objective}</h2>
        <ContentText text={mission.instructions} />
        <ProgressStatus progress={progress} mission={mission} />
      </div>
      <div className="mission-locked-model"><WorldModel slug={mission.track}/></div>
    </div> : <><nav className="workspace-jump" aria-label="Разделы миссии"><a href="#code-title">Код</a><a href="#result-title">Результат</a><a href="#theory-title">Теория</a></nav>
    <div className="mission-workspace">
      <section className="learning-panel theory-zone" aria-labelledby="theory-title"><span className="zone-label">01 · ТЕОРИЯ</span>
        <h2 id="theory-title">{support ? "Как это работает" : "Задание и подсказки"}</h2>
        <ContentText text={mission.explanation} />
        {!support && <><h3>Учебная цель</h3><ContentText text={mission.objective} />
          <details open><summary>Инструкция</summary><ContentText text={mission.instructions} /></details>
          <details><summary>Контекст</summary><ContentText text={mission.description} /></details></>}
        {!support && <ProgressiveHints key={`${mission.id}:${mission.content_version}`} hints={mission.hints} />}
      </section>
      {support ? <MissionWorkspace key={`${mission.id}:${mission.content_version}`} mission={mission} progress={progress} /> : <><section className="learning-panel code-zone" aria-labelledby="code-title"><span className="zone-label">02 · КОД</span>
        <h2 id="code-title">Стартовый код</h2><p>Исходный текст для чтения. Редактирование пока недоступно.</p>
        <pre className="starter-code" tabIndex={0} aria-label="Стартовый код миссии"><code>{mission.starter_code}</code></pre>
        <button className="button button-quiet" type="button" disabled>Редактор пока недоступен</button>
      </section>
      <section className="learning-panel result-zone" aria-labelledby="result-title"><span className="zone-label">03 · РЕЗУЛЬТАТ</span>
        <h2 id="result-title">Предпросмотр и результат</h2><div className="preview-placeholder"><span aria-hidden="true">&lt;/&gt;</span>
          <p>Предпросмотр не подключён. Код на этой странице не выполняется.</p></div>
        <h3>Ожидаемое поведение</h3><ContentText text={mission.expected_behavior} />
        <h3>Публичные критерии</h3><ul className="criteria-list">{mission.public_criteria.map((criterion, i) => <li key={i}><ContentText text={criterion} /></li>)}</ul>
        <button className="button button-quiet" type="button" disabled>Проверка пока недоступна</button>
      </section></>}
    </div></>}
    {mission.lesson && mission.track && <Link className="button button-quiet mission-return" to={`/worlds/${mission.track}/lessons/${mission.lesson}`}>
      ← К мини-курсу
    </Link>}
  </>;
}
function MissionResource({ missionId }) {
  const resource = useCatalogResource(`mission:${missionId}`, loadMission);
  const theme = missionId.split("-")[0];
  return <section className={`section inner-page learning-page mission-page theme-${theme}`}>
    <ResourceState resource={resource} headingTag="h1">{(mission) => <MissionContent mission={mission} />}</ResourceState>
  </section>;
}
export default function Mission() {
  const { missionId } = useParams();
  return isMissionId(missionId) ? <MissionResource missionId={missionId} /> : <NotFound />;
}
