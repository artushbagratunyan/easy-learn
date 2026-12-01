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
import { byteLength, checkHtml01, MAX_CODE_BYTES } from "../services/checkApi.js";
const loadMission = (catalog, signal, key) => catalog.getMission(key.slice(8), { signal });

function checkMessage(error) {
  if (error.kind === "empty") return "Введите HTML-код перед проверкой.";
  if (error.kind === "size" || error.kind === "body_size" || error.status === 413) return "Код или запрос слишком большой. Сократите решение.";
  if (error.status === 403) return "Не удалось подтвердить запрос. Обновите страницу и попробуйте снова.";
  if (error.status === 429) return `Слишком много проверок. Повторите через ${error.retryAfter || 60} сек.`;
  if (error.kind === "network") return "Сервер проверки недоступен. Проверьте соединение и попробуйте снова.";
  if (error.kind === "format") return "Получен неожиданный ответ сервера. Попробуйте позже.";
  return "Проверка сейчас недоступна. Попробуйте позже.";
}

function HtmlMissionWorkspace({ mission }) {
  const { catalog } = useCatalog();
  const [code, setCode] = useState(mission.starter_code);
  const [result, setResult] = useState(null);
  const [checkedCode, setCheckedCode] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const active = useRef(null);
  const sequence = useRef(0);
  const fixture = catalog.source === "fixtures";
  useEffect(() => () => { sequence.current++; active.current?.abort(); }, []);
  const changeCode = (next) => {
    sequence.current++;
    active.current?.abort();
    active.current = null;
    setPending(false);
    setError("");
    setCode(next);
  };
  const reset = () => {
    if (code !== mission.starter_code && !window.confirm("Сбросить изменения и восстановить исходный код?")) return;
    changeCode(mission.starter_code);
    setResult(null);
    setCheckedCode(null);
  };
  const check = async () => {
    if (active.current || fixture) return;
    const controller = new AbortController();
    active.current = controller;
    const current = ++sequence.current;
    setPending(true);
    setError("");
    try {
      const checked = await checkHtml01(code, { signal: controller.signal });
      if (current !== sequence.current) return;
      setResult(checked);
      setCheckedCode(code);
    } catch (failure) {
      if (current !== sequence.current || failure.name === "AbortError") return;
      setError(checkMessage(failure));
    } finally {
      if (current === sequence.current) { active.current = null; setPending(false); }
    }
  };
  const oversized = byteLength(code) > MAX_CODE_BYTES;
  return <>
    <section className="learning-panel code-zone" aria-labelledby="code-title"><span className="zone-label">02 · КОД</span>
      <h2 id="code-title">HTML-редактор</h2><CodeEditor value={code} onChange={changeCode} />
      <div className="editor-actions"><button className="button button-quiet" type="button" onClick={reset}>Восстановить заготовку</button>
        <button className="button button-primary" type="button" onClick={check} disabled={fixture || pending || oversized || !code.trim()}>
          {pending ? "Проверяем…" : "Проверить решение"}</button></div>
      {fixture && <p className="fixture-check-notice">В режиме демонстрационных данных серверная проверка недоступна.</p>}
    </section>
    <section className="learning-panel result-zone" aria-labelledby="result-title"><span className="zone-label">03 · РЕЗУЛЬТАТ</span>
      <h2 id="result-title">Сцена и предпросмотр</h2>
      <div className={`mission-scene${result?.passed && checkedCode === code ? " mission-scene-success" : ""}`} aria-hidden="true">
        <img src="/adventure/gate.webp" alt="" /><span>{result?.passed && checkedCode === code ? "Путь открыт" : "Создай структуру страницы"}</span>
      </div>
      <h3>HTML-предпросмотр</h3><HtmlPreview code={code} />
      <CheckResult result={result} stale={checkedCode !== code} pending={pending} error={error} />
      <h3>Ожидаемое поведение</h3><ContentText text={mission.expected_behavior} />
      <h3>Публичные критерии</h3><ul className="criteria-list">{mission.public_criteria.map((criterion, i) => <li key={i}><ContentText text={criterion} /></li>)}</ul>
    </section>
  </>;
}

export function MissionContent({ mission }) {
  const world = worlds.find((item) => item.slug === mission.track);
  const crumbs = [{ label: "Миры", to: "/worlds" }];
  if (world) crumbs.push({ label: world.title, to: `/worlds/${world.slug}` },
    { label: "Мини-курс", to: `/worlds/${world.slug}/lessons/${mission.lesson}` });
  crumbs.push({ label: mission.title });
  return <>
    <Breadcrumbs items={crumbs} /><span className="eyebrow">{mission.id} · ОПИСАНИЕ МИССИИ</span>
    <h1>{mission.title}</h1><span className="difficulty">{difficultyLabels[mission.difficulty]}</span>
    <p className="stage-note">{mission.id === "html-01" && mission.check_type === "html_structure"
      ? "Изучите задание, измените код и отправьте решение на проверку."
      : "Для этого типа задания редактор и проверка пока недоступны."}</p>
    {mission.related_tracks && <nav className="related-worlds" aria-label="Связанные миры">{mission.related_tracks.map((slug) =>
      <Link key={slug} to={`/worlds/${slug}`}>{worlds.find((w) => w.slug === slug).title}</Link>)}</nav>}
    <nav className="workspace-jump" aria-label="Разделы миссии"><a href="#theory-title">Задание</a><a href="#code-title">Код</a><a href="#result-title">Результат</a></nav>
    <div className="mission-workspace">
      <section className="learning-panel theory-zone" aria-labelledby="theory-title"><span className="zone-label">01 · ТЕОРИЯ</span>
        <h2 id="theory-title">Задание и подсказки</h2><h3>Учебная цель</h3><ContentText text={mission.objective} />
        <details open><summary>Инструкция</summary><ContentText text={mission.instructions} /></details>
        <details><summary>Контекст</summary><ContentText text={mission.description} /></details>
        <details><summary>Объяснение</summary><ContentText text={mission.explanation} /></details>
        <div className="mission-hints"><h3>Подсказки</h3>{mission.hints.map((hint, i) => <details key={i}>
          <summary>Подсказка {i + 1}</summary><ContentText text={hint} /></details>)}</div>
        <p className="prerequisites">Зависимости: {mission.prerequisites.length ? mission.prerequisites.join(", ") : "нет"}.</p>
      </section>
      {mission.id === "html-01" && mission.check_type === "html_structure" ? <HtmlMissionWorkspace key={mission.id} mission={mission} /> : <><section className="learning-panel code-zone" aria-labelledby="code-title"><span className="zone-label">02 · КОД</span>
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
    </div>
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
