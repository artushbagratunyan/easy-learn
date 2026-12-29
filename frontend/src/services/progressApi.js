import { missionCapability } from './missionCapabilities.js';
import { isMissionId, isTrackSlug } from './catalogSchema.js';
import { byteLength, MAX_BODY_BYTES, MAX_CODE_BYTES } from './checkApi.js';

export class ProgressError extends Error {
  constructor(kind, status = 0, retryAfter = 0) {
    super(kind); this.name = 'ProgressError'; this.kind = kind;
    this.status = status; this.retryAfter = retryAfter;
  }
}
const invalid = () => { throw new ProgressError('format'); };
const object = v => v && typeof v === 'object' && !Array.isArray(v);
const version = v => Number.isInteger(v) && v > 0 && v <= 2147483647;
const uuid = v => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const count = v => Number.isInteger(v) && v >= 0 && v <= 7;
const unique = (items, key) => new Set(items.map(key)).size === items.length;
export function parseProgress(v) {
  if (!object(v) || !Array.isArray(v.worlds) || v.worlds.length > 4 ||
      !Array.isArray(v.missions) || v.missions.length > 29) invalid();
  const worlds = v.worlds.map(w => {
    if (!object(w) || !isTrackSlug(w.track) || !count(w.completed) || !count(w.published_total) ||
        !count(w.planned_total) || w.completed > w.published_total || w.published_total > w.planned_total) invalid();
    return { track: w.track, completed: w.completed, published_total: w.published_total, planned_total: w.planned_total };
  });
  const missions = v.missions.map(m => {
    if (!object(m) || !isMissionId(m.mission_id) || !version(m.content_version) ||
        !['completed', 'available', 'locked'].includes(m.state)) invalid();
    const requires = m.requires ?? [];
    if (!Array.isArray(requires) || requires.length > 28 || requires.some(id => !isMissionId(id) || id === m.mission_id) ||
        !unique(requires, id => id)) invalid();
    return { mission_id: m.mission_id, content_version: m.content_version, state: m.state, requires: [...requires] };
  });
  if (!unique(worlds, w => w.track) || !unique(missions, m => m.mission_id)) invalid();
  return { worlds, missions };
}
async function request(path, options, fetchImpl) {
  options.signal?.throwIfAborted();
  let response;
  try { response = await fetchImpl(path, { credentials: 'same-origin', redirect: 'error', cache: 'no-store', ...options }); }
  catch (e) { if (e.name === 'AbortError') throw e; throw new ProgressError('network'); }
  options.signal?.throwIfAborted();
  if (!response.ok) {
    const h = response.headers.get('Retry-After');
    const retryAfter = h && /^\d+$/.test(h) ? Math.min(Number(h), 3600) :
      h && Number.isFinite(Date.parse(h)) ? Math.min(3600, Math.max(0, Math.ceil((Date.parse(h) - Date.now()) / 1000))) : 0;
    throw new ProgressError(response.status === 401 ? 'session' : 'http', response.status, retryAfter);
  }
  if (!/^application\/(?:[\w.+-]+\+)?json(?:\s*;|$)/i.test(response.headers.get('Content-Type') || '')) invalid();
  let data;
  try { data = await response.json(); }
  catch (e) { if (e.name === 'AbortError') throw e; invalid(); }
  options.signal?.throwIfAborted();
  return data;
}
const read = (path, opts) => request(path, { method: 'GET', headers: { Accept: 'application/json' }, signal: opts.signal }, opts.fetchImpl ?? globalThis.fetch);
async function post(path, body, opts, extra = {}) {
  const csrf = await read('/api/csrf/', opts);
  if (!object(csrf) || typeof csrf.csrf_token !== 'string' || !/^[A-Za-z0-9]{32,128}$/.test(csrf.csrf_token)) invalid();
  return request(path, { method: 'POST', signal: opts.signal, body,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRFToken': csrf.csrf_token, ...extra } }, opts.fetchImpl ?? globalThis.fetch);
}
export async function getProgress(opts = {}) { return parseProgress(await read('/api/progress/', opts)); }
export async function startGuestSession(opts = {}) {
  const v = await post('/api/guest-session/', '{}', opts);
  if (!object(v) || v.actor !== 'guest' || typeof v.expires_at !== 'string' || !Number.isFinite(Date.parse(v.expires_at))) invalid();
  return { actor: v.actor, expires_at: v.expires_at };
}
// Immutable in-memory submission. Reuse this object for uncertain retries;
// never persist code/key, change its body, or replay across guest identities.
export function prepareAttempt(mission, code, key = globalThis.crypto.randomUUID()) {
  const support = missionCapability(mission);
  if (!support) throw new ProgressError('unsupported');
  if (!isMissionId(mission.id) || !version(mission.content_version) || !uuid(key)) throw new ProgressError('input');
  if (typeof code !== 'string' || !code.trim()) throw new ProgressError('empty');
  const body = JSON.stringify({ content_version: mission.content_version, code });
  if (byteLength(code) > MAX_CODE_BYTES || byteLength(body) > MAX_BODY_BYTES) throw new ProgressError('size');
  return Object.freeze({ missionId: mission.id, version: mission.content_version, key, body, criteria: Object.freeze([...support.criteria]), preparedAt: Date.now() });
}
export async function submitAttempt(submission, opts = {}) {
  if (Date.now() - submission.preparedAt >= 24 * 60 * 60 * 1000) throw new ProgressError('expired_key');
  const v = await post(`/api/challenges/${submission.missionId}/attempts/`, submission.body, opts, { 'Idempotency-Key': submission.key });
  if (!object(v) || !uuid(v.attempt_id) || v.mission_id !== submission.missionId || v.content_version !== submission.version ||
      typeof v.passed !== 'boolean' || !Array.isArray(v.feedback) || v.feedback.length > 10) invalid();
  const feedback = v.feedback.map(f => {
    if (!object(f) || !submission.criteria.includes(f.criterion) ||
        typeof f.message !== 'string' || !f.message.trim() || f.message.length > 1000) invalid();
    return { criterion: f.criterion, message: f.message };
  });
  if (v.passed === (feedback.length > 0) || (v.passed ? !object(v.completion) || !uuid(v.completion.id) || typeof v.completion.created !== 'boolean' : v.completion !== null)) invalid();
  const w = v.world_progress;
  const final = submission.missionId === 'final-01';
  if (!object(w) || (final ? w.track !== null || w.published_total !== 1 || ![0, 1].includes(w.completed) || w.next_mission_id !== null :
      !isTrackSlug(w.track) || !submission.missionId.startsWith(`${w.track}-`)) || !count(w.completed) ||
      !count(w.published_total) || w.completed > w.published_total ||
      !(w.next_mission_id === null || isMissionId(w.next_mission_id) && w.next_mission_id.startsWith(`${w.track}-`) && w.next_mission_id !== submission.missionId)) invalid();
  return { mission_id: v.mission_id, content_version: v.content_version, passed: v.passed, feedback,
    attempt_id: v.attempt_id, completion: v.passed ? { id: v.completion.id, created: v.completion.created } : null,
    world_progress: { track: w.track, completed: w.completed, published_total: w.published_total, next_mission_id: w.next_mission_id } };
}
export function progressMessage(error) {
  if (error.status === 413) return 'Код или запрос слишком большой. Сократите решение.';
  if (error.kind === 'session' || error.status === 401) return 'Гостевая сессия отсутствует или истекла. Начните новую; прежний прогресс автоматически не переносится.';
  if (error.status === 404) return 'Сохранение прогресса ещё недоступно на сервере.';
  if (error.status === 403) return 'Нет доступа к миссии или запрос не подтверждён. Обновите прогресс.';
  if (error.status === 409) return 'Конфликт версии или повторного запроса. Обновите страницу перед новой попыткой.';
  if (error.status === 429) return `Слишком много запросов. Повторите через ${error.retryAfter || 60} сек.`;
  if (error.status === 503) return 'Сервер не подтвердил сохранение. Повторите ту же попытку.';
  if (error.kind === 'network') return 'Нет соединения. Сохранение не подтверждено; повторите ту же попытку.';
  if (error.kind === 'format') return 'Неожиданный ответ сервера. Сохранение не подтверждено.';
  if (error.kind === 'expired_key') return 'Срок повтора истёк. Обновите прогресс и страницу перед новой попыткой.';
  if (error.kind === 'size') return 'Код или запрос слишком большой.';
  return 'Прогресс недоступен. Попробуйте снова.';
}
