// Post-freeze CDP diagnostics for Playwright checks (matching ourostack/ouro-ui#5743):
// runs only after a page stops answering or stops producing animation frames, so healthy
// runs pay no cost.

import { freemem } from 'node:os';

const race = (work, ms, fallback) =>
  new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    work.then(resolve, () => resolve(fallback)).finally(() => clearTimeout(timer));
  });

/** The machine's free memory, so a freeze log shows whether it came with memory pressure. */
export const memoryFree = () => `${Math.round(freemem() / 1048576)} MB of memory free`;

/** Stops an active `disabled-by-default-cc.debug.scheduler` trace and reads the first compositor scheduler state tuple, if present. */
export async function readSchedulerTrace(cdp, limitMs = 2000) {
  const stream = await new Promise((resolve) => {
    const onComplete = (payload) => {
      clearTimeout(timer);
      cdp.off('Tracing.tracingComplete', onComplete);
      resolve(payload?.stream ?? null);
    };
    const timer = setTimeout(() => onComplete({}), limitMs);
    cdp.on('Tracing.tracingComplete', onComplete);
    void cdp.send('Tracing.end').catch(() => onComplete({}));
  });
  if (!stream) return null;
  let text = '';
  try {
    for (let reads = 0; reads < 8; reads++) {
      const chunk = await cdp.send('IO.read', { handle: stream, size: 262_144 }).catch(() => null);
      if (!chunk) break;
      text += chunk.data ?? '';
      if (chunk.eof) break;
    }
  } finally {
    await cdp.send('IO.close', { handle: stream }).catch(() => {});
  }
  const match = /"begin_main_frame_state":"([^"]+)"[^}]{0,600}"has_pending_tree":(true|false)[^}]{0,600}"pending_tree_is_ready_for_activation":(true|false)/.exec(text);
  return match ? `${match[1]}(pending=${match[2]},ready=${match[3]})` : null;
}

/** Reads whether a frozen tab still answers script and animation frames, plus its browser's renderer CPU delta and Chromium compositor scheduler state over `sampleMs`. */
export async function diagnoseFreeze(tab, browser, sampleMs = 500) {
  const parts = [];
  const frameState = await race(
    tab.evaluate(
      `new Promise((done) => { const t = setTimeout(() => done("no-frame"), ${sampleMs}); requestAnimationFrame(() => { clearTimeout(t); done("frame"); }); })`,
    ),
    sampleMs + 500,
    'unanswered',
  );
  parts.push(`eval=${frameState}`);
  const cdp = browser?.newBrowserCDPSession ? await race(browser.newBrowserCDPSession(), 1000, null) : null;
  if (!cdp) return parts.join(', ');
  try {
    const readProcs = async () => (await race(cdp.send('SystemInfo.getProcessInfo'), 1000, null))?.processInfo;
    const before = await readProcs();
    const tracing = await race(
      cdp
        .send('Tracing.start', {
          transferMode: 'ReturnAsStream',
          traceConfig: { recordMode: 'recordUntilFull', includedCategories: ['disabled-by-default-cc.debug.scheduler'] },
        })
        .then(() => true),
      1000,
      false,
    );
    await new Promise((done) => setTimeout(done, sampleMs));
    const after = await readProcs();
    if (before && after) {
      const prior = new Map(before.map((p) => [p.id, p.cpuTime]));
      const busy = after
        .filter((p) => (p.type === 'renderer' || p.type === 'GPU') && prior.has(p.id))
        .map((p) => ({ type: p.type, delta: Math.max(0, p.cpuTime - prior.get(p.id)) }))
        .sort((a, b) => b.delta - a.delta)
        .slice(0, 4)
        .map((p) => `${p.type}:${p.delta.toFixed(2)}s`);
      if (busy.length) parts.push(`cpu=[${busy.join(',')}]`);
    }
    if (tracing) {
      const trace = await readSchedulerTrace(cdp, 2000);
      if (trace) parts.push(`scheduler=${trace}`);
    }
  } finally {
    await race(cdp.detach(), 500, null);
  }
  return parts.join(', ');
}
