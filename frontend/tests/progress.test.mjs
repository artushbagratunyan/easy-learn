import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getProgress, parseProgress, prepareAttempt, submitAttempt, startGuestSession, progressMessage } from '../src/services/progressApi.js';
const mission = { id: 'html-01', content_version: 2, track: 'html', check_type: 'html_structure' };
const key = '00000000-0000-4000-8000-000000000001';
const id = '00000000-0000-4000-8000-000000000002';
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...headers } });
const progress = { worlds: [{ track: 'html', completed: 1, published_total: 3, planned_total: 7 }], missions: [
  { mission_id: 'html-01', content_version: 2, state: 'completed' },
  { mission_id: 'html-02', content_version: 1, state: 'available' },
  { mission_id: 'html-03', content_version: 1, state: 'locked', requires: ['html-02'] }] };
const result = { attempt_id: id, mission_id: mission.id, content_version: 2, passed: true, feedback: [],
  completion: { id, created: true }, world_progress: { track: 'html', completed: 1, published_total: 3, next_mission_id: 'html-02' } };
test('progress reload is a private same-origin GET; no guest is created implicitly', async () => {
  const calls = [];
  const opts = { fetchImpl: async (path, options) => { calls.push({ path, options }); return json(progress); } };
  assert.deepEqual(await getProgress(opts), await getProgress(opts));
  assert.equal(calls.length, 2);
  assert.ok(calls.every(c => c.path === '/api/progress/' && c.options.method === 'GET' && c.options.cache === 'no-store' && c.options.credentials === 'same-origin' && c.options.redirect === 'error'));
  await assert.rejects(getProgress({ fetchImpl: async () => json({}, 401) }), { kind: 'session', status: 401 });
});
test('guest starts explicitly via CSRF without actor IDs and accepts 200/201', async () => {
  for (const status of [200, 201]) {
    const calls = [];
    const session = await startGuestSession({ fetchImpl: async (path, options) => {
      calls.push({ path, options }); return calls.length === 1 ? json({ csrf_token: 'A'.repeat(64) }) : json({ actor: 'guest', expires_at: '2026-12-31T00:00:00Z', secret: 'drop' }, status);
    } });
    assert.deepEqual(session, { actor: 'guest', expires_at: '2026-12-31T00:00:00Z' });
    assert.deepEqual(calls.map(c => c.path), ['/api/csrf/', '/api/guest-session/']);
    assert.equal(calls[1].options.body, '{}');
    assert.equal(calls[1].options.headers['X-CSRFToken'], 'A'.repeat(64));
  }
});
test('uncertain POST retry reuses exact key/body, never client passed or reward', async () => {
  const submission = prepareAttempt(mission, '<p>Привет</p>', key);
  assert.ok(Object.isFrozen(submission));
  const calls = []; let posts = 0;
  const fetchImpl = async (path, options) => {
    if (path === '/api/csrf/') return json({ csrf_token: 'B'.repeat(64) });
    calls.push({ path, options });
    if (++posts === 1) throw Error('lost response after commit');
    return json(result, 200);
  };
  await assert.rejects(submitAttempt(submission, { fetchImpl }), { kind: 'network' });
  assert.deepEqual(await submitAttempt(submission, { fetchImpl }), result);
  assert.equal(calls[0].options.body, calls[1].options.body);
  assert.equal(calls[1].options.headers['Idempotency-Key'], key);
  assert.deepEqual(JSON.parse(calls[0].options.body), { content_version: 2, code: '<p>Привет</p>' });
  assert.ok(calls.every(c => c.path === '/api/challenges/html-01/attempts/'));
});
test('malformed, stale, forged completion and counts fail closed', async () => {
  for (const change of [{ content_version: 1 }, { mission_id: 'html-02' }, { completion: null }, { passed: false },
    { world_progress: { ...result.world_progress, completed: 4 } }, { attempt_id: 'bad' },
    { world_progress: { ...result.world_progress, next_mission_id: '../../evil' } }]) {
    await assert.rejects(submitAttempt(prepareAttempt(mission, 'test', key), { fetchImpl: async path => path === '/api/csrf/' ? json({ csrf_token: 'A'.repeat(64) }) : json({ ...result, ...change }) }), { kind: 'format' });
  }
  for (const v of [{ ...progress, missions: [...progress.missions, progress.missions[0]] },
    { ...progress, missions: [{ ...progress.missions[0], state: 'passed' }] },
    { ...progress, worlds: [{ ...progress.worlds[0], completed: 5 }] }]) assert.throws(() => parseProgress(v), { kind: 'format' });
  assert.ok(!('secret' in parseProgress({ ...progress, secret: 'drop' })));
});
test('expired session, lock, version conflict, overload and write failure are distinct; no automatic retries', async () => {
  for (const status of [401, 403, 409, 429, 503]) {
    let calls = 0;
    await assert.rejects(getProgress({ fetchImpl: async () => { calls++; return json({}, status, { 'Retry-After': '12' }); } }), e => e.status === status && !!progressMessage(e));
    assert.equal(calls, 1);
  }
  const controller = new AbortController(); controller.abort();
  await assert.rejects(getProgress({ signal: controller.signal, fetchImpl: () => assert.fail('aborted before fetch') }), { name: 'AbortError' });
  assert.throws(() => prepareAttempt(mission, 'я'.repeat(32768), key), { kind: 'size' });
});

test('expired idempotency window cannot silently replay after 24 hours', async () => {
  const s = prepareAttempt(mission, 'test', key);
  await assert.rejects(submitAttempt({ ...s, preparedAt: Date.now() - 86400000 }, { fetchImpl: () => assert.fail('expired before fetch') }), { kind: 'expired_key' });
});
test('feedback must belong to the supported mission/version capability', async () => {
  const s = prepareAttempt(mission, 'test', key);
  await assert.rejects(submitAttempt(s, { fetchImpl: async path => path === '/api/csrf/' ? json({ csrf_token: 'A'.repeat(64) }) :
    json({ ...result, passed: false, completion: null, feedback: [{ criterion: 'secret', message: 'do not render' }] }) }), { kind: 'format' });
  assert.throws(() => prepareAttempt({ ...mission, id: 'html-04', content_version: 1 }, 'test', key), { kind: 'unsupported' });
  assert.deepEqual(prepareAttempt({ ...mission, id: 'html-02', content_version: 1 }, 'test', key).criteria, ['headings', 'text', 'syntax']);
});
