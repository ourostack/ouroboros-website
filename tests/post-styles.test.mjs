import assert from 'node:assert/strict'
import test from 'node:test'
import { readDist } from './support/dist.mjs'
import { posts } from '../src/data/blog.mjs'
import { decode, requiredClasses, usedRules } from '../src/lib/post-styles.mjs'

test('every post carries its own styles and links no stylesheet', () => {
  for (const { route } of posts) {
    const html = readDist(`${route.slice(1)}index.html`)
    assert.doesNotMatch(html, /<link rel="stylesheet"/, route)
    assert.match(html, /<style id="post-styles">(?:(?!<\/style>)[\s\S])*\.prose-ouro/, route)
  }
})

test('a rule stays unless it needs a class the page never names', () => {
  assert.deepEqual(requiredClasses(String.raw`.sm\:w-\[1\.5rem\]:not(.off) > .\32xl\:p-1:is(.q,.r)`), ['sm:w-[1.5rem]', '2xl:p-1'])
  assert.deepEqual(requiredClasses('.a:not(:is(.off)) :is(:is(.x,.y) .b):hover'), ['a', 'b'])
  assert.equal(decode('[&amp;&gt;svg:not([class*=&#x27;size-&#x27;])]:p-1'), "[&>svg:not([class*='size-'])]:p-1")
  const css = '.a,.gone{color:red}.gone{color:blue}@media print{.gone b{top:0}}[data-open]{top:1px}'
  assert.equal(usedRules(css, 'class="a"'), '.a{color:red}[data-open]{top:1px}')
  assert.equal(usedRules(css, 'class="ab"'), '[data-open]{top:1px}')
  const quoted = String.raw`.\[\&\>svg\:not\(\[class\*\=\'size-\'\]\)\]\:p-1{top:0}`
  assert.equal(usedRules(quoted, `class="[&>svg:not([class*='size-'])]:p-1"`), quoted)
})

test('the corners only Safari draws are left to the stylesheet it loads later', () => {
  const css = '@layer squircle-corners;@layer squircle-corners{@supports (not (corner-shape: squircle)) and (top:0){.a{top:0}}.a{left:0}}'
  assert.equal(usedRules(css, 'class="a"'), '@layer squircle-corners;@layer squircle-corners{.a{left:0}}')
})

test('a token or an animation stays only while a kept rule or the page names it', () => {
  const css = ':root{--one:var(--two);--two:1px;--set:2px;--far:3px}@property --far{syntax:"*";inherits:false}.b{animation:spin 1s}.gone{top:var(--one);animation:fade 1s}@keyframes spin{to{top:0}}@keyframes fade{to{top:0}}'
  assert.equal(usedRules(css, 'class="b" style="--set:4px"'), ':root{--set:2px}.b{animation:spin 1s}@keyframes spin{to{top:0}}')
})
