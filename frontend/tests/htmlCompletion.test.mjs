import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { previewDocument } from '../src/services/previewHtml.js';
import { documentPreviewModel } from '../src/services/htmlDocumentPreview.js';
import { missionCapability } from '../src/services/missionCapabilities.js';
import { parseMission } from '../src/services/catalogSchema.js';
import { prepareAttempt } from '../src/services/progressApi.js';

const cases = JSON.parse(await readFile(new URL('../../docs/learning/final-03/html-05-07-cases.json', import.meta.url), 'utf8'));
const profiles = { 'html-05': 'grouping', 'html-06': 'landmarks', 'html-07': 'island_document_v1' };

test('all approved payloads have scoped v1 support, hints, public schema and immutable Attempt body', async () => {
  for (const id of Object.keys(profiles)) {
    const payload = JSON.parse(await readFile(new URL(`../../docs/learning/final-03/${id}-v1.json`, import.meta.url), 'utf8'));
    const mission = parseMission(payload.mission);
    assert.equal(missionCapability(mission).previewProfile, profiles[id]);
    assert.equal(missionCapability({ ...mission, content_version: 2 }), null);
    assert.equal(mission.hints.length, 3);
    const body = prepareAttempt(mission, cases.find(c => c.mission === id && c.id === 'reference').code);
    assert.deepEqual(Object.keys(JSON.parse(body.body)).sort(), ['code', 'content_version']);
    assert.ok(Object.isFrozen(body));
  }
});

test('every corpus preview retains unchanged CSP, inert URLs, attributes and namespace isolation', () => {
  for (const item of cases) {
    const html = previewDocument(item.code, profiles[item.mission]);
    assert.match(html, /img-src 'none'/);
    assert.doesNotMatch(html, /<(?:script|style|link|base|form|iframe|svg|math|a|img|object)\b/i, `${item.mission}/${item.id}`);
    const body = html.split('<body>')[1].split('</body>')[0];
    for (const token of body.match(/<[^>]*>/g) || []) assert.match(token, /^<\/?[a-z][a-z0-9]*>$/);
    if (item.mission === 'html-07' && item.passed) {
      const model = documentPreviewModel(item.code);
      assert.ok(model, item.id);
      assert.ok(model.media, item.id);
      assert.equal((body.match(/<main>/g) || []).length, 1);
      assert.doesNotMatch(html, /<title>/);
      assert.match(body, /<h1>База исследователя<\/h1>/);
    }
  }
});

test('typed document profile rejects wrapper confusion and serializes decoded text as text', () => {
  const source = cases.find(c => c.mission === 'html-07' && c.id === 'reference').code;
  for (const code of [source.replace('</html>', ''), source.replace('<head>', ''), source.replace('lang="ru"', 'lang="ru" LANG="ru"'),
    '<p>fragment</p>', source.replace('<body>', '<body onload="alert(1)">'), source.replace('<head>', '<head><base href="https://evil.invalid/">')]) {
    assert.equal(documentPreviewModel(code), null);
  }
  const escaped = previewDocument(source.replace('База исследователя</h1>', '&#60;script&#62;parent.alert(1)&#60;/script&#62;</h1>'), 'island_document_v1');
  assert.doesNotMatch(escaped, /<script>/);
  assert.match(escaped, /<h1>&lt;script&gt;parent.alert\(1\)&lt;\/script&gt;<\/h1>/);
  assert.equal(documentPreviewModel(source.replace('/worlds/html', 'https://evil.invalid/x')).media, null);
});
