import { Link, useParams } from "react-router-dom";
import { useCatalogResource } from "../hooks/useCatalogResource.js";
import { isMissionId } from "../services/catalogSchema.js";
import { worlds } from "../features/learning/worlds.js";
import { ResourceState } from "../components/CatalogStates.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import ContentText from "../components/ContentText.jsx";
import { difficultyLabels } from "../components/MissionCard.jsx";
import NotFound from "./NotFoundPage.jsx";
const loadMission = (catalog, signal, key) => catalog.getMission(key.slice(8), { signal });
export function MissionContent({ mission }) {
  const world = worlds.find((item) => item.slug === mission.track);
  const crumbs = [{ label: "Миры", to: "/worlds" }];
  if (world) crumbs.push({ label: world.title, to: `/worlds/${world.slug}` },
    { label: "Мини-курс", to: `/worlds/${world.slug}/lessons/${mission.lesson}` });
  crumbs.push({ label: mission.title });
  return <>
    <Breadcrumbs items={crumbs} /><span className="eyebrow">{mission.id} · ОПИСАНИЕ МИССИИ</span>
    <h1>{mission.title}</h1><span className="difficulty">{difficultyLabels[mission.difficulty]}</span>
    <p className="stage-note">Wave 1 · изучение описания. Редактор, предпросмотр и проверка кода ещё не подключены.</p>
    {mission.related_tracks && <nav className="related-worlds" aria-label="Связанные миры">{mission.related_tracks.map((slug) =>
      <Link key={slug} to={`/worlds/${slug}`}>{worlds.find((w) => w.slug === slug).title}</Link>)}</nav>}
    <div className="mission-workspace">
      <section className="learning-panel theory-zone" aria-labelledby="theory-title"><span className="zone-label">01 · ТЕОРИЯ</span>
        <h2 id="theory-title">Теория и подсказки</h2><h3>Контекст</h3><ContentText text={mission.description} />
        <h3>Учебная цель</h3><ContentText text={mission.objective} /><h3>Инструкция</h3><ContentText text={mission.instructions} />
        <h3>Объяснение</h3><ContentText text={mission.explanation} />
        <div className="mission-hints"><h3>Подсказки</h3>{mission.hints.map((hint, i) => <details key={i}>
          <summary>Подсказка {i + 1}</summary><ContentText text={hint} /></details>)}</div>
        <p className="prerequisites">Зависимости: {mission.prerequisites.length ? mission.prerequisites.join(", ") : "нет"}.</p>
      </section>
      <section className="learning-panel code-zone" aria-labelledby="code-title"><span className="zone-label">02 · КОД</span>
        <h2 id="code-title">Стартовый код</h2><p>Исходный текст для чтения. Редактирование пока недоступно.</p>
        <pre className="starter-code" tabIndex={0} aria-label="Стартовый код миссии"><code>{mission.starter_code}</code></pre>
        <button className="button button-quiet" type="button" disabled>Редактор — в следующей волне</button>
      </section>
      <section className="learning-panel result-zone" aria-labelledby="result-title"><span className="zone-label">03 · РЕЗУЛЬТАТ</span>
        <h2 id="result-title">Предпросмотр и результат</h2><div className="preview-placeholder"><span aria-hidden="true">&lt;/&gt;</span>
          <p>Предпросмотр не подключён. Код на этой странице не выполняется.</p></div>
        <h3>Ожидаемое поведение</h3><ContentText text={mission.expected_behavior} />
        <h3>Публичные критерии</h3><ul className="criteria-list">{mission.public_criteria.map((criterion, i) => <li key={i}><ContentText text={criterion} /></li>)}</ul>
        <button className="button button-quiet" type="button" disabled>Проверка пока недоступна</button>
      </section>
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
