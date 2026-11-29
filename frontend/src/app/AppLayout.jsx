import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
import { useCatalog } from "./CatalogProvider.jsx";
import RouteEffects from "./RouteEffects.jsx";
export default function AppLayout({ children }) {
  const { catalog } = useCatalog();
  return <div className="app-shell"><a className="skip-link" href="#main-content">К содержимому</a>
    <Header /><RouteEffects />
    {catalog.source === "fixtures" && <aside className="source-notice" aria-label="Источник данных">
      Демонстрационные данные Wave 0 · описания для разработки, без прогресса и проверки кода.
    </aside>}
    <main id="main-content" tabIndex={-1}>{children}</main><Footer /></div>;
}
