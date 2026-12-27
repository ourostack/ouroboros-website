#!/usr/bin/env node
// A stand-in for the gh CLI, for tests that run a workflow's bash script for real.
// Its pull requests live in the JSON file FAKE_GH_STATE, and every call is recorded there.
// It answers --json and --jq as gh does (jq -r over the fields asked for), and it reads and
// deletes branches on the git remote "origin" of its working directory, as GitHub would.
// Set "autoMerge" in the state to "refuse" (an error, auto-merge stays off) or
// "refuse-but-on" (an error, though auto-merge turned on all the same), and "spent" to true
// to refuse every call as GitHub does once the hourly allowance is used up.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';

const file = process.env.FAKE_GH_STATE;
const state = JSON.parse(fs.readFileSync(file, 'utf8'));
const argv = process.argv.slice(2);
state.calls.push(argv);
const save = () => fs.writeFileSync(file, JSON.stringify(state, null, 2));
const fail = (message) => {
  save();
  process.stderr.write(`${message}\n`);
  process.exit(1);
};

const BOOLEAN = new Set(['--auto', '--squash', '--disable-auto', '--delete-branch']);
const flags = {};
const args = [];
for (let i = 0; i < argv.length; i++) {
  if (BOOLEAN.has(argv[i])) flags[argv[i]] = true;
  else if (argv[i].startsWith('--')) flags[argv[i]] = argv[++i];
  else args.push(argv[i]);
}
const [group, command, selector] = args;

const remoteHead = (branch) =>
  execFileSync('git', ['ls-remote', 'origin', `refs/heads/${branch}`], { encoding: 'utf8' }).split('\t')[0].trim();
const field = (pr, name) => ({ headRefName: pr.head, baseRefName: pr.base })[name] ?? pr[name] ?? null;
const pick = (pr) => Object.fromEntries(flags['--json'].split(',').map((name) => [name, field(pr, name)]));
const print = (value) => {
  if (!flags['--jq']) return process.stdout.write(`${JSON.stringify(value)}\n`);
  const out = spawnSync('jq', ['-r', flags['--jq']], { input: JSON.stringify(value), encoding: 'utf8' });
  if (out.status !== 0) fail(`jq: ${out.stderr}`);
  process.stdout.write(out.stdout);
};
const find = () => state.prs.find((pr) => String(pr.number) === selector) ?? fail(`no pull request found for ${selector}`);

if (state.spent) fail('GraphQL: API rate limit already exceeded for installation ID 1.');
if (group !== 'pr') fail(`fake gh does not know: gh ${argv.join(' ')}`);
switch (command) {
  case 'list': {
    const wanted = (pr) =>
      (!flags['--head'] || pr.head === flags['--head']) &&
      (!flags['--base'] || pr.base === flags['--base']) &&
      (!flags['--state'] || pr.state === flags['--state'].toUpperCase());
    print(state.prs.filter(wanted).map(pick));
    break;
  }
  case 'create': {
    if (!remoteHead(flags['--head'])) fail(`pull request create failed: no branch ${flags['--head']} on the remote`);
    const number = state.next++;
    state.prs.push({ number, head: flags['--head'], base: flags['--base'], state: 'OPEN', title: flags['--title'], body: flags['--body'], autoMergeRequest: null });
    process.stdout.write(`https://github.com/ourostack/ouroboros-website/pull/${number}\n`);
    break;
  }
  case 'edit': {
    const pr = find();
    if ('--title' in flags) pr.title = flags['--title'];
    if ('--body' in flags) pr.body = flags['--body'];
    break;
  }
  case 'view':
    print(pick(find()));
    break;
  case 'merge': {
    const pr = find();
    if (flags['--disable-auto']) {
      if (!pr.autoMergeRequest) fail('GraphQL: Auto-merge is not enabled for this pull request');
      pr.autoMergeRequest = null;
      break;
    }
    if (!flags['--auto'] || !flags['--squash']) fail(`fake gh only turns on squash auto-merge: gh ${argv.join(' ')}`);
    if (flags['--match-head-commit'] && flags['--match-head-commit'] !== remoteHead(pr.head)) fail('GraphQL: Head branch was modified. Review and try the merge again.');
    const request = { mergeMethod: 'SQUASH', commitHeadline: flags['--subject'], commitBody: flags['--body'], expectedHeadOid: flags['--match-head-commit'] ?? null };
    if (state.autoMerge === 'refuse') fail('GraphQL: Something went wrong while executing your query.');
    pr.autoMergeRequest = request;
    if (state.autoMerge === 'refuse-but-on') fail('GraphQL: Something went wrong while executing your query.');
    break;
  }
  case 'close': {
    const pr = find();
    pr.state = 'CLOSED';
    pr.closingComment = flags['--comment'] ?? null;
    if (flags['--delete-branch']) execFileSync('git', ['push', '-q', 'origin', '--delete', pr.head]);
    break;
  }
  default:
    fail(`fake gh does not know: gh ${argv.join(' ')}`);
}
save();
