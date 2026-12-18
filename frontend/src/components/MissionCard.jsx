import { Link } from "react-router-dom";
export const difficultyLabels = { starter: "Стартовый", basic: "Базовый", advanced: "Продвинутый" };
export default function MissionCard({ mission, progress }) {
  const entry = progress?.data?.missions.find(m => m.mission_id === mission.id);
  const accessible = !progress || progress.status === 'disabled' ||
    (progress.status === 'ready' && ['available', 'completed'].includes(entry?.state)) ||
    (mission.id === 'html-01' && (!progress.data || progress.status === 'loading'));
  return <li className="mission-card">
    <span className="mission-number" aria-hidden="true">{String(mission.order).padStart(2, "0")}</span>
    <div><span className="difficulty">{difficultyLabels[mission.difficulty]}</span>
      <h3>{accessible ? <Link to={`/missions/${mission.id}`}>{mission.title}<span aria-hidden="true"> ↗</span></Link> : mission.title}</h3>
      {entry && <p>{entry.state === 'completed' ? 'Завершена' : entry.state === 'available' ? 'Доступна' : 'Закрыта'}</p>}
      <p className="prerequisites">Зависимости: {mission.prerequisites.length ? mission.prerequisites.join(", ") : "нет"}.</p>
    </div>
  </li>;
}
