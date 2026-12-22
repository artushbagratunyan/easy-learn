import { useEffect, useRef } from "react";

// Deterministic placement keeps the sky still across rerenders and theme changes.
const stars = Array.from({ length: 76 }, (_, i) => ({
  left: ((i * 61.8 + i * i * 1.34) % 100) + "%",
  top: ((i * 23.712 + i * i * .72) % 100) + "%",
  animationDelay: -(i * .73 % 7) + "s",
  animationDuration: (3.5 + i % 5) + "s"
}));

export default function NightSky({ portal = false }) {
  const sky = useRef(null);
  useEffect(() => {
    if (!portal) return;
    const el = sky.current;
    const motion = window.matchMedia("(pointer:fine) and (prefers-reduced-motion:no-preference)");
    let frame = 0;
    let x = 0, y = 0;
    function position() {
      frame = 0;
      el.style.setProperty("--drift-x", x + "px");
      el.style.setProperty("--drift-y", y + "px");
    }
    function move(event) {
      if (!motion.matches || el.closest('[data-paused="true"]')) return;
      x = (event.clientX / innerWidth - .5) * 26;
      y = (event.clientY / innerHeight - .5) * 17;
      if (!frame) frame = requestAnimationFrame(position);
    }
    window.addEventListener("pointermove", move, { passive: true });
    return () => { window.removeEventListener("pointermove", move); cancelAnimationFrame(frame); };
  }, [portal]);
  return <div className="sky" ref={sky} aria-hidden="true">
    {portal && <div className="portal-camera">
      <div className="portal-plane">
        <img src="/adventure/portal.webp" alt="" fetchPriority="high" draggable="false"/>
        <div className="vortex">
          <i className="aura"/><i className="plasma"/><i className="corona"/>
          <span className="flare"/>
          {Array.from({length: 12}, (_, i) => <b key={i} style={{"--angle": (i * 137.5) + "deg", animationDelay: (-i * .41) + "s"}}/>)}
        </div>
        <svg className="light-stream" viewBox="0 0 1792 768" fill="none">
          <path d="M1418 634 C1418 542 1241 551 1297 510 S1484 500 1355 474 S1343 454 1312 428"/>
        </svg>
      </div>
    </div>}
    <div className="starlight">{stars.map((style, i) => <i key={i} style={style}/>)}</div>
    <div className="comet"/><div className="comet twin"/>
  </div>;
}
