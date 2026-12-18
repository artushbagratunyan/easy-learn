import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseMission } from '../src/services/catalogSchema.js';
import { htmlCapability } from '../src/services/missionCapabilities.js';
import { previewDocument } from '../src/services/previewHtml.js';
test('approved html-02/03 payloads use public API schema and scoped capabilities', async () => {
  for (const [id, prerequisite] of [['html-02', 'html-01'], ['html-03', 'html-02']]) {
    const v = JSON.parse(await readFile(new URL(`../../docs/learning/wave-3.1/${id}-v1.json`, import.meta.url)));
    assert.deepEqual(parseMission(v.mission), v.mission);
    assert.deepEqual(v.mission.prerequisites, [prerequisite]);
    assert.ok(v.lessonContent.trim());
    const capability = htmlCapability(v.mission);
    assert.equal(capability.previewProfile, id === 'html-02' ? 'headings' : 'lists');
    assert.equal(htmlCapability({ ...v.mission, content_version: 2 }), null);
    const output = previewDocument('<h1>Title</h1><ul><li>Item</li></ul><p onclick="bad()">Text</p><script>bad()</script><svg>bad</svg>', capability.previewProfile);
    assert.ok(output.includes('<h1>Title</h1>'));
    assert.equal(output.includes('<ul>'), id === 'html-03');
    assert.ok(!/<(?:script|svg|p onclick)\b/.test(output));
    assert.ok(output.includes("script-src 'none'"));
  }
});
