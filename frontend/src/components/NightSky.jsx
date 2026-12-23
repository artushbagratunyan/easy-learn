// Deterministic, low-contrast points for the dark secondary pages.
// The hero now has its own architectural route composition.
const stars = Array.from({ length: 36 }, (_, i) => ({
  left: ((i * 61.8 + i * i * 1.34) % 100) + "%",
  top: ((i * 23.712 + i * i * .72) % 100) + "%"
}));
export default function NightSky() {
  return <div className="sky" aria-hidden="true">
    <div className="starlight">{stars.map((style, i) => <i key={i} style={style}/>)}</div>
  </div>;
}
