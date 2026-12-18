import { Link, useParams } from "react-router-dom";
import { worlds } from "../features/learning/worlds.js";
import { isTrackSlug } from "../services/catalogSchema.js";
import { useCatalogResource } from "../hooks/useCatalogResource.js";
import { ResourceState, EmptyState } from "../components/CatalogStates.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import MissionCard from "../components/MissionCard.jsx";
import NotFound from "./NotFoundPage.jsx";
import { useCatalog } from "../app/CatalogProvider.jsx";
import { useProgress } from "../hooks/useProgress.js";
const loadWorld = (catalog, signal, key) => catalog.getTrack(key.slice(6), { signal });
export function WorldContent({ track }) {
  const { catalog } = useCatalog();
  const progress = useProgress(catalog.source !== "fixtures");
  const worldProgress = progress.data?.worlds.find(w => w.track === track.slug);
  return <>
    <section className="learning-section"><h2>Учебные цели</h2>
      {track.lessons.length ? <ul className="objective-list">{track.lessons.map((lesson) => <li key={lesson.slug}>{lesson.objective}</li>)}</ul>
        : <p>{track.description}</p>}
    </section>
    <section className="learning-section"><div className="learning-heading"><h2>Мини-курс</h2><span>Сначала объяснение, затем практика</span></div>
      {track.lessons.length ? <ol className="lesson-list">{track.lessons.map((lesson) => <li key={lesson.slug} className="learning-panel">
        <span className="eyebrow">Урок {lesson.order}</span><h3>{lesson.title}</h3><p>{lesson.objective}</p>
        <Link className="button button-quiet" to={`/worlds/${track.slug}/lessons/${lesson.slug}`}>Открыть мини-курс →</Link>
      </li>)}</ol> : <EmptyState title="Уроки готовятся" />}
    </section>
    <section className="learning-section"><div className="learning-heading"><h2>Миссии</h2>
      <span>В источнике: {track.missions.length} · в плане: {track.mission_count}</span></div>
      {worldProgress && progress.status === 'ready' && <p>Завершено {worldProgress.completed} из {worldProgress.published_total} опубликованных миссий.</p>}
      <p>Зависимости показывают учебную последовательность.</p>
      {track.missions.length ? <ol className="mission-list">{track.missions.map((mission) => <MissionCard key={mission.id} mission={mission} progress={progress} />)}</ol>
        : <EmptyState title="Описания миссий готовятся" />}
    </section>
  </>;
}
function WorldResource({ slug }) {
  const world = worlds.find((item) => item.slug === slug);
  const resource = useCatalogResource(`world:${slug}`, loadWorld);
  return <section className={`section inner-page learning-page theme-${slug}`}>
    <Breadcrumbs items={[{ label: "Миры", to: "/worlds" }, { label: world.title }]} />
    <div className="world-banner"><img src={`/adventure/${slug === "javascript" ? "js" : slug}.webp`} alt="" />
      <div className="world-banner-copy"><span className="eyebrow">МИР {world.language.toUpperCase()}</span>
        <h1>{resource.status === "ready" ? resource.data.name : world.title}</h1>
        <p>{resource.status === "ready" ? resource.data.description : world.description}</p></div></div>
    <p className="stage-note">Путь обучения готовится: сейчас доступны описания опубликованных материалов.</p>
    <ResourceState resource={resource}>{(track) => <WorldContent track={track} />}</ResourceState>
  </section>;
}
export default function World() {
  const { slug } = useParams();
  return isTrackSlug(slug) ? <WorldResource slug={slug} /> : <NotFound />;
}
