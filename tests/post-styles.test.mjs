import assert from 'node:assert/strict'
import test from 'node:test'
import { readDist } from './support/dist.mjs'
import { posts } from '../src/data/blog.mjs'
import { decode, requiredClasses, usedRules } from '../src/lib/post-styles.mjs'

test('every post carries its own styles and links no stylesheet', () => {
  for (const { route } of posts) {
    const html = readDist(`${route.slice(1)}index.html`)
    assert.doesNotMatch(html, /<link rel="stylesheet"/, route)
    assert.match(html, /<style>(?:(?!<\/style>)[\s\S])*\.prose-ouro/, route)
  }
})

test('a rule stays unless it needs a class the page never names', () => {
  assert.deepEqual(requiredClasses(String.raw`.sm\:w-\[1\.5rem\]:not(.off) > .\32xl\:p-1:is(.q .r)`), ['sm:w-[1.5rem]', '2xl:p-1'])
  assert.equal(decode('[&amp;&gt;svg:not([class*=&#x27;size-&#x27;])]:p-1'), "[&>svg:not([class*='size-'])]:p-1")
  const css = '.a,.gone{color:red}.gone{color:blue}@media print{.gone b{top:0}}[data-open]{top:1px}@keyframes k{0%{top:0}}'
  assert.equal(usedRules(css, 'class="a"'), '.a{color:red}[data-open]{top:1px}@keyframes k{0%{top:0}}')
})
