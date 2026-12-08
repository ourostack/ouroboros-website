// desk.ouroboros.bot, Desk's own address (Ari, 2026-12-08: one flagship Desk page). The page is
// built once, at src/pages/desk.astro, and this Worker serves it from the site's own Worker over a
// service binding (SITE, wrangler-desk.jsonc), so the two hosts never drift and nothing is
// uploaded twice. ouroboros.bot/desk/ sends visitors here with a 301 (redirects.mjs).
//
// On this host the page is at /, its Markdown twin at /index.md, and the files it loads (scripts,
// styles, fonts, art) at their usual paths. Every other path is the main site's, so it goes there
// with a 301, and the page's own links to the main site are written out in full on the way through.
import { apex, hsts } from './https.mjs'

export const deskHost = 'desk.ouroboros.bot'
const site = `https://${apex}`

// The files the page loads from the site, served here as they are.
const shared = /^\/(?:_astro|brand|fonts|images|og)\/|^\/(?:manifest\.webmanifest|favicon\.ico)$/

/**
 * How a path on this host is answered: `serve` a path from the site, `redirect` to an address
 * (a path on this host or a full URL), or answer `robots.txt` and `sitemap.xml` here.
 */
export function deskRoute(pathname) {
  if (pathname === '/' || pathname === '/index.html') return { serve: '/desk/' }
  if (pathname === '/index.md') return { serve: '/desk/index.md' }
  if (/^\/desk(?:\/(?:index\.html)?)?$/.test(pathname)) return { redirect: '/' }
  if (pathname === '/desk/index.md') return { redirect: '/index.md' }
  if (pathname === '/robots.txt') return { robots: true }
  if (pathname === '/sitemap.xml') return { sitemap: true }
  if (shared.test(pathname)) return { serve: pathname }
  return { redirect: `${site}${pathname}` }
}

/** A root-relative link on the page as it reads on this host: the page's own paths drop
    /desk, the files it loads stay, and every other page of the site gets its full address. */
export function deskHref(href) {
  if (!href.startsWith('/') || href.startsWith('//')) return href
  if (href === '/desk' || href.startsWith('/desk/') || href.startsWith('/desk#')) return href.slice('/desk'.length) || '/'
  const path = href.split(/[?#]/)[0]
  return shared.test(path) ? href : `${site}${href}`
}

/** The Link header the site sends with the page, with each target as it reads on this host. */
export function deskLinkHeader(value) {
  return value.replace(/<([^>]+)>/g, (_, target) => `<${deskHref(target)}>`)
}

const robots = `User-agent: *\nAllow: /\n\nSitemap: https://${deskHost}/sitemap.xml\n`
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://${deskHost}/</loc></url></urlset>\n`

function text(body, type) {
  return new Response(body, { headers: { 'content-type': type, 'cache-control': 'public, max-age=3600', 'strict-transport-security': hsts } })
}

function moved(location) {
  return new Response(null, { status: 301, headers: { location, 'strict-transport-security': hsts } })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.protocol === 'http:') return moved(`https://${deskHost}${url.pathname}${url.search}`)
    const route = deskRoute(url.pathname)
    if (route.robots) return text(robots, 'text/plain; charset=utf-8')
    if (route.sitemap) return text(sitemap, 'application/xml')
    if (route.redirect) return moved(new URL(`${route.redirect}${url.search}`, url).href)

    const upstream = new URL(route.serve, url)
    upstream.search = url.search
    const response = await env.SITE.fetch(new Request(upstream, request))
    const headers = new Headers(response.headers)
    headers.set('strict-transport-security', hsts)
    const link = headers.get('link')
    if (link) headers.set('link', deskLinkHeader(link))
    const init = { status: response.status, statusText: response.statusText, headers }
    if (!response.headers.get('content-type')?.includes('text/html')) return new Response(response.body, init)

    const rewrite = { element(el) { const href = el.getAttribute('href'); if (href) el.setAttribute('href', deskHref(href)) } }
    return new HTMLRewriter().on('a[href]', rewrite).on('link[href]', rewrite).on('area[href]', rewrite).transform(new Response(response.body, init))
  },
}
