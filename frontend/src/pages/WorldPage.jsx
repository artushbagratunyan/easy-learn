import { Link, useParams } from "react-router-dom";
import { worlds } from "../features/learning/worlds.js";
import NotFound from "./NotFoundPage.jsx";

export default function World() {
  const { slug } = useParams();
  const world = worlds.find((item) => item.slug === slug);
  if (!world) return <NotFound />;
  return (
    <section className="section inner-page">
      <Link className="back-link" to="/worlds">
        ← Все миры
      </Link>
      <span className="eyebrow">МИР {world.language.toUpperCase()}</span>
      <h1>{world.title}</h1>
      <p>{world.description}</p>
      <div className="coming-panel">
        <strong>Путь обучения готовится</strong>
        <p>
          В этом мире запланировано {world.missions} миссий. Содержимое, редактор и
          безопасная проверка кода появятся в следующих этапах.
        </p>
        <Link className="button button-primary" to="/worlds">
          Другие миры →
        </Link>
      </div>
    </section>
  );
}
