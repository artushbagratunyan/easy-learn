import assert from "node:assert/strict";
import { test } from "node:test";
import { byteLength, checkHtml01, CheckError, MAX_CODE_BYTES } from "../src/services/checkApi.js";
import { previewDocument } from "../src/services/previewHtml.js";

const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), {
  status, headers: { "Content-Type": "application/json", ...headers },
});

test("check uses CSRF bootstrap and sends only code to the same-origin endpoint", async () => {
  const calls = [];
  const fetchImpl = async (path, options) => {
    calls.push({ path, options });
    return calls.length === 1 ? json({ csrf_token: "A".repeat(64) })
      : json({ mission_id: "html-01", passed: true, feedback: [] });
  };
  assert.deepEqual(await checkHtml01("<main>Привет</main>", { fetchImpl }),
    { mission_id: "html-01", passed: true, feedback: [] });
  assert.deepEqual(calls.map((call) => call.path), ["/api/csrf/", "/api/challenges/html-01/check/"]);
  assert.ok(calls.every((call) => call.options.credentials === "same-origin" && call.options.redirect === "error"));
  assert.equal(calls[1].options.headers["X-CSRFToken"], "A".repeat(64));
  assert.deepEqual(JSON.parse(calls[1].options.body), { code: "<main>Привет</main>" });
});

test("UTF-8 and serialized body limits reject before a network request", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; throw new Error("unexpected fetch"); };
  assert.equal(byteLength("я"), 2);
  await assert.rejects(checkHtml01("я".repeat(MAX_CODE_BYTES / 2 + 1), { fetchImpl }), { kind: "size" });
  await assert.rejects(checkHtml01("\"".repeat(MAX_CODE_BYTES), { fetchImpl }), { kind: "body_size" });
  assert.equal(calls, 0);
});

test("check rejects malformed responses, mismatched IDs and inconsistent results", async () => {
  for (const result of [
    { mission_id: "html-02", passed: true, feedback: [] },
    { mission_id: "html-01", passed: false, feedback: [] },
    { mission_id: "html-01", passed: true, feedback: [{ criterion: "main", message: "wrong" }] },
    { mission_id: "html-01", passed: false, feedback: [{ criterion: "secret", message: "private" }] },
  ]) {
    let count = 0;
    const fetchImpl = async () => ++count === 1 ? json({ csrf_token: "A".repeat(64) }) : json(result);
    await assert.rejects(checkHtml01("test", { fetchImpl }), { kind: "format" });
  }
});

test("HTTP errors, retry after, network failures and cancellation stay distinct", async () => {
  let count = 0;
  const limited = async () => ++count === 1 ? json({ csrf_token: "A".repeat(64) }) : json({}, 429, { "Retry-After": "12" });
  await assert.rejects(checkHtml01("test", { fetchImpl: limited }), (error) =>
    error instanceof CheckError && error.status === 429 && error.retryAfter === 12);
  await assert.rejects(checkHtml01("test", { fetchImpl: async () => { throw Error("private stack"); } }), { kind: "network" });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(checkHtml01("test", { signal: controller.signal, fetchImpl: async () => {
    throw new DOMException("aborted", "AbortError");
  } }), { name: "AbortError" });
});

test("preview only emits allowed attribute-free tags and a strict CSP", () => {
  const source = '<!doctype html><html><head><title>Title</title><img src="https://example.invalid/a"></head><body>' +
    '<header onclick="alert(1)"><h1>Маяк</h1></header><main><img src="https://example.invalid/b">' +
    '<script>fetch("https://example.invalid/c")</script><ul><li>Путь</li></ul></main></body></html>';
  const output = previewDocument(source);
  assert.ok(output.includes("default-src 'none'"));
  assert.ok(output.includes("<h1>Маяк</h1>"));
  assert.ok(output.includes("<main>"));
  assert.ok(!output.includes("<img"));
  assert.ok(!output.includes("<script"));
  assert.ok(!output.includes("onclick="));
  assert.ok(!output.includes("https://example.invalid/a"));
  assert.ok(!output.includes("https://example.invalid/b"));
});
