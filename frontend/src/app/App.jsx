import { Route, Routes } from "react-router-dom";
import AppLayout from "./AppLayout.jsx";
import Home from "../pages/HomePage.jsx";
import Worlds from "../pages/WorldsPage.jsx";
import World from "../pages/WorldPage.jsx";
import NotFound from "../pages/NotFoundPage.jsx";
export default function App() {
 return <AppLayout><Routes>
  <Route path="/" element={<Home />} />
  <Route path="/worlds" element={<Worlds />} />
  <Route path="/worlds/:slug" element={<World />} />
  <Route path="*" element={<NotFound />} />
 </Routes></AppLayout>;
}
