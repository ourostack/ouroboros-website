// A post's Article JSON-LD, built from its entry in src/data/blog.mjs.
import { authorsOf } from '../data/blog.mjs'

const profiles = { 'Ari Mendelow': 'https://linkedin.com/in/arimendelow', Slugger: 'https://ouroboros.bot' }
const people = (entry) => authorsOf(entry).map((name) => ({ '@type': 'Person', name, url: profiles[name] }))

export const articleData = (entry, { canonical, image }) => {
  const authors = people(entry)
  return {
    '@context': 'https://schema.org',
    '@type': entry.schemaType ?? 'Article',
    headline: entry.title,
    description: entry.description,
    image,
    author: authors.length === 1 ? authors[0] : authors,
    publisher: { '@type': 'Organization', name: 'Ouro Labs', url: 'https://ouroboros.bot', logo: { '@type': 'ImageObject', url: 'https://ouroboros.bot/images/ouroboros.png' } },
    dateCreated: entry.published,
    datePublished: entry.published,
    dateModified: entry.updated ?? entry.published,
    mainEntityOfPage: canonical,
    url: canonical,
    keywords: entry.keywords,
    inLanguage: 'en',
    isAccessibleForFree: true,
  }
}
