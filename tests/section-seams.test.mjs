// scripts/section-seams.mjs reads the page's ground only once every picture on it has
// arrived and decoded: a slow picture that covers a section change must not leave the
// check reading the bare change behind it (#442: a one-off 47.2 step at /approach/'s
// footer hairline, 1440 dark, on #441's run).
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { diagnoseFreeze, readSchedulerTrace } from '../scripts/lib/freeze-diagnosis.mjs';

const script = fileURLToPath(new URL('../scripts/section-seams.mjs', import.meta.url));
// The ground steps from rgb(16,16,16) to rgb(56,56,56) where section a meets section b
// (y=1200): a seam, unless a picture covers it.
const gradient = '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="200" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(16,16,16)"/><stop offset="1" stop-color="rgb(56,56,56)"/></linearGradient></defs><rect width="1440" height="200" fill="url(#g)"/></svg>';
const style = 'html,body{margin:0;background:rgb(16,16,16)} main{position:relative} main>section{height:1200px} .a{background:rgb(16,16,16)} .b{background:rgb(56,56,56)} footer{height:300px;background:rgb(56,56,56)}';
const page = (body, extra = '') => `<!doctype html><html><head><meta charset="utf-8"><style>${style}${extra}</style></head><body><main><section class="a"></section><section class="b"></section>${body}</main><footer></footer></body></html>`;
const pages = {
  // A real seam, with nothing over it: the check must still fail it.
  '/bare/': page(''),
  // A real seam beside a scene picture that has arrived: the log names the picture it skipped.
  '/scene/': page('<div class="story-scene" style="position:absolute;left:0;top:1000px;width:100%"><img alt="" src="/gradient.svg" style="display:block;width:100%;height:150px"></div>'),
  // A picture over the change, whose src is set on load (as Layout.astro defers the meadow) and arrives late.
  '/img/': page(
    '<img class="cover" alt="" data-src="/slow-gradient.svg">',
    '.cover{position:absolute;left:0;top:1100px;width:100%;height:200px;display:block}',
  ).replace('</body>', '<script>addEventListener("load",()=>{for(const i of document.querySelectorAll("img[data-src]"))i.src=i.dataset.src})</script></body>'),
  // The same picture as a CSS background, whose class is set on load and whose image arrives late.
  '/background/': page(
    '<div class="cover"></div>',
    '.cover{position:absolute;left:0;top:1100px;width:100%;height:200px} .lit .cover{background:url(/slow-gradient.svg) 0 0/100% 100% no-repeat}',
  ).replace('</body>', '<script>addEventListener("load",()=>document.body.classList.add("lit"))</script></body>'),
  // No seam at its own size, with a deferred, slow picture sized from the viewport height over
  // the change (as the site sizes its hero and scenes from vh and svh). A full-page capture
  // stretches the viewport while it runs, which moves everything below and, on a busy runner,
  // reads the page at another size (website#562: the meadow drawn 12 rows below where it was
  // measured). The page marks a change of viewport with a seam, so a check that resizes it fails
  // every time, not only on a slow machine.
  // A picture that never arrives, so the view outlasts a short view limit.
  '/never/': page('<img class="cover" alt="" data-src="/never.svg">', '.cover{position:absolute;left:0;top:1100px;width:100%;height:200px;display:block}').replace('</body>', '<script>addEventListener("load",()=>{for(const i of document.querySelectorAll("img[data-src]"))i.src=i.dataset.src})</script></body>'),
  // A page whose main thread is busy for longer than the view limit, so it cannot answer.
  '/busy/': page('').replace('</body>', '<script>addEventListener("load",()=>setTimeout(()=>{const t=Date.now();while(Date.now()-t<20000);},300))</script></body>'),
  // A clean page with no seam; /freeze-once/ serves a busy version on its first hit and this clean one on retry.
  '/clean/': page('<img class="cover" alt="" src="/gradient.svg">', '.cover{position:absolute;left:0;top:1100px;width:100%;height:200px;display:block}'),
  '/viewport/': `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:rgb(16,16,16)} main{position:relative} main>section{height:120vh;background:rgb(16,16,16)} .moved main>.b{background:rgb(56,56,56)} .cover{position:absolute;left:0;top:calc(120vh - 15vh);width:100%;height:30vh;display:block} footer{height:300px;background:rgb(16,16,16)}</style></head><body><main><section class="a"></section><section class="b"></section><div class="story-scene cover"><img alt="" data-src="/slow-gradient.svg" style="display:block;width:100%;height:100%"></div></main><footer></footer><script>addEventListener("resize",()=>document.body.classList.add("moved"));addEventListener("load",()=>{for(const i of document.querySelectorAll("img[data-src]"))i.src=i.dataset.src})</script></body></html>`,
};

async function serve() {
  let freezeOnceHits = 0;
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (path === '/gradient.svg') { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(gradient); return; }
    if (path === '/never.svg') return;
    if (path === '/slow-gradient.svg') {
      setTimeout(() => { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(gradient); }, 2500);
      return;
    }
    if (path === '/freeze-once/') {
      freezeOnceHits++;
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(freezeOnceHits === 1 ? pages['/busy/'] : pages['/clean/']);
      return;
    }
    res.writeHead(pages[path] ? 200 : 404, { 'content-type': 'text/html' });
    res.end(pages[path] ?? '');
  });
  await new Promise((resolve) => server.listen(0, resolve));
  return server;
}

function check(base, path, env = {}) {
  return new Promise((resolve) => {
    execFile(process.execPath, [script, '--base', base, '--pages', path], { env: { ...process.env, ...env }, timeout: 120_000 }, (error, stdout, stderr) => resolve({ code: error ? error.code ?? 1 : 0, out: stdout + stderr }));
  });
}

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
    assert.match(out, /0 seams over 6/);
  } finally { server.close(); }
});

test('section seams: a slow CSS background over a section change is loaded before the rows are read', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/background/');
    assert.equal(code, 0, out);
    assert.match(out, /0 seams over 6/);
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

test('section seams: a view that outlasts its limit names the settle step and the picture that had not arrived', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/never/', { SEAMS_VIEW_TIMEOUT_MS: '6000' });
    assert.notEqual(code, 0, out);
    assert.match(out, /did not finish in 6 s; last step: waiting for pictures to settle \(settle step "waiting for pictures to arrive and decode", visible, scrolled to 0 of \d+, pictures not arrived: [^)]*\/never\.svg\)/);
  } finally { server.close(); }
});

test('section seams: a view whose page stops answering once logs freeze diagnostics and recovers on one retry in a fresh context', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/freeze-once/', { SEAMS_VIEW_TIMEOUT_MS: '3000', SEAMS_JOBS: '1' });
    assert.equal(code, 0, out);
    assert.match(out, /retry  1440l \/freeze-once\/ after freeze at [a-z0-9= ]+ \(the page did not answer in 3 s; eval=unanswered, cpu=\[[^\]]*renderer:/);
    assert.match(out, /0 seams over 6/);
  } finally { server.close(); }
});

test('section seams: a view whose page cannot answer retries once and still fails on a second freeze with diagnostics', async () => {
  const server = await serve();
  try {
    const { code, out } = await check(`http://localhost:${server.address().port}`, '/busy/', { SEAMS_VIEW_TIMEOUT_MS: '5000' });
    assert.notEqual(code, 0, out);
    assert.match(out, /retry  \d+[ld] \/busy\/ after freeze at [a-z0-9= ]+ \(the page did not answer in 3 s; eval=unanswered, cpu=\[[^\]]*renderer:/);
    assert.match(out, /did not finish in 5 s; last step: [a-z0-9= ]+ \(the page did not answer in 3 s\) \(eval=unanswered, cpu=\[[^\]]*renderer:/);
  } finally { server.close(); }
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
