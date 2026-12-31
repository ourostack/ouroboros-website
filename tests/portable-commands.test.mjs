import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const rootPath = fileURLToPath(root);
const scripts = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts;

test('site-checks runs these command tests on Windows', () => {
  const workflow = readFileSync(new URL('../.github/workflows/site-checks.yml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const job = workflow.split(/\n  (?=[a-z-]+:\n)/).find((block) => block.startsWith('windows-commands:'));
  assert.match(job, /runs-on: windows-latest/);
  assert.match(job, /npm ci/);
  assert.match(job, /npm run build/);
  assert.match(job, /npm run check:all -- --only server/);
  assert.match(job, /node --test tests\/portable-commands\.test\.mjs/);
});

async function freePort() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

test('the real built-asset server serves paths consistently and keeps traversal inside dist', async (t) => {
  const port = await freePort();
  const child = spawn(process.execPath, ['scripts/serve-dist.mjs', '--port', String(port)], { cwd: rootPath });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  t.after(async () => {
    if (child.exitCode !== null) return;
    child.kill();
    await once(child, 'close');
  });
  const base = `http://127.0.0.1:${port}`;
  let ready;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      ready = await fetch(`${base}/`, { redirect: 'manual' });
      break;
    } catch {
      if (child.exitCode !== null) assert.fail(`server exited with ${child.exitCode}: ${output}`);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  assert.ok(ready, 'server did not start');
  assert.equal(ready.status, 200);
  assert.equal(ready.headers.get('location'), null);
  assert.equal(await ready.text(), readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8'));

  const approach = await fetch(`${base}/approach/`, { redirect: 'manual' });
  assert.equal(approach.status, 200);
  assert.equal(approach.headers.get('location'), null);
  assert.equal(await approach.text(), readFileSync(new URL('../dist/approach/index.html', import.meta.url), 'utf8'));
  const slashless = await fetch(`${base}/approach`, { redirect: 'manual' });
  assert.deepEqual([slashless.status, slashless.headers.get('location'), await slashless.text()], [307, '/approach/', '']);

  const stylesheet = readdirSync(new URL('../dist/_astro/', import.meta.url)).find((name) => name.endsWith('.css'));
  assert.ok(stylesheet, 'build has no stylesheet');
  const file = await fetch(`${base}/_astro/${stylesheet}`);
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('location'), null);
  assert.match(file.headers.get('content-type'), /text\/css/);
  assert.equal(await file.text(), readFileSync(new URL(`../dist/_astro/${stylesheet}`, import.meta.url), 'utf8'));

  const notFoundBody = readFileSync(new URL('../dist/404.html', import.meta.url), 'utf8');
  for (const path of ['/missing-portability-test/', '/%2e%2e/package.json', '/..%2fpackage.json', '/foo/..%2fpackage.json', '/foo%5cbar']) {
    const response = await fetch(`${base}${path}`, { redirect: 'manual' });
    assert.equal(response.status, 404, path);
    assert.equal(response.headers.get('location'), null, path);
    assert.equal(await response.text(), notFoundBody, path);
  }
  const backslashTraversal = await fetch(`${base}/%5c..%5cpackage.json`, { redirect: 'manual' });
  assert.equal(backslashTraversal.status, 200);
  assert.equal(backslashTraversal.headers.get('location'), null);
  assert.equal(await backslashTraversal.text(), readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8'));
});

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'site-commands-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'scripts'));
  mkdirSync(join(dir, 'tests'));
  return dir;
}

test('a running server recovers when dist is built after its first request', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'site-commands-'));
  mkdirSync(join(dir, 'scripts'));
  mkdirSync(join(dir, 'src', 'worker'), { recursive: true });
  mkdirSync(join(dir, 'src', 'data'), { recursive: true });
  for (const file of ['scripts/serve-dist.mjs', 'src/worker/redirects.mjs', 'src/data/hosts.mjs']) {
    cpSync(new URL(file, root), join(dir, file));
  }
  const port = await freePort();
  const child = spawn(process.execPath, ['scripts/serve-dist.mjs', '--port', String(port)], { cwd: dir });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  t.after(async () => {
    if (child.exitCode === null) {
      child.kill();
      await once(child, 'close');
    }
    rmSync(dir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${port}`;
  let response;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      response = await fetch(`${base}/`, { redirect: 'manual' });
      break;
    } catch {
      if (child.exitCode !== null) assert.fail(`server exited with ${child.exitCode}: ${output}`);
      await delay(100);
    }
  }
  assert.ok(response, 'server did not start');
  assert.equal(response.status, 404);
  mkdirSync(join(dir, 'dist'));
  writeFileSync(join(dir, 'dist', 'index.html'), '<html>built</html>');
  writeFileSync(join(dir, 'dist', '404.html'), 'not found');
  response = await fetch(`${base}/`, { redirect: 'manual' });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '<html>built</html>');
});

function npm(dir, args, env = {}) {
  const childEnv = { ...process.env, ...env };
  delete childEnv.NODE_TEST_CONTEXT;
  return spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, {
    cwd: dir, encoding: 'utf8', shell: process.platform === 'win32',
    env: childEnv,
  });
}

test('npm test runs exactly the matching top-level files and fails when none exist', (t) => {
  const dir = fixture(t);
  cpSync(new URL('scripts/run-tests.mjs', root), join(dir, 'scripts/run-tests.mjs'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { build: 'node -e ""', test: scripts.test } }));
  const empty = npm(dir, ['test']);
  assert.notEqual(empty.status, 0, empty.stdout + empty.stderr);
  assert.match(empty.stderr, /No test files found/);

  writeFileSync(join(dir, 'tests', 'first.test.mjs'), "import { test } from 'node:test'; test('first fixture', () => {});");
  writeFileSync(join(dir, 'tests', 'second test.test.cjs'), "require('node:test')('second fixture', () => {});");
  writeFileSync(join(dir, 'tests', 'ignored.mjs'), "throw new Error('not a test');");
  mkdirSync(join(dir, 'tests', 'nested'));
  writeFileSync(join(dir, 'tests', 'nested', 'ignored.test.mjs'), "throw new Error('not top level');");
  const result = npm(dir, ['test']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /first fixture/);
  assert.match(result.stdout, /second fixture/);

  writeFileSync(join(dir, 'tests', 'first.test.mjs'), "throw new Error('fixture failure');");
  assert.notEqual(npm(dir, ['test']).status, 0);
});

test('npm run check:all starts the page check and passes its base without shell expansion', (t) => {
  const dir = fixture(t);
  cpSync(new URL('scripts/check-all.mjs', root), join(dir, 'scripts/check-all.mjs'));
  writeFileSync(join(dir, 'scripts/check-shards.mjs'), "export const CHECKS = ['probe'], SECONDS = { probe: 1 }; export const parseShard = () => {}, shard = () => {};");
  writeFileSync(join(dir, 'scripts/serve-dist.mjs'), 'export const serveDist = () => { throw new Error("unexpected server"); };');
  writeFileSync(join(dir, 'scripts/probe.cjs'), "require('node:fs').writeFileSync('probe.json', JSON.stringify(process.argv.slice(2)));");
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { 'check:all': scripts['check:all'], 'check:probe': 'node scripts/probe.cjs' } }));
  const base = 'http://127.0.0.1:1234/?first=1&second=2';
  const result = npm(dir, ['run', 'check:all'], { SITE_BASE: base });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /pass\s+check:probe/);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'probe.json'), 'utf8')), ['--base', base]);
});

test('npm run check:all without SITE_BASE serves a built page to a real page check', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'site-check-logs-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const port = await freePort();
  const result = npm(rootPath, ['run', 'check:all', '--', '--only', 'server'], {
    SITE_BASE: '',
    PORT: String(port),
    CHECK_LOGS: dir,
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /checking http:\/\/127\.0\.0\.1:\d+ with 1 checks/);
  assert.match(result.stdout, /pass\s+check:server/);
  assert.match(result.stdout, /1\/1 checks passed/);
});

test('a timed-out check and its child process are killed', async (t) => {
  const dir = fixture(t);
  const pids = join(dir, 'pids');
  const ready = join(dir, 'child-ready');
  const preload = join(dir, 'wait-for-probe.cjs');
  cpSync(new URL('scripts/check-all.mjs', root), join(dir, 'scripts/check-all.mjs'));
  writeFileSync(join(dir, 'scripts/check-shards.mjs'), "export const CHECKS = ['probe'], SECONDS = { probe: 1 }; export const parseShard = () => {}, shard = () => {};");
  writeFileSync(join(dir, 'scripts/serve-dist.mjs'), 'export const serveDist = () => { throw new Error("unexpected server"); };');
  // Defer this fixture's timeout callback until both processes are ready, so
  // the real cleanup path is exercised even when npm starts slowly.
  writeFileSync(preload, `
    if (require('node:path').basename(process.argv[1] || '') === 'check-all.mjs') {
      const fs = require('node:fs');
      const setTimer = global.setTimeout;
      global.setTimeout = (callback, ms, ...args) => {
        if (ms !== 1000) return setTimer(callback, ms, ...args);
        const expire = () => {
          try {
            const ids = fs.readFileSync(${JSON.stringify(pids)}, 'utf8').trim().split(String.fromCharCode(10)).map(Number);
            if (ids.length === 2 && ids.every((id) => Number.isSafeInteger(id) && id > 0)) return callback(...args);
          } catch {}
          setTimer(expire, 25).unref();
        };
        return setTimer(expire, ms);
      };
    }
  `);
  writeFileSync(join(dir, 'scripts/probe.cjs'), `
    const { spawn } = require('node:child_process');
    const fs = require('node:fs');
    setTimeout(() => {
      const child = spawn(process.execPath, ['-e', ${JSON.stringify(`require('node:fs').writeFileSync(${JSON.stringify(ready)}, 'ready'); setInterval(() => {}, 10000);`)}], { stdio: 'ignore' });
      const wait = setInterval(() => {
        if (!fs.existsSync(${JSON.stringify(ready)})) return;
        fs.writeFileSync(${JSON.stringify(pids)}, [process.pid, child.pid].join('\\n'));
        clearInterval(wait);
      }, 25);
      setInterval(() => {}, 10000);
    }, 1500);
  `);
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { 'check:all': scripts['check:all'], 'check:probe': 'node scripts/probe.cjs' } }));
  const result = npm(dir, ['run', 'check:all'], {
    SITE_BASE: 'http://127.0.0.1:1234',
    CHECK_TIMEOUT: '1',
    CHECK_LOGS: join(dir, 'logs'),
    NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --require="${preload.replaceAll('\\', '/')}"`,
  });
  assert.notEqual(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /check:probe timed out after 1s/, result.stdout + result.stderr);
  assert.ok(existsSync(ready), 'probe child did not run');
  for (const pid of readFileSync(pids, 'utf8').split('\n').map(Number)) {
    for (let attempt = 0; attempt < 50; attempt++) {
      try { process.kill(pid, 0); } catch (error) {
        if (error.code === 'ESRCH') break;
        throw error;
      }
      await delay(100);
    }
    assert.throws(() => process.kill(pid, 0), { code: 'ESRCH' }, `timed-out process ${pid} was left running`);
  }
});
