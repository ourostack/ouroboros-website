// scripts/section-seams.mjs catches a view whose page freezes (Chromium's renderer stops
// answering, #527, #583, #740) in seconds, names the step it froze on, and reads it again
// once in a fresh context; a second freeze fails the check. The pages are in
// support/section-seams.mjs, and the reading tests in section-seams.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diagnoseFreeze, readSchedulerTrace, watchAnswers } from '../scripts/lib/freeze-diagnosis.mjs';
import { check, serve } from './support/section-seams.mjs';

test('section seams: a page that freezes while its pictures settle is caught in seconds, named, and read again in a fresh context', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/freeze-once/', { SEAMS_JOBS: '1' });
    assert.equal(code, 0, out);
    assert.match(out, /^retry  1440l \/freeze-once\/ after freeze at waiting for pictures to settle \(no answer or frame in 5 s, settle step "scrolling to the foot"; eval=unanswered, cpu=\[[^\]]*renderer:/m);
    assert.equal(out.match(/^retry /gm).length, 1, out);
    // Read again long before the view's 60 s limit.
    const took = Number(/^done   1440l \/freeze-once\/ \(([\d.]+) s\)/m.exec(out)?.[1]);
    assert.ok(took < 30, out);
    assert.match(out, / 0 seams over 6/);
  } finally { server.close(); }
});

test('section seams: a page that freezes while it loads is ended by the view limit, read again once, and fails by name on the second freeze', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/stall-on-load/', { SEAMS_VIEW_TIMEOUT_MS: '3000', SEAMS_JOBS: '1' });
    assert.notEqual(code, 0, out);
    assert.match(out, /^retry  1440l \/stall-on-load\/ after freeze at opening the page \(the page did not answer in 3 s; eval=unanswered, cpu=\[[^\]]*renderer:/m);
    assert.equal(out.match(/^retry /gm).length, 1, out);
    assert.match(out, /1440l \/stall-on-load\/ did not finish in 3 s; last step: opening the page \(the page did not answer in 3 s\) \(eval=unanswered, cpu=\[[^\]]*renderer:/);
  } finally { server.close(); }
});

// Runs a watch for `seconds` of mocked time, one second at a time, and returns how long its
// last question had waited when it was found frozen (null if never).
async function watchFor(t, ask, seconds) {
  const watch = watchAnswers(ask, { everyMs: 1_000, freezeMs: 5_000 });
  let frozenAfter = null;
  watch.frozen.then((waited) => { frozenAfter = waited; });
  for (let s = 0; s < seconds; s++) {
    t.mock.timers.tick(1_000);
    // Lets the answers and the watch's own promise settle, as they would between real seconds.
    await new Promise((resolve) => setImmediate(resolve));
  }
  watch.stop();
  return frozenAfter;
}

test('watchAnswers: a page that answers, fails to answer because it closed, or has nothing to ask yet is never frozen', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  let asks = 0;
  assert.equal(await watchFor(t, () => { asks++; return Promise.resolve(0); }, 60), null);
  assert.equal(asks, 60);
  assert.equal(await watchFor(t, () => Promise.reject(new Error('Target page, context or browser has been closed')), 60), null);
  assert.equal(await watchFor(t, () => undefined, 60), null);
});

test('watchAnswers: a page that stops answering is frozen once its question has waited freezeMs, and is asked nothing more meanwhile', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] });
  let asks = 0;
  const silent = () => { asks++; return new Promise(() => {}); };
  // Asked at 1 s; at 5 s its question has waited only 4 s.
  assert.equal(await watchFor(t, silent, 5), null);
  asks = 0;
  assert.equal(await watchFor(t, silent, 6), 5_000);
  assert.equal(asks, 1);
  // Answers three questions, then stops: frozen 5 s after the fourth.
  asks = 0;
  const stops = () => (++asks <= 3 ? Promise.resolve(0) : new Promise(() => {}));
  assert.equal(await watchFor(t, stops, 8), null);
  asks = 0;
  assert.equal(await watchFor(t, stops, 9), 5_000);
  assert.equal(asks, 4);
});

test('freeze diagnosis: reports eval state, renderer CPU delta, and Chromium compositor scheduler state without throwing', async () => {
  let procCalls = 0;
  let ioReads = 0;
  const listeners = new Map();
  const cdp = {
    on(event, fn) { listeners.set(event, fn); },
    off(event) { listeners.delete(event); },
    async send(method) {
      if (method === 'SystemInfo.getProcessInfo') {
        procCalls++;
        return {
          processInfo: procCalls === 1
            ? [{ type: 'browser', id: 1, cpuTime: 2 }, { type: 'renderer', id: 2, cpuTime: 1.0 }, { type: 'GPU', id: 3, cpuTime: 0.5 }]
            : [{ type: 'browser', id: 1, cpuTime: 2.1 }, { type: 'renderer', id: 2, cpuTime: 1.0 }, { type: 'GPU', id: 3, cpuTime: 0.52 }],
        };
      }
      if (method === 'Tracing.start') return {};
      if (method === 'Tracing.end') {
        listeners.get('Tracing.tracingComplete')?.({ stream: 's1' });
        return {};
      }
      if (method === 'IO.read') {
        ioReads++;
        if (ioReads === 1) return { data: '{"begin_main_frame_state":"READY_TO_COMMIT","has_pending_tree":true,', eof: false };
        return { data: '"pending_tree_is_ready_for_activation":false}', eof: true };
      }
      return {};
    },
    async detach() {},
  };
  const deadlocked = await diagnoseFreeze({ evaluate: async () => 'no-frame' }, { newBrowserCDPSession: async () => cdp }, 10);
  assert.equal(deadlocked, 'eval=no-frame, cpu=[GPU:0.02s,renderer:0.00s], scheduler=READY_TO_COMMIT(pending=true,ready=false)');

  const noCdp = await diagnoseFreeze({ evaluate: () => new Promise(() => {}) }, {}, 10);
  assert.equal(noCdp, 'eval=unanswered');

  const noTrace = await readSchedulerTrace({
    on() {},
    off() {},
    send: async () => { throw new Error('closed'); },
    detach: async () => {},
  }, 50);
  assert.equal(noTrace, null);
});
