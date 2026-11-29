import { Link } from "react-router-dom";
import Navigation from "./Navigation.jsx";
export default function Header() { return (
      <header className="site-header">
        <Link className="brand" to="/" aria-label="Easy Learn — главная">
          <span className="brand-mark">✦</span> Easy<span>Learn</span>
        </Link>
        <Navigation />
        <Link className="header-cta" to="/worlds">
          Начать путь <span aria-hidden="true">↗</span>
        </Link>
      </header>

); }
