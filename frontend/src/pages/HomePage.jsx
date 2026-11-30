import { Link } from "react-router-dom";
import WorldCard from "../components/WorldCard.jsx";
import { worlds } from "../features/learning/worlds.js";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-orbit orbit-one" aria-hidden="true" />
        <div className="hero-orbit orbit-two" aria-hidden="true" />
        <div className="hero-content">
          <span className="pill">✦ Твоё приключение начинается здесь</span>
          <h1>
            Не просто учи код.
            <br />
            <span>Играй в него.</span>
          </h1>
          <p>
            Исследуй четыре мира программирования. Пиши настоящий код, решай
            задачи и открывай новые навыки шаг за шагом.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/worlds">
              Выбрать мир <span aria-hidden="true">→</span>
            </Link>
            <a className="button button-quiet" href="#how-it-works">
              Как это работает
            </a>
          </div>
          <div className="hero-stats" aria-label="О проекте">
            <div>
              <strong>4</strong>
              <span>мира</span>
            </div>
            <div>
              <strong>29</strong>
              <span>миссий: 28 + 1 итоговая</span>
            </div>
            <div>
              <strong>∞</strong>
              <span>возможностей</span>
            </div>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-ring ring-outer" />
          <div className="art-ring ring-inner" />
          <div className="art-core">&lt;/&gt;</div>
          <span className="art-spark spark-one">✦</span>
          <span className="art-spark spark-two">✧</span>
          <span className="art-spark spark-three">✦</span>
        </div>
      </section>

      <section className="section worlds-section" id="worlds">
        <div className="section-heading">
          <span className="eyebrow">КАРТА ПРИКЛЮЧЕНИЙ</span>
          <h2>Выбери свой мир</h2>
          <p>
            Каждый мир учит новому языку через короткие объяснения и
            практические задания.
          </p>
        </div>
        <div className="world-grid">
          {worlds.map((world) => (
            <WorldCard key={world.slug} world={world} />
          ))}
        </div>
      </section>

      <section className="section how-section" id="how-it-works">
        <div className="section-heading">
          <span className="eyebrow">ТВОЙ ПУТЬ</span>
          <h2>Учись, создавая</h2>
        </div>
        <div className="steps">
          <div>
            <span>01</span>
            <h3>Выбери мир</h3>
            <p>Начни с HTML, CSS, JavaScript или Python.</p>
          </div>
          <div>
            <span>02</span>
            <h3>Напиши код</h3>
            <p>
              Решай миссии в редакторе, получай подсказки и проверяй результат.
            </p>
          </div>
          <div>
            <span>03</span>
            <h3>Расти дальше</h3>
            <p>Закрепляй навыки и переходи к следующей задаче.</p>
          </div>
        </div>
      </section>
    </>
  );
}
