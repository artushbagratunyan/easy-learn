import WorldCard from "../components/WorldCard.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import { ResourceState, EmptyState } from "../components/CatalogStates.jsx";
import { worlds } from "../features/learning/worlds.js";
import { useCatalogResource } from "../hooks/useCatalogResource.js";
import Atlas from "../components/Atlas.jsx";
const loadWorlds = (catalog, signal) => catalog.getTracks({ signal });
export default function Worlds() {
  const resource = useCatalogResource("worlds", loadWorlds);
  return <section className="section inner-page">
    <Breadcrumbs items={[{ label: "Миры" }]} />
    <span className="eyebrow">КАРТА ПРИКЛЮЧЕНИЙ</span><h1>Четыре мира. Твой путь.</h1>
    <p>Выбери направление, с которого хочешь начать. В плане 28 миссий четырёх миров и одна общая итоговая.</p>
    <ResourceState resource={resource}>{(tracks) => tracks.length
      ? <><Atlas tracks={tracks} /><div className="world-grid">{tracks.map((track) => <WorldCard key={track.slug}
        world={{ ...worlds.find((world) => world.slug === track.slug), title: track.name,
          description: track.description, missions: track.mission_count }} />)}</div></>
      : <EmptyState title="Миры ещё не опубликованы" />}</ResourceState>
  </section>;
}
