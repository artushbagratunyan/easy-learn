import { CatalogError, isTrackSlug, isLessonSlug, isMissionId,
  parseTracks, parseTrackDetail, parseLessons, parseLesson, parseMission } from "./catalogSchema.js";

export function createCatalogApi({ fetchImpl = globalThis.fetch } = {}) {
  async function get(path, parse, { signal } = {}) {
    let response;
    try {
      response = await fetchImpl(path, {
        method: "GET", credentials: "same-origin", redirect: "error",
        headers: { Accept: "application/json" }, signal,
      });
    } catch (error) {
      if (error?.name === "AbortError") throw error;
      throw new CatalogError("network");
    }
    if (!response.ok) throw new CatalogError(response.status === 404 ? "not_found" : "http", response.status);
    if (!/^application\/(?:[a-z0-9.+-]+\+)?json(?:\s*;|$)/i.test(response.headers.get("content-type") || "")) {
      throw new CatalogError("format");
    }
    let data;
    try { data = await response.json(); }
    catch (error) {
      if (error?.name === "AbortError") throw error;
      throw new CatalogError("format");
    }
    signal?.throwIfAborted();
    return parse(data);
  }
  const requireId = (value, check) => { if (!check(value)) throw new CatalogError("not_found", 404); };
  const match = (data, field, expected) => {
    if (data[field] !== expected) throw new CatalogError("format");
    return data;
  };
  return {
    source: "api",
    getTracks: (options) => get("/api/tracks/", parseTracks, options),
    getTrack: async (slug, options) => {
      requireId(slug, isTrackSlug);
      return match(await get(`/api/tracks/${encodeURIComponent(slug)}/`, parseTrackDetail, options), "slug", slug);
    },
    getLessons: async (slug, options) => {
      requireId(slug, isTrackSlug);
      return get(`/api/lessons/?track=${encodeURIComponent(slug)}`, parseLessons, options);
    },
    getLesson: async (slug, options) => {
      requireId(slug, isLessonSlug);
      return match(await get(`/api/lessons/${encodeURIComponent(slug)}/`, parseLesson, options), "slug", slug);
    },
    getMission: async (missionId, options) => {
      requireId(missionId, isMissionId);
      return match(await get(`/api/challenges/${encodeURIComponent(missionId)}/`, parseMission, options), "id", missionId);
    },
  };
}
