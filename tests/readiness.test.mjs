import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { readiness, allowedLabels } from '../src/data/readiness.mjs';
import { readDist, textOf, hrefsOf, listHtmlFiles, distDir, distExists, withoutNavs } from './support/dist.mjs';

const allowed = ['Alpha', 'Beta', 'Use today', 'Experimental', 'Not open yet', 'Under construction', 'Coming soon'];

test('Desk readiness: Copilot CLI tested daily, OpenClaw and Codex experimental', async () => {
  const { entry } = await import('../src/data/readiness.mjs');
  assert.deepEqual([entry('desk-copilot-cli').name, entry('desk-copilot-cli').label, entry('desk-copilot-cli').detail], ['GitHub Copilot CLI', 'Use today', 'Tested daily']); // root misses ruling 2.17; Desk + Crew handoff 2026-10-15: not branded alpha
  assert.deepEqual([entry('desk-openclaw').name, entry('desk-openclaw').label], ['OpenClaw', 'Experimental']);
  // Desk 3.2.976's setup guide: Codex connects through the stdio MCP server, experimental, with no native plugin yet.
  assert.deepEqual([entry('desk-codex').name, entry('desk-codex').label], ['Codex', 'Experimental']);
  assert.match(entry('desk-codex').detail, /no native Codex plugin yet/);
  assert.ok(!readiness.some((item) => item.name === 'Copilot CLI and Codex'));
});

test('readiness labels come only from the approved vocabulary', () => {
  assert.deepEqual(Object.keys(allowedLabels).sort(), [...allowed].sort());
  for (const item of readiness) {
    assert.ok(allowed.includes(item.label), `${item.id} has label "${item.label}"`);
    for (const key of ['id', 'name', 'label', 'detail']) assert.equal(typeof item[key], 'string');
  }
});

test('the Desk page shows every host with an honest label', () => {
  const page = textOf(readDist('desk/index.html'));
  // The rows live under "Where it runs"; the playback above it names harnesses too.
  const text = page.slice(page.indexOf('Where it runs'));
  for (const [host, detail, label] of [
    // The three Claude Code hosts share one row, and it carries the badge (copy deck round 2).
    // Desk + Crew handoff (2026-10-15): core Desk is opt-in, not branded alpha; each host keeps its evidence.
    ['Claude Code', 'macOS: tested daily. Linux and Windows: the full test suite runs on both in CI', 'Use today'],
    // Ari uses Copilot CLI every day as his primary harness, with Desk underneath (2026-10-11).
    ['Copilot CLI', 'Tested daily', 'Use today'],
    ['OpenClaw', "Ships a native OpenClaw plugin, and hasn't been proven in daily use yet", 'Experimental'],
    ['Codex', 'Connects through Desk’s MCP server; no native Codex plugin yet', 'Experimental'],
    ['Hosted Desk on claude.ai', 'Open to anyone, with Apple or an email address', 'Experimental'],
  ]) {
    const at = text.indexOf(host);
    assert.ok(at >= 0, `Desk page is missing ${host}`);
    const row = text.slice(at, at + 160);
    if (detail) assert.ok(row.includes(detail), `${host} should say "${detail}"`);
    if (label) assert.ok(row.includes(label), `${host} should be labelled "${label}"`);
  }
  assert.ok(page.includes('give your agent https://github.com/ourostack/desk/blob/main/SETUP.md and say "set this up"') ||
    page.includes('https://github.com/ourostack/desk/blob/main/SETUP.md set this up'), 'Desk page carries the setup line');
});

test('the Desk page keeps the plain-words line for screen readers only', () => {
  // Ari's ruling after pass 1: link the Desk RFC from the Desk page too (tested below).
  const html = readDist('desk/index.html');
  assert.match(html, /<span class="sr-only">In words: give your agent/);
});

test('hosted Desk has no sign-up form', () => {
  const html = readDist('desk/index.html');
  assert.doesNotMatch(html, /<form\b/i);
  assert.doesNotMatch(html, /<input\b[^>]*type="email"/i);
});

test('no page calls Desk, Ouro MD or Ouroboros stable, supported or production-ready', () => {
  const offenders = [];
  for (const file of listHtmlFiles()) {
    const text = textOf(fs.readFileSync(file, 'utf8'));
    for (const match of text.matchAll(/\b(stable|supported|production-ready)\b/gi)) {
      const window = text.slice(Math.max(0, match.index - 80), match.index + match[0].length + 80);
      if (/Desk|Ouro MD|Ouroboros/.test(window)) offenders.push(`${path.relative(distDir, file)}: …${window}…`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('the Ouro MD page carries the install line and the macOS floor', () => {
  const text = textOf(readDist('ouro-md/index.html'));
  assert.ok(text.includes('curl -fsSL https://ouroboros.bot/ouro-md-install.sh | bash'));
  assert.ok(text.includes('macOS 15'));
});

test('the Ouro MD page leads with the card copy and one clip, with no second demo and no badge', () => {
  const html = readDist('ouro-md/index.html');
  // Copy deck (2026-10-11): /ouro-md/ leads with the homepage card's copy and the same media.
  assert.ok(textOf(html).includes('My agents write their plans and reports in Markdown. Ouro MD is a Mac editor made for reading them: it renders as you type, and marks exactly what changed when an agent edits.'));
  // The storybook scenes (the hero and its night-art script) are checked in tests/storybook.test.mjs.
  const content = withoutNavs(html).replace(/<a\b[^>]*data-ouro="skip-link"[\s\S]*?<\/a>/, '').replace(/<noscript>[\s\S]*?<\/noscript>/g, "").replace(/<div class="story-scene[\s\S]*?<\/picture>\s*(?:<script>[\s\S]*?<\/script>\s*)?(?:<noscript>[\s\S]*?<\/noscript>\s*)?<\/div>/g, '').replace(/<picture data-slot="hero-picture" data-scheme="(?:light|dark)"[\s\S]*?<\/picture>/g, '');
  const imgs = [...content.matchAll(/<(?:img\b[^>]*src|video\b[^>]*poster)="([^"]+)"/g)].map(([, src]) => src);
  assert.deepEqual(imgs, ['/brand/ouro-md-icon.png', '/images/workshop/ouro-md-agent-edit-light-poster.png', '/images/workshop/ouro-md-agent-edit-dark-poster.png']);
  // Taste review (2026-11-06): one window, not two stacked windows of the same document,
  // and the typing clip (whose top heading scrolls under its title bar) is gone. The second
  // demo ("Harbor launch plan") and its GIF stay cut, and there is no badge.
  assert.match(html, /class="clip-pair clip-stack"/);
  assert.doesNotMatch(html, /ouro-md-typing-/);
  assert.doesNotMatch(html, /ouro-md-reload|data-gif=/);
  assert.doesNotMatch(textOf(html), /A demo: an agent's revision lands|Use today/);
  assert.doesNotMatch(textOf(html), /One ordinary Markdown plan|the person stays in place/);
  assert.ok(!distExists('images/ouro-md'), 'The rejected Ouro MD media must not ship');
  // Fadell, round two: "Download for Mac" downloads the release itself, not a second page.
  const dmg = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/ouro-md/stable.json'), 'utf8')).downloads.dmg.url;
  const action = html.match(/<div\b[^>]*data-primary-action[^>]*>([\s\S]*?)<\/div>/)[1];
  assert.ok(hrefsOf(action).includes(dmg), 'The primary action is the disk image');
  assert.ok(html.indexOf(`href="${dmg}"`) > 0 && html.indexOf(`href="${dmg}"`) < html.indexOf('ouro-md-install.sh'), 'The download comes before the terminal install');
  assert.ok(hrefsOf(html).includes('/ouro-md/download/#features'), '"See every feature" lands on the features');
  const text = textOf(html);
  assert.match(text, /Open the downloaded file, then drag Ouro MD to Applications\./, 'The page says what to do with the download');
  // Ouro MD's telemetry is opt-in from 0.9.155 (ourostack/ouro-md#249): off until you turn it on.
  assert.match(text, /only if you turn it on in Settings/);
  assert.doesNotMatch(text, /turn it off in Settings/);
  assert.doesNotMatch(text, /principles 3 and 5/);
});

test('each tool page has exactly one way to report a problem through your agent', () => {
  // Desk: the support block is the only support line (no duplicate below it).
  const desk = textOf(readDist('desk/index.html')).replace(/\s+([.,])/g, '$1');
  assert.ok(desk.includes('Support goes through your agent'), 'Desk page is missing the support block');
  assert.ok(desk.includes('file a GitHub issue on ourostack/desk'), 'Desk support prompt must name the repository');
  assert.doesNotMatch(desk, /Found a problem\?/, 'Desk page repeats the support line');
  // Ouro MD: one plain line.
  const md = textOf(readDist('ouro-md/index.html')).replace(/\s+([.,])/g, '$1');
  assert.equal((md.match(/ask your agent to file an issue on github\.com\/ourostack\/ouro-md\./gi) || []).length, 1);
  assert.doesNotMatch(md, /Found a problem\?/);
});

test('the Desk page leads with its claim, the install line for every host, and the playback, and links the RFC', () => {
  const html = readDist('desk/index.html');
  const text = textOf(html);
  // desk.ouroboros.bot (Ari, 2026-12-08): the page speaks to the visitor, and opens on the claim.
  assert.match(html, /<h1\b[\s\S]*?Your agents’ context belongs to you[\s\S]*?<\/h1>/);
  assert.ok(text.includes('Desk keeps your agents’ work as plain Markdown in a Git repository you own. Open Claude Code or Copilot CLI on any of your machines, ask “where were we?”, and the agent knows.'));
  assert.match(html, /<meta name="description" content="[^"]*a job is done when you’ve seen it work\./);
  assert.match(html, /<meta name="description" content="[^"]*For Claude Code and GitHub Copilot CLI, with Crew for teams\."/);
  // One install line per host, every one in the page (a hidden tab is still there for an agent).
  // Each tab follows Desk's own setup guide (Desk 3.2.976): OpenClaw and any MCP client start from the release channel.
  for (const line of ['SETUP.md set this up', 'copilot plugin install desk@ourostack', 'copilot --agent desk:worker', 'git clone --branch release https://github.com/ourostack/desk.git ~/.local/share/desk-plugin', 'plugins/desk/mcp/bootstrap.cjs --root ~/desk']) {
    assert.ok(text.replace(/\/ /g, '/').includes(line), `the install tabs carry ${line}`);
  }
  assert.match(text, /Experimental Ships a native OpenClaw plugin, and hasn't been proven in daily use yet\. Then add/, 'the OpenClaw tab carries its readiness');
  assert.doesNotMatch(text, /openclaw plugins install/, 'no OpenClaw install line Desk\'s guide does not give');
  assert.doesNotMatch(html, /aka\.ms|agency (?:plugin|copilot)/i, 'no Microsoft-internal install path on a public page');
  assert.match(html, /data-desk-playback/);
  assert.ok(html.indexOf('data-desk-playback') < html.indexOf('Where it runs'), 'The playback comes before Where it runs');
  assert.ok(text.replace(/\s+([.,])/g, '$1').includes("The full design is in Desk's design doc."));
  assert.ok(hrefsOf(html).includes('https://github.com/ourostack/desk/blob/main/plugins/desk/docs/agentic-engineering-v2-rfc.md'));
  assert.doesNotMatch(html, /An alpha for/);
});

test('the Desk page shows its task list once, links the factory once, its label once per host, and limits in plain words', () => {
  const html = readDist('desk/index.html');
  const text = textOf(html);
  // The playback is the one session list on the page (taste review r2, 2026-11-06).
  assert.equal((text.match(/Active tasks \(4\):/g) || []).length, 1, 'one task list');
  assert.ok(text.includes('- spoonjoy/recipe-import'));
  assert.doesNotMatch(html, /class="desk-boot/);
  assert.equal(hrefsOf(html).filter((href) => href === 'https://ourostack.github.io/factory/').length, 1 + (hrefsOf(html.match(/<footer\b[\s\S]*?<\/footer>/)[0]).includes('https://ourostack.github.io/factory/') ? 1 : 0), 'The factory is linked once outside the footer');
  assert.ok(text.replace(/\s+([.,;])/g, '$1').includes("You can ask Desk to send measurements of your sessions to the public factory. It sends nothing unless you say yes; the privacy page lists what it sends, and what it never does."));
  assert.ok(text.replace(/\s+([.,])/g, '$1').includes("Setup also installs Superpowers, Jesse Vincent's skill set for coding agents."));
  // root misses ruling 3.5: the Desk page points at the principles it encodes.
  assert.ok(text.replace(/\s+([.,])/g, '$1').includes('Every job starts with one conversation and a go, and ends with evidence you accept or send back, the way How I work lays it out.'));
  assert.ok(html.indexOf('Where it runs') < html.indexOf('Known limits today') && html.indexOf('Known limits today') < html.indexOf('Support goes through your agent'), 'Known limits follows Where it runs');
  // Once for the page, once on the Claude Code row and once on the Copilot CLI row; Desk itself is never branded alpha. The factory's
  // label is its own README's, so it's left out here.
  const own = textOf(html.replace(/<span class="tag [^>]*data-ouro-read=[^>]*>[^<]*<\/span>/g, ''));
  assert.equal((own.match(/\bUse today\b/g) || []).length, 3, 'The Use today label shows for the page, Claude Code and Copilot CLI');
  assert.doesNotMatch(own, /\bAlpha\b/);
  assert.ok(text.includes('macOS: tested daily. Linux and Windows: the full test suite runs on both in CI'));
  assert.ok(text.includes("We haven't yet tested a first install on a brand-new Mac account."));
  assert.ok(text.includes("On Windows, Desk's copy of your browser can't take your cookies while Edge or Chrome is open, so some sites show it signed out."));
  assert.doesNotMatch(text, /friction-to-fix|Its browser|fresh user profile/);
});

test('the Desk page shows one file two ways, and where a desk can live', () => {
  const html = readDist('desk/index.html');
  const text = textOf(html);
  // The twin: the decision as a page, and the same decision as its Markdown file and its last change.
  assert.ok(text.includes('The page you read is the file your agent reads'));
  assert.ok(text.includes('_shared/decisions/2026-11-30-launch-date.md'));
  assert.ok(text.includes('decided_by: [maya, theo, ari]'));
  // Hosting: any Git host keeps a desk, and the readiness of Hosted Desk comes from readiness.mjs.
  assert.ok(text.includes('Keep your desk wherever Git goes'));
  for (const name of ['AGENTS.md', 'SKILL.md', 'Agent Plugins', 'MCP', 'Markdown', 'YAML frontmatter', 'mdbase', '.base']) assert.ok(text.includes(name), name);
  // Desk 3.2.976 ships the board as an Obsidian Bases view with an mdbase schema, and the ready queue and context bundle as tools.
  assert.ok(hrefsOf(html).includes('https://github.com/ourostack/desk/tree/release/plugins/desk/templates/mdbase'), 'the board links the mdbase pack');
  for (const tool of ['desk_ready', 'desk_context']) assert.ok(text.includes(tool), tool);
  // The ladder names Hosted Desk's real state, never a date or a price.
  assert.ok(text.includes('Start alone, bring your team later'));
  assert.ok(hrefsOf(html).includes('https://github.com/ourostack/desk/blob/main/plugins/crew/README.md'), 'a team can find how to add Crew');
  assert.doesNotMatch(text, /\$\d|per month|waitlist/i);
});

test('the Take the agent\'s seat essay no longer cites a checklist TTFA never had', () => {
  const text = textOf(readDist('blog/take-the-agents-seat/index.html'));
  assert.ok(text.includes("Trust the Fucking Agent was about trust. This one's about saying what you mean."));
  assert.doesNotMatch(text, /fourteen-step/);
});

// Ari, 2026-10-24: the factory is still being built, so every page that sends readers to it says so. The word is its README's.
test('the factory carries its state where the homepage and Desk link to it', { skip: !distExists }, () => {
  const home = textOf(readDist('index.html'));
  const { label, detail } = readiness.find((item) => item.id === 'factory');
  assert.match(home, new RegExp(`The numbers are public, alarms and all\\.\\s*${label} ${detail}`));
  const desk = textOf(readDist('desk/index.html'));
  assert.ok(desk.includes(`${label} The factory: ${detail}`));
});
