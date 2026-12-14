// Shared pages and helpers for the tests of scripts/section-seams.mjs
// (section-seams.test.mjs and section-seams-freeze.test.mjs). Each test serves the pages
// on a fresh local server and runs the check on them in its own process.
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../scripts/section-seams.mjs', import.meta.url));
// The ground steps from rgb(16,16,16) to rgb(56,56,56) where section a meets section b
// (y=1200): a seam, unless a picture covers it.
const gradient = '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="200" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(16,16,16)"/><stop offset="1" stop-color="rgb(56,56,56)"/></linearGradient></defs><rect width="1440" height="200" fill="url(#g)"/></svg>';
const style = 'html,body{margin:0;background:rgb(16,16,16)} main{position:relative} main>section{height:1200px} .a{background:rgb(16,16,16)} .b{background:rgb(56,56,56)} footer{height:300px;background:rgb(56,56,56)}';
const page = (body, extra = '') => `<!doctype html><html><head><meta charset="utf-8"><style>${style}${extra}</style></head><body><main><section class="a"></section><section class="b"></section>${body}</main><footer></footer></body></html>`;
const cover = '.cover{position:absolute;left:0;top:1100px;width:100%;height:200px;display:block}';
// Sections 8000px tall, so a picture over their change (y=8000) starts far below the first screen.
const tall = 'main>section{height:8000px} .cover{position:absolute;left:0;top:7900px;width:100%;height:200px;display:block}';
// A picture below the first screen whose src the page sets once an observer sees it (as
// Layout.astro defers its scenes): settle()'s scroll to the foot brings it into view, and
// the observer then runs `seen`.
const later = (seen) => page(
  '<img class="later" alt="" data-src="/gradient.svg">',
  '.later{position:absolute;left:0;top:2000px;width:100%;height:100px;display:block}',
).replace('</body>', `<script>new IntersectionObserver((entries, io) => { if (entries.some((e) => e.isIntersecting)) { io.disconnect(); ${seen} } }).observe(document.querySelector(".later"))</script></body>`);
// Holds the page's main thread on a request the server never answers: no answer, no frames
// and an idle renderer, as a frozen page looked in CI (#740).
const hold = 'const x = new XMLHttpRequest(); x.open("GET", "/hold", false); x.send();';
const pages = {
  // A real seam, with nothing over it: the check must still fail it.
  '/bare/': page(''),
  // A real seam beside a scene picture that has arrived: the log names the picture it skipped.
  '/scene/': page('<div class="story-scene" style="position:absolute;left:0;top:1000px;width:100%"><img alt="" src="/gradient.svg" style="display:block;width:100%;height:150px"></div>'),
  // A picture over the change, whose src is set on load (as Layout.astro defers the meadow) and arrives late.
  '/img/': page('<img class="cover" alt="" data-src="/slow-gradient.svg">', cover)
    .replace('</body>', '<script>addEventListener("load",()=>{for(const i of document.querySelectorAll("img[data-src]"))i.src=i.dataset.src})</script></body>'),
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
  '/viewport/': `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:rgb(16,16,16)} main{position:relative} main>section{height:120vh;background:rgb(16,16,16)} .moved main>.b{background:rgb(56,56,56)} .cover{position:absolute;left:0;top:calc(120vh - 15vh);width:100%;height:30vh;display:block} footer{height:300px;background:rgb(16,16,16)}</style></head><body><main><section class="a"></section><section class="b"></section><div class="story-scene cover"><img alt="" data-src="/slow-gradient.svg" style="display:block;width:100%;height:100%"></div></main><footer></footer><script>addEventListener("resize",()=>document.body.classList.add("moved"));addEventListener("load",()=>{for(const i of document.querySelectorAll("img[data-src]"))i.src=i.dataset.src})</script></body></html>`,
  // A picture that never arrives, so the view outlasts a short view limit.
  '/never/': page('<img class="cover" alt="" data-src="/never.svg">', cover)
    .replace('</body>', '<script>addEventListener("load",()=>{for(const i of document.querySelectorAll("img[data-src]"))i.src=i.dataset.src})</script></body>'),
  // A slow loading="lazy" picture over a change far below the first screen, which Chromium
  // would not fetch until the page was scrolled near it.
  '/lazy/': page('<img class="cover" alt="" loading="lazy" src="/slow-gradient.svg">', tall),
  // A slow picture over a change far below the first screen, in a picture[data-defer] whose
  // src is set once an observer sees it within 600px, as Layout.astro defers its scenes.
  '/deferred/': page('<picture class="cover" data-defer><img alt="" data-src="/slow-gradient.svg" style="display:block;width:100%;height:100%"></picture>', tall)
    .replace('</body>', '<script>const io=new IntersectionObserver((entries)=>{for(const e of entries)if(e.isIntersecting){const i=e.target.querySelector("img[data-src]");i.src=i.dataset.src;io.unobserve(e.target)}},{rootMargin:"600px 0px"});for(const p of document.querySelectorAll("picture[data-defer]"))io.observe(p)</script></body>'),
  // A loading="lazy" picture far below the first screen that never arrives, on one plain ground.
  '/stalled/': page('<img class="cover" alt="" loading="lazy" src="/never.svg">', `${tall} .b,footer{background:rgb(16,16,16)}`),
  // A page that freezes once settle() brings in its deferred picture; /freeze-once/ serves it first.
  '/stall/': later(hold),
  // A page that freezes while it loads, before the watch for a freeze starts, so only the view's limit can end it.
  '/stall-on-load/': page('').replace('</body>', `<script>${hold}</script></body>`),
  // A clean page with no seam; /freeze-once/ serves it on the retry.
  '/clean/': page('<img class="cover" alt="" src="/gradient.svg">', cover),
};

/** Serves the pages above on a free local port. /never.svg and /hold are never answered, and /slow-gradient.svg takes 2.5 s. */
export async function serve() {
  let freezeOnceHits = 0;
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (path === '/gradient.svg') { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(gradient); return; }
    if (path === '/never.svg' || path === '/hold') return;
    if (path === '/slow-gradient.svg') {
      setTimeout(() => { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(gradient); }, 2500);
      return;
    }
    if (path === '/freeze-once/') {
      freezeOnceHits++;
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(freezeOnceHits === 1 ? pages['/stall/'] : pages['/clean/']);
      return;
    }
    res.writeHead(pages[path] ? 200 : 404, { 'content-type': 'text/html' });
    res.end(pages[path] ?? '');
  });
  await new Promise((resolve) => server.listen(0, resolve));
  return server;
}

/** Runs the check on `path` (a comma-separated list of pages) at `base`, and resolves with its exit code and output. */
export function check(base, path, env = {}) {
  return new Promise((resolve) => {
    execFile(process.execPath, [script, '--base', base, '--pages', path], { env: { ...process.env, ...env }, timeout: 120_000 }, (error, stdout, stderr) => resolve({ code: error ? error.code ?? 1 : 0, out: stdout + stderr }));
  });
}
