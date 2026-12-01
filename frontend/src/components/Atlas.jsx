import { Link } from "react-router-dom";
import { worlds } from "../features/learning/worlds.js";

const positions = {
  html: [16, 53], css: [37, 82], javascript: [62, 57], python: [83, 83],
};

export default function Atlas({ tracks }) {
  return <div className="atlas-panel">
    <div className="atlas-stage">
      <img className="atlas-art" src="/adventure/atlas.webp" alt="" />
      <div className="atlas-vignette" aria-hidden="true" />
      <span className="atlas-eyebrow">✧ АТЛАС МИРОВ</span>
      <span className="atlas-index">01 / 04</span>
      <svg className="atlas-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M16 52 C21 64 27 78 37 81 S48 59 62 56 S73 64 83 82" />
      </svg>
      {tracks.map((track, index) => {
        const world = worlds.find((item) => item.slug === track.slug);
        if (!world) return null;
        return <Link key={track.slug} className={`atlas-pin theme-${track.slug}`}
          style={{ left: `${positions[track.slug][0]}%`, top: `${positions[track.slug][1]}%` }}
          to={`/worlds/${track.slug}`} aria-label={`${track.name}, открыть мир`}>
          <span className="pin-marker" aria-hidden="true">{world.icon}</span>
          <span className="pin-label"><strong>{track.name}</strong><small>{String(index + 1).padStart(2, "0")} · открыть мир</small></span>
        </Link>;
      })}
    </div>
    <div className="map-legend"><span>Четыре мира программирования</span><Link to="/worlds">Все миры →</Link></div>
  </div>;
}
