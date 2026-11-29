import WorldCard from "../components/WorldCard.jsx";
import { worlds } from "../features/learning/worlds.js";

export default function Worlds() {
  return (
    <section className="section inner-page">
      <span className="eyebrow">КАРТА ПРИКЛЮЧЕНИЙ</span>
      <h1>Четыре мира. Твой путь.</h1>
      <p>Выбери направление, с которого хочешь начать.</p>
      <div className="world-grid">
        {worlds.map((world) => (
          <WorldCard key={world.slug} world={world} />
        ))}
      </div>
    </section>
  );
}
