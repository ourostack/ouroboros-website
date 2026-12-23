// A block's last two words are held together with a no-break space, so it never ends on one word alone. The browser's
// `text-wrap: pretty` leaves a last word by itself once it fills about a third of the line, which on a phone is most
// words. So is a span that ends its sentence with another span after it, such as a row's question before its answer.
// A long word, two that would not fit a phone's line together, and a block of only a few words are left alone.
//
// Runs over the built HTML after code-wrap (code-wrap.mjs), so it covers every page alike. A React island is skipped:
// its HTML has to match what React renders.
const WORD = 20;
const LINE = 28;
const INLINE = '(?:<\\/?(?:span|a|em|strong|b|i|code|small)\\b[^>]*>|<wbr>)*';
const LAST_SPACE = new RegExp(`([^\\s<>]+)(${INLINE})\\s+(${INLINE})([^\\s<>]{1,${WORD}})(?:(?=${INLINE}(?:&\\w+;|[^\\s<>]{0,3})${INLINE}\\s*<\\/(?:p|li|dd|figcaption|blockquote)>)|(?<=[.?!](?:&#?\\w+;)?)(?=<\\/span>\\s*<span\\b))`, 'g');
const BLOCK = /<(?:p|li|dd|figcaption|blockquote)\b[^>]*>/g;
const length = (word) => word.replace(/&#?\w+;/g, 'x').length;

const holds = (html, at, before, last) =>
  length(before) + length(last) < LINE && length(html.slice(0, at).split(BLOCK).at(-1).replace(/<[^>]*>/g, '').trim()) + length(last) > WORD;

export const holdLastWords = (html) =>
  html
    .split(/(<(script|style|pre|svg|astro-island)\b[\s\S]*?<\/\2>)/gi)
    .map((part, i) => (i % 3 ? (i % 3 === 1 ? part : '') : part.replace(LAST_SPACE, (all, before, close, open, last, at) => (holds(part, at + before.length, before, last) ? `${before}${close}&nbsp;${open}${last}` : all))))
    .join('');
