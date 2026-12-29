import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { cssProfiles, cssProfile, parseCssIR, cssSyntaxStatus } from '../src/services/cssIR.js';
import { cssPreviewDocument, verifyCssProfile } from '../src/services/cssPreview.js';
import { missionCapability } from '../src/services/missionCapabilities.js';
import { prepareAttempt } from '../src/services/progressApi.js';
const cases = JSON.parse(await readFile(new URL('../../docs/learning/final-04/css-parity-corpus.json', import.meta.url), 'utf8'));

test('preview distinguishes parser errors from unsupported valid CSS without changing grading', () => {
  assert.equal(cssSyntaxStatus('.island-card { width: 200px; }'), 'parsed');
  assert.equal(parseCssIR('css-02', 1, '.island-card { width: 200px; }'), null);
  assert.equal(cssSyntaxStatus('.island-card { width: ; broken }'), 'invalid');
  assert.equal(cssSyntaxStatus('x'.repeat(32769)), 'unknown');
});

test('incomplete CSS gets syntax feedback while resource and profile limits stay unknown', () => {
  for (const code of ['.island-card { width: 200px;', '.island-card { width: 200px; } /*', '.island-card { width: 200px; })']) {
    assert.equal(cssSyntaxStatus(code), 'invalid', code);
    assert.equal(parseCssIR('css-02', 1, code), null);
  }
  for (const code of ['('.repeat(5), '/*' + 'x'.repeat(2049) + '*/', ';'.repeat(2049), '.x { content: "hello"; }', '.x { width: +1px; }']) {
    assert.equal(cssSyntaxStatus(code), 'unknown', code);
    assert.equal(parseCssIR('css-02', 1, code), null);
  }
});

test('all 768 golden, enum and adversarial inputs have exact approved client IR', () => {
  for (const item of cases) assert.deepEqual(parseCssIR(item.mission,1,item.code),item.ir,`${item.mission}/${item.id}`);
  for (const id of ['css-01','css-08','__proto__','../css-02']) assert.equal(parseCssIR(id,1,'x'),null);
  assert.equal(parseCssIR('css-02',2,cases[0].code),null);
});

test('all finite states compile to fixed hash-only docs without learner source/URL/style attributes', async () => {
  for (const profile of cssProfiles) {
    assert.ok(await verifyCssProfile(profile.id,1));
    assert.equal(createHash('sha256').update(profile.preview.stylesheet_css).digest('base64'),profile.preview.stylesheet_sha256_base64);
    for (const item of cases.filter(c=>c.mission===profile.id && c.id.startsWith('ENUM'))) {
      for (const theme of ['light','dark']) {
        const html=cssPreviewDocument(profile.id,1,item.ir,theme);
        assert.ok(html);
        assert.equal(html.split('<style>')[1].split('</style>')[0],profile.preview.stylesheet_css);
        assert.match(html, /script-src 'none'/);assert.match(html,/style-src-attr 'none'/);
        assert.doesNotMatch(html, /<script|<img|<link|<form|<svg|style=|url\(|unsafe-inline|allow-scripts|allow-same-origin/i);
        assert.ok(html.includes(profile.html));
      }
    }
    assert.equal(cssPreviewDocument(profile.id,1,{base:{...cases.find(c=>c.mission===profile.id).ir.base,position:'fixed'},media:null},'light'),null);
    assert.equal(cssPreviewDocument(profile.id,1,null,'light'),null);
    assert.equal(cssPreviewDocument(profile.id,2,cases[0].ir,'light'),null);
    assert.equal(cssPreviewDocument(profile.id,1,cases[0].ir,'evil'),null);
  }
});

test('public capabilities preserve CSS01/v1 and only server-owned immutable Attempt contract', async () => {
  for (const profile of cssProfiles) {
    const p=JSON.parse(await readFile(new URL(`../../docs/learning/final-04/${profile.id}-v1.json`,import.meta.url),'utf8'));
    const support=missionCapability(p.mission);
    assert.equal(support.previewProfile,'css_finite_v1');assert.equal(support.language,'CSS');
    assert.equal(missionCapability({...p.mission,content_version:2}),null);
    assert.equal(missionCapability({...p.mission,check_type:'css_portal'}),null);
    const attempt=prepareAttempt(p.mission,p.reference_solution);
    assert.ok(Object.isFrozen(attempt));assert.deepEqual(Object.keys(JSON.parse(attempt.body)).sort(),['code','content_version']);
  }
  const intro=JSON.parse(await readFile(new URL('../src/features/learning/fixtures/intro-missions.json',import.meta.url),'utf8'))[0];
  assert.equal(missionCapability(intro.mission).checkType,'css_portal');
  assert.equal(missionCapability({...intro.mission,content_version:2}),null);
});

test('manifest freezes reviewed values and excludes reference/target/test material from production bundle', () => {
  assert.ok(Object.isFrozen(cssProfiles[0]));assert.ok(Object.isFrozen(cssProfiles[0].grammar.base_properties));
  const manifest=JSON.stringify(cssProfiles);
  assert.doesNotMatch(manifest,/reference_solution|private_criteria|test_cases/);
  assert.equal(cssProfile('constructor',1),null);
});

test('unavailable Web Crypto and wrong native digest fail closed without stylesheet fallback', async () => {
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto');
  try {
    Object.defineProperty(globalThis,'crypto',{configurable:true,value:{subtle:{digest:async()=>new Uint8Array(32).buffer}}});
    const bad=await import('../src/services/cssPreview.js?bad-digest');
    assert.equal(await bad.verifyCssProfile('css-02',1),false);
    assert.equal(bad.cssPreviewDocument('css-02',1,cases[0].ir,'light'),null);
    Object.defineProperty(globalThis,'crypto',{configurable:true,value:{}});
    const unavailable=await import('../src/services/cssPreview.js?unavailable');
    assert.equal(await unavailable.verifyCssProfile('css-02',1),false);
    assert.equal(unavailable.cssPreviewDocument('css-02',1,cases[0].ir,'light'),null);
    assert.equal(await unavailable.verifyCssProfile('css-01',1),false);
  } finally { Object.defineProperty(globalThis,'crypto',descriptor); }
});
