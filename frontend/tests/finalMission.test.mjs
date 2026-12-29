import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseFinalParts, finalSizeValid, journeyComplete, finalParts } from '../src/services/finalMission.js';
import { missionCapability } from '../src/services/missionCapabilities.js';
import { prepareAttempt, submitAttempt } from '../src/services/progressApi.js';
const packet = JSON.parse(await readFile(new URL('../../docs/learning/final-07/final-01-v1.json', import.meta.url)));
const bundle = JSON.parse(await readFile(new URL('../../docs/learning/final-07/final-01-v1.proposal.json', import.meta.url)));
const mission = packet.mission;
const id = '00000000-0000-4000-8000-000000000001';
const json = v => new Response(JSON.stringify(v), { headers: { 'Content-Type': 'application/json' } });

test('final payload reuses exact canonical starter and complete bounded profiles', () => {
  const parts = parseFinalParts(mission.starter_code);
  for (const p of finalParts) assert.equal(parts[p], bundle.parts[p].starter_code);
  assert.ok(finalSizeValid(parts));
  assert.equal(missionCapability(mission).layout, 'final_portfolio');
  for (const p of finalParts) assert.ok(missionCapability(mission).criteria.some(c => c.startsWith(p + '.')));
  assert.equal(missionCapability({ ...mission, content_version: 2 }), null);
  for (const v of ['{}', 'null', '[]', '{']) assert.throws(() => parseFinalParts(v));
  for (const p of finalParts) assert.equal(finalSizeValid({ ...parts, [p]: '' }), false);
  assert.equal(finalSizeValid({ ...parts, python: '🐍'.repeat(2049) }), false);
  assert.equal(finalSizeValid({ ...parts, html: 'x'.repeat(32768) }), false);
});

test('only a full fresh 29-mission snapshot authorizes the journey-complete screen', () => {
  const progress = { worlds: finalParts.map(track => ({ track, completed: 7, published_total: 7 })),
    missions: [...finalParts.flatMap(p => Array.from({ length: 7 }, (_, i) => ({ mission_id: `${p}-0${i + 1}`, content_version: 1, state: 'completed' }))),
      { mission_id: 'final-01', content_version: 1, state: 'completed' }] };
  assert.equal(journeyComplete(progress), true);
  assert.equal(journeyComplete(undefined), false);
  assert.equal(journeyComplete({ ...progress, missions: progress.missions.slice(1) }), false);
  assert.equal(journeyComplete({ ...progress, missions: progress.missions.map((m, i) => i === 0 ? { ...m, state: 'locked' } : m) }), false);
  assert.equal(journeyComplete(progress, 2), false);
});

test('final Attempt null track is accepted exclusively for final-01, with strict counts and feedback', async () => {
  const submission = prepareAttempt(mission, mission.starter_code, id);
  const response = { mission_id: 'final-01', content_version: 1, attempt_id: id, passed: true, completion: { id, created: true }, feedback: [],
    world_progress: { track: null, completed: 1, published_total: 1, next_mission_id: null } };
  const opts = v => ({ fetchImpl: async path => json(path === '/api/csrf/' ? { csrf_token: 'A'.repeat(64) } : v) });
  assert.equal((await submitAttempt(submission, opts(response))).passed, true);
  for (const w of [{ track: 'html' }, { completed: 2 }, { published_total: 7 }, { next_mission_id: 'html-01' }])
    await assert.rejects(submitAttempt(submission, opts({ ...response, world_progress: { ...response.world_progress, ...w } })), { kind: 'format' });
  const failure = { ...response, passed: false, completion: null, feedback: [{ criterion: 'python.cases', message: 'Python: Проверь маршрут.' }],
    world_progress: { ...response.world_progress, completed: 0 } };
  assert.equal((await submitAttempt(submission, opts(failure))).feedback[0].criterion, 'python.cases');
  await assert.rejects(submitAttempt(submission, opts({ ...failure, feedback: [{ criterion: 'forged', message: 'x' }] })), { kind: 'format' });
});
