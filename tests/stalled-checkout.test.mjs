// A checkout whose fetch from GitHub stalled used to hang until its job's time limit cancelled the job, with no test run
// (2026-12-25: five minutes, then a red site-checks). Git gives up on a server that has gone silent when these two settings say so, and
// actions/checkout then fetches again, three tries in all, so every workflow that checks out code sets them.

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
