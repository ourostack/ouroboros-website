// After a deploy skips because its commit is no longer main's head: has main's
// head deployed, or is a deploy for it still coming? If neither, dispatch
// site-checks on main, which runs every check and then deploys the head.
//
// Why: GitHub keeps one pending job per concurrency group and cancels the
// older pending job when another queues, even with cancel-in-progress false.
// The early deploy joins the production-deploy group as its commit is pushed,
// and site-checks asks "is this main's head?" before the later one joins, so a
// commit already stale rarely does. One that goes stale in between can still
// join, cancel the head's pending deploy and then
// skip. So every deploy that skips runs this, and a skip never leaves
// production on an old commit. A deploy after the checks that fails before it
// could ask, when its runner can't reach GitHub, runs this too.
//
// Main's head is handled when one of its push or dispatch runs on main:
//   - deployed it (the "Deploy to Cloudflare Workers" step succeeded);
//   - is still running its checks (GitHub creates a job only once the jobs it
//     needs have finished, so such a run lists no site-checks gate yet), or
//     has its gate or a deploy.yml deploy job unfinished: it deploys itself;
//   - failed its gate (nothing deploys until a fix lands; that red run is the
//     visible failure).
// While a run is unfinished but none of those jobs is, its next job may not
// exist yet, so this waits and looks again. Otherwise (it passed and never
// deployed, or has no run) it dispatches site-checks on main. An API error, or
// a head whose run never settles, fails the job visibly.
//
// This judges only the commit that is main's head when it starts. If main
// moves on meanwhile, the newer commit's own run checks and deploys it, and a
// deploy that skips on the way settles again, so this ends green with a notice
// saying so instead of chasing a moving head (#731).
//
// Usage (in Actions, with GH_TOKEN): node scripts/deploy-head.mjs

import { pathToFileURL } from 'node:url';

export const WORKFLOW_FILE = 'site-checks.yml';
export const GATE_JOB = 'site-checks';
export const DEPLOY_STEP = 'Deploy to Cloudflare Workers';
const SHA = /^[0-9a-f]{40}$/;

// Reusable-workflow jobs are named "<caller> / <job>".
const isDeployJob = (job) => / \/ deploy$/.test(job.name ?? '');

// What to do about main's head, given its runs, each with its latest jobs.
export function decide(runs) {
  const main = (runs ?? []).filter((r) => r.head_branch === 'main' && (r.event === 'push' || r.event === 'workflow_dispatch'));
  const jobs = main.flatMap((r) => r.jobs ?? []);
  if (jobs.some((j) => (j.steps ?? []).some((s) => s.name === DEPLOY_STEP && s.conclusion === 'success'))) return { action: 'done', reason: 'it deployed' };
  const open = main.filter((r) => r.status !== 'completed');
  if (open.some((r) => !(r.jobs ?? []).some((j) => j.name === GATE_JOB))) return { action: 'done', reason: 'its checks are still running, and its own run deploys it once they pass' };
  if (open.some((r) => r.jobs.some((j) => j.status !== 'completed' && (j.name === GATE_JOB || isDeployJob(j))))) return { action: 'done', reason: 'a deploy for it is still coming' };
  if (open.length) return { action: 'wait', reason: 'its run has not finished' };
  const gates = jobs.filter((j) => j.name === GATE_JOB);
  if (gates.some((j) => j.conclusion === 'success')) return { action: 'dispatch', reason: 'it passed its checks but never deployed' };
  if (gates.some((j) => j.conclusion === 'failure')) return { action: 'done', reason: 'it failed its checks, so it deploys once a fix lands' };
  return { action: 'dispatch', reason: main.length ? 'its checks never finished' : 'it has no site-checks run on main' };
}

async function api(path, token, fetchImpl, { method = 'GET', body } = {}) {
  const res = await fetchImpl(`https://api.github.com${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status}`);
  return res.status === 204 ? null : res.json();
}

async function mainHead(repo, token, fetchImpl) {
  const head = (await api(`/repos/${repo}/git/ref/heads/main`, token, fetchImpl))?.object?.sha;
  if (!SHA.test(head ?? '')) throw new Error(`no commit for main (${head})`);
  return head;
}

export async function settle({ repo, token, own, fetchImpl = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), tries = 12, waitMs = 15_000, log = () => {} }) {
  if (!repo || !token) throw new Error('missing repository or token');
  const head = await mainHead(repo, token, fetchImpl);
  if (head === own) return { action: 'done', head, reason: "this run's own deploy failed, so re-run it" };
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(waitMs);
    const runs = (await api(`/repos/${repo}/actions/workflows/${WORKFLOW_FILE}/runs?head_sha=${head}&branch=main&per_page=100`, token, fetchImpl))?.workflow_runs;
    if (!Array.isArray(runs)) throw new Error(`no run list for ${head}`);
    for (const run of runs) {
      const list = await api(`/repos/${repo}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`, token, fetchImpl);
      if (!Array.isArray(list?.jobs) || list.jobs.length < (list.total_count ?? Infinity)) throw new Error(`incomplete job list for run ${run.id}`);
      run.jobs = list.jobs;
    }
    const now = await mainHead(repo, token, fetchImpl);
    if (now !== head) return { action: 'done', head, newer: now, reason: `main moved on to ${now}` };
    const verdict = { ...decide(runs), head };
    if (verdict.action === 'wait') { log(`main's head ${head}: ${verdict.reason}; looking again`); continue; }
    if (verdict.action === 'dispatch') await api(`/repos/${repo}/actions/workflows/${WORKFLOW_FILE}/dispatches`, token, fetchImpl, { method: 'POST', body: { ref: 'main' } });
    return verdict;
  }
  throw new Error(`main's head ${head} never settled after ${tries} looks`);
}

// The job's last line: a notice saying what deploys the head, or a warning
// that this dispatched a run to deploy it.
export function lineFor(v) {
  if (v.newer) return `::notice::main moved on from ${v.head} to ${v.newer}, whose own run checks and deploys it.`;
  const msg = `main's head ${v.head}: ${v.reason}`;
  return v.action === 'dispatch' ? `::warning::${msg}; dispatched site-checks on main to deploy it.` : `::notice::${msg}.`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const v = await settle({ repo: process.env.GITHUB_REPOSITORY, token: process.env.GH_TOKEN, own: process.env.GITHUB_SHA, log: (m) => console.log(m) });
    console.log(lineFor(v));
  } catch (err) {
    console.log(`::error::could not confirm main's head deploys: ${err?.message ?? err}`);
    process.exit(1);
  }
}
