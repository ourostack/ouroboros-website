import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { promisify } from 'node:util';

// scripts/sync-storybook.mjs --from-github is what sync-brand.yml runs when
// ourostack/.github's brand art changes. Here a local server stands in for
// raw.githubusercontent.com and serves this site's own copy as "brand/".

const run = promisify(execFile);
const root = new URL('..', import.meta.url).pathname;
const copy = path.join(root, 'public/brand/storybook');
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const COMMIT = 'a'.repeat(40);
// Every temporary folder here, and the sync's own, goes under one that is removed at the end.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-storybook-'));
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
const tree = (dir) => Object.fromEntries(walk(dir).map((f) => [path.relative(dir, f), sha(fs.readFileSync(f))]));

async function sync(overrides = {}, extra = []) {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url).replace(`/${COMMIT}/brand/`, '');
    const body = overrides[rel] ?? (fs.existsSync(path.join(copy, rel)) ? fs.readFileSync(path.join(copy, rel)) : null);
    res.writeHead(body ? 200 : 404).end(body ?? '');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const out = fs.mkdtempSync(path.join(tmp, 'sync-out-'));
  try {
    const { stdout } = await run('node', ['scripts/sync-storybook.mjs', '--from-github', COMMIT, '--out', out, ...extra], {
      cwd: root,
      env: { ...process.env, TMPDIR: tmp, BRAND_RAW_BASE: `http://127.0.0.1:${server.address().port}` },
    });
    return { out, stdout };
  } finally {
    server.close();
  }
}

test('syncing a brand folder identical to this site\'s copy changes nothing', async () => {
  const { out, stdout } = await sync();
  assert.deepEqual(tree(out), tree(copy));
  assert.match(stdout, new RegExp(`from ourostack/.github@${COMMIT}`));
  assert.deepEqual(fs.readdirSync(tmp).filter((d) => d.startsWith('brand-')), [], 'the sync removes what it downloaded');
});

test('a re-drawn file and its new provenance entry are copied over, and the served provenance follows', async () => {
  const entries = JSON.parse(fs.readFileSync(path.join(copy, 'provenance.json'), 'utf8'));
  const target = entries.find((e) => e.file === 'headers/airship.webp');
  const redrawn = Buffer.concat([fs.readFileSync(path.join(copy, target.file)), Buffer.from('x')]);
  const next = entries.map((e) => (e === target ? { ...e, sha256: sha(redrawn) } : e));
  const { out } = await sync({ 'headers/airship.webp': redrawn, 'provenance.json': Buffer.from(JSON.stringify(next)) });
  assert.equal(sha(fs.readFileSync(path.join(out, 'headers/airship.webp'))), sha(redrawn));
  assert.equal(JSON.parse(fs.readFileSync(path.join(out, 'provenance.json'), 'utf8')).find((e) => e.file === target.file).sha256, sha(redrawn));
});

test('a file whose bytes differ from provenance.json fails the sync instead of shipping', async () => {
  await assert.rejects(sync({ 'headers/airship.webp': Buffer.from('not the art') }), /does not match provenance/);
  assert.deepEqual(fs.readdirSync(tmp).filter((d) => d.startsWith('brand-')), [], 'the sync removes what it downloaded');
});

test('sync-brand.yml repaints the scenes when the art changes and commits the paint with it', () => {
  const wf = fs.readFileSync(path.join(root, '.github/workflows/sync-brand.yml'), 'utf8');
  const sync = wf.indexOf('node scripts/sync-storybook.mjs --from-github');
  const paint = wf.indexOf('node scripts/scene-paint.mjs');
  const open = wf.indexOf('name: Open the pull request');
  assert.ok(sync > 0 && sync < paint && paint < open, 'scene-paint runs after the sync and before the pull request opens');
  assert.match(wf, /git add public\/brand\/storybook src\/data\/scene-paint\.json brand-pin\.json/);
});

test('sync-brand.yml moves the pin with the art: its pull request names the pinned commit, not main', () => {
  const wf = fs.readFileSync(path.join(root, '.github/workflows/sync-brand.yml'), 'utf8');
  assert.match(wf, /brand=\$\(node scripts\/brand-pin\.mjs commit \| cut -c1-7\)/);
  assert.doesNotMatch(wf, /commits\/main/);
});

test('--from-github with --pin records the commit the copies came from in the pin', async () => {
  const pin = path.join(fs.mkdtempSync(path.join(tmp, 'pin-')), 'brand-pin.json');
  const { out } = await sync({}, ['--pin', pin]);
  assert.deepEqual(JSON.parse(fs.readFileSync(pin, 'utf8')), { repository: 'ourostack/.github', commit: COMMIT });
  assert.ok(fs.existsSync(path.join(out, 'provenance.json')));
});

test('a local brand folder needs --commit, and without it the sync stops before it writes a pin', async () => {
  const pin = path.join(fs.mkdtempSync(path.join(tmp, 'pin-')), 'brand-pin.json');
  const out = fs.mkdtempSync(path.join(tmp, 'sync-out-'));
  await assert.rejects(
    run('node', ['scripts/sync-storybook.mjs', copy, '--out', out, '--pin', pin], { cwd: root }),
    (err) => /needs --commit <40-character ourostack\/.github sha>/.test(err.stderr) && /Fix: rerun with --commit/.test(err.stderr),
  );
  assert.equal(fs.existsSync(pin), false);
});

test('sync-brand.yml reads ourostack/.github with the run\'s own token, and proposes and merges as the app', () => {
  const wf = fs.readFileSync(path.join(root, '.github/workflows/sync-brand.yml'), 'utf8');
  assert.match(wf, /- run: node scripts\/sync-storybook\.mjs --from-github main\n\s+env:\n\s+GH_TOKEN: \$\{\{ github\.token \}\}/);
  // The app can't read or start runs, so only the wait for site-checks uses the run's own token.
  const token = (name) => wf.split(`- name: ${name}\n`)[1].match(/GH_TOKEN: \$\{\{ (\S+) \}\}/)[1];
  assert.equal(token('Open the pull request'), 'steps.app.outputs.token');
  assert.equal(token('Wait for site-checks on it'), 'github.token');
  assert.equal(token('Merge it'), 'steps.app.outputs.token');
});
