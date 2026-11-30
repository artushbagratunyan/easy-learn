import { Link } from "react-router-dom";
export const difficultyLabels = { starter: "Стартовый", basic: "Базовый", advanced: "Продвинутый" };
export default function MissionCard({ mission }) {
  return <li className="mission-card">
    <span className="mission-number" aria-hidden="true">{String(mission.order).padStart(2, "0")}</span>
    <div><span className="difficulty">{difficultyLabels[mission.difficulty]}</span>
      <h3><Link to={`/missions/${mission.id}`}>{mission.title}<span aria-hidden="true"> ↗</span></Link></h3>
      <p className="prerequisites">Зависимости: {mission.prerequisites.length ? mission.prerequisites.join(", ") : "нет"}.</p>
    </div>
  </li>;
}
