import { Route, Routes } from "react-router-dom";
import AppLayout from "./AppLayout.jsx";
import Home from "../pages/HomePage.jsx";
import Worlds from "../pages/WorldsPage.jsx";
import World from "../pages/WorldPage.jsx";
import NotFound from "../pages/NotFoundPage.jsx";
import { CatalogProvider } from "./CatalogProvider.jsx";
import Lesson from "../pages/LessonPage.jsx";
import Mission from "../pages/MissionPage.jsx";
export default function App({ catalog, initialResources }) {
 return <CatalogProvider catalog={catalog} initialResources={initialResources}><AppLayout><Routes>
  <Route path="/" element={<Home />} />
  <Route path="/worlds" element={<Worlds />} />
  <Route path="/worlds/:slug" element={<World />} />
  <Route path="/worlds/:slug/lessons/:lessonSlug" element={<Lesson />} />
  <Route path="/missions/:missionId" element={<Mission />} />
  <Route path="*" element={<NotFound />} />
 </Routes></AppLayout></CatalogProvider>;
}
