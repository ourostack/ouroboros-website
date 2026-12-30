// Rewrites src/data/status.json: what each project's own README says about how ready it is.
// Pages read their label and their "in beta" from it, so when a README changes, the site follows
// with nobody editing it (#1106). .github/workflows/refresh-status.yml runs this hourly and
// scripts/refresh-pr.sh merges the change.
//
// A README whose words this can't read keeps the status the site has, and fails the run: a guess
// would put a wrong label on every page. The other projects' changes are still written. "The status the
// site has" is the waiting pull request's when there is one, so a failed read never drops its change.
//
//   node scripts/refresh-status.mjs

import { execFileSync } from 'node:child_process';
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const labels = { alpha: 'Alpha', beta: 'Beta', experimental: 'Experimental', 'under construction': 'Under construction', out: 'Use today' };

// The status line's words after it, as a page can print them.
function plain(text) {
  const words = text.trim().replace(/\s+/g, ' ');
  if (/[*_`<>[\]]/.test(words)) throw new Error(`its status has Markdown in it: "${words}"`);
  return words;
}

// "**Status:** alpha. He runs our own server every day; ..."
function statusLine(readme, states = Object.keys(labels)) {
  const line = readme.match(/^\*\*Status:\*\* ([a-z ]+)\.(.*)$/m);
  if (!line) throw new Error('it has no "**Status:** <state>." line');
  if (!states.includes(line[1])) throw new Error(`its status, "${line[1]}", is not one of: ${states.join(', ')}`);
  const meaning = plain(line[2]);
  return { label: labels[line[1]], ...(meaning && { meaning }) };
}

export const sources = {
  harness: {
    repo: 'ourostack/ouroboros',
    read(readme) {
      const block = readme.match(/<!-- v2-state:start -->\s*([\s\S]*?)\s*<!-- v2-state:end -->/)?.[1];
      if (!block) throw new Error('it has no v2-state block');
      const state = block.match(/^\*\*v2 is (?:in )?(alpha|beta|out)\.\*\*(.*)/);
      if (!state) throw new Error(`its v2-state block does not open with "**v2 is in alpha.**", "**v2 is in beta.**" or "**v2 is out.**": "${block.slice(0, 80)}"`);
      const meaning = plain(state[2]);
      if (!meaning) throw new Error('its v2-state block does not say what the state means');
      return { label: labels[state[1]], meaning };
    },
  },
  butler: {
    repo: 'ourostack/butler',
    read(readme) {
      // Its page says "The Butler is in <state>.", which reads right for these.
      const status = statusLine(readme, ['alpha', 'beta', 'out']);
      if (!status.meaning) throw new Error('its status line does not say what the state means');
      return status;
    },
  },
  factory: { repo: 'ourostack/factory', read: (readme) => ({ label: statusLine(readme).label }) },
  'desk-codex': {
    repo: 'ourostack/desk',
    read(readme) {
      const state = readme.match(/\bwith Codex ([a-z ]+) via stdio MCP\b/)?.[1];
      if (!state || !labels[state]) throw new Error('it has no recognized Codex integration status');
      return { label: labels[state] };
    },
  },
  'desk-hosted': {
    repo: 'ourostack/desk',
    read(readme) {
      const line = readme.match(/^\*\*Status:\*\* (.+)$/m)?.[1];
      const state = line?.match(/The hosted connector for Claude \(\[hosted\/open\]\(hosted\/open\/README\.md\)\) is (?:in )?([a-z]+)\b/)?.[1];
      if (!state || !labels[state]) throw new Error('it has no recognized hosted connector status');
      return { label: labels[state] };
    },
  },
  friends: {
    repo: 'ourostack/friends',
    read(readme) {
      const section = readme.match(/^## Design notes & status[^\S\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m)?.[1];
      const state = section?.match(/^- \*\*(alpha|beta|experimental|under construction|out)\.\*\*/im)?.[1]?.toLowerCase();
      if (!state || !labels[state]) throw new Error('it has no recognized status in its design notes');
      return { label: labels[state] };
    },
  },
  housesitter: { repo: 'ourostack/housesitter', read: (readme) => ({ label: statusLine(readme).label }) },
  // The homepage says m365crawl is in maintenance mode for as long as its README does.
  m365crawl: {
    repo: 'ourostack/m365crawl',
    read(readme) {
      const words = readme.replace(/[`*_>]/g, '').replace(/\s+/g, ' ');
      const maintenance = /\bm365crawl is (?:now )?in maintenance mode\b/i.test(words);
      if (!maintenance && /\bmaintenance mode\b/i.test(words)) throw new Error('it mentions maintenance mode, but does not say "m365crawl is in maintenance mode"');
      return { maintenance };
    },
  },
};

/** Each project's status from its README, and what stopped any that keeps the one it had. */
export async function refresh(before, fetchReadme) {
  const status = {};
  const problems = [];
  const readmes = new Map();
  for (const [id, { repo, read }] of Object.entries(sources)) {
    try {
      if (!readmes.has(repo)) readmes.set(repo, Promise.resolve().then(() => fetchReadme(repo)));
      const readme = await readmes.get(repo);
      if (!readme.trim()) throw new Error('it is empty');
      status[id] = { source: `https://github.com/${repo}#readme`, ...read(readme) };
    } catch (error) {
      if (before[id]) status[id] = before[id];
      problems.push(`${repo}'s README: ${error.message}. The site keeps the status it has.`);
    }
  }
  return { status, problems };
}

async function fetchReadme(repo) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetchOnce(repo);
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
    }
  }
}

async function fetchOnce(repo) {
  const response = await fetch(`https://api.github.com/repos/${repo}/readme`, {
    headers: {
      Accept: 'application/vnd.github.raw+json',
      'User-Agent': 'ouroboros-website-status-refresh',
      ...(process.env.GH_TOKEN ? { Authorization: `Bearer ${process.env.GH_TOKEN}` } : {}),
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} ${response.statusText}`);
  return response.text();
}

// What the waiting pull request says, or null when none waits.
function pending() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    git('fetch', '-q', '--depth=1', 'origin', 'refs/heads/status-refresh/latest');
    return JSON.parse(git('show', 'FETCH_HEAD:src/data/status.json'));
  } catch {
    return null;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const out = new URL('../src/data/status.json', import.meta.url);
  const { status, problems } = await refresh({ ...JSON.parse(await readFile(out, 'utf8')), ...pending() }, fetchReadme);
  await writeFile(out, `${JSON.stringify(status, null, 2)}\n`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'written=true\n');
  for (const [id, { label, maintenance }] of Object.entries(status)) console.log(`${id}: ${label ?? (maintenance ? 'in maintenance mode' : 'no notice')}`);
  for (const problem of problems) console.log(`::error::${problem}`);
  if (problems.length) process.exitCode = 1;
}
