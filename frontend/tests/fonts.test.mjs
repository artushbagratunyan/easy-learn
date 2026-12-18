import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('local font distribution retains upstream bytes, weights and OFL licenses', async () => {
  const root = new URL('../public/fonts/', import.meta.url);
  const sources = JSON.parse(await readFile(new URL('SOURCES.json', root), 'utf8'));
  const css = await readFile(new URL('fonts.css', root), 'utf8');
  assert.ok(!/https?:\/\//.test(css));
  assert.equal((css.match(/@font-face/g) || []).length, 9);
  for (const asset of sources.assets) {
    const bytes = await readFile(new URL(asset.file, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256);
    assert.ok(css.includes(`/fonts/${asset.file}`));
  }
  for (const family of ['manrope', 'spacegrotesk']) {
    assert.match(await readFile(new URL(`${family}-OFL.txt`, root), 'utf8'), /SIL OPEN FONT LICENSE Version 1\.1/i);
  }
});
