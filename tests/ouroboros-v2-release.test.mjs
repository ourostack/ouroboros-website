import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(file);
    return /\.(?:astro|mjs|ts|json)$/.test(entry.name) ? [file] : [];
  });
}

test('pages and data do not link to a version-pinned v2 release as current', () => {
  const roots = ['../src/pages', '../src/data'].map((directory) => fileURLToPath(new URL(directory, import.meta.url)));
  const pinnedReleaseLink = /https:\/\/github\.com\/ourostack\/ouroboros\/releases\/(?:tag|download)\/v2-\d+\.\d+\.\d+/;

  for (const root of roots) {
    for (const file of sourceFiles(root)) {
      const contents = fs.readFileSync(file, 'utf8');
      assert.doesNotMatch(contents, pinnedReleaseLink, file);
      assert.doesNotMatch(contents, /\bv2ReleaseTag\b/, file);
    }
  }
});

test('historical harness measurements name the version they measured', () => {
  const page = fs.readFileSync(new URL('../src/pages/lab/what-is-an-agent-harness.astro', import.meta.url), 'utf8');
  assert.match(page, /engine behind Ouroboros v2-alpha\.74/);
  assert.match(page, /is 379 lines of code/);
  assert.match(page, /about 133,000/);
  assert.doesNotMatch(page, /V2, which the numbers here come from, is in alpha/);
});
