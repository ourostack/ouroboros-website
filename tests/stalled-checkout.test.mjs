// A checkout whose fetch from GitHub stalled used to hang until its job's time limit cancelled the job, with no test run
// (2026-12-25: five minutes, then a red site-checks). Git gives up on a server that has gone silent when these two settings say so, and
// actions/checkout then fetches again. A step timeout also bounds a hang that git's settings cannot stop.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import test from 'node:test';

const dir = new URL('../.github/workflows/', import.meta.url);
const checkingOut = readdirSync(dir)
  .filter((name) => /\.ya?ml$/.test(name))
  .map((name) => ({ name, text: readFileSync(new URL(name, dir), 'utf8') }))
  .filter(({ text }) => text.includes('uses: actions/checkout@'));

// The workflow's own env, which every job's steps get. A reusable workflow never gets its caller's.
const workflowEnv = (text) => {
  const block = text.match(/^env:\n((?:[ #].*\n|\n)*)/m)?.[1] ?? '';
  return Object.fromEntries([...block.matchAll(/^  (\w+): *(\S+)$/gm)].map((m) => [m[1], m[2]]));
};

test('every workflow that checks out code gives up on a stalled fetch in time to try again', () => {
  assert.ok(checkingOut.length >= 2, 'found no workflow that checks out code');
  for (const { name, text } of checkingOut) {
    const env = workflowEnv(text);
    assert.ok(Number(env.GIT_HTTP_LOW_SPEED_LIMIT) > 0, `${name} sets no GIT_HTTP_LOW_SPEED_LIMIT in its env`);
    // With checkout's wait of up to 20 seconds, a second try starts within a minute.
    assert.ok(Number(env.GIT_HTTP_LOW_SPEED_TIME) > 0 && Number(env.GIT_HTTP_LOW_SPEED_TIME) <= 30, `${name} must set GIT_HTTP_LOW_SPEED_TIME to 30 seconds or less in its env`);
  }
});

// The retries that may fail without failing their job, because another job deploys on a fresh runner; tests/tested-tree.test.mjs checks that it does.
const HANDED_ON = {
  'deploy.yml': { checkout_1: '${{ inputs.deploys_again }}' },
  'site-checks.yml': { checkout_8: 'true' },
};

function checkCheckoutRetries(name, text) {
  const steps = text.split(/^      - /m).slice(1).map((step) => step.split(/^(?=  [\w-]+:\s*$)/m)[0]);
  for (let i = 0; i < steps.length; i++) {
    const first = steps[i];
    if (!/^\s*uses: actions\/checkout@/m.test(first)) continue;
    const label = `${name}: checkout step ${i + 1}`;
    const id = first.match(/^\s*id: ([\w-]+)\s*$/m)?.[1];
    assert.ok(id, `${label} needs an id`);
    assert.match(first, /^        timeout-minutes: 1$/m, `${label} needs a one-minute limit`);
    assert.match(first, /^        continue-on-error: true$/m, `${label} must allow a retry`);
    const retry = steps[++i] ?? '';
    assert.match(retry, /^        timeout-minutes: 1$/m, `${label} retry needs a one-minute limit`);
    assert.equal(retry.match(/^        if: (.*)$/m)?.[1], `\${{ !cancelled() && steps.${id}.outcome == 'failure' }}`, `${label} must retry only on failure, not cancellation`);
    assert.equal(retry.match(/^\s*continue-on-error: (.*)$/m)?.[1], HANDED_ON[name]?.[id], `${label} retry must fail the job, unless another job takes over`);
    if (HANDED_ON[name]?.[id]) assert.equal(retry.match(/^\s*id: ([\w-]+)\s*$/m)?.[1], `${id}_retry`, `${label} retry needs the id its hand-over reads`);
    assert.equal(retry.match(/^\s*uses: (actions\/checkout@\S+)\s*$/m)?.[1], first.match(/^\s*uses: (actions\/checkout@\S+)\s*$/m)?.[1], `${label} retry must use the same action`);
    assert.equal(retry.match(/^        with:\n((?:          .*\n)*)/m)?.[1], first.match(/^        with:\n((?:          .*\n)*)/m)?.[1], `${label} retry must use the same inputs`);
  }
}

test('every checkout has a bounded retry with identical inputs', () => {
  for (const { name, text } of checkingOut) checkCheckoutRetries(name, text);
});

test('checkout guard rejects missing limits and retries', () => {
  const first = "      - uses: actions/checkout@v4\n        id: checkout\n        timeout-minutes: 1\n        continue-on-error: true\n";
  const retry = "      - uses: actions/checkout@v4\n        if: ${{ !cancelled() && steps.checkout.outcome == 'failure' }}\n        timeout-minutes: 1\n";
  assert.doesNotThrow(() => checkCheckoutRetries('fixture', first + retry));
  assert.throws(() => checkCheckoutRetries('fixture', first));
  assert.throws(() => checkCheckoutRetries('fixture', first.replace('        timeout-minutes: 1\n', '') + retry));
  assert.throws(() => checkCheckoutRetries('fixture', first + retry.replace('        timeout-minutes: 1\n', '')));
  assert.throws(() => checkCheckoutRetries('fixture', first + retry + '        continue-on-error: true\n'));
  assert.throws(() => checkCheckoutRetries('fixture', first + retry.replace("outcome == 'failure'", "outcome == 'success'")));
  assert.throws(() => checkCheckoutRetries('fixture', first + retry.replace('actions/checkout@v4', 'actions/checkout@v3')));
  assert.throws(() => checkCheckoutRetries('fixture', first + retry + '        with:\n          ref: main\n'));
});

// 2026-12-29: every page of an Ouro check shard had passed, then GitHub's artifact service hung for six minutes and the job's limit
// turned site-checks red (#1110). The checks decide the result; an upload only keeps their logs.
test('an artifact upload that hangs never fails a job whose checks passed', () => {
  let found = 0;
  for (const name of readdirSync(dir).filter((file) => /\.ya?ml$/.test(file))) {
    const steps = readFileSync(new URL(name, dir), 'utf8').split(/^      - /m).slice(1);
    for (const step of steps.filter((text) => /^\s*uses: actions\/upload-artifact@/m.test(text))) {
      found++;
      const label = `${name}: ${step.match(/^\s*name: (.*)$/m)?.[1]}`;
      assert.match(step, /^        timeout-minutes: 1$/m, `${label} needs a one-minute limit`);
      // Ouro Current reads a full run's Ouro check reports and doesn't notice a missing one, so there a lost report must fail its shard.
      const allowed = /^          name: ouro-check-/m.test(step) ? '${{ !github.event.client_payload.sha }}' : 'true';
      assert.equal(step.match(/^        continue-on-error: (.*)$/m)?.[1], allowed, `${label} must not fail its job`);
    }
  }
  assert.ok(found >= 4, `found only ${found} uploads`);
});

test('git gives up on a server that takes the request and never answers', async () => {
  const sockets = [];
  const server = createServer((socket) => sockets.push(socket.on('error', () => {})));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const env = { ...process.env, ...workflowEnv(checkingOut[0].text), GIT_HTTP_LOW_SPEED_TIME: '2', GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C', no_proxy: '127.0.0.1' };
  const git = spawn('git', ['ls-remote', `http://127.0.0.1:${server.address().port}/x.git`], { env, timeout: 30_000 });
  let said = '';
  git.stderr.on('data', (chunk) => (said += chunk));
  try {
    const code = await new Promise((resolve, reject) => git.on('error', reject).on('close', resolve));
    assert.equal(code, 128, said);
    assert.match(said, /Operation too slow/);
  } finally {
    for (const socket of sockets) socket.destroy();
    server.close();
  }
});
