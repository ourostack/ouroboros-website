// Every post, by the measures a search engine, an answer engine and a reader
// share. A new post in src/data/blog.mjs is held to all of them at once.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { posts, authorsOf } from '../src/data/blog.mjs'
import { postMetrics } from './support/post-metrics.mjs'

const dist = (file) => fs.readFileSync(`dist/${file}`, 'utf8')

test('the posts are listed newest first, each on its own address', () => {
  const dates = posts.map((post) => post.published)
  assert.deepEqual(dates, dates.toSorted().reverse())
  assert.equal(new Set(posts.map((post) => post.route)).size, posts.length)
})

test('every post file has an entry, and every entry a file', () => {
  const files = fs.readdirSync('src/pages/blog').filter((name) => name !== 'index.astro').map((name) => `/blog/${name.replace('.astro', '')}/`)
  assert.deepEqual(files.sort(), posts.map((post) => post.route).sort())
})

for (const post of posts) {
  const self = post.route.split('/')[2]
  test(`${post.route} meets the bar for a post`, () => {
    const page = postMetrics(dist(`blog/${self}/index.html`), self)
    assert.ok(page.title.length <= 60, `title is ${page.title.length} characters`)
    assert.ok(page.description.length >= 70 && page.description.length <= 160, `description is ${page.description.length} characters`)
    assert.equal(page.h1, 1)
    assert.ok(page.h2.length >= 2, 'needs headings')
    assert.equal(page.skips, 0, 'a heading level is skipped')
    assert.equal(page.unlabelledImages, 0)
    assert.ok(page.postLinks.length >= 2, `links to ${page.postLinks.length} other posts`)
    assert.ok(page.citations.length >= 1, 'cites no outside source')
    for (const name of page.postLinks) assert.ok(posts.some((other) => other.route === `/blog/${name}/`), `links to a post that isn't there: ${name}`)

    const { article } = page
    assert.equal(article['@context'], 'https://schema.org')
    assert.equal(article.headline, post.title)
    assert.equal(article.description, post.description)
    assert.equal(article.datePublished, post.published)
    assert.equal(article.dateModified, post.updated ?? post.published)
    assert.ok(article.dateModified >= article.datePublished)
    assert.deepEqual([article.author].flat().map((author) => author.name), authorsOf(post))
    assert.ok(article.image && article.publisher?.logo)

    const url = `https://ouroboros.bot${post.route}`
    assert.match(dist('sitemap-0.xml'), new RegExp(`<loc>${url}</loc>`))
    assert.ok(dist('llms.txt').includes(url))
  })
}
