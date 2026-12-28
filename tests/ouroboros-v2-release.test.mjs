import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

test('historical harness measurements name the version they measured', () => {
  const page = fs.readFileSync(new URL('../src/pages/lab/what-is-an-agent-harness.astro', import.meta.url), 'utf8');
  assert.match(page, /engine behind Ouroboros v2-alpha\.74/);
  assert.match(page, /is 379 lines of code/);
  assert.match(page, /about 133,000/);
  assert.doesNotMatch(page, /V2, which the numbers here come from, is in alpha/);
  assert.doesNotMatch(page, /That installs v1/);
});
