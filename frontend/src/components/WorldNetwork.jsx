import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import WorldModel from "./WorldModel.jsx";
import { Icon } from "./Signs.jsx";

const stations = [
  { slug: "html", name: "HTML Island", detail: "Структура", number: "01" },
  { slug: "css", name: "CSS Kingdom", detail: "Стиль", number: "02" },
  { slug: "javascript", name: "JavaScript City", detail: "Логика", number: "03" },
  { slug: "python", name: "Python Universe", detail: "Программы", number: "04" }
];

// Move the decorative artwork, not the links or their hit areas. One rAF
// coalesces pointer input without React renders. Touch stays completely still.
function useCamera() {
  const ref = useRef(null);
  useEffect(() => {
    const stage = ref.current;
    const query = matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    let frame = 0;
    let nextX = 0, nextY = 0;
    function apply() {
      frame = 0;
      stage.style.setProperty("--camera-x", nextX + "px");
      stage.style.setProperty("--camera-y", nextY + "px");
    }
    function queue(x, y) {
      nextX = x; nextY = y;
      if (!frame) frame = requestAnimationFrame(apply);
    }
    const reset = () => queue(0, 0);
    function move(event) {
      if (event.pointerType !== "mouse" || !query.matches || stage.closest('[data-paused="true"]')) return reset();
      const bounds = stage.getBoundingClientRect();
      queue(((event.clientX - bounds.left) / bounds.width - .5) * 9,
        ((event.clientY - bounds.top) / bounds.height - .5) * 7);
    }
    stage.addEventListener("pointermove", move, { passive: true });
    stage.addEventListener("pointerleave", reset);
    stage.addEventListener("pointercancel", reset);
    window.addEventListener("blur", reset);
    query.addEventListener("change", reset);
    return () => {
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", reset);
      stage.removeEventListener("pointercancel", reset);
      window.removeEventListener("blur", reset);
      query.removeEventListener("change", reset);
      cancelAnimationFrame(frame);
    };
  }, []);
  return ref;
}

export default function WorldNetwork({ tracks, compact = false }) {
  const stage = useCamera();
  const published = new Map(tracks.map(track => [track.slug, track]));
  return <div className={'world-network' + (compact ? ' network-hero' : ' network-map')} ref={stage}>
    <div className="network-caption"><span><i/> ATLAS / 04</span><span>КАРТА ЗНАНИЙ</span></div>
    <div className="network-plane">
      <svg className="network-lines" viewBox="0 0 640 420" preserveAspectRatio="none" aria-hidden="true">
        <g className="network-grid">
          <path d="M32 152 310 12 608 160 330 302z M32 210 310 70 608 218 330 360z M32 268 310 128 608 276 330 418z"/>
          <path d="m98 119 297 149m-224-186 298 149m-226-186 297 149M103 187 380 48M172 222 451 83M243 257 522 118"/>
          <path d="M32 152v116m298 34v116m278-258v116"/>
        </g>
        <g className="network-route">
          <path d="M320 246v30" className="route-trunk"/>
          <path d="M320 246 170 171v-53" pathLength="100" className="route-segment route-html"/>
          <path d="M320 246 490 161v-43" pathLength="100" className="route-segment route-css"/>
          <path d="M320 276 170 351" pathLength="100" className="route-segment route-javascript"/>
          <path d="M320 276 490 361" pathLength="100" className="route-segment route-python"/>
          <path d="m320 235 12 6v12l-12 6-12-6v-12z" className="route-junction"/>
        </g>
      </svg>
      {stations.map(station => {
        const track = published.get(station.slug);
        const body = <>
          <span className="station-model"><WorldModel slug={station.slug}/></span>
          <span className="station-label"><span className="station-number">{station.number}</span>
            <span className="station-name">{track?.name || station.name}<small>{station.detail}</small></span>
            {track && <Icon name="next" size={15}/>}</span>
        </>;
        return track ? <Link key={station.slug} className={'network-station theme-' + station.slug}
          to={'/worlds/' + station.slug} aria-label={track.name + ' — ' + station.detail}>{body}</Link>
          : <div key={station.slug} className={'network-station theme-' + station.slug} aria-hidden="true">{body}</div>;
      })}
    </div>
    <div className="network-footer"><span>ОСНОВЫ / ПРОЕКТЫ</span><span>01 — 04</span></div>
  </div>;
}
