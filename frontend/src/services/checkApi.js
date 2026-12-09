import { htmlCapability } from "./missionCapabilities.js";
export const MAX_CODE_BYTES = 32768;
export const MAX_BODY_BYTES = 65536;
const encoder = new TextEncoder();
const JSON_TYPE = /^application\/(?:[\w.+-]+\+)?json(?:\s*;|$)/i;

export class CheckError extends Error {
  constructor(kind, status = 0, retryAfter = 0) {
    super(kind);
    this.kind = kind;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export const byteLength = (value) => encoder.encode(value).length;

function retrySeconds(header) {
  if (!header) return 0;
  if (/^\d+$/.test(header.trim())) return Math.min(Number(header.trim()), 3600);
  const date = Date.parse(header);
  return Number.isFinite(date) ? Math.min(3600, Math.max(0, Math.ceil((date - Date.now()) / 1000))) : 0;
}

function parseResult(value, mission, support) {
  if (!value || typeof value !== "object" || Array.isArray(value) || value.mission_id !== mission.id ||
      value.content_version !== mission.content_version ||
      typeof value.passed !== "boolean" || !Array.isArray(value.feedback) || value.feedback.length > 10) {
    throw new CheckError("format");
  }
  const feedback = value.feedback.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item) ||
        !support.criteria.includes(item.criterion) ||
        typeof item.message !== "string" || !item.message.trim() || item.message.length > 1000) {
      throw new CheckError("format");
    }
    return { criterion: item.criterion, message: item.message };
  });
  if (value.passed === (feedback.length > 0)) throw new CheckError("format");
  return { mission_id: mission.id, content_version: mission.content_version, passed: value.passed, feedback };
}

async function request(fetchImpl, path, options) {
  let response;
  try {
    response = await fetchImpl(path, { credentials: "same-origin", redirect: "error", ...options });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new CheckError("network");
  }
  options.signal?.throwIfAborted();
  if (!response.ok) throw new CheckError("http", response.status, retrySeconds(response.headers.get("Retry-After")));
  if (!JSON_TYPE.test(response.headers.get("Content-Type") || "")) throw new CheckError("format");
  try { return await response.json(); }
  catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new CheckError("format");
  }
}

export async function checkHtmlMission(mission, code, { fetchImpl = globalThis.fetch, signal } = {}) {
  const support = htmlCapability(mission);
  if (!support) throw new CheckError("unsupported");
  if (typeof code !== "string" || !code.trim()) throw new CheckError("empty");
  if (byteLength(code) > MAX_CODE_BYTES) throw new CheckError("size");
  const body = JSON.stringify({ code, content_version: mission.content_version });
  if (byteLength(body) > MAX_BODY_BYTES) throw new CheckError("body_size");
  const csrf = await request(fetchImpl, "/api/csrf/", {
    method: "GET", headers: { Accept: "application/json" }, signal,
  });
  if (!csrf || typeof csrf.csrf_token !== "string" || !/^[A-Za-z0-9]{32,128}$/.test(csrf.csrf_token)) {
    throw new CheckError("format");
  }
  const result = await request(fetchImpl, `/api/challenges/${mission.id}/check/`, {
    method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json", "X-CSRFToken": csrf.csrf_token },
    body, signal,
  });
  signal?.throwIfAborted();
  return parseResult(result, mission, support);
}
