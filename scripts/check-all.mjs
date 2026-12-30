// Runs every page check (`npm run check:*`) against one served build and
// prints a pass/fail summary. This is what site-checks CI runs on every PR
// (round 21: "the brand audit and the page checks run deterministically in
// CI on every site PR, so taste reviewers judge only what a tool can't
// measure").
//
//   npm run build && npm run check:all                  (serves dist/ itself)
//   SITE_BASE=http://127.0.0.1:4321 npm run check:all   (a build served elsewhere)
//   npm run check:all -- --only drama,cta               (a subset)
//   npm run check:all -- --shard 2/4                    (one of four shards)
//
// --shard k/n runs the k-th of n shards, split by each check's measured time
// (scripts/check-shards.mjs); site-checks runs the shards on separate runners.
// Each check gets `--base <SITE_BASE>` and writes its output to
// <CHECK_LOGS or check-logs>/<name>.log. Checks run CHECK_JOBS at a time
// (default 3). It fails when any check fails, and also when a check:* script
// in package.json is missing from CHECKS in scripts/check-shards.mjs, so a new check can never be
// left out of CI. A check still running after CHECK_TIMEOUT seconds (default
// 240) is killed with its whole process group and fails as "timed out", so a
// hung check names itself in minutes instead of holding the job.

import { spawn } from 'node:child_process';
import { appendFileSync, createWriteStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDist } from './serve-dist.mjs';
import { CHECKS, SECONDS, parseShard, shard } from './check-shards.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

const scripts = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts;
const declared = Object.keys(scripts).filter((s) => s.startsWith('check:') && s !== 'check:all').map((s) => s.slice(6));
const unlisted = declared.filter((n) => !CHECKS.includes(n));
const stale = CHECKS.filter((n) => !declared.includes(n));
if (unlisted.length || stale.length) {
  if (unlisted.length) console.error(`check:all is missing ${unlisted.map((n) => `check:${n}`).join(', ')}: add it to CHECKS, with its time in SECONDS, in scripts/check-shards.mjs`);
  if (stale.length) console.error(`check:all lists ${stale.map((n) => `check:${n}`).join(', ')}, which package.json does not define`);
  process.exit(1);
}

const only = opt('--only')?.split(',');
const part = opt('--shard') ? parseShard(opt('--shard')) : undefined;
const listed = only ? CHECKS.filter((n) => only.includes(n)) : CHECKS;
const run = part ? shard(listed, part.count)[part.index].checks : listed;
const logs = resolvePath(ROOT, opt('--logs') || process.env.CHECK_LOGS || 'check-logs'); // an absolute CHECK_LOGS stays as given
mkdirSync(logs, { recursive: true });
const jobs = Math.max(1, Number(process.env.CHECK_JOBS || 3));
const limit = Math.max(1, Number(process.env.CHECK_TIMEOUT || 240));

let base = (opt('--base') || process.env.SITE_BASE || '').replace(/\/$/, '');
let server;
if (!base) {
  server = await serveDist({ port: Number(process.env.PORT || 4321) });
  base = server.base;
}
console.log(`checking ${base} with ${run.length} checks${part ? ` (shard ${part.index + 1} of ${part.count}: ${run.join(', ')})` : ''}, ${jobs} at a time; logs in ${logs}`);

function check(name) {
  return new Promise((resolve) => {
    const started = Date.now();
    const log = createWriteStream(join(logs, `${name}.log`));
    // detached: the check's node process and its Chromium share one process
    // group, so a timeout kills all of them, not just npm.
    const npm = process.platform === 'win32' ? process.env.npm_execpath : undefined;
    if (process.platform === 'win32' && !npm) {
      log.end();
      console.error('On Windows, start page checks with npm run check:all');
      return resolve({ name, ok: false, timedOut: false, seconds: 0, tail: 'npm executable not found' });
    }
    const child = spawn(npm ? process.execPath : 'npm', [...(npm ? [npm] : []), 'run', '--silent', `check:${name}`, '--', '--base', base], { cwd: ROOT, env: { ...process.env, SITE_BASE: base }, detached: true });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (child.pid && process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' }).on('error', () => child.kill());
      } else if (child.pid) {
        try { process.kill(-child.pid, 'SIGKILL'); } catch {}
      }
    }, limit * 1000);
    let tail = '';
    const keep = (chunk) => { log.write(chunk); tail = (tail + chunk).slice(-1500); };
    child.stdout.on('data', keep);
    child.stderr.on('data', keep);
    child.on('error', (error) => keep(`${error}\n`));
    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) {
        const note = `\ncheck:${name} timed out after ${limit}s (CHECK_TIMEOUT) and was killed\n`;
        log.write(note);
        tail = (tail + note).slice(-1500);
      }
      log.end();
      const seconds = Math.round((Date.now() - started) / 1000);
      const ok = code === 0 && !timedOut;
      console.log(`${ok ? 'pass' : 'FAIL'}  check:${name}  (${seconds}s${timedOut ? ', timed out' : ''})`);
      resolve({ name, ok, timedOut, seconds, tail });
    });
  });
}

const queue = [...run];
const results = [];
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
  while (queue.length) results.push(await check(queue.shift()));
}));
await server?.close();

const failed = results.filter((r) => !r.ok);
const summary = ['', '| check | result | seconds | recorded |', '| --- | --- | --- | --- |',
  ...run.map((n) => results.find((r) => r.name === n)).map((r) => `| check:${r.name} | ${r.ok ? 'pass' : r.timedOut ? '**FAIL (timed out)**' : '**FAIL**'} | ${r.seconds} | ${SECONDS[r.name]} |`)].join('\n');
console.log(summary);
for (const r of failed) console.log(`\n--- check:${r.name} (last lines; full log in ${join(logs, r.name + '.log')}) ---\n${r.tail}`);
writeFileSync(join(logs, 'summary.txt'), run.map((n) => results.find((r) => r.name === n)).map((r) => `${('check:' + r.name).padEnd(26)} ${r.ok ? 'pass' : r.timedOut ? 'FAIL (timed out)' : 'FAIL'}`).join('\n') + '\n');
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Page checks against ${base}\n${summary}\n`);
}
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
