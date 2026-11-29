import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
export default function AppLayout({ children }) { return <div className="app-shell"><Header /><main id="main-content">{children}</main><Footer /></div>; }
