import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

// The site's one stylesheet holds every page's rules, and a phone waits for all of it before a post
// paints. After the build, each blog post carries just the rules it can use, in the page itself, in
// place of its stylesheet links: no extra round trip, and under half the bytes. Its inline scripts
// lose their indentation and comment lines too.
//
// A rule goes only when it needs a class that appears nowhere in the page, its inline scripts or the
// modules its islands load. Element, attribute and state rules, and classes inside :not(),
// an :is() list and the like, always stay. A script that builds a class name from pieces must spell it out somewhere.
// Custom properties and keyframes go when neither the kept rules nor the page name them.
//
// Squircle corners for browsers without corner-shape (Safari) take 3 KB, so no page carries them: those
// browsers get the site's own stylesheet, which holds them, once the hero is on screen (story:arrived,
// Layout.astro). It goes where its link was, so every rule keeps its order.

const LINK = /<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)"[^>]*>/g;
export const decode = (html) => html.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&#(?:39|x27);/g, "'").replace(/&amp;/g, '&');

// The classes a selector can't match without: the ones outside any parentheses, or in an :is() with
// one selector in it, which is how Vite's CSS minifier writes a nested rule's parent.
export function requiredClasses(selector) {
  let plain = selector.replace(/\\[0-9a-f]{1,6}\s?/gi, (hex) => `\\${String.fromCodePoint(parseInt(hex.slice(1), 16))}`);
  for (let before; before !== plain;) { before = plain; plain = plain.replace(/(?<!\\):is\(((?:\\.|[^(),\\])*)\)/g, ' $1').replace(/(?<!\\)\((?:\\.|[^()\\])*(?<!\\)\)/g, ''); }
  return [...plain.matchAll(/(?<!\\)\.((?:\\.|[^\s\\.:#[\]()>+~,&*])+)/gs)].map(([, name]) => name.replace(/\\(.)/gs, '$1'));
}

export function usedRules(css, text) {
  // Whole names only, except a Tailwind name with a quote in it, which the split would cut in two.
  const words = new Set(text.split(/[\s"'`\\]+/));
  const named = (name) => words.has(name) || (/["'`\\]/.test(name) && text.includes(name));
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
    const kept = rule.selectors.filter((selector) => requiredClasses(selector).every(named));
    if (!kept.length) rule.remove();
    else if (kept.length < rule.selectors.length) rule.selectors = kept;
  });
  root.walkAtRules('layer', (layer) => {
    if (layer.params === 'squircle-corners') layer.each((rule) => { if (/^\(not \(corner-shape/.test(rule.params)) rule.remove(); });
  });
  // Dropping one token can leave another unused, so this repeats until nothing more goes.
  for (let before; before !== (before = root.toString());) {
    const uses = (name) => text.includes(name) || before.split(new RegExp(`(?<![\\w-])${name}(?![\\w-])`)).length > 2;
    const read = new Set([...before.matchAll(/var\(\s*(--[\w-]+)/g)].map(([, name]) => name));
    root.walkDecls(/^--/, (decl) => { if (!read.has(decl.prop) && !text.includes(decl.prop)) decl.remove(); });
    root.walkAtRules('property', (rule) => { if (!read.has(rule.params) && !text.includes(rule.params)) rule.remove(); });
    root.walkAtRules(/keyframes$/, (rule) => { if (!uses(rule.params)) rule.remove(); });
    root.walk((node) => { if (node.nodes?.length === 0) node.remove(); });
  }
  return root.toString();
}

export default function postStyles() {
  return {
    name: 'post-styles',
    hooks: {
      'astro:build:done': async ({ dir, pages }) => {
        const read = (path) => readFile(fileURLToPath(new URL(`.${path}`, dir)), 'utf8');
        for (const { pathname } of pages.filter((page) => /^blog\/./.test(page.pathname))) {
          const file = `/${pathname.replace(/\/?$/, '/')}index.html`;
          const html = await read(file);
          const modules = new Set([...html.matchAll(/\/_astro\/[\w.-]+\.js/g)].map(([path]) => path));
          let text = decode(html);
          for (const path of modules) {
            const code = await read(path);
            text += code;
            for (const [, name] of code.matchAll(/["']\.\/([\w.-]+\.js)["']/g)) modules.add(`/_astro/${name}`);
          }
          const sheets = await Promise.all([...html.matchAll(LINK)].map(([, href]) => read(href)));
          if (!sheets.length) throw new Error(`${file} links no stylesheet, so its styles could not be moved into it`);
          const links = JSON.stringify([...html.matchAll(LINK)].map(([link]) => link).join(''));
          let style = `<style id="post-styles">${usedRules(sheets.join('\n'), text)}</style><script>CSS.supports('corner-shape','squircle')||document.addEventListener('story:arrived',function(){document.getElementById('post-styles').insertAdjacentHTML('beforebegin',${links})})</script>`;
          await writeFile(fileURLToPath(new URL(`.${file}`, dir)), html
            .replace(/<script>[\s\S]*?<\/script>/g, (script) => script.replace(/^\s*(?:\/\/.*)?\n/gm, '').replace(/^\s+/gm, ''))
            .replace(LINK, () => { const first = style; style = ''; return first; }));
        }
      },
    },
  };
}
