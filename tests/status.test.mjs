import assert from 'node:assert/strict';
import test from 'node:test';
import { refresh } from '../scripts/refresh-status.mjs';
import status from '../src/data/status.json' with { type: 'json' };
import { allowedLabels, labelFor, stateOf } from '../src/data/readiness.mjs';
import { readDist, textOf } from './support/dist.mjs';

// The site used to carry each project's status by hand, so a page went wrong the day a project moved on (#1106).
const v2 = (first) => `# Ouroboros\n\n<!-- v2-state:start -->\n${first}\n\n**New here? [Install v2](https://github.com/ourostack/ouroboros#install-v2)**.\n<!-- v2-state:end -->\n`;
const readmes = {
  'ourostack/ouroboros': v2('**v2 is in beta.** Commands may still change.'),
  'ourostack/butler': '# Butler\n\n**Status:** alpha. The installer is new.\n',
  'ourostack/factory': '# Factory\n\n**Status:** under construction.\n',
  'ourostack/m365crawl': '# m365crawl\n\n> **m365crawl is in maintenance mode, because something new is on its way.**\n',
  'ourostack/desk': '# Desk\n\n- Works in Claude Code, GitHub Copilot CLI, OpenClaw and any stdio MCP client (with Codex experimental via stdio MCP).\n\n**Status:** the plugin is in daily use. The hosted connector for Claude ([hosted/open](hosted/open/README.md)) is in beta and not open for sign-ups yet.\n',
  'ourostack/friends': '# Friends\n\n## Design notes & status\n\n- **Not a workflow engine.** Details.\n- **Alpha.** Expect changes.\n\n### Public API\n',
  'ourostack/housesitter': '# housesitter\n\n**Status:** experimental. Hands-off on our Mac mini.\n',
};
const read = (changed = {}) => refresh(status, async (repo) => ({ ...readmes, ...changed })[repo]);

test('each project\'s status is what its README says', async () => {
  const now = await read();
  assert.deepEqual(now.problems, []);
  assert.deepEqual([now.status.harness.label, now.status.harness.meaning], ['Beta', 'Commands may still change.']);
  assert.deepEqual([now.status.butler.label, now.status.butler.meaning], ['Alpha', 'The installer is new.']);
  assert.equal(now.status.factory.label, 'Under construction');
  assert.equal(now.status.m365crawl.maintenance, true);
  for (const [id, label] of [['desk-codex', 'Experimental'], ['desk-hosted', 'Beta'], ['friends', 'Alpha'], ['housesitter', 'Experimental']]) {
    assert.equal(now.status[id].label, label, id);
    assert.equal(labelFor(id).label, status[id].label, id);
  }

  const later = await read({ 'ourostack/ouroboros': v2('**v2 is out.** Our own agents run on it.'), 'ourostack/m365crawl': '# m365crawl\n' });
  assert.deepEqual(later.problems, []);
  assert.deepEqual([later.status.harness.label, later.status.harness.meaning], ['Use today', 'Our own agents run on it.']);
  assert.equal(later.status.m365crawl.maintenance, false);
});

test('new status readers follow changes and reject unknown or missing states', async () => {
  const desk = readmes['ourostack/desk'];
  for (const suffix of ['.', ' and open for sign-ups.', ' and not open for sign-ups yet.']) {
    const changed = desk.replace(' and not open for sign-ups yet.', suffix).replace('Codex experimental', 'Codex beta');
    const result = await read({ 'ourostack/desk': changed });
    assert.deepEqual(result.problems, []);
    assert.equal(result.status['desk-hosted'].label, 'Beta');
    assert.equal(result.status['desk-codex'].label, 'Beta');
    assert.equal(result.status['desk-hosted'].meaning, undefined);
  }
  for (const link of ['([my.ouro.bot](https://my.ouro.bot/))', '']) {
    const changed = desk.replace('([hosted/open](hosted/open/README.md))', link).replace('Claude  is', 'Claude is');
    const result = await read({ 'ourostack/desk': changed });
    assert.deepEqual(result.problems, []);
    assert.equal(result.status['desk-hosted'].label, 'Beta');
  }
  for (const [words, label] of [['in alpha', 'Alpha'], ['out', 'Use today']]) {
    const changed = desk.replace('is in beta', `is ${words}`);
    const result = await read({ 'ourostack/desk': changed });
    assert.deepEqual(result.problems, []);
    assert.equal(result.status['desk-hosted'].label, label);
  }
  const later = await read({
    'ourostack/friends': readmes['ourostack/friends'].replace('**Alpha.**', '**Beta.**'),
    'ourostack/housesitter': '**Status:** beta. New.\n',
  });
  assert.equal(later.status.friends.label, 'Beta');
  assert.equal(later.status.housesitter.label, 'Beta');
  for (const [repo, id, changed] of [
    ['ourostack/desk', 'desk-codex', desk.replace('Codex experimental', 'Codex preview')],
    ['ourostack/desk', 'desk-hosted', desk.replace('is in beta', 'is in preview')],
    ['ourostack/friends', 'friends', readmes['ourostack/friends'].replace('**Alpha.**', '**Preview.**')],
    ['ourostack/housesitter', 'housesitter', '**Status:** preview. New.\n'],
  ]) {
    const result = await read({ [repo]: changed });
    assert.deepEqual(result.status[id], status[id], id);
    assert.ok(result.problems.some((problem) => problem.startsWith(`${repo}'s README:`)), id);
  }
});

test('a README it cannot read keeps the status the site has, says so, and stops no other project', async () => {
  for (const [what, changed] of Object.entries({
    'a state nobody has named': v2('**v2 is in preview.** Try it.'),
    'no block': '# Ouroboros\n',
    'no meaning': v2('**v2 is in beta.**'),
    'Markdown in the meaning': v2('**v2 is in beta.** Read [this](https://example.com).'),
    'an empty file': '',
  })) {
    const now = await read({ 'ourostack/ouroboros': changed, 'ourostack/butler': '**Status:** beta. Settling in.\n' });
    assert.deepEqual(now.status.harness, status.harness, what);
    assert.equal(now.problems.length, 1, what);
    assert.match(now.problems[0], /^ourostack\/ouroboros's README: /, what);
    assert.equal(now.status.butler.label, 'Beta', what);
  }
  const unnamed = await read({ 'ourostack/factory': '**Status:** stable.\n' });
  assert.deepEqual(unnamed.status.factory, status.factory);
  assert.match(unnamed.problems[0], /"stable", is not one of/);
  // "The Butler is in experimental." would read wrong on his page.
  assert.match((await read({ 'ourostack/butler': '**Status:** experimental. New.\n' })).problems[0], /not one of: alpha, beta, out/);
  // A reworded notice is still a notice.
  assert.equal((await read({ 'ourostack/m365crawl': '> `m365crawl` is now in\n> maintenance mode.\n' })).status.m365crawl.maintenance, true);
  assert.match((await read({ 'ourostack/m365crawl': 'We put it in maintenance mode.\n' })).problems[0], /mentions maintenance mode/);
});

test('pages take their status from status.json, and Ouro check can tell', () => {
  for (const id of ['harness', 'butler', 'factory', 'desk-codex', 'desk-hosted', 'friends', 'housesitter']) assert.ok(labelFor(id).label in allowedLabels && labelFor(id).label === status[id].label);
  const home = readDist('index.html');
  assert.equal(textOf(home).includes('m365crawl is in maintenance mode'), status.m365crawl.maintenance);
  assert.equal(/m365crawl.*maintenance mode/i.test(readDist('llms.txt')), status.m365crawl.maintenance);
  assert.ok(textOf(readDist('butler/index.html')).includes(status.butler.meaning));
  for (const [page, id] of [['index.html', 'butler'], ['index.html', 'factory'], ['desk/index.html', 'factory'], ['lab/index.html', 'harness'], ['lab/docs/index.html', 'harness'], ['apps/index.html', 'harness'], ['butler/index.html', 'butler']]) {
    assert.match(readDist(page), new RegExp(`class="tag [^>]*data-ouro-read="${status[id].source}"[^>]*>${labelFor(id).label}<`), `${page} should tie ${id}'s label to its README`);
  }
  for (const [page, id] of [['index.html', 'friends'], ['desk/index.html', 'desk-codex'], ['desk/index.html', 'desk-hosted'], ['housesitter/index.html', 'housesitter'], ['apps/index.html', 'housesitter']]) {
    assert.match(readDist(page), new RegExp(`class="tag [^>]*data-ouro-read="${status[id].source}"[^>]*>${labelFor(id).label}<`), `${page} should tie ${id}'s label to its README`);
  }
  // Every "in beta" is tied, so none is left behind when v2 is out.
  const state = stateOf('harness');
  for (const page of ['index.html', 'apps/index.html', 'lab/index.html', 'lab/docs/getting-started/index.html', 'lab/docs/architecture/index.html', 'blog/ouroboros-v2/index.html']) {
    const main = readDist(page).match(/<main\b[\s\S]*<\/main>/)[0];
    const untied = main.replace(/<(span|p)\b[^>]*data-ouro-read[^>]*>[\s\S]*?<\/\1>/g, '');
    if (state) {
      assert.match(textOf(main), new RegExp(`\\bin ${state}\\b`), `${page} says which state v2 is in`);
      assert.doesNotMatch(textOf(untied), new RegExp(`\\bin ${state}\\b`), `${page} has the state typed in`);
    } else assert.doesNotMatch(textOf(main), /\bin (?:alpha|beta|null)\b/, page);
  }
});
