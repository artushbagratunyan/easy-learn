import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { html04PreviewModel, HTML04_ASSET } from '../src/services/html04Preview.js';
import { previewDocument } from '../src/services/previewHtml.js';
import { missionCapability } from '../src/services/missionCapabilities.js';
import { parseMission } from '../src/services/catalogSchema.js';
import { prepareAttempt } from '../src/services/progressApi.js';

const cases = JSON.parse(await readFile(new URL('../../docs/learning/final-03/html-04-cases.json', import.meta.url), 'utf8'));
const { mission: source } = JSON.parse(await readFile(new URL('../../docs/learning/final-03/html-04-v1.json', import.meta.url), 'utf8'));

test('HTML-04 scoped model agrees with P01–P06/N01–N16, without using DOM or learner URL sinks', () => {
  for (const item of cases) assert.equal(Boolean(html04PreviewModel(item.code)), item.passed, item.id);
  const reference = cases[0].code;
  assert.equal(html04PreviewModel(reference.replace('href="/worlds/html"', 'href=/worlds/html')), HTML04_ASSET);
  for (const bad of [reference.replace('</h1>', ''), reference+'\0',
    reference.replace('HTML Island', 'HTML&#133;Island'), reference.replace('href=', 'href="/worlds/html" HREF=')]) {
    assert.equal(html04PreviewModel(bad), null);
  }
});

test('HTML-04 public payload has scoped version/capability and immutable server Attempt contract', () => {
  const mission = parseMission(source);
  assert.equal(missionCapability(mission).previewProfile, 'media_links');
  assert.equal(missionCapability({ ...mission, content_version: 2 }), null);
  assert.equal(missionCapability({ ...mission, check_type: 'unknown' }), null);
  const submission = prepareAttempt(mission, cases[0].code);
  assert.deepEqual(JSON.parse(submission.body), { code: cases[0].code, content_version: 1 });
  assert.ok(Object.isFrozen(submission));
  const doc = previewDocument(cases[0].code, 'media_links');
  assert.match(doc, /img-src 'none'/);
  assert.doesNotMatch(doc, /<a\b|<img\b|allow-scripts|allow-same-origin/);
});

test('developer-owned SVG has approved bytes/license and no active or external features', async () => {
  const file = new URL('../public/learning-assets/html-04/island-map-v1.svg', import.meta.url);
  const bytes = await readFile(file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), HTML04_ASSET.sha256);
  assert.doesNotMatch(bytes.toString(), /<script|<foreignObject|<image|<use\b|(?:href|src)=|url\(|@import/i);
  assert.match(await readFile(new URL(file.href+'.license'), 'utf8'), /SPDX-License-Identifier: CC0-1.0/);
});
