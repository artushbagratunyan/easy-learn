import { Link } from "react-router-dom";

export default function WorldCard({ world }) {
  return (
    <Link
      className={`world-card ${world.className}`}
      to={`/worlds/${world.slug}`}
    >
      <span className="world-icon" aria-hidden="true">
        {world.icon}
      </span>
      <span className="world-copy">
        <span className="eyebrow">
          {world.language} · {world.missions} миссий запланировано
        </span>
        <strong>{world.title}</strong>
        <span>{world.description}</span>
      </span>
      <span className="card-arrow" aria-hidden="true">
        ↗
      </span>
    </Link>
  );
}
