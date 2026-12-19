import { useEffect, useRef, useState } from "react";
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
import ProgressStatus from "../components/ProgressStatus.jsx";
import { useProgress } from "../hooks/useProgress.js";
import { prepareAttempt, submitAttempt, progressMessage } from "../services/progressApi.js";
import FirstWordsTheory from "../components/FirstWordsTheory.jsx";
import { byteLength, checkHtmlMission, MAX_CODE_BYTES } from "../services/checkApi.js";
import { htmlCapability } from "../services/missionCapabilities.js";
const loadMission = (catalog, signal, key) => catalog.getMission(key.slice(8), { signal });

function ProgressiveHints({ hints }) {
  const [visible, setVisible] = useState(0);
  return <div className="mission-hints"><h3>Нужна помощь?</h3>
    <ol id="mission-hint-list" aria-live="polite">{hints.slice(0, visible).map((hint, index) => <li key={index}><ContentText text={hint} /></li>)}</ol>
    {visible < hints.length && <button className="button button-quiet" type="button" aria-controls="mission-hint-list" onClick={() => setVisible(visible + 1)}>
      {visible ? "Следующая подсказка" : "Показать подсказку"}</button>}
  </div>;
}

function checkMessage(error) {
  if (error.kind === "empty") return "Введите HTML-код перед проверкой.";
  if (error.kind === "size" || error.kind === "body_size" || error.status === 413) return "Код или запрос слишком большой. Сократите решение.";
  if (error.status === 403) return "Не удалось подтвердить запрос. Обновите страницу и попробуйте снова.";
  if (error.status === 409) return "Задание обновилось. Обновите страницу перед проверкой.";
  if (error.status === 429) return `Слишком много проверок. Повторите через ${error.retryAfter || 60} сек.`;
  if (error.kind === "network") return "Сервер проверки недоступен. Проверьте соединение и попробуйте снова.";
  if (error.kind === "format") return "Получен неожиданный ответ сервера. Попробуйте позже.";
  return "Проверка сейчас недоступна. Попробуйте позже.";
}

function HtmlMissionWorkspace({ mission, progress }) {
  const { catalog } = useCatalog();
  const support = htmlCapability(mission);
  const [code, setCode] = useState(mission.starter_code);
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
  const oversized = byteLength(code) > MAX_CODE_BYTES;
  return <>
    <section className="learning-panel code-zone" aria-labelledby="code-title"><span className="zone-label">02 · ПОПРОБУЙ</span>
      <h2 id="code-title">{support.codeTitle || "Преврати приветствие в абзац"}</h2>
      <ContentText text={mission.instructions} />
      <CodeEditor value={code} onChange={changeCode} sizing={support.editor} firstWords={support.layout === "first_words"} />
      <div className="editor-actions"><button className="button button-primary" type="button" onClick={check} disabled={fixture || pending || requiresPageReload || oversized || !code.trim() || !(allowed || legacy)}>
          {pending ? "Проверяем…" : submission.current ? "Повторить ту же попытку" : "Проверить решение"}</button>
        <button className="button button-quiet" type="button" onClick={reset}>Восстановить заготовку</button></div>
      {legacy && <p role="status">Проверка без сохранения прогресса.</p>}
      <CheckResult result={result} stale={checkedCode !== code} pending={pending} error={error} successText={support.successText} />
      <ProgressStatus progress={progress} mission={mission} />
      {fixture && <p className="fixture-check-notice">В режиме демонстрационных данных серверная проверка недоступна.</p>}
      {!code.trim() && <p role="status">Введите HTML-код перед проверкой. Можно восстановить заготовку.</p>}
      {support.layout === "first_words" && <ProgressiveHints key={`${mission.id}:${mission.content_version}`} hints={mission.hints} />}
    </section>
    <section className="learning-panel result-zone" aria-labelledby="result-title"><span className="zone-label">03 · РЕЗУЛЬТАТ</span>
      <h2 id="result-title">Твой остров</h2>
      <div className={`mission-scene${passed ? " mission-scene-success" : ""}`} aria-hidden="true">
        <img src="/adventure/gate.webp" alt="" /><div className="island-beacon">✦</div><span>{passed ? support.sceneSuccess : support.sceneInitial}</span>
      </div>
      {passed && <div className="island-arrival" ref={arrivalPanel}>
        <h3 ref={arrivalTitle} tabIndex={-1}>{support.sceneSuccess}</h3>
        <p>{support.successText || "Ты написал свой первый абзац. Маленькая строка — начало большого приключения."}</p>
        <Link className="button button-primary" to={`/worlds/${mission.track}/lessons/${mission.lesson}`}>Продолжить обучение →</Link>
        <p className="continuation-caption">Вернуться к мини-курсу «Основы HTML»</p>
        {!next && mission.id === 'html-01' && legacy && <><button type="button" className="button button-quiet" disabled aria-describedby="next-mission-note">Следующая миссия готовится</button>
        <p id="next-mission-note">«Название острова» пока недоступно.</p></>}
        {next && nextAvailable && <Link className="button button-primary" to={`/missions/${next}`}>Следующая доступная миссия →</Link>}
      </div>}
      <h3>{support.previewTitle || "Твоё приветствие на странице"}</h3><HtmlPreview code={code} mission={mission} />
    </section>
  </>;
}

export function MissionContent({ mission }) {
  const support = htmlCapability(mission);
  const { catalog } = useCatalog();
  const progress = useProgress(catalog.source !== "fixtures");
  const entry = progress.data?.missions.find(m => m.mission_id === mission.id && m.content_version === mission.content_version);
  const allowed = ['available', 'completed'].includes(entry?.state);
  const world = worlds.find((item) => item.slug === mission.track);
  const crumbs = [{ label: "Миры", to: "/worlds" }];
  if (world) crumbs.push({ label: world.title, to: `/worlds/${world.slug}` },
    { label: "Мини-курс", to: `/worlds/${world.slug}/lessons/${mission.lesson}` });
  crumbs.push({ label: mission.title });
  return <>
    <Breadcrumbs items={crumbs} /><span className="eyebrow">{mission.id} · ОПИСАНИЕ МИССИИ</span>
    <div className="mission-title-row"><h1>{mission.title}</h1><span className="difficulty">{difficultyLabels[mission.difficulty]}</span></div>
    <p className="stage-note">{support
      ? support.introduction
      : "Для этого типа задания редактор и проверка пока недоступны."}</p>
    {mission.related_tracks && <nav className="related-worlds" aria-label="Связанные миры">{mission.related_tracks.map((slug) =>
      <Link key={slug} to={`/worlds/${slug}`}>{worlds.find((w) => w.slug === slug).title}</Link>)}</nav>}
    {support?.layout === "first_words" ? <div className="first-words-path">
      <FirstWordsTheory />
      <div className="mission-workspace starter-workspace"><HtmlMissionWorkspace key={`${mission.id}:${mission.content_version}`} mission={mission} progress={progress} /></div>
      <details className="learning-panel mission-notes"><summary>Подробнее о задании</summary>
        <h3>Учебная цель</h3><ContentText text={mission.objective} />
        <h3>Контекст</h3><ContentText text={mission.description} />
        <h3>Объяснение</h3><ContentText text={mission.explanation} />
        <h3>Ожидаемое поведение</h3><ContentText text={mission.expected_behavior} />
        <h3>Публичные критерии</h3><ul className="criteria-list">{mission.public_criteria.map((criterion, i) => <li key={i}><ContentText text={criterion} /></li>)}</ul>
      </details>
    </div> : <><nav className="workspace-jump" aria-label="Разделы миссии"><a href="#theory-title">Задание</a><a href="#code-title">Код</a><a href="#result-title">Результат</a></nav>
    <div className="mission-workspace">
      <section className="learning-panel theory-zone" aria-labelledby="theory-title"><span className="zone-label">01 · ТЕОРИЯ</span>
        <h2 id="theory-title">Задание и подсказки</h2><h3>Учебная цель</h3><ContentText text={mission.objective} />
        <details open><summary>Инструкция</summary><ContentText text={mission.instructions} /></details>
        <details><summary>Контекст</summary><ContentText text={mission.description} /></details>
        <details open><summary>Объяснение</summary><ContentText text={mission.explanation} /></details>
        <ProgressiveHints key={`${mission.id}:${mission.content_version}`} hints={mission.hints} />
        <p className="prerequisites">Зависимости: {mission.prerequisites.length ? mission.prerequisites.join(", ") : "нет"}.</p>
      </section>
      {support && !allowed ? <section className="learning-panel code-zone" aria-labelledby="code-title"><h2 id="code-title">Доступ к миссии</h2><ProgressStatus progress={progress} mission={mission} /></section>
      : support ? <HtmlMissionWorkspace key={`${mission.id}:${mission.content_version}`} mission={mission} progress={progress} /> : <><section className="learning-panel code-zone" aria-labelledby="code-title"><span className="zone-label">02 · КОД</span>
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
