import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { decide, settle, lineFor, DEPLOY_STEP, GATE_JOB } from '../scripts/deploy-head.mjs';

const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const C = 'c'.repeat(40);

const job = (name, status, conclusion, steps = []) => ({ name, status, conclusion: status === 'completed' ? conclusion : null, steps });
const deployed = (caller = 'production deploy (after main\'s checks)') =>
  job(`${caller} / deploy`, 'completed', 'success', [{ name: DEPLOY_STEP, conclusion: 'success' }]);
const run = (id, status, jobs, extra = {}) => ({ id, head_branch: 'main', event: 'push', status, jobs, ...extra });

// #731: GitHub creates a job only once the jobs it needs have finished, so a
// run still checking its commit lists no gate job yet. Run 46129270994
// (a62fe6a7) first listed its gate seven minutes after its push; a settle
// judging it had given up after three.
const checking = () => run(8, 'in_progress', [
  job('production deploy (tree tested on its pull request) / deploy', 'completed', 'success'),
  job('tests and brand audit', 'in_progress'),
  job('page checks 1/4', 'queued'),
  job('ouro check 1/8', 'queued'),
]);

test('decide: main\'s head that deployed is done', () => {
  assert.equal(decide([run(1, 'completed', [job(GATE_JOB, 'completed', 'success'), deployed()])]).action, 'done');
});

test('decide: a head whose gate or deploy is unfinished has a deploy coming', () => {
  assert.equal(decide([run(1, 'in_progress', [job(GATE_JOB, 'in_progress')])]).action, 'done');
  assert.equal(decide([run(1, 'in_progress', [job(GATE_JOB, 'completed', 'success'), job('production deploy (after main\'s checks) / deploy', 'queued')])]).action, 'done');
  assert.equal(decide([run(1, 'queued', [])]).action, 'done');
});

test('decide: a head whose run is still checking it, so it has no gate job yet, deploys itself', () => {
  const v = decide([checking()]);
  assert.equal(v.action, 'done');
  assert.match(v.reason, /checks are still running/);
});

// The reviewer's race: a stale deploy cancelled the head's pending deploy.
test('decide: a head that passed its checks but whose deploy was cancelled is dispatched', () => {
  const runs = [run(1, 'completed', [
    job(GATE_JOB, 'completed', 'success'),
    job('production deploy (tree tested on its pull request) / deploy', 'completed', 'cancelled'),
    job('production deploy (after main\'s checks) / deploy', 'completed', 'cancelled'),
  ])];
  assert.equal(decide(runs).action, 'dispatch');
});

test('decide: a run whose gate and deploys finished but which is still open waits for its next job', () => {
  const runs = [run(1, 'in_progress', [job(GATE_JOB, 'completed', 'success'), job('production deploy (tree tested on its pull request) / deploy', 'completed', 'cancelled')])];
  assert.equal(decide(runs).action, 'wait');
});

test('decide: a head with no main run, or only other branches\' or pull request runs, is dispatched', () => {
  assert.equal(decide([]).action, 'dispatch');
  assert.equal(decide([run(1, 'completed', [deployed()], { head_branch: 'other' })]).action, 'dispatch');
  assert.equal(decide([run(1, 'completed', [deployed()], { event: 'pull_request' })]).action, 'dispatch');
});

test('decide: a head that failed its checks is left to its red run', () => {
  assert.equal(decide([run(1, 'completed', [job(GATE_JOB, 'completed', 'failure')])]).action, 'done');
});

test('decide: a head whose gate was cancelled is dispatched', () => {
  assert.equal(decide([run(1, 'completed', [job(GATE_JOB, 'completed', 'cancelled')])]).action, 'dispatch');
});

test('decide: a dispatched run already under way counts as coming, so it is never dispatched twice', () => {
  const runs = [
    run(1, 'completed', [job(GATE_JOB, 'completed', 'success'), job('production deploy (after main\'s checks) / deploy', 'completed', 'cancelled')]),
    run(2, 'in_progress', [job(GATE_JOB, 'in_progress')], { event: 'workflow_dispatch' }),
  ];
  assert.equal(decide(runs).action, 'done');
});

// A fake GitHub API: heads are read in order (the last one repeats), runs and
// jobs per head come from the fixture, and dispatches are recorded.
function api({ heads, runs = {}, fail = () => false }) {
  const calls = { dispatches: [], gets: [] };
  let h = 0;
  const fetchImpl = async (url, init = {}) => {
    const path = url.replace('https://api.github.com', '');
    const method = init.method ?? 'GET';
    const res = (status, body) => ({ ok: status < 300, status, json: async () => body });
    if (fail(path, method)) return res(502, {});
    if (method === 'POST' && path === '/repos/o/r/actions/workflows/site-checks.yml/dispatches') {
      calls.dispatches.push(JSON.parse(init.body));
      return res(204, null);
    }
    calls.gets.push(path);
    if (path === '/repos/o/r/git/ref/heads/main') return res(200, { object: { sha: heads[Math.min(h++, heads.length - 1)] } });
    const r = path.match(/runs\?head_sha=([0-9a-f]{40})&branch=main/);
    if (r) return res(200, { workflow_runs: (runs[r[1]] ?? []).map(({ jobs, ...rest }) => rest) });
    const j = path.match(/\/actions\/runs\/(\d+)\/jobs\?filter=latest/);
    if (j) {
      const found = Object.values(runs).flat().find((x) => String(x.id) === j[1]);
      return res(200, { total_count: found.jobs.length, jobs: found.jobs });
    }
    return res(404, {});
  };
  return { fetchImpl, calls };
}

const base = { repo: 'o/r', token: 't', sleep: async () => {}, tries: 4 };

test('settle: dispatches site-checks on main when the head passed but never deployed', async () => {
  const { fetchImpl, calls } = api({ heads: [B], runs: { [B]: [run(7, 'completed', [job(GATE_JOB, 'completed', 'success')])] } });
  const v = await settle({ ...base, fetchImpl });
  assert.equal(v.action, 'dispatch');
  assert.equal(v.head, B);
  assert.deepEqual(calls.dispatches, [{ ref: 'main' }]);
});

test('settle: dispatches nothing when the head deployed or its deploy is coming', async () => {
  for (const r of [run(7, 'completed', [job(GATE_JOB, 'completed', 'success'), deployed()]), run(7, 'in_progress', [job(GATE_JOB, 'in_progress')])]) {
    const { fetchImpl, calls } = api({ heads: [B], runs: { [B]: [r] } });
    assert.equal((await settle({ ...base, fetchImpl })).action, 'done');
    assert.deepEqual(calls.dispatches, []);
  }
});

test('settle: a head whose run is still checking it ends green on the first look, dispatching nothing (#731)', async () => {
  const { fetchImpl, calls } = api({ heads: [B], runs: { [B]: [checking()] } });
  let slept = 0;
  const v = await settle({ ...base, fetchImpl, sleep: async () => { slept++; } });
  assert.equal(v.action, 'done');
  assert.equal(v.head, B);
  assert.equal(slept, 0);
  assert.deepEqual(calls.dispatches, []);
});

test('settle: a late deploy that failed on main\'s own head points at itself at once, and dispatches nothing', async () => {
  const { fetchImpl, calls } = api({ heads: [B], runs: { [B]: [run(7, 'in_progress', [job(GATE_JOB, 'completed', 'success')])] } });
  const v = await settle({ ...base, own: B, fetchImpl, sleep: async () => assert.fail('it waited for its own run') });
  assert.equal(v.action, 'done');
  assert.match(lineFor(v), /own deploy failed, so re-run it/);
  assert.deepEqual(calls.dispatches, []);
});

// Settle judges only the commit that was main's head when it started. A newer
// commit's own run checks and deploys it, so settle ends green instead of
// chasing a moving head.
test('settle: when main moves on during a look, it ends green and leaves the newer commit to its own run', async () => {
  // B passed its checks and never deployed, which would dispatch, but main is
  // at C by the time B's runs are read.
  const { fetchImpl, calls } = api({ heads: [B, C], runs: { [B]: [run(7, 'completed', [job(GATE_JOB, 'completed', 'success')])] } });
  const v = await settle({ ...base, fetchImpl });
  assert.deepEqual([v.action, v.head, v.newer], ['done', B, C]);
  assert.deepEqual(calls.dispatches, []);
  assert.ok(!calls.gets.some((p) => p.includes(C)), 'it never judges the newer commit');
});

test('settle: when main moves on while it waits, it ends green and leaves the newer commit to its own run', async () => {
  // First look: B's gate passed and its run is waiting for its next job.
  // Second look: main is at C.
  const { fetchImpl, calls } = api({ heads: [B, B, C], runs: { [B]: [run(7, 'in_progress', [job(GATE_JOB, 'completed', 'success')])] } });
  const v = await settle({ ...base, fetchImpl });
  assert.deepEqual([v.action, v.head, v.newer], ['done', B, C]);
  assert.deepEqual(calls.dispatches, []);
  assert.ok(!calls.gets.some((p) => p.includes(C)), 'it never judges the newer commit');
});

test('settle: waits for an open run\'s next job, then dispatches when it never deploys', async () => {
  const runs = { [B]: [run(7, 'in_progress', [job(GATE_JOB, 'completed', 'success')])] };
  const { fetchImpl, calls } = api({ heads: [B], runs });
  let slept = 0;
  const sleep = async () => { if (++slept === 2) runs[B][0].status = 'completed'; };
  const v = await settle({ ...base, fetchImpl, sleep });
  assert.equal(slept, 2);
  assert.equal(v.action, 'dispatch');
  assert.deepEqual(calls.dispatches, [{ ref: 'main' }]);
});

test('settle: a head whose run never settles still fails visibly, naming the head', async () => {
  const { fetchImpl, calls } = api({ heads: [B], runs: { [B]: [run(7, 'in_progress', [job(GATE_JOB, 'completed', 'success')])] } });
  await assert.rejects(settle({ ...base, fetchImpl }), new RegExp(`main's head ${B} never settled after 4 looks`));
  assert.deepEqual(calls.dispatches, []);
});

test('the job\'s last line says what deploys the head, as a notice, or warns that it dispatched', () => {
  assert.equal(lineFor({ action: 'done', head: B, newer: C, reason: 'ignored' }), `::notice::main moved on from ${B} to ${C}, whose own run checks and deploys it.`);
  assert.equal(lineFor({ action: 'done', head: B, reason: 'its checks are still running' }), `::notice::main's head ${B}: its checks are still running.`);
  assert.equal(lineFor({ action: 'dispatch', head: B, reason: 'it passed its checks but never deployed' }), `::warning::main's head ${B}: it passed its checks but never deployed; dispatched site-checks on main to deploy it.`);
});

test('settle: every API error, malformed answer or missing input fails', async () => {
  const runs = { [B]: [run(7, 'completed', [job(GATE_JOB, 'completed', 'success')])] };
  for (const fail of [
    (p) => p.endsWith('/git/ref/heads/main'),
    (p) => p.includes('/runs?head_sha='),
    (p) => p.includes('/jobs?'),
    (p, m) => m === 'POST',
  ]) {
    const { fetchImpl } = api({ heads: [B], runs, fail });
    await assert.rejects(settle({ ...base, fetchImpl }), /502/);
  }
  await assert.rejects(settle({ ...base, fetchImpl: api({ heads: ['nope'] }).fetchImpl }), /no commit for main/);
  await assert.rejects(settle({ ...base, repo: '', fetchImpl: api({ heads: [B] }).fetchImpl }), /missing/);
  await assert.rejects(settle({ ...base, token: '', fetchImpl: api({ heads: [B] }).fetchImpl }), /missing/);
  const short = async (url) => ({
    ok: true, status: 200,
    json: async () => url.endsWith('/git/ref/heads/main') ? { object: { sha: B } }
      : url.includes('/runs?head_sha=') ? { workflow_runs: [{ id: 7 }] }
      : { total_count: 120, jobs: [] },
  });
  await assert.rejects(settle({ ...base, fetchImpl: short }), /incomplete job list/);
});

// The wiring: a commit whose checks finish late is asked for outside the
// production-deploy group, by the gate, so only main's head joins it then. The
// early deploy needs no other job, so it joins as its commit is pushed. Every
// skip runs settle with the rights to dispatch.
const read = (name) => readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8');
const jobsOf = (text) => text.split(/\n  (?=[a-z-]+:\n)/);
const jobOf = (text, key) => jobsOf(text).find((s) => s.startsWith(`${key}:\n`)) ?? '';

test('a deploy after the checks asks whether its commit is main\'s head before the deploy group, and every skip settles', () => {
  const deployYml = read('deploy.yml');
  const siteChecks = read('site-checks.yml');
  const gate = jobOf(siteChecks, 'site-checks');
  assert.doesNotMatch(gate, /concurrency/);
  assert.match(gate, /current: \$\{\{ steps\.head\.outputs\.current \}\}/);
  assert.match(gate, /id: head\n        if: github\.ref == 'refs\/heads\/main' && github\.event_name != 'pull_request'\n        continue-on-error: true\n[\s\S]*git\/ref\/heads\/main/);
  assert.match(jobOf(siteChecks, 'deploy'), /current: \$\{\{ needs\.site-checks\.outputs\.current \}\}/);
  assert.doesNotMatch(jobOf(siteChecks, 'deploy-early'), /\n    needs:/);
  assert.match(jobOf(siteChecks, 'deploy-early'), /\n    if: [^\n]* && github\.run_attempt == 1\n/, 'a re-run of an old commit would join late and cancel the head');
  assert.match(jobOf(deployYml, 'deploy'), /\n    if: inputs\.current != 'false'\n/);
  assert.doesNotMatch(jobOf(deployYml, 'deploy'), /\n    needs:/);
  assert.match(jobOf(deployYml, 'deploy'), /group: production-deploy/);
  assert.match(jobOf(deployYml, 'deploy'), /current: \$\{\{ steps\.head\.outputs\.current \}\}/);
  assert.match(jobOf(deployYml, 'deploy'), /id: head\n        if: [^\n]+\n        timeout-minutes: 1 /);
  assert.match(jobOf(deployYml, 'settle'), /needs: deploy\n/);
  assert.match(jobOf(deployYml, 'settle'), /always\(\) && \(inputs\.current == 'false' \|\| needs\.deploy\.outputs\.current == 'false' \|\| \(!inputs\.early && needs\.deploy\.result == 'failure' && needs\.deploy\.outputs\.current == ''\)\)/,
    'a late deploy that fails before it asks may have cancelled the head\'s');
  assert.match(jobOf(deployYml, 'settle'), /actions: write/);
  assert.doesNotMatch(jobOf(deployYml, 'settle'), /concurrency/);
  assert.match(jobOf(deployYml, 'settle'), /run: node scripts\/deploy-head\.mjs/);
  // A caller caps what the jobs it calls may do, and GitHub refuses the whole run when one asks for more.
  const callers = jobsOf(siteChecks).filter((s) => /uses: \.\/\.github\/workflows\/deploy\.yml/.test(s));
  assert.equal(callers.length, 2);
  for (const c of callers) for (const right of ['actions: write', 'deployments: write', 'pull-requests: read']) assert.match(c, new RegExp(right));
});

test('the production deploy asks for machines by a label no other job here uses', () => {
  const labels = (text) => [...text.matchAll(/^ *runs-on: (.+)$/gm)].map((m) => m[1]);
  assert.deepEqual(labels(jobOf(read('deploy.yml'), 'deploy')), ['ubuntu-26.04']);
  const elsewhere = [jobOf(read('deploy.yml'), 'settle')];
  for (const f of readdirSync(new URL('../.github/workflows/', import.meta.url))) if (f !== 'deploy.yml') elsewhere.push(read(f));
  assert.ok(!elsewhere.flatMap(labels).some((l) => l.includes('ubuntu-26.04')));
});
