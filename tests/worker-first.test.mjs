// What reaches the site's Worker, and what it answers. Cloudflare serves a built file straight from the assets and
// sends every other path to the Worker, as long as assets.not_found_handling is unset: with "404-page" it answered
// browsers with the 404 page itself, so old addresses and another version's files never got here (2026-11-08, #990).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import site from '../src/worker/index.ts';
import { redirectFor, hostRedirectFor } from '../src/worker/redirects.mjs';
import { ownHosts } from '../src/data/hosts.mjs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const config = JSON.parse(read('wrangler-worker.jsonc'));
const workerFirst = (p) => config.assets.run_worker_first.includes(p);
const dist = new URL('../dist/', import.meta.url).pathname;
const built = fs.readdirSync(dist, { recursive: true }).map((f) => `/${f}`).filter((f) => fs.statSync(path.join(dist, f)).isFile());

const files = (paths) => ({ fetch: async (request) => { const p = new URL(request.url ?? request).pathname; return paths[p] ? new Response(paths[p]) : new Response(null, { status: 404 }); } });
const get = (p, env) => site.fetch(new Request(`https://ouroboros.bot${p}`), env);

test('a path with no built file reaches the Worker, and no built file is at an old address', () => {
  assert.equal(config.assets.not_found_handling, undefined);
  assert.deepEqual(built.filter((f) => !ownHostPaths.includes(f) && (redirectFor(f) || redirectFor(f.replace(/index\.html$/, '')))), []);
});

test("a script or style of another version is served from the files Worker while a deploy spreads", async () => {
  const env = { ASSETS: files({ '/_astro/new.css': 'new' }), FILES: files({ '/_astro/old.css': 'old' }) };
  assert.equal(await (await get('/_astro/new.css', env)).text(), 'new');
  const old = await get('/_astro/old.css', env);
  assert.deepEqual([old.status, await old.text()], [200, 'old']);
  const gone = await get('/_astro/gone.css', env);
  assert.deepEqual([gone.status, gone.headers.get('cache-control')], [404, 'no-store'], 'a missing file is never remembered');
  const same = await get('/_astro/new.css', { ASSETS: { fetch: async () => new Response(null, { status: 304 }) } });
  assert.match(same.headers.get('cache-control'), /immutable/, 'an unchanged file stays remembered');
  assert.equal((await get('/_astro/old.css', { ASSETS: env.ASSETS })).status, 404, 'a preview has no files Worker');
  const deploy = read('.github/workflows/deploy.yml');
  assert.deepEqual(config.services, [{ binding: 'FILES', service: JSON.parse(read('wrangler-files.jsonc')).name }]);
  const steps = ['cache/restore@', 'restore-keys: files-', 'cp -R dist/_astro files/', 'cache/save@', 'wrangler-files.jsonc', 'wrangler-worker.jsonc'].map((step) => deploy.indexOf(step));
  assert.ok(steps[0] > 0 && steps.every((at, i) => !i || at > steps[i - 1]), 'older files are restored, added to, saved and live before the site that needs them');
});

test('an unknown address gets the custom 404 page', async () => {
  const lost = await get('/nope/', { ASSETS: files({ '/404': read('dist/404.html') }) });
  assert.equal(lost.status, 404);
  assert.match(lost.headers.get('content-type'), /text\/html/);
  assert.match(await lost.text(), /Lost in the coils/);
});

// A page with an address of its own (src/data/hosts.mjs) is built here and still served at its
// path on a preview, but on ouroboros.bot that path is a 301 to its own host, so the Worker runs first.
const ownHostPaths = Object.keys(ownHosts).flatMap((route) => [route.slice(0, -1), route, `${route}index.html`, `${route}index.md`]);

test('a page that moved to its own host leaves the apex before the assets answer', () => {
  for (const p of ownHostPaths) {
    assert.ok(hostRedirectFor(new URL(`https://ouroboros.bot${p}`)), `${p} should leave ouroboros.bot for its own host`);
    assert.equal(hostRedirectFor(new URL(`https://ouroboros-website.example.workers.dev${p}`)), null, `${p} stays put on a preview`);
    assert.ok(workerFirst(p), `${p} moved to its own host but is not in assets.run_worker_first, so a browser gets the old page`);
  }
});

test('no other built page runs the Worker first', () => {
  assert.deepEqual(config.assets.run_worker_first.filter((p) => !ownHostPaths.includes(p)), []);
});
