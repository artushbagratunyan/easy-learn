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
import NightSky from "../components/NightSky.jsx";
import { Island, Icon } from "../components/Signs.jsx";

const loadWorld = (catalog, signal, key) => catalog.getTrack(key.slice(6), { signal });
export function WorldContent({ track }) {
  const { catalog } = useCatalog();
  const progress = useProgress(catalog.source !== "fixtures");
  const stat = progress.data?.worlds.find(w => w.track === track.slug);
  return <>
    <div className="course-reading">{track.lessons.length ? track.lessons.map(lesson =>
      <Link className="read-lesson" key={lesson.slug} to={'/worlds/' + track.slug + '/lessons/' + lesson.slug}>
        <Icon name="atlas"/><span>Открыть мини-курс · {lesson.title}</span><Icon name="arrow" size={18}/>
      </Link>) : <EmptyState title="Уроки готовятся"/>}</div>
    <section className="mission-route">
      <div className="route-label"><h2>Миссии</h2>
        {stat && <span>Пройдено {stat.completed} из {stat.published_total}</span>}</div>
      {track.missions.length ? <ol className="mission-list">{track.missions.map(mission =>
        <MissionCard key={mission.id} mission={mission} progress={progress}/>)}</ol>
        : <EmptyState title="Описания миссий готовятся"/>}
    </section>
  </>;
}
function WorldResource({ slug }) {
  const world = worlds.find(item => item.slug === slug);
  const resource = useCatalogResource('world:' + slug, loadWorld);
  return <section className={'world-journey theme-' + slug}>
    <NightSky/>
    <div className="world-spread">
      <div className="world-info">
        <Breadcrumbs items={[{ label: "Миры", to: "/worlds" }, { label: world.title }]}/>
        <h1 className="story-title">{resource.status === "ready" ? resource.data.name : world.title}</h1>
        <p>{resource.status === "ready" ? resource.data.description : world.description}</p>
        <ResourceState resource={resource}>{track => <WorldContent track={track}/>}</ResourceState>
      </div>
      <div className="world-portrait"><div className="astrolabe"/><Island slug={slug}/></div>
    </div>
  </section>;
}
export default function World() {
  const { slug } = useParams();
  return isTrackSlug(slug) ? <WorldResource slug={slug}/> : <NotFound/>;
}
