// scripts/section-seams.mjs reads the page's ground only once every picture on it has
// arrived and decoded: a slow picture that covers a section change must not leave the
// check reading the bare change behind it (#442: a one-off 47.2 step at /approach/'s
// footer hairline, 1440 dark, on #441's run). A picture that never arrives holds its view
// only for the settle limit, so it cannot hang the check (#740). A page that freezes is
// covered by section-seams-freeze.test.mjs; the pages are in support/section-seams.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, serve } from './support/section-seams.mjs';

test('section seams: a real seam with nothing over it still fails, and says no picture was skipped there', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/bare/');
    assert.equal(code, 1, out);
    assert.match(out, /\/bare\/ y=\d+: 120\.0 \(a seam: the ground steps 120\.0 in one row; no picture skipped near it\)/);
  } finally { server.close(); }
});

test('section seams: a seam beside a scene says which pictures it skipped there', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/scene/');
    assert.equal(code, 1, out);
    assert.match(out, /pictures skipped near it: y=1000-1150 story-scene; y=1000-1150 \/gradient\.svg\)/);
  } finally { server.close(); }
});

test('section seams: a slow <img> over a section change is waited for, loaded and decoded, before the rows are read', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/img/');
    assert.equal(code, 0, out);
    assert.match(out, / 0 seams over 6/);
    assert.doesNotMatch(out, /^retry /m);
  } finally { server.close(); }
});

test('section seams: a slow CSS background over a section change is loaded before the rows are read', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/background/');
    assert.equal(code, 0, out);
    assert.match(out, / 0 seams over 6/);
    assert.doesNotMatch(out, /^retry /m);
  } finally { server.close(); }
});

test('section seams: the page is read at its own viewport, never stretched for a full-page capture, with a deferred picture sized from the viewport over the change', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/viewport/');
    assert.equal(code, 0, out);
    assert.match(out, / 0 seams over 6/);
  } finally { server.close(); }
});

test('section seams: slow pictures far below the first screen, lazy or set by an observer, arrive and decode before the rows are read', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/lazy/,/deferred/');
    assert.equal(code, 0, out);
    assert.match(out, /^2 pages at 1440 and 390, light and dark: \d+ section changes, worst row step [\d.]+, 0 seams over 6$/m);
    assert.doesNotMatch(out, /had not arrived/);
    assert.doesNotMatch(out, /^retry /m);
  } finally { server.close(); }
});

test('section seams: a lazy picture that never arrives holds its view only for the settle limit, and the log names it', async () => {
  const server = await serve();
  try {
    const started = Date.now();
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/stalled/', { SEAMS_SETTLE_MS: '3000' });
    assert.equal(code, 0, out);
    assert.match(out, / 0 seams over 6/);
    assert.match(out, /warning: 1440l \/stalled\/: img \S*\/never\.svg had not arrived after 3 s/);
    assert.doesNotMatch(out, /^retry /m);
    // Each view waits 3 s for the picture, never the view's 60 s limit.
    assert.ok(Date.now() - started < 30_000, `took ${Date.now() - started} ms\n${out}`);
  } finally { server.close(); }
});

test('section seams: a view that outlasts its limit names the settle step and the picture that had not arrived', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/never/', { SEAMS_VIEW_TIMEOUT_MS: '6000' });
    assert.notEqual(code, 0, out);
    assert.match(out, /did not finish in 6 s; last step: waiting for pictures to settle \(settle step "waiting for pictures to arrive and decode", visible, scrolled to 0 of \d+, pictures not arrived: [^)]*\/never\.svg\)/);
    // The page still answered, so it is not read again as a frozen one.
    assert.doesNotMatch(out, /^retry /m);
  } finally { server.close(); }
});
