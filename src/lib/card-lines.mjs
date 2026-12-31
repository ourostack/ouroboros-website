import { TERMS } from './code-wrap.mjs';

const NAMES = new RegExp(`\\b(?:${TERMS.join('|')})\\b`, 'gi');

/**
 * A share card's title as the lines it is drawn on. Each line takes every word
 * that fits in maxChars before the next one starts, and a product's name never
 * splits. A single name longer than maxChars is returned as is.
 */
export function cardLines(title, maxChars) {
  const words = title.replace(NAMES, (name) => name.replace(/ /g, '\u00a0')).split(' ');
  const lines = [];
  for (const word of words) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + 1 + word.length <= maxChars) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.map((line) => line.replace(/\u00a0/g, ' '));
}
