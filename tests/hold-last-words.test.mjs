import assert from 'node:assert/strict'
import test from 'node:test'
import { holdLastWords } from '../src/lib/hold-last-words.mjs'

test('a block ends on two words held together, in the same text, across inline tags or before an arrow', () => {
  assert.equal(holdLastWords('<p>Now it runs the tools and sees the screen.</p>'), '<p>Now it runs the tools and sees the&nbsp;screen.</p>')
  assert.equal(holdLastWords('<li>On a slow day, read <a href="/x">the whole <em>story</em></a>.</li>'), '<li>On a slow day, read <a href="/x">the whole&nbsp;<em>story</em></a>.</li>')
  assert.equal(holdLastWords('<li><span>2</span>Delegate whole outcomes<span>&rarr;</span></li>'), '<li><span>2</span>Delegate whole&nbsp;outcomes<span>&rarr;</span></li>')
})

test('a span that ends its sentence before another span ends on two words held together, and one mid-sentence is left alone', () => {
  assert.equal(holdLastWords('<li><a href="/x"><span>Want one agent that knows you everywhere?</span><span>Start</span></a></li>'), '<li><a href="/x"><span>Want one agent that knows you&nbsp;everywhere?</span><span>Start</span></a></li>')
  assert.equal(holdLastWords('<li><span>&#8220;A way back after the context disappears.&#8221;</span> <span>Ouro</span></li>'), '<li><span>&#8220;A way back after the context&nbsp;disappears.&#8221;</span> <span>Ouro</span></li>')
  const mid = '<li><span>It has tools for a full read</span> <span>of src/mind/prompt-builder.ts</span></li>'
  assert.equal(holdLastWords(mid), mid)
})

test('a long last word, two that fill a phone\'s line, a block of a few words, a heading, code, scripts and islands are left alone', () => {
  for (const html of [
    '<p>To see how a prompt is built, open src/mind/prompt-builder.ts</p>',
    '<p>The way it holds together is architecturally straightforward</p>',
    '<li>Read the story</li>',
    '<h2>A heading is balanced, so it never ends alone</h2>',
    '<pre><p>Now it runs the tools and sees the screen.</p></pre>',
    '<script>x = "<p>Now it runs the tools and sees the screen.</p>"</script>',
    '<astro-island><p>Now it runs the tools and sees the screen.</p></astro-island>',
  ]) assert.equal(holdLastWords(html), html)
})
