import assert from 'node:assert/strict';
import { test } from 'node:test';
import payloads from '../src/features/learning/fixtures/intro-missions.json' with { type: 'json' };
import { parseMission } from '../src/services/catalogSchema.js';
import { missionCapability, htmlCapability } from '../src/services/missionCapabilities.js';
import { prepareAttempt } from '../src/services/progressApi.js';

test('intro exercises use the catalog and immutable server attempt contracts', () => {
  assert.deepEqual(payloads.map(p => p.mission.id), ['css-01', 'javascript-01', 'python-01']);
  for (const { mission: source } of payloads) {
    const mission = parseMission(source);
    const capability = missionCapability(mission);
    assert.ok(capability);
    assert.equal(htmlCapability(mission), null);
    const attempt = prepareAttempt(mission, mission.starter_code);
    assert.equal(attempt.missionId, mission.id);
    assert.deepEqual(JSON.parse(attempt.body), { content_version: 1, code: mission.starter_code });
    assert.ok(Object.isFrozen(attempt));
    assert.deepEqual(attempt.criteria, capability.criteria);
    assert.equal(missionCapability({ ...mission, content_version: 2 }), null);
    assert.equal(missionCapability({ ...mission, check_type: 'html_structure' }), null);
    assert.equal(missionCapability({ ...mission, track: 'html' }), null);
  }
});
