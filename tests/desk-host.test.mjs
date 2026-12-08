// desk.ouroboros.bot serves Desk's one page (Ari, 2026-12-08), built here at /desk/ and read from
// the site's Worker over a service binding; ouroboros.bot/desk/ sends visitors there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import desk, { deskHref, deskLinkHeader, deskRoute } from '../src/worker/desk.mjs';
import site from '../src/worker/index.ts';
import { hsts } from '../src/worker/https.mjs';
import { pageUrl, twinUrl } from '../src/data/hosts.mjs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

// A stand-in for the Workers runtime's HTMLRewriter: it rewrites href attributes the way the
// handlers ask, which is all desk.mjs uses it for.
globalThis.HTMLRewriter ??= class {
  handlers = [];
  on(_selector, handler) { this.handlers.push(handler); return this; }
  transform(response) {
    const body = response.text().then((html) => html.replace(/href="([^"]*)"/g, (_, href) => {
      let next = href;
      const el = { getAttribute: () => next, setAttribute: (_name, value) => { next = value; } };
      this.handlers[0].element(el);
      return `href="${next}"`;
    }));
    return new Response(new ReadableStream({ async start(c) { c.enqueue(new TextEncoder().encode(await body)); c.close(); } }), response);
  }
};

const page = `<a href="/">Ouro</a><a href="/approach/">How I work</a><a href="/desk/#crew">Crew</a><a href="#main">Skip</a><link rel="alternate" href="/desk/index.md"><link rel="icon" href="/brand/ouro.svg"><a href="https://github.com/ourostack/desk">GitHub</a>`;
const requests = [];
const SITE = {
  async fetch(request) {
    requests.push(new URL(request.url).pathname);
    const html = new URL(request.url).pathname === '/desk/';
    return new Response(html ? page : '# Desk', {
      headers: { 'content-type': html ? 'text/html; charset=utf-8' : 'text/markdown; charset=utf-8', link: '</desk/index.md>; rel="alternate", </llms.txt>; rel="describedby"' },
    });
  },
};

test('the page and its twin are served at the top of the host, from the site', () => {
  assert.deepEqual(deskRoute('/'), { serve: '/desk/' });
  assert.deepEqual(deskRoute('/index.html'), { serve: '/desk/' });
  assert.deepEqual(deskRoute('/index.md'), { serve: '/desk/index.md' });
  for (const file of ['/_astro/desk.abc.css', '/brand/desk-render.webp', '/fonts/outfit.woff2', '/images/workshop/x.webp', '/og/og-desk.jpg', '/manifest.webmanifest']) {
    assert.deepEqual(deskRoute(file), { serve: file }, file);
  }
});

test('the old /desk/ paths come home, and every other path goes to the main site', () => {
  for (const p of ['/desk', '/desk/', '/desk/index.html']) assert.deepEqual(deskRoute(p), { redirect: '/' }, p);
  assert.deepEqual(deskRoute('/desk/index.md'), { redirect: '/index.md' });
  for (const p of ['/approach/', '/llms.txt', '/lab/how-desk-started/', '/deskx/']) assert.deepEqual(deskRoute(p), { redirect: `https://ouroboros.bot${p}` }, p);
});

test("the page's links read as this host's: its own paths drop /desk, the site's get their full address", () => {
  assert.equal(deskHref('/desk/'), '/');
  assert.equal(deskHref('/desk/#crew'), '/#crew');
  assert.equal(deskHref('/desk/index.md'), '/index.md');
  assert.equal(deskHref('/'), 'https://ouroboros.bot/');
  assert.equal(deskHref('/#try'), 'https://ouroboros.bot/#try');
  assert.equal(deskHref('/approach/'), 'https://ouroboros.bot/approach/');
  assert.equal(deskHref('/llms.txt'), 'https://ouroboros.bot/llms.txt');
  assert.equal(deskHref('/brand/ouro.svg'), '/brand/ouro.svg');
  assert.equal(deskHref('#main'), '#main');
  assert.equal(deskHref('https://github.com/ourostack/desk'), 'https://github.com/ourostack/desk');
  assert.equal(deskLinkHeader('</desk/index.md>; rel="alternate", </llms.txt>; rel="describedby"'), '</index.md>; rel="alternate", <https://ouroboros.bot/llms.txt>; rel="describedby"');
});

test('the Worker serves the page with its links rewritten, over HTTPS only', async () => {
  const response = await desk.fetch(new Request('https://desk.ouroboros.bot/?ref=x'), { SITE });
  assert.equal(response.status, 200);
  assert.equal(requests.at(-1), '/desk/');
  assert.equal(response.headers.get('strict-transport-security'), hsts);
  assert.equal(response.headers.get('link'), '</index.md>; rel="alternate", <https://ouroboros.bot/llms.txt>; rel="describedby"');
  const html = await response.text();
  for (const href of ['https://ouroboros.bot/', 'https://ouroboros.bot/approach/', '/#crew', '#main', '/index.md', '/brand/ouro.svg', 'https://github.com/ourostack/desk']) {
    assert.ok(html.includes(`href="${href}"`), href);
  }

  const twin = await desk.fetch(new Request('https://desk.ouroboros.bot/index.md'), { SITE });
  assert.equal(await twin.text(), '# Desk');
  assert.equal(requests.at(-1), '/desk/index.md');

  const insecure = await desk.fetch(new Request('http://desk.ouroboros.bot/?a=1'), { SITE });
  assert.equal(insecure.status, 301);
  assert.equal(insecure.headers.get('location'), 'https://desk.ouroboros.bot/?a=1');

  const elsewhere = await desk.fetch(new Request('https://desk.ouroboros.bot/approach/?q=1'), { SITE });
  assert.equal(elsewhere.status, 301);
  assert.equal(elsewhere.headers.get('location'), 'https://ouroboros.bot/approach/?q=1');

  const robots = await desk.fetch(new Request('https://desk.ouroboros.bot/robots.txt'), { SITE });
  assert.match(await robots.text(), /Sitemap: https:\/\/desk\.ouroboros\.bot\/sitemap\.xml/);
  const sitemap = await desk.fetch(new Request('https://desk.ouroboros.bot/sitemap.xml'), { SITE });
  assert.match(await sitemap.text(), /<loc>https:\/\/desk\.ouroboros\.bot\/<\/loc>/);
});

test('ouroboros.bot/desk/ sends visitors to desk.ouroboros.bot, and a preview keeps the page', async () => {
  const assets = { fetch: async () => new Response('<p>page</p>', { headers: { 'content-type': 'text/html' } }) };
  for (const [from, to] of [
    ['https://ouroboros.bot/desk', 'https://desk.ouroboros.bot/'],
    ['https://ouroboros.bot/desk/?ref=x', 'https://desk.ouroboros.bot/?ref=x'],
    ['https://ouroboros.bot/desk/index.html', 'https://desk.ouroboros.bot/'],
    ['https://ouroboros.bot/desk/index.md', 'https://desk.ouroboros.bot/index.md'],
  ]) {
    const response = await site.fetch(new Request(from), { ASSETS: assets });
    assert.equal(response.status, 301, from);
    assert.equal(response.headers.get('location'), to, from);
  }
  for (const from of ['https://ouroboros-website.example.workers.dev/desk/', 'https://desk.ouroboros.bot/desk/', 'https://ouroboros.bot/desk-render/']) {
    assert.equal((await site.fetch(new Request(from), { ASSETS: assets })).status, 200, from);
  }
});

test('the desk Worker is deployed on its own route, reading the site over a service binding', () => {
  const config = JSON.parse(read('wrangler-desk.jsonc'));
  assert.equal(config.main, 'src/worker/desk.mjs');
  assert.equal(config.workers_dev, false);
  assert.deepEqual(config.routes, [{ pattern: 'desk.ouroboros.bot/*', zone_name: 'ouroboros.bot' }]);
  assert.deepEqual(config.services, [{ binding: 'SITE', service: JSON.parse(read('wrangler-worker.jsonc')).name }]);
  const deploy = read('.github/workflows/deploy.yml');
  assert.ok(deploy.indexOf('--config wrangler-worker.jsonc') < deploy.indexOf('--config wrangler-desk.jsonc'), 'the site deploys before the Worker that reads it');
});

test("Desk's page names its own address", () => {
  assert.equal(pageUrl('/desk/'), 'https://desk.ouroboros.bot/');
  assert.equal(twinUrl('/desk/'), 'https://desk.ouroboros.bot/index.md');
  assert.equal(pageUrl('/approach/'), 'https://ouroboros.bot/approach/');
});
