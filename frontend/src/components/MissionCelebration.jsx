import { useEffect, useState } from "react";

// A finite, deterministic particle burst. It appears only when MissionWorkspace
// holds a fresh, non-stale, server-accepted result. No timers or effects perform
// checks, award progress, or modify learner code.
const colors = ["#38c978", "#75d6b1", "#f0b941", "#2ca7cc", "#f38e58", "#d8e68e"];
const particles = Array.from({ length: 28 }, (_, i) => ({
  "--burst-x": `${Math.round(Math.cos(i * 2.39996) * (68 + i % 6 * 17))}px`,
  "--burst-rise": `-${28 + (i % 7) * 10}px`,
  "--burst-fall": `${64 + i % 5 * 20}px`,
  "--burst-spin": `${(i % 2 ? 1 : -1) * (140 + i * 15)}deg`,
  "--burst-color": colors[i % colors.length],
  "--burst-delay": `${i % 5 * 22}ms`,
}));
export default function MissionCelebration() {
  const [active, setActive] = useState(true);
  useEffect(() => {
    const timeout = window.setTimeout(() => setActive(false), 1650);
    return () => window.clearTimeout(timeout);
  }, []);
  if (!active) return null;
  return <div className="mission-confetti" aria-hidden="true">
    {particles.map((style, index) => <i key={index} style={style} />)}
  </div>;
}
