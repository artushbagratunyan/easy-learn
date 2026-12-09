import assert from "node:assert/strict";
import { test } from "node:test";
import { byteLength, checkHtmlMission, CheckError, MAX_CODE_BYTES } from "../src/services/checkApi.js";
import { previewDocument } from "../src/services/previewHtml.js";

const mission = { id: "html-01", track: "html", check_type: "html_structure", content_version: 2 };
const check = (code, options) => checkHtmlMission(mission, code, options);
const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), {
  status, headers: { "Content-Type": "application/json", ...headers },
});

test("check uses CSRF bootstrap and sends code with its version to the same-origin endpoint", async () => {
  const calls = [];
  const fetchImpl = async (path, options) => {
    calls.push({ path, options });
    return calls.length === 1 ? json({ csrf_token: "A".repeat(64) })
      : json({ mission_id: "html-01", content_version: 2, passed: true, feedback: [] });
  };
  assert.deepEqual(await check("<main>Привет</main>", { fetchImpl }),
    { mission_id: "html-01", content_version: 2, passed: true, feedback: [] });
  assert.deepEqual(calls.map((call) => call.path), ["/api/csrf/", "/api/challenges/html-01/check/"]);
  assert.ok(calls.every((call) => call.options.credentials === "same-origin" && call.options.redirect === "error"));
  assert.equal(calls[1].options.headers["X-CSRFToken"], "A".repeat(64));
  assert.deepEqual(JSON.parse(calls[1].options.body), { code: "<main>Привет</main>", content_version: 2 });
});

test("unsupported identities and versions cannot request checking", async () => {
  const fetchImpl = () => { throw Error("must not fetch"); };
  for (const patch of [{ id: "html-02" }, { track: "css" }, { content_version: 1 }, { check_type: "python" }]) {
    await assert.rejects(checkHtmlMission({ ...mission, ...patch }, "test", { fetchImpl }), { kind: "unsupported" });
  }
});

test("wrong content version and another mission's criteria are rejected", async () => {
  for (const response of [
    { mission_id: "html-01", content_version: 1, passed: true, feedback: [] },
    { mission_id: "html-01", content_version: 2, passed: false, feedback: [{ criterion: "list", message: "wrong mission" }] },
  ]) {
    let calls = 0;
    await assert.rejects(check("test", { fetchImpl: async () => ++calls === 1
      ? json({ csrf_token: "A".repeat(64) }) : json(response) }), { kind: "format" });
  }
});

test("fragment preview scopes p and div to the reviewed profile and strips attributes", () => {
  const source = '<p>Привет</p><div>Остров</div><p onclick="alert(1)">Текст</p><svg><script>alert(2)</script></svg>';
  const preview = previewDocument(source, "first_words");
  assert.ok(preview.includes('<p>Привет</p><div>Остров</div>'));
  assert.ok(!preview.includes('onclick='));
  assert.ok(!preview.includes('<svg') && !preview.includes('<script'));
  for (const profile of [undefined, "future_mission"]) {
    assert.ok(!previewDocument(source, profile).includes('<p>'));
    assert.ok(!previewDocument(source, profile).includes('<div>'));
  }
});

test("UTF-8 and serialized body limits reject before a network request", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; throw new Error("unexpected fetch"); };
  assert.equal(byteLength("я"), 2);
  await assert.rejects(check("я".repeat(MAX_CODE_BYTES / 2 + 1), { fetchImpl }), { kind: "size" });
  await assert.rejects(check("\"".repeat(MAX_CODE_BYTES), { fetchImpl }), { kind: "body_size" });
  assert.equal(calls, 0);
});

test("check rejects malformed responses, mismatched IDs and inconsistent results", async () => {
  for (const result of [
    { mission_id: "html-02", passed: true, feedback: [] },
    { mission_id: "html-01", content_version: 2, passed: false, feedback: [] },
    { mission_id: "html-01", content_version: 2, passed: true, feedback: [{ criterion: "paragraph", message: "wrong" }] },
    { mission_id: "html-01", content_version: 2, passed: false, feedback: [{ criterion: "secret", message: "private" }] },
  ]) {
    let count = 0;
    const fetchImpl = async () => ++count === 1 ? json({ csrf_token: "A".repeat(64) }) : json(result);
    await assert.rejects(check("test", { fetchImpl }), { kind: "format" });
  }
});

test("HTTP errors, retry after, network failures and cancellation stay distinct", async () => {
  let count = 0;
  const limited = async () => ++count === 1 ? json({ csrf_token: "A".repeat(64) }) : json({}, 429, { "Retry-After": "12" });
  await assert.rejects(check("test", { fetchImpl: limited }), (error) =>
    error instanceof CheckError && error.status === 429 && error.retryAfter === 12);
  await assert.rejects(check("test", { fetchImpl: async () => { throw Error("private stack"); } }), { kind: "network" });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(check("test", { signal: controller.signal, fetchImpl: async () => {
    throw new DOMException("aborted", "AbortError");
  } }), { name: "AbortError" });
});

test("preview only emits allowed attribute-free tags and a strict CSP", () => {
  const source = '<!doctype html><html><head><title>Title</title><img src="https://example.invalid/a"></head><body>' +
    '<header onclick="alert(1)"><p>Маяк</p></header><main><img src="https://example.invalid/b">' +
    '<script>fetch("https://example.invalid/c")</script><ul><li>Путь</li></ul></main></body></html>';
  const output = previewDocument(source, "first_words");
  assert.ok(output.includes("default-src 'none'"));
  assert.ok(output.includes("<p>Маяк</p>"));
  assert.ok(!output.includes("<main>"));
  assert.ok(!output.includes("<img"));
  assert.ok(!output.includes("<script"));
  assert.ok(!output.includes("onclick="));
  assert.ok(!output.includes("https://example.invalid/a"));
  assert.ok(!output.includes("https://example.invalid/b"));
});
