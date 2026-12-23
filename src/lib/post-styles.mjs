import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

// The site's one stylesheet holds every page's rules, and a phone waits for all of it before a post
// paints. After the build, each blog post carries just the rules it can use, in the page itself, in
// place of its stylesheet links: no extra round trip, and about half the bytes.
//
// A rule goes only when it needs a class that appears nowhere in the page, its inline scripts or the
// modules its islands load. Element, attribute and state rules, and classes inside :is(), :not() and
// the like, always stay. A script that builds a class name from pieces must spell it out somewhere.

const LINK = /<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)"[^>]*>/g;
export const decode = (html) => html.replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&#(?:39|x27);/g, "'").replace(/&amp;/g, '&');

// The classes a selector can't match without: the ones outside any parentheses.
export function requiredClasses(selector) {
  let plain = selector.replace(/\\[0-9a-f]{1,6}\s?/gi, (hex) => `\\${String.fromCodePoint(parseInt(hex.slice(1), 16))}`);
  for (let before; before !== plain;) { before = plain; plain = plain.replace(/(?<!\\)\((?:\\.|[^()\\])*(?<!\\)\)/g, ''); }
  return [...plain.matchAll(/(?<!\\)\.((?:\\.|[^\s\\.:#[\]()>+~,&*])+)/gs)].map(([, name]) => name.replace(/\\(.)/gs, '$1'));
}

export function usedRules(css, text) {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
    const kept = rule.selectors.filter((selector) => requiredClasses(selector).every((name) => text.includes(name)));
    if (!kept.length) rule.remove();
    else if (kept.length < rule.selectors.length) rule.selectors = kept;
  });
  root.walkAtRules((rule) => { if (rule.nodes?.length === 0) rule.remove(); });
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
          let style = `<style>${usedRules(sheets.join('\n'), text)}</style>`;
          await writeFile(fileURLToPath(new URL(`.${file}`, dir)), html.replace(LINK, () => { const first = style; style = ''; return first; }));
        }
      },
    },
  };
}
