import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseMission } from '../src/services/catalogSchema.js';
import { htmlCapability } from '../src/services/missionCapabilities.js';
test('approved html-02/03 payloads use public API schema and remain unpublished capabilities', async () => {
  for (const [id, prerequisite] of [['html-02', 'html-01'], ['html-03', 'html-02']]) {
    const v = JSON.parse(await readFile(new URL(`../../docs/learning/wave-3.1/${id}-v1.json`, import.meta.url)));
    assert.deepEqual(parseMission(v.mission), v.mission);
    assert.deepEqual(v.mission.prerequisites, [prerequisite]);
    assert.ok(v.lessonContent.trim());
    assert.equal(htmlCapability(v.mission), null);
  }
});
