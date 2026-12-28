import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { v2Install, v2ReleaseTag, v2Releases } from '../src/data/ouroboros-v2.mjs';

test('the v2 download and installation instructions share one release', () => {
  const page = fs.readFileSync(new URL('../src/pages/lab/docs/getting-started.astro', import.meta.url), 'utf8');
  assert.match(v2ReleaseTag, /^v2-2\.\d+\.\d+$/);
  assert.equal(v2Releases, `https://github.com/ourostack/ouroboros/releases/tag/${v2ReleaseTag}`);
  assert.equal(v2Install, '/lab/docs/getting-started/#install-v2');
  assert.match(page, /href=\{v2Releases\}/);
  assert.match(page, /id="install-v2"/);
  assert.match(page, /\.\/ouro-v2 update --install-dir ~\/\.local\/bin/);
});

test('historical harness measurements name the version they measured', () => {
  const page = fs.readFileSync(new URL('../src/pages/lab/what-is-an-agent-harness.astro', import.meta.url), 'utf8');
  assert.match(page, /engine behind Ouroboros v2-alpha\.74/);
  assert.match(page, /is 379 lines of code/);
  assert.match(page, /about 133,000/);
  assert.doesNotMatch(page, /V2, which the numbers here come from, is in alpha/);
  assert.doesNotMatch(page, /That installs v1/);
});
