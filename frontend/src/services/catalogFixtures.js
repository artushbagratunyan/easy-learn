import fixture from "../features/learning/fixtures/html-01.json" with { type: "json" };
import { worlds } from "../features/learning/worlds.js";
import { createCatalogApi } from "./catalogApi.js";

export function createFixtureCatalog({ development = false } = {}) {
  if (!development) throw new Error("Fixtures are available only in explicit development mode");
  const { mission, lessonContent } = fixture;
  const summary = ({ id, title, order, difficulty, prerequisites }) => ({ id, title, order, difficulty, prerequisites });
  const lesson = { slug: mission.lesson, track: "html", title: "Основы HTML",
    objective: mission.objective, content: lessonContent, order: 1, missions: [summary(mission)] };
  const { slug, title, objective, order } = lesson;
  const lessonSummary = { slug, title, objective, order };
  const tracks = worlds.map((world, i) => ({ slug: world.slug, name: world.title,
    description: world.description, order: i + 1, mission_count: world.missions }));
  const responses = new Map([["/api/tracks/", { results: tracks }],
    [`/api/lessons/${lesson.slug}/`, lesson], [`/api/challenges/${mission.id}/`, mission]]);
  for (const track of tracks) {
    const lessons = track.slug === "html" ? [lessonSummary] : [];
    responses.set(`/api/tracks/${track.slug}/`, { ...track, lessons,
      missions: track.slug === "html" ? [summary(mission)] : [] });
    responses.set(`/api/lessons/?track=${track.slug}`, { results: lessons });
  }
  const catalog = createCatalogApi({ fetchImpl: async (path, { signal } = {}) => {
    signal?.throwIfAborted();
    await Promise.resolve();
    signal?.throwIfAborted();
    const exists = responses.has(path);
    return new Response(JSON.stringify(exists ? responses.get(path) : { error: { code: "not_found" } }), {
      status: exists ? 200 : 404, headers: { "Content-Type": "application/json" },
    });
  } });
  return { ...catalog, source: "fixtures" };
}
