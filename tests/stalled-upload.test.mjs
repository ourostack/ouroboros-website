// An upload usually takes seconds. One that hung held an Ouro check shard that had already passed until the job's nine-minute
// limit cancelled it, and site-checks went red (2026-12-29). A job that passed goes on without its artifact.
// Ouro Current needs the report of an Ouro check shard that failed, so that one keeps waiting and is cancelled as before.
// Without a tested-tree artifact, main runs its own checks before it deploys (tests/tested-tree.test.mjs).

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const dir = new URL('../.github/workflows/', import.meta.url);

test('an upload that hangs leaves the result of a job that passed alone', () => {
  let uploads = 0;
  for (const name of readdirSync(dir).filter((file) => /\.ya?ml$/.test(file))) {
    for (const step of readFileSync(new URL(name, dir), 'utf8').split(/^      - /m).slice(1)) {
      if (!/^\s*uses: actions\/upload-artifact@/m.test(step)) continue;
      uploads++;
      const limit = /^name: Upload the report and the findings' close-ups$/m.test(step)
        ? "        timeout-minutes: ${{ job.status == 'success' && 1 || 9 }}"
        : '        timeout-minutes: 1';
      assert.ok(step.split('\n').includes(limit), `${name}: upload ${uploads} needs the line "${limit.trim()}"`);
      assert.match(step, /^        continue-on-error: true$/m, `${name}: upload ${uploads} must not fail its job`);
    }
  }
  assert.ok(uploads > 0, 'found no upload');
});
