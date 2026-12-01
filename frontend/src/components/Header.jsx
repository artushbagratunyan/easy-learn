import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Navigation from "./Navigation.jsx";
import { worlds } from "../features/learning/worlds.js";
import { ui } from "../i18n/ui.js";

export default function Header({ theme, onToggleTheme }) {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [pathname]);
  const slug = pathname.startsWith("/worlds/") ? pathname.split("/")[2] : pathname.startsWith("/missions/") ? pathname.split("/")[2]?.split("-")[0] : null;
  const world = worlds.find((item) => item.slug === slug);
  const context = pathname === "/" ? ui("map") : pathname === "/worlds" ? ui("worlds") : world?.title || ui("adventure");
  return <>
    {menuOpen && <button type="button" className="mobile-overlay" aria-label={ui("closeMenu")} onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
      <Link className="brand" to="/" onClick={() => setMenuOpen(false)} aria-label="Easy Learn — главная">
        <span className="brand-icon" aria-hidden="true">⌘</span><span>easy<span>-learn</span></span>
      </Link>
      <Navigation onNavigate={() => setMenuOpen(false)} />
      <div className="sidebar-foot">✧ &nbsp; Учись, создавая</div>
    </aside>
    <header className="site-header">
      <button className="icon-button mobile-menu" type="button" aria-label={menuOpen ? ui("closeMenu") : ui("openMenu")}
        aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? "✕" : "☰"}</button>
      <div className="topbar-context"><span aria-hidden="true">✧</span><span>{ui("adventure")}</span><span aria-hidden="true">›</span><strong>{context}</strong></div>
      <Link className="mobile-brand" to="/">easy<span>-learn</span></Link>
      <div className="top-actions"><span className="language-state" title="Учебные материалы сейчас доступны на русском языке">RU</span>
        <button className="theme-switch" type="button" onClick={onToggleTheme}
          aria-label={theme === "dark" ? ui("lightTheme") : ui("darkTheme")}
          aria-pressed={theme === "light"} title={theme === "dark" ? "Светлая тема" : "Тёмная тема"}>
          <span aria-hidden="true">{theme === "dark" ? "☾" : "☀"}</span>
        </button>
      </div>
    </header>
  </>;
}
