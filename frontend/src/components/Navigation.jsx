import { NavLink } from "react-router-dom";
export default function Navigation() { return (
        <nav aria-label="Главное меню">
          <NavLink to="/" end>
            Главная
          </NavLink>
          <NavLink to="/worlds">Миры</NavLink>
          <a href="/#how-it-works">Как это работает</a>
        </nav>
); }
