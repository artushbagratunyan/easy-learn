import { Link } from "react-router-dom";

export const difficultyLabels = { starter: "Стартовый", basic: "Базовый", advanced: "Продвинутый" };

export default function MissionCard({ mission, progress }) {
  const entry = progress?.data?.missions.find(m => m.mission_id === mission.id);
  const state = entry?.state;
  const action = state === "completed" ? "Повторить" : state === "locked" ? "Как открыть"
    : mission.prerequisites.length && !entry ? "Условия" : "Начать";
  return <li className="mission-card" data-state={state}>
    <Link className="mission-row" to={`/missions/${mission.id}`}>
      <span className="mission-number" aria-hidden="true">{String(mission.order).padStart(2, "0")}</span>
      <div className="mission-summary">
        <h3>{mission.title}</h3>
        <span>{difficultyLabels[mission.difficulty]}{state === "completed" ? " · Завершена" : state === "locked" ? " · Закрыта" : ""}</span>
      </div>
      <span className="mission-action">{action}
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12h16m-6-6 6 6-6 6" />
        </svg>
      </span>
    </Link>
  </li>;
}
