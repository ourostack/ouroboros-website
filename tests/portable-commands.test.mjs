import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const scripts = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts;

test('site-checks runs these command tests on Windows', () => {
  const workflow = readFileSync(new URL('../.github/workflows/site-checks.yml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const job = workflow.split(/\n  (?=[a-z-]+:\n)/).find((block) => block.startsWith('windows-commands:'));
  assert.match(job, /runs-on: windows-latest/);
  assert.match(job, /node --test tests\/portable-commands\.test\.mjs/);
});

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'site-commands-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'scripts'));
  mkdirSync(join(dir, 'tests'));
  return dir;
}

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
