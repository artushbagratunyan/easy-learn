import { NavLink } from "react-router-dom";
import { Icon } from "./Signs.jsx";

export default function Navigation({ onNavigate, onMissions, onHelp }) {
  return <nav className="journey-nav" aria-label="Главное меню">
    <NavLink to="/" end onClick={onNavigate}><Icon name="home" size={18}/>Главная</NavLink>
    <NavLink to="/worlds" onClick={onNavigate}><Icon name="atlas" size={18}/>Миры</NavLink>
    <button onClick={onMissions}><Icon name="missions" size={19}/>Миссии</button>
    <button className="mobile-help" onClick={onHelp}><Icon name="help" size={18}/>Как играть</button>
  </nav>;
}
