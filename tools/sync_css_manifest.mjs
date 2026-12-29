// Deterministic reviewed data extraction; never copies references or test inputs into the app.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const result = {};
for (let number = 2; number <= 7; number++) {
  const p = JSON.parse(await readFile(`docs/learning/final-04/css-0${number}-v1.json`, 'utf8'));
  assert.equal(createHash('sha256').update(p.preview.stylesheet_css).digest('base64'), p.preview.stylesheet_sha256_base64);
  result[p.mission.id] = { id: p.mission.id, version: p.mission.content_version,
    title: p.mission.title, introduction: p.mission.objective, grammar: p.grammar,
    criteria: Object.keys(p.feedback_messages), preview: p.preview, html: p.fixed_html.source,
    editor: { minRows: p.accessibility.editor_rows[0], maxRows: p.accessibility.editor_rows[1] },
    scene: p.game_scene };
}
const file = 'frontend/src/services/cssManifest.json';
const expected = JSON.stringify(result, null, 2) + '\n';
if (process.argv.includes('--check')) assert.equal(await readFile(file, 'utf8'), expected, 'CSS manifest drift');
else await writeFile(file, expected);
console.log('PASS fixed CSS manifest/hash' + (process.argv.includes('--check') ? ' consistency' : ' generation'));
