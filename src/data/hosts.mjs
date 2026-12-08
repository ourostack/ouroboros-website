// Pages built here that live at an address of their own (Ari, 2026-12-08: one flagship Desk page,
// at desk.ouroboros.bot). The page is built once, like every page; ouroboros.bot sends its old
// address there with a 301 (src/worker/redirects.mjs), and that host's Worker (src/worker/desk.mjs)
// serves the same built files. Its canonical URL, its share card's url, llms.txt and the twin's
// headers all name the page's own address.
export const SITE = 'https://ouroboros.bot'

export const ownHosts = {
  '/desk/': 'https://desk.ouroboros.bot/',
}

/** A page's public address: its own host's, or the site's. */
export const pageUrl = (route) => ownHosts[route] ?? `${SITE}${route}`

/** A page's Markdown twin's public address. */
export const twinUrl = (route) => `${pageUrl(route)}index.md`
