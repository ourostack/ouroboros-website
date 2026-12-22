// What can be measured in a post's built HTML. tests/post-quality.test.mjs holds
// the bars; run over a saved copy of a live page, this gives its "before".
const text = (html) => html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/&(?:amp|#38);/g, '&').replace(/&(?:quot|#34);/g, '"').replace(/&(?:#39|#x27);/g, "'").replace(/\s+/g, ' ').trim()
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]
const slug = (href) => href.match(/^(?:https:\/\/ouroboros\.bot)?\/blog\/([a-z0-9-]+)\/?(?:[#?].*)?$/)?.[1]

export function postMetrics(html, self) {
  const main = html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'))
  const meta = (name) => text((html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`)) ?? [])[1] ?? '')
  const links = [...main.matchAll(/<a\s[^>]*>/g)].map(([tag]) => attr(tag, 'href') ?? '')
  const levels = [...main.matchAll(/<h([1-6])[\s>]/g)].map((match) => Number(match[1]))
  return {
    title: text((html.match(/<title>([\s\S]*?)<\/title>/) ?? [])[1] ?? ''),
    description: meta('description'),
    h1: levels.filter((level) => level === 1).length,
    h2: [...main.matchAll(/<h2[\s>][\s\S]*?<\/h2>/g)].map(([tag]) => text(tag)),
    skips: levels.filter((level, index) => index > 0 && level > levels[index - 1] + 1).length,
    unlabelledImages: [...main.matchAll(/<img\s[^>]*>/g)].filter(([tag]) => !/\salt(?:=|[\s>])/.test(tag)).length,
    postLinks: [...new Set(links.map(slug).filter((name) => name && name !== self))],
    citations: [...new Set(links.filter((href) => /^https?:/.test(href) && !/^https:\/\/([a-z.]+\.)?(ouroboros\.bot|github\.com\/ourostack|npmjs\.com\/package\/(@|%40)?ouro)/.test(href)))],
    article: [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .map(([, json]) => JSON.parse(json)).find((data) => /Article|BlogPosting/.test(data['@type'])),
    words: text(main).split(' ').length,
  }
}
