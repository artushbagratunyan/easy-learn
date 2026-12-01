import { useLayoutEffect, useState } from "react";
import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
import { useCatalog } from "./CatalogProvider.jsx";
import RouteEffects from "./RouteEffects.jsx";
export default function AppLayout({ children }) {
  const { catalog } = useCatalog();
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "dark";
    try { return window.localStorage.getItem("easy-learn-theme") === "light" ? "light" : "dark"; }
    catch { return "dark"; }
  });
  useLayoutEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const toggleTheme = () => setTheme((current) => {
    const next = current === "dark" ? "light" : "dark";
    try { window.localStorage.setItem("easy-learn-theme", next); } catch { /* optional preference */ }
    return next;
  });
  return <div className="app-shell" data-theme={theme}><a className="skip-link" href="#main-content">К содержимому</a>
    <Header theme={theme} onToggleTheme={toggleTheme} /><RouteEffects />
    {catalog.source === "fixtures" && <aside className="source-notice" aria-label="Источник данных">
      Демонстрационные данные Wave 0 · описания для разработки, без прогресса и проверки кода.
    </aside>}
    <main id="main-content" tabIndex={-1}>{children}</main><Footer /></div>;
}
