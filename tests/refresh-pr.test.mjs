import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

// refresh-ouromd-release.yml and refresh-status.yml propose their refreshed file to main with scripts/refresh-pr.sh.
// These tests run that script for real against a local git remote, with a fake gh
// (tests/support/fake-gh.mjs) standing in for GitHub. Before this, the workflow opened one pull request
// per release with its own token: none of them got the checks main requires, and they piled up
// unmerged (#532, #728).

const root = new URL('..', import.meta.url).pathname;
const script = path.join(root, 'scripts/refresh-pr.sh');
const workflow = (name) => fs.readFileSync(path.join(root, '.github/workflows', name), 'utf8');
const BRANCH = 'ouromd-refresh/latest';
const FILE = 'public/ouro-md/stable.json';

// Git that reads no config of this machine's, so a signing or hook setting cannot leak in.
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'ouromd-home-'));
const gitEnv = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: path.join(home, 'gitconfig'), HOME: home };
fs.writeFileSync(gitEnv.GIT_CONFIG_GLOBAL, '[user]\n\tname = Test\n\temail = test@example.com\n[init]\n\tdefaultBranch = main\n');
const git = (cwd, ...args) => execFileSync('git', args, { cwd, env: gitEnv, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

const stable = (version) =>
  `${JSON.stringify({ appName: 'Ouro MD', version, releaseTag: `v${version}`, releaseURL: `https://github.com/ourostack/ouro-md/releases/tag/v${version}` }, null, 2)}\n`;

// A remote whose main points the download at 1.0.0.
function remote() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ouromd-refresh-'));
  const origin = path.join(dir, 'origin.git');
  git(dir, 'init', '-q', '--bare', origin);
  const seed = path.join(dir, 'seed');
  git(dir, 'clone', '-q', origin, seed);
  fs.mkdirSync(path.join(seed, 'public/ouro-md'), { recursive: true });
  fs.writeFileSync(path.join(seed, FILE), stable('1.0.0'));
  fs.writeFileSync(path.join(seed, 'README.md'), 'site\n');
  git(seed, 'add', '-A');
  git(seed, 'commit', '-q', '-m', 'start');
  git(seed, 'push', '-q', 'origin', 'HEAD:refs/heads/main');
  const state = path.join(dir, 'gh.json');
  fs.writeFileSync(state, JSON.stringify({ next: 41, prs: [], calls: [] }));
  return { dir, origin, seed, state };
}

// A commit straight to the remote's main, as another pull request's merge would make.
function landOnMain(repo, rel, content) {
  git(repo.seed, 'pull', '-q', '--ff-only', 'origin', 'main');
  fs.writeFileSync(path.join(repo.seed, rel), content);
  git(repo.seed, 'commit', '-q', '-am', `change ${rel}`);
  git(repo.seed, 'push', '-q', 'origin', 'HEAD:refs/heads/main');
}

// One hourly run: a fresh checkout of main whose stable.json scripts/refresh-ouromd-release.mjs just rewrote for `version`.
function hourly(repo, version, ghState = {}, { target = 'ouromd', file = FILE, content = stable(version) } = {}) {
  const work = fs.mkdtempSync(path.join(repo.dir, 'run-'));
  git(repo.dir, 'clone', '-q', '--depth', '1', '--branch', 'main', `file://${repo.origin}`, work);
  fs.writeFileSync(path.join(work, file), content);
  const saved = JSON.parse(fs.readFileSync(repo.state, 'utf8'));
  fs.writeFileSync(repo.state, JSON.stringify({ ...saved, ...ghState, calls: [] }));
  const bin = path.join(repo.dir, 'bin');
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, 'gh'), `#!/bin/sh\nexec node ${JSON.stringify(path.join(root, 'tests/support/fake-gh.mjs'))} "$@"\n`, { mode: 0o755 });
  const summary = path.join(work, '..', `summary-${path.basename(work)}.md`);
  const result = spawnSync('bash', [script, target], {
    cwd: work,
    encoding: 'utf8',
    env: {
      ...gitEnv,
      PATH: `${bin}${path.delimiter}${process.env.PATH}`,
      FAKE_GH_STATE: repo.state,
      GH_RETRY_SLEEP: '0',
      GITHUB_STEP_SUMMARY: summary,
      GITHUB_WORKFLOW: 'Refresh Ouro MD release metadata',
      GITHUB_RUN_ID: '4242',
    },
  });
  const gh = JSON.parse(fs.readFileSync(repo.state, 'utf8'));
  return { ...result, gh, summary: fs.existsSync(summary) ? fs.readFileSync(summary, 'utf8') : '' };
}

const head = (repo, branch) => {
  const line = git(repo.dir, 'ls-remote', repo.origin, `refs/heads/${branch}`);
  return line ? line.split('\t')[0] : null;
};
const versionAt = (repo, ref) => JSON.parse(git(repo.dir, `--git-dir=${repo.origin}`, 'show', `${ref}:${FILE}`)).version;
const parentOf = (repo, ref) => git(repo.dir, `--git-dir=${repo.origin}`, 'rev-parse', `${ref}^`);
const ok = (run) => assert.equal(run.status, 0, `the script failed:\n${run.stdout}\n${run.stderr}`);
const called = (run, ...prefix) => run.gh.calls.filter((call) => prefix.every((word, i) => call[i] === word));
const open = (run) => run.gh.prs.filter((pr) => pr.state === 'OPEN');

test('a new release goes to one branch and one pull request, with auto-merge on under its title', () => {
  const repo = remote();
  const main = head(repo, 'main');
  const run = hourly(repo, '1.0.1');
  ok(run);

  const pushed = head(repo, BRANCH);
  assert.ok(pushed, `${BRANCH} was not pushed`);
  assert.equal(versionAt(repo, pushed), '1.0.1');
  assert.equal(parentOf(repo, pushed), main, 'the change sits right on top of main');
  assert.equal(head(repo, 'main'), main, 'main is never pushed to');
  assert.deepEqual(git(repo.dir, 'ls-remote', '--heads', repo.origin).split('\n').map((l) => l.split('\t')[1]).sort(), ['refs/heads/main', `refs/heads/${BRANCH}`]);

  const [pr] = run.gh.prs;
  assert.equal(run.gh.prs.length, 1);
  assert.equal(pr.head, BRANCH);
  assert.equal(pr.base, 'main');
  assert.equal(pr.title, 'Point the Ouro MD download at v1.0.1');
  assert.match(pr.body, /https:\/\/github\.com\/ourostack\/ouro-md\/releases\/tag\/v1\.0\.1/);
  assert.match(pr.body, /Refresh Ouro MD release metadata \(run 4242\)/);
  // The squash message is explicit: GitHub's default would credit the commit's bot author, which main's ruleset refuses.
  assert.deepEqual(pr.autoMergeRequest, {
    mergeMethod: 'SQUASH',
    commitHeadline: `Point the Ouro MD download at v1.0.1 (#${pr.number})`,
    commitBody: pr.body,
    expectedHeadOid: pushed,
  });
  assert.doesNotMatch(pr.body, /co-authored-by/i);
  assert.match(run.summary, new RegExp(`#${pr.number}`));
});

test('an hourly run with no new release pushes nothing and leaves the pull request as it is', () => {
  const repo = remote();
  ok(hourly(repo, '1.0.1'));
  const pushed = head(repo, BRANCH);
  const before = JSON.parse(fs.readFileSync(repo.state, 'utf8')).prs;

  const again = hourly(repo, '1.0.1');
  ok(again);
  assert.equal(head(repo, BRANCH), pushed, 'pushing the same tree again would only restart its checks');
  assert.deepEqual(again.gh.prs, before);
  for (const write of [['pr', 'create'], ['pr', 'edit'], ['pr', 'merge'], ['pr', 'close']]) assert.deepEqual(called(again, ...write), [], `no ${write.join(' ')}`);
});

test('a newer release moves the same branch and pull request, and turns auto-merge on again under the new title', () => {
  const repo = remote();
  ok(hourly(repo, '1.0.1'));
  const number = JSON.parse(fs.readFileSync(repo.state, 'utf8')).prs[0].number;

  const newer = hourly(repo, '1.0.2');
  ok(newer);
  const pushed = head(repo, BRANCH);
  assert.equal(versionAt(repo, pushed), '1.0.2');
  assert.equal(newer.gh.prs.length, 1, 'no second pull request');
  const [pr] = open(newer);
  assert.equal(pr.number, number);
  assert.equal(pr.title, 'Point the Ouro MD download at v1.0.2');
  assert.match(pr.body, /v1\.0\.2/);
  assert.doesNotMatch(pr.body, /v1\.0\.1/);
  assert.equal(pr.autoMergeRequest.commitHeadline, `Point the Ouro MD download at v1.0.2 (#${number})`);
  assert.equal(pr.autoMergeRequest.expectedHeadOid, pushed);
  // The old request named the old release and the old head, so it is turned off before the new one goes on.
  const merges = called(newer, 'pr', 'merge');
  assert.deepEqual(merges[0], ['pr', 'merge', String(number), '--disable-auto']);
  assert.ok(merges[1].includes('--auto'));
});

test('a run stopped by a spent allowance after its push is finished by the next one, title and auto-merge included', () => {
  const repo = remote();
  ok(hourly(repo, '1.0.1'));
  const number = JSON.parse(fs.readFileSync(repo.state, 'utf8')).prs[0].number;

  const stopped = hourly(repo, '1.0.2', { spent: true });
  assert.notEqual(stopped.status, 0);
  const pushed = head(repo, BRANCH);
  assert.equal(versionAt(repo, pushed), '1.0.2');

  const next = hourly(repo, '1.0.2', { spent: false });
  ok(next);
  assert.equal(head(repo, BRANCH), pushed, 'the branch already holds the release');
  const [pr] = open(next);
  assert.equal(pr.number, number);
  assert.equal(pr.title, 'Point the Ouro MD download at v1.0.2');
  assert.match(pr.body, /v1\.0\.2/);
  assert.equal(pr.autoMergeRequest.commitHeadline, `Point the Ouro MD download at v1.0.2 (#${number})`);
  assert.equal(pr.autoMergeRequest.expectedHeadOid, pushed);
});

test('when main moved on, the branch is rebuilt on top of it and auto-merge is tied to the new head', () => {
  const repo = remote();
  ok(hourly(repo, '1.0.1'));
  landOnMain(repo, 'README.md', 'site, changed\n');
  const main = head(repo, 'main');

  const run = hourly(repo, '1.0.1');
  ok(run);
  const pushed = head(repo, BRANCH);
  assert.equal(parentOf(repo, pushed), main);
  assert.equal(versionAt(repo, pushed), '1.0.1');
  assert.equal(run.gh.prs.length, 1);
  assert.equal(open(run)[0].autoMergeRequest.expectedHeadOid, pushed);
  assert.deepEqual(called(run, 'pr', 'create'), []);
});

test('when main already names the newest release, an open refresh pull request is closed and its branch deleted', () => {
  const repo = remote();
  ok(hourly(repo, '1.0.1'));
  landOnMain(repo, FILE, stable('1.0.1'));
  const main = head(repo, 'main');

  const run = hourly(repo, '1.0.1');
  ok(run);
  const [pr] = run.gh.prs;
  assert.equal(pr.state, 'CLOSED');
  assert.match(pr.closingComment, /v1\.0\.1/);
  assert.equal(head(repo, BRANCH), null, 'the branch is deleted');
  assert.equal(head(repo, 'main'), main);
  assert.deepEqual(called(run, 'pr', 'merge'), []);
});

test('with main current and no refresh pull request open, a run changes nothing', () => {
  const repo = remote();
  const run = hourly(repo, '1.0.0');
  ok(run);
  assert.equal(head(repo, BRANCH), null);
  assert.deepEqual(run.gh.prs, []);
  assert.deepEqual(run.gh.calls.map((call) => call.slice(0, 2)), [['pr', 'list']]);
});

test('GitHub refusing to turn auto-merge on fails the run, unless it turned it on all the same', () => {
  const on = remote();
  const tolerated = hourly(on, '1.0.1', { autoMerge: 'refuse-but-on' });
  ok(tolerated);
  assert.ok(tolerated.gh.prs[0].autoMergeRequest);

  const off = remote();
  const refused = hourly(off, '1.0.1', { autoMerge: 'refuse' });
  assert.notEqual(refused.status, 0);
  assert.match(refused.stdout + refused.stderr, /::error::.*auto-merge/);
});

test('the script makes every gh call through gh_retry and parses as bash', () => {
  const body = fs.readFileSync(script, 'utf8');
  const bare = body.split('\n').filter((l) => /(^|[\s$(|])gh (api|pr|run|workflow)\b/.test(l) && !/gh_retry gh /.test(l) && !/^\s*#/.test(l));
  assert.deepEqual(bare, []);
  execFileSync('bash', ['-n', script]);
});

test('a README that says something new goes to its own branch, beside a waiting Ouro MD release', () => {
  const repo = remote();
  const file = 'src/data/status.json';
  const status = (label, maintenance) => `${JSON.stringify({ harness: { label }, m365crawl: { maintenance } }, null, 2)}\n`;
  fs.mkdirSync(path.join(repo.seed, 'src/data'), { recursive: true });
  fs.writeFileSync(path.join(repo.seed, file), status('Beta', true));
  git(repo.seed, 'add', '-A');
  landOnMain(repo, file, status('Beta', true));
  ok(hourly(repo, '1.0.1'));

  const run = hourly(repo, null, {}, { target: 'status', file, content: status('Use today', false) });
  ok(run);
  const pr = open(run).find(({ head: branch }) => branch === 'status-refresh/latest');
  assert.equal(open(run).length, 2);
  assert.match(pr.body, /harness Use today, m365crawl not in maintenance\./);
  assert.equal(pr.autoMergeRequest.expectedHeadOid, head(repo, 'status-refresh/latest'));
  assert.equal(git(repo.dir, `--git-dir=${repo.origin}`, 'show', `status-refresh/latest:${file}`), status('Use today', false).trim());

  const back = hourly(repo, null, {}, { target: 'status', file, content: status('Beta', true) });
  ok(back);
  assert.deepEqual(open(back).map(({ head: branch }) => branch), [BRANCH], 'the status change is no longer needed, and the release still is');
});

for (const [name, target, source] of [['refresh-ouromd-release.yml', 'ouromd', 'refresh-ouromd-release'], ['refresh-status.yml', 'status', 'refresh-status']]) {
  test(`${name} proposes as the app, reads its source with its own token, and dispatches nothing`, () => {
    const wf = workflow(name);
    // A pull request the workflow's own token opens gets no checks main's ruleset counts.
    assert.match(wf, /- uses: actions\/checkout@v4\n\s+with:\n\s+ref: main\n\s+token: \$\{\{ steps\.app\.outputs\.token \}\}/);
    assert.match(wf, new RegExp(`run: bash scripts/refresh-pr\\.sh ${target}\\n\\s+env:\\n\\s+GH_TOKEN: \\$\\{\\{ steps\\.app\\.outputs\\.token \\}\\}\\n\\s+GH_RETRY_RESET_WAIT: 3600\\n`));
    // The app's token is limited to this repository; the source is read with the run's own token.
    assert.match(wf, new RegExp(`- run: node scripts/${source}\\.mjs\\n(?:\\s+id: read\\n)?\\s+env:\\n\\s+GH_TOKEN: \\$\\{\\{ github\\.token \\}\\}`));
    assert.match(wf, /permissions:\n\s+contents: read\n/);
    // The pull request's own site-checks run is the one main requires, and the merge's push run deploys.
    assert.doesNotMatch(wf, /gh workflow run|site-checks\.yml/);
    assert.doesNotMatch(wf, /git push/);
  });
}
