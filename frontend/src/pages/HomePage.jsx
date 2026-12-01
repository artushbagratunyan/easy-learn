import { Link } from "react-router-dom";
import WorldCard from "../components/WorldCard.jsx";
import { worlds } from "../features/learning/worlds.js";
import Atlas from "../components/Atlas.jsx";
import { ResourceState, EmptyState } from "../components/CatalogStates.jsx";
import { useCatalogResource } from "../hooks/useCatalogResource.js";

const loadWorlds = (catalog, signal) => catalog.getTracks({ signal });

export default function Home() {
  const resource = useCatalogResource("worlds", loadWorlds);
  return (
    <div className="landing section">
      <section className="hero" aria-labelledby="home-title">
        <img className="hero-picture" src="/adventure/portal.webp" alt="" />
        <div className="hero-content"><span className="pill">✦ ПРИКЛЮЧЕНИЕ В МИРЕ КОДА</span>
          <h1 id="home-title">Не просто учи код.<br /><span>Создавай миры.</span></h1>
          <p>Исследуй четыре мира программирования. Читай короткие уроки, пиши код и отправляй доступные решения на серверную проверку.</p>
          <div className="hero-actions"><Link className="button button-primary" to="/worlds">Выбрать мир <span aria-hidden="true">→</span></Link>
            <a className="button button-quiet" href="#how-it-works">Как это работает</a></div>
        </div>
        <span className="hero-coordinates" aria-hidden="true">✧ 04 МИРА / 29 МИССИЙ В ПЛАНЕ</span>
      </section>
      <section className="home-map" id="worlds"><div className="section-heading"><div><span className="eyebrow">КАРТА ПРИКЛЮЧЕНИЙ</span>
        <h2>Исследуй миры</h2><p>Открой опубликованные учебные материалы каждого мира.</p></div>
        <Link className="map-view-link" to="/worlds">Карточки миров ↗</Link></div>
        <ResourceState resource={resource}>{(tracks) => tracks.length ? <Atlas tracks={tracks} /> : <EmptyState title="Миры ещё не опубликованы" />}</ResourceState>
      </section>
      <section className="home-worlds"><div className="section-heading"><div><span className="eyebrow">ЧЕТЫРЕ НАПРАВЛЕНИЯ</span><h2>Выбери свой мир</h2></div></div>
        <ResourceState resource={resource}>{(tracks) => tracks.length ? <div className="world-grid">{tracks.map((track) => {
          const world = worlds.find((item) => item.slug === track.slug);
          return world && <WorldCard key={track.slug} world={{ ...world, title: track.name, description: track.description, missions: track.mission_count }} />;
        })}</div> : <EmptyState title="Миры ещё не опубликованы" />}</ResourceState>
      </section>
      <section className="how-section" id="how-it-works"><div className="section-heading"><div><span className="eyebrow">ТВОЙ ПУТЬ</span><h2>Учись, создавая</h2></div></div>
        <div className="steps"><div><span>01</span><h3>Выбери мир</h3><p>Начни с HTML, CSS, JavaScript или Python.</p></div>
          <div><span>02</span><h3>Изучи урок</h3><p>Читай объяснение и переходи к опубликованной миссии.</p></div>
          <div><span>03</span><h3>Напиши код</h3><p>Для доступных заданий получи результат серверной проверки.</p></div></div>
      </section>
    </div>
  );
}
