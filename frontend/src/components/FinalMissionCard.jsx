import { Link } from 'react-router-dom';
import { useCatalog } from '../app/CatalogProvider.jsx';
import { useCatalogResource } from '../hooks/useCatalogResource.js';
import { useProgress } from '../hooks/useProgress.js';
const load = (catalog, signal) => catalog.getMission('final-01', { signal });

export default function FinalMissionCard({ onNavigate }) {
  const { catalog } = useCatalog();
  const resource = useCatalogResource('mission:final-01', load);
  const progress = useProgress(catalog.source !== 'fixtures');
  if (resource.status !== 'ready') return null;
  const mission = resource.data;
  const entry = progress.status === 'ready' && progress.data.missions.find(m => m.mission_id === mission.id && m.content_version === mission.content_version);
  const state = entry?.state;
  return <section className="learning-panel final-mission-card" aria-label="Финальная миссия">
    <span className="chapter-line">29 · ФИНАЛЬНАЯ МИССИЯ</span>
    <h2>{mission.title}</h2>
    <p>{state === 'completed' ? 'Путеводитель завершён. Прогресс подтверждён сервером.' : state === 'available' ?
      'Все четыре мира пройдены. Собери единый путеводитель.' : 'Откроется после завершения всех 28 миссий четырёх миров.'}</p>
    <Link className="button button-primary" to="/missions/final-01" onClick={onNavigate}>{state === 'completed' ? 'Открыть завершённый путеводитель' : state === 'available' ? 'Начать финальную миссию' : 'Условия финальной миссии'} →</Link>
  </section>;
}
