import { Link } from "react-router-dom";

const art = { html: "html", css: "css", javascript: "js", python: "python" };

export default function WorldCard({ world }) {
  return <Link className={`world-card theme-${world.slug}`} to={`/worlds/${world.slug}`}>
    <span className="world-card-art">
      <img src={`/adventure/${art[world.slug]}.webp`} alt="" loading="lazy" />
      <span className="world-card-number">МИР {String(["html", "css", "javascript", "python"].indexOf(world.slug) + 1).padStart(2, "0")}</span>
      <span className="tech-badge" aria-hidden="true">{world.icon}</span>
    </span>
    <span className="world-card-copy"><strong>{world.title}<span aria-hidden="true">↗</span></strong>
      <span>{world.description}</span>
      <small>{world.language} <span className="world-card-cta">Исследовать мир →</span></small>
    </span>
  </Link>;
}
