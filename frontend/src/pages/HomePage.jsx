import { Link } from "react-router-dom";
import { ResourceState, EmptyState } from "../components/CatalogStates.jsx";
import { useCatalogResource } from "../hooks/useCatalogResource.js";
import WorldNetwork from "../components/WorldNetwork.jsx";
import { Icon, Island } from "../components/Signs.jsx";
import FinalMissionCard from '../components/FinalMissionCard.jsx';

const loadWorlds = (catalog, signal) => catalog.getTracks({ signal });

function CourseRail({ tracks }) {
  return <nav className="course-rail" aria-label="Учебные миры">
    {tracks.map(track => <Link key={track.slug} to={'/worlds/' + track.slug}
      className={'course-stop theme-' + track.slug}>
      <Island slug={track.slug}/>
      <span className="stop-label"><small>{String(track.order).padStart(2, '0')}</small>
        <strong>{track.name}</strong></span>
      <Icon name="next" size={16}/>
    </Link>)}
  </nav>;
}

export default function Home() {
  const resource = useCatalogResource("worlds", loadWorlds);
  return <div className="departure">
    <div className="frontispiece">
      <div className="opening">
        <div className="chapter-line"><span/>Основы программирования</div>
        <h1>Миры <em>кода</em></h1>
        <p>Построй свою первую страницу, добавь ей цвет и напиши программу. Начни с острова HTML или выбери мир на карте.</p>
        <div className="departure-actions">
          <Link className="start-quest" to="/missions/html-01">Начать с HTML <Icon name="arrow" size={21}/></Link>
          <Link className="map-link" to="/worlds"><Icon name="atlas" size={20}/>Выбрать мир</Link>
        </div>
      </div>
      <WorldNetwork compact tracks={resource.status === "ready" ? resource.data : []}/>
    </div>
    <div className="course-dock">
      <ResourceState resource={resource}>{tracks => tracks.length
        ? <CourseRail tracks={tracks}/> : <EmptyState title="Миры ещё не опубликованы"/>}</ResourceState>
    </div>
    <FinalMissionCard/>
  </div>;
}
