import { Link, useParams } from "react-router-dom";
import { useCatalogResource } from "../hooks/useCatalogResource.js";
import { isTrackSlug, isLessonSlug } from "../services/catalogSchema.js";
import { worlds } from "../features/learning/worlds.js";
import { ResourceState, EmptyState } from "../components/CatalogStates.jsx";
import Breadcrumbs from "../components/Breadcrumbs.jsx";
import ContentText from "../components/ContentText.jsx";
import MissionCard from "../components/MissionCard.jsx";
import NotFound from "./NotFoundPage.jsx";
import { useCatalog } from "../app/CatalogProvider.jsx";
import { useProgress } from "../hooks/useProgress.js";
const loadLesson = async (catalog, signal, key) => {
  const [, track, slug] = key.split(":");
  const [lesson, lessons] = await Promise.all([catalog.getLesson(slug, { signal }), catalog.getLessons(track, { signal })]);
  return { lesson, lessons };
};
export function LessonContent({ lesson, lessons }) {
  const { catalog } = useCatalog();
  const progress = useProgress(catalog.source !== "fixtures");
  const index = lessons.findIndex((item) => item.slug === lesson.slug);
  const firstAvailable = progress.status === 'ready' ? lesson.missions.find(mission =>
    progress.data.missions.some(m => m.mission_id === mission.id && m.state === 'available'))
    : lesson.missions.find(m => m.id === 'html-01');
  return <>
    <div className="learning-panel"><span className="eyebrow">УЧЕБНАЯ ЦЕЛЬ</span><h2>{lesson.objective}</h2></div>
    <section className="learning-section"><h2>Короткое объяснение</h2><ContentText text={lesson.content} />
      <p className="stage-note">Видео и анимации будут подключаться вместе с утверждёнными учебными материалами.</p>
    </section>
    <section className="learning-section"><h2>Связанные миссии</h2>
      {lesson.missions.length ? <ol className="mission-list">{lesson.missions.map((mission) => <MissionCard key={mission.id} mission={mission} progress={progress} />)}</ol>
        : <EmptyState title="Миссии этого урока готовятся" />}
      {firstAvailable && <Link className="button button-quiet lesson-start" to={`/missions/${firstAvailable.id}`}>
        Начать первую доступную миссию →
      </Link>}
    </section>
    <nav className="lesson-navigation" aria-label="Навигация по мини-курсу">
      {index > 0 && <Link className="button button-quiet" to={`/worlds/${lesson.track}/lessons/${lessons[index - 1].slug}`}>← {lessons[index - 1].title}</Link>}
      <Link className="button button-quiet" to={`/worlds/${lesson.track}`}>К учебному миру</Link>
      {index >= 0 && index < lessons.length - 1 && <Link className="button button-quiet" to={`/worlds/${lesson.track}/lessons/${lessons[index + 1].slug}`}>{lessons[index + 1].title} →</Link>}
    </nav>
  </>;
}
function LessonResource({ slug, lessonSlug }) {
  const resource = useCatalogResource(`lesson:${slug}:${lessonSlug}`, loadLesson);
  const world = worlds.find((item) => item.slug === slug);
  return <section className={`section inner-page learning-page theme-${slug}`}>
    <Breadcrumbs items={[{ label: "Миры", to: "/worlds" }, { label: world.title, to: `/worlds/${slug}` },
      { label: resource.status === "ready" && resource.data.lesson.track === slug ? resource.data.lesson.title : "Мини-курс" }]} />
    <span className="eyebrow">МИНИ-КУРС · {world.language}</span>
    <ResourceState resource={resource} headingTag="h1">{({ lesson, lessons }) => lesson.track !== slug || !lessons.some((l) => l.slug === lessonSlug)
      ? <NotFound /> : <><h1>{lesson.title}</h1><LessonContent lesson={lesson} lessons={lessons} /></>}</ResourceState>
  </section>;
}
export default function Lesson() {
  const { slug, lessonSlug } = useParams();
  return isTrackSlug(slug) && isLessonSlug(lessonSlug) ? <LessonResource slug={slug} lessonSlug={lessonSlug} /> : <NotFound />;
}
