import { useEffect, useLayoutEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Header from "../components/Header.jsx";
import { useCatalog } from "./CatalogProvider.jsx";
import RouteEffects from "./RouteEffects.jsx";

function readPreference(name) {
  try { return window.localStorage.getItem("easy-learn-" + name); } catch { return null; }
}
function savePreference(name, value) {
  try { window.localStorage.setItem("easy-learn-" + name, value); } catch { /* optional */ }
}
export default function AppLayout({ children }) {
  const { catalog } = useCatalog();
  const { pathname } = useLocation();
  const [theme, setTheme] = useState(() => readPreference("theme") === "light" ? "light" : "dark");
  const [paused, setPaused] = useState(() => readPreference("motion") === "off");
  useLayoutEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => { savePreference("motion", paused ? "off" : "on"); }, [paused]);
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    savePreference("theme", next);
    setTheme(next);
  };
  return <div className="app-shell" data-theme={theme} data-paused={paused} data-landing={pathname === "/"}>
    <a className="skip-link" href="#main-content">К содержимому</a>
    <Header theme={theme} onToggleTheme={toggleTheme} paused={paused} onPause={() => setPaused(!paused)} />
    <RouteEffects />
    {catalog.source === "fixtures" && <aside className="source-notice" aria-label="Источник данных">
      Демонстрационные данные Wave 0 · без прогресса и проверки кода.
    </aside>}
    <main id="main-content" tabIndex={-1} key={pathname}>{children}</main>
  </div>;
}
