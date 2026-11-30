import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="section inner-page">
      <h1>Страница не найдена</h1>
      <Link className="button button-primary" to="/">
        На главную →
      </Link>
    </section>
  );
}
