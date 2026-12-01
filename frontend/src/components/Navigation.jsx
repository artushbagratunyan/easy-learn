import { NavLink } from "react-router-dom";
import { ui } from "../i18n/ui.js";

export default function Navigation({ onNavigate }) {
  return <nav className="side-nav" aria-label="Главное меню">
    <div className="nav-group"><p>ПРИКЛЮЧЕНИЕ</p>
      <NavLink to="/" end onClick={onNavigate}><span aria-hidden="true">⌂</span> {ui("home")}</NavLink>
      <NavLink to="/worlds" onClick={onNavigate}><span aria-hidden="true">◇</span> {ui("worlds")}</NavLink>
    </div>
    <div className="nav-group"><p>О ПРОЕКТЕ</p>
      <a href="/#how-it-works" onClick={onNavigate}><span aria-hidden="true">✧</span> {ui("howItWorks")}</a>
    </div>
  </nav>;
}
