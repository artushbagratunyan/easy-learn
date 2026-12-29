import { Link } from 'react-router-dom';
import { useCatalog } from '../app/CatalogProvider.jsx';
import { useProgress } from '../hooks/useProgress.js';

export default function FinalMissionCard({ onNavigate, progress: providedProgress }) {
  const { catalog } = useCatalog();
  const ownProgress = useProgress(!providedProgress && catalog.source !== 'fixtures');
  const progress = providedProgress || ownProgress;
  const entry = progress.status === 'ready' && progress.data.missions.find(m => m.mission_id === 'final-01' && m.content_version === 1);
  if (!entry) return null;
  const state = entry?.state;
  return <section className="learning-panel final-mission-card" aria-label="Финальная миссия">
    <span className="chapter-line">29 · ФИНАЛЬНАЯ МИССИЯ</span>
    <h2>Единый путеводитель экспедиции</h2>
    <p>{state === 'completed' ? 'Путеводитель завершён. Прогресс подтверждён сервером.' : state === 'available' ?
      'Все четыре мира пройдены. Собери единый путеводитель.' : 'Откроется после завершения всех 28 миссий четырёх миров.'}</p>
    <Link className="button button-primary" to="/missions/final-01" onClick={onNavigate}>{state === 'completed' ? 'Открыть завершённый путеводитель' : state === 'available' ? 'Начать финальную миссию' : 'Условия финальной миссии'} →</Link>
  </section>;
}
