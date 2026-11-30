import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { createCatalogApi } from "../src/services/catalogApi.js";
import { createFixtureCatalog } from "../src/services/catalogFixtures.js";
import { parseMission } from "../src/services/catalogSchema.js";
import { startResourceRequest } from "../src/services/resourceRequest.js";
import { buildHtmlFixture, buildLessonContent } from "../../tools/sync-learning-fixture.mjs";

const fixture = createFixtureCatalog({ development: true });
const source = JSON.parse(await readFile(new URL("../src/features/learning/fixtures/html-01.json", import.meta.url), "utf8"));
const jsonResponse = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });
const tick = () => new Promise((resolve) => setImmediate(resolve));

test("all five API methods use contract paths, GET, same-origin credentials and signal", async () => {
  const track = await fixture.getTrack("html");
  const lesson = await fixture.getLesson("html-foundations");
  const mission = await fixture.getMission("html-01");
  const responses = [{ results: await fixture.getTracks() }, track, { results: track.lessons }, lesson, mission];
  const paths = [];
  const controller = new AbortController();
  const api = createCatalogApi({ fetchImpl: async (path, options) => {
    paths.push(path);
    assert.equal(options.method, "GET"); assert.equal(options.credentials, "same-origin");
    assert.equal(options.redirect, "error"); assert.equal(options.signal, controller.signal);
    assert.deepEqual(options.headers, { Accept: "application/json" });
    return jsonResponse(responses[paths.length - 1]);
  } });
  const options = { signal: controller.signal };
  assert.equal((await api.getTracks(options)).length, 4);
  await api.getTrack("html", options); await api.getLessons("html", options);
  await api.getLesson("html-foundations", options); await api.getMission("html-01", options);
  assert.deepEqual(paths, ["/api/tracks/", "/api/tracks/html/", "/api/lessons/?track=html", "/api/lessons/html-foundations/", "/api/challenges/html-01/"]);
});

for (const status of [400, 403, 404, 429, 500]) {
  test(`HTTP ${status} is a safe error without server body or fixture fallback`, async () => {
    let calls = 0;
    const api = createCatalogApi({ fetchImpl: async () => { calls++; return jsonResponse({ error: { message: "SECRET STACK TRACE" } }, status); } });
    await assert.rejects(api.getMission("html-01"), (error) => {
      assert.equal(error.kind, status === 404 ? "not_found" : "http");
      assert.equal(error.status, status); assert.ok(!error.message.includes("SECRET")); return true;
    });
    assert.equal(calls, 1); assert.equal(api.source, "api");
  });
}
test("network failures are sanitized", async () => {
  const api = createCatalogApi({ fetchImpl: async () => { throw new Error("internal network credentials"); } });
  await assert.rejects(api.getTracks(), (error) => error.kind === "network" && !error.message.includes("credentials"));
});
test("wrong content type and invalid JSON are rejected", async () => {
  for (const response of [new Response("<html>proxy error</html>"), new Response("{broken", { headers: { "Content-Type": "application/json" } })]) {
    await assert.rejects(createCatalogApi({ fetchImpl: async () => response }).getTracks(), { kind: "format" });
  }
});
test("invalid identifiers never reach fetch", async () => {
  let calls = 0;
  const api = createCatalogApi({ fetchImpl: async () => { calls++; } });
  for (const call of [() => api.getTrack("final"), () => api.getLesson("../../admin"), () => api.getMission("html-99")]) {
    await assert.rejects(call(), { kind: "not_found" });
  }
  assert.equal(calls, 0);
});
test("lesson slugs and Unicode limits follow contract field types, not narrower UI assumptions", async () => {
  const lesson = { ...await fixture.getLesson("html-foundations"), slug: "HTML_01", title: "🌍".repeat(160) };
  const api = createCatalogApi({ fetchImpl: async (path) => {
    assert.equal(path, "/api/lessons/HTML_01/"); return jsonResponse(lesson);
  } });
  assert.equal((await api.getLesson("HTML_01")).title, lesson.title);
});
test("malformed structures, duplicate IDs and mismatched resource identity are rejected", async () => {
  for (const data of [null, {}, { results: "wrong" }, { results: [{ slug: "unknown" }] }, { results: [await fixture.getTrack("html"), await fixture.getTrack("html")] }]) {
    await assert.rejects(createCatalogApi({ fetchImpl: async () => jsonResponse(data) }).getTracks(), { kind: "format" });
  }
  const wrong = { ...source.mission, id: "html-02" };
  await assert.rejects(createCatalogApi({ fetchImpl: async () => jsonResponse(wrong) }).getMission("html-01"), { kind: "format" });
  await assert.rejects(createCatalogApi({ fetchImpl: async () => jsonResponse({ ...source.mission, track: "css" }) }).getMission("html-01"), { kind: "format" });
});
test("public allowlists discard private and unexpected fields at all levels", async () => {
  const data = { ...source.mission, validation_rules: { secret: true }, hidden_test_cases: ["private"], answer: "private" };
  const api = createCatalogApi({ fetchImpl: async () => jsonResponse(data) });
  const publicMission = await api.getMission("html-01");
  for (const field of ["validation_rules", "hidden_test_cases", "answer"]) assert.ok(!(field in publicMission));
  const track = await fixture.getTrack("html"); track.lessons[0].answer = "private"; track.missions[0].validation_rules = "private";
  const cleaned = await createCatalogApi({ fetchImpl: async () => jsonResponse(track) }).getTrack("html");
  assert.ok(!("answer" in cleaned.lessons[0])); assert.ok(!("validation_rules" in cleaned.missions[0]));
});
test("mission format validates UTF-8 size, hints, criteria, difficulty and self-dependencies", () => {
  for (const patch of [{ starter_code: "я".repeat(16385) }, { hints: [] }, { public_criteria: [] }, { difficulty: "expert" }, { prerequisites: ["html-01"] }]) {
    assert.throws(() => parseMission({ ...source.mission, ...patch }), { kind: "format" });
  }
});
test("final-01 is cross-track with null lesson/track, never a fifth world", () => {
  const final = { ...source.mission, id: "final-01", track: null, lesson: null, order: 29,
    related_tracks: ["html", "css", "javascript", "python"], prerequisites: ["html-07", "css-07", "javascript-07", "python-07"] };
  assert.equal(parseMission(final).track, null);
  assert.throws(() => parseMission({ ...final, related_tracks: ["html"] }), { kind: "format" });
  assert.throws(() => parseMission({ ...final, prerequisites: [] }), { kind: "format" });
});
test("empty catalogs are valid, not malformed responses", async () => {
  assert.deepEqual(await createCatalogApi({ fetchImpl: async () => jsonResponse({ results: [] }) }).getTracks(), []);
});
test("AbortSignal reaches transport and abort stays an abort", async () => {
  const controller = new AbortController();
  const api = createCatalogApi({ fetchImpl: (_path, { signal }) => new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  }) });
  const promise = api.getTracks({ signal: controller.signal }); controller.abort();
  await assert.rejects(promise, { name: "AbortError" });
});
test("route request cleanup aborts and prevents late results from replacing current data", async () => {
  const states = [];
  let resolveOld; let oldSignal;
  const stop = startResourceRequest({ key: "old", catalog: fixture, onState: (state) => states.push(state),
    load: (_catalog, signal) => { oldSignal = signal; return new Promise((resolve) => { resolveOld = resolve; }); } });
  await tick(); stop();
  assert.equal(oldSignal.aborted, true);
  const stopNew = startResourceRequest({ key: "new", catalog: fixture, onState: (state) => states.push(state), load: async () => "current" });
  resolveOld("stale"); await tick(); stopNew();
  assert.deepEqual(states.map((s) => [s.key, s.status, s.data]), [["old", "loading", undefined], ["new", "loading", undefined], ["new", "ready", "current"]]);
});
test("route request errors support a fresh retry without reusing failed state", async () => {
  const states = [];
  const stop = startResourceRequest({ key: "retry", catalog: fixture, onState: (s) => states.push(s), load: async () => { throw new Error("failure"); } });
  await tick(); stop();
  const stopRetry = startResourceRequest({ key: "retry", catalog: fixture, onState: (s) => states.push(s), load: async () => "recovered" });
  await tick(); stopRetry();
  assert.deepEqual(states.map((s) => s.status), ["loading", "error", "loading", "ready"]);
});
test("fixtures require explicit development, share API shapes, and expose only the approved minimum", async () => {
  assert.throws(() => createFixtureCatalog(), /development/);
  assert.equal(fixture.source, "fixtures"); assert.equal((await fixture.getTracks()).length, 4);
  assert.equal((await fixture.getTrack("html")).mission_count, 7);
  assert.equal((await fixture.getTrack("html")).missions.length, 1);
  assert.deepEqual(await fixture.getLessons("css"), []);
  await assert.rejects(fixture.getMission("html-02"), { kind: "not_found" });
  await assert.rejects(fixture.getMission("final-01"), { kind: "not_found" });
  const first = await fixture.getMission("html-01"); first.title = "mutation";
  assert.equal((await fixture.getMission("html-01")).title, "Семантический маяк");
});
test("minimal fixture matches the approved Hayk source, including code and hints", async () => {
  assert.deepEqual(source.mission, await buildHtmlFixture());
  assert.equal(source.lessonContent, await buildLessonContent());
  assert.equal(source.mission.hints.length, 3); assert.equal(source.mission.public_criteria.length, 6);
});
