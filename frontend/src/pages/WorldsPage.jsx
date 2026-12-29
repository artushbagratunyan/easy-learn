import { Link } from "react-router-dom";
import { ResourceState, EmptyState } from "../components/CatalogStates.jsx";
import { useCatalogResource } from "../hooks/useCatalogResource.js";
import NightSky from "../components/NightSky.jsx";
import WorldNetwork from "../components/WorldNetwork.jsx";
import FinalMissionCard from '../components/FinalMissionCard.jsx';
const loadWorlds = (catalog, signal) => catalog.getTracks({ signal });

export default function Worlds() {
  const resource = useCatalogResource("worlds", loadWorlds);
  return <section className="cartography">
    <NightSky/>
    <h1 className="story-title">Карта <em>миров</em></h1>
    <ResourceState resource={resource}>{tracks => tracks.length
      ? <><WorldNetwork tracks={tracks}/>
        <nav className="chart-key" aria-label="Список миров">{tracks.map(track =>
          <Link key={track.slug} className={'world-card chart-link theme-' + track.slug} to={'/worlds/' + track.slug}>
            <span>{String(track.order).padStart(2, '0')}</span>{track.name}
          </Link>)}</nav></> : <EmptyState title="Миры ещё не опубликованы"/>}</ResourceState>
    <FinalMissionCard/>
  </section>;
}
