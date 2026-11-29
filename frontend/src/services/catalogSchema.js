// API 0.1 public allowlists. Unknown properties never reach page components.
export const trackSlugs = ["html", "css", "javascript", "python"];
export const isTrackSlug = (value) => trackSlugs.includes(value);
export const isLessonSlug = (value) => typeof value === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(value);
export const isMissionId = (value) => typeof value === "string" && /^(?:(?:html|css|javascript|python)-0[1-7]|final-01)$/.test(value);

export class CatalogError extends Error {
  constructor(kind, status) {
    super(kind);
    this.name = "CatalogError";
    this.kind = kind;
    this.status = status;
  }
}
const invalid = () => { throw new CatalogError("format"); };
const object = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : invalid();
const text = (value, max) => typeof value === "string" && value.length <= max && value.trim() ? value : invalid();
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max ? value : invalid();
const id = (value, check) => check(value) ? value : invalid();
const list = (value, max, parse) => Array.isArray(value) && value.length <= max ? value.map(parse) : invalid();
const unique = (items, key) => new Set(items.map(key)).size === items.length ? items : invalid();
const ordered = (items) => unique(items, (item) => item.order).sort((a, b) => a.order - b.order);
const prerequisites = (value) => unique(list(value, 28, (item) => id(item, isMissionId)), (item) => item);

export function parseMissionSummary(value) {
  const v = object(value);
  const difficulty = ["starter", "basic", "advanced"].includes(v.difficulty) ? v.difficulty : invalid();
  return {
    id: id(v.id, isMissionId), title: text(v.title, 160),
    order: integer(v.order, 1, v.id === "final-01" ? 29 : 7), difficulty,
    prerequisites: prerequisites(v.prerequisites),
  };
}
export function parseLessonSummary(value) {
  const v = object(value);
  return { slug: id(v.slug, isLessonSlug), title: text(v.title, 160),
    objective: text(v.objective, 1000), order: integer(v.order, 1, 100) };
}
export function parseTrack(value) {
  const v = object(value);
  return { slug: id(v.slug, isTrackSlug), name: text(v.name, 100),
    description: text(v.description, 2000), order: integer(v.order, 1, 4),
    mission_count: integer(v.mission_count, 0, 7) };
}
export function parseTracks(value) {
  return ordered(unique(list(object(value).results, 4, parseTrack), (v) => v.slug));
}
export function parseLessons(value) {
  return ordered(unique(list(object(value).results, 100, parseLessonSummary), (v) => v.slug));
}
function missionList(value) {
  return ordered(unique(list(value, 7, parseMissionSummary), (v) => v.id));
}
export function parseTrackDetail(value) {
  const v = object(value);
  const result = { ...parseTrack(v), lessons: parseLessons({ results: v.lessons }), missions: missionList(v.missions) };
  if (result.missions.some((m) => !m.id.startsWith(`${result.slug}-`))) invalid();
  return result;
}
export function parseLesson(value) {
  const v = object(value);
  const result = { ...parseLessonSummary(v), track: id(v.track, isTrackSlug),
    content: text(v.content, 20000), missions: missionList(v.missions) };
  if (result.missions.some((m) => !m.id.startsWith(`${result.track}-`))) invalid();
  return result;
}
export function parseMission(value) {
  const v = object(value);
  const result = { ...parseMissionSummary(v),
    track: v.id === "final-01" && v.track === null ? null : id(v.track, isTrackSlug),
    lesson: v.id === "final-01" && v.lesson === null ? null : id(v.lesson, isLessonSlug),
    objective: text(v.objective, 1000), description: text(v.description, 2000),
    instructions: text(v.instructions, 8000), explanation: text(v.explanation, 12000),
    starter_code: typeof v.starter_code === "string" && new TextEncoder().encode(v.starter_code).length <= 32768 ? v.starter_code : invalid(),
    hints: list(v.hints, 3, (item) => text(item, 2000)),
    expected_behavior: text(v.expected_behavior, 4000),
    check_type: text(v.check_type, 32), public_criteria: list(v.public_criteria, 20, (item) => text(item, 1000)),
  };
  if (!result.hints.length || !result.public_criteria.length || result.prerequisites.includes(result.id)) invalid();
  if (!/^[a-z_]+$/.test(result.check_type)) invalid();
  if (result.id === "html-01" && result.check_type !== "html_structure") invalid();
  if (result.id === "final-01") {
    if (result.track !== null || result.lesson !== null || result.order !== 29) invalid();
    result.related_tracks = unique(list(v.related_tracks, 4, (s) => id(s, isTrackSlug)), (s) => s);
    if (result.related_tracks.length !== 4) invalid();
    if (result.prerequisites.length !== 4 || trackSlugs.some((s) => !result.prerequisites.includes(`${s}-07`))) invalid();
  } else if (!result.id.startsWith(`${result.track}-`)) invalid();
  return result;
}
