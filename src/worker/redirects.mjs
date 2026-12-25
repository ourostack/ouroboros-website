import { ownHosts } from '../data/hosts.mjs'

// Old URLs sent to their new homes with a 301. Published posts keep their
// /blog/ URLs; the harness pages moved under /lab/. The /essays/ paths only
// ever existed on a preview, so they fold back into /blog/.
const moved = [
  [/^\/(docs|model-reviews|story|why|what-is-an-agent-harness)(\/.*)?$/, '/lab/$1$2'],
  [/^\/essays(\/.*)?$/, '/blog$1'],
  [/^\/lab\/(what-is-agent-experience|give-your-agent-a-home|build-ai-agent-from-scratch)\/?$/, '/blog/$1/'],
  // Share cards already posted keep their image: the old card names gained "lab-".
  [/^\/og\/og-(docs(?:-[a-z-]+)?|model-reviews|story|why|what-is-an-agent-harness)\.png$/, '/og/og-lab-$1.jpg'],
  // Ouro HX's page moved to the Ouro UI site (below); a share card already posted for it shows that site's own card.
  [/^\/og\/og-ouro-hx\.(?:jpg|png)$/, 'https://ui.ouroboros.bot/og/home.jpg'],
  // The storybook cards (2026-11-06) are JPEGs; a card already posted as .png finds its new self.
  [/^\/og\/(og-[a-z0-9-]+)\.png$/, '/og/$1.jpg'],
  // Crawlers and people try /sitemap.xml first; the sitemap is the index the
  // build writes (taste review r17: /sitemap.xml served the 404 page).
  [/^\/sitemap\.xml$/, '/sitemap-index.xml'],
  // Ouro HX's page joined the Ouro UI site, its one home for HX, UI and AX (Ari, 2026-11-07: "let's unify").
  [/^\/ouro-hx(?:\/(?:index\.html)?)?$/, 'https://ui.ouroboros.bot/'],
  // Anyhoo's site is ourostack/anyhoo's docs/, on GitHub Pages. The app and its listing link here, so a repository
  // rename can't break them (Pages addresses don't redirect).
  [/^\/anyhoo(\/.*)?$/, 'https://ourostack.github.io/anyhoo$1'],
  // Drift Remote's site is ourostack/drift's docs/, kept the same way.
  [/^\/drift(\/.*)?$/, 'https://ourostack.github.io/drift$1'],
]

// Addresses people are given to keep, whose target moves: a 302, so no browser remembers today's target.
// The Butler's installer is attached to every ouroboros release, and moves to the Butler's own repository later.
const current = {
  '/butler/install.sh': 'https://github.com/ourostack/butler/releases/latest/download/install.sh',
}

/** The new path for an old one, or null. Page paths end in a slash, so a
    redirect lands in one hop instead of bouncing through the asset layer. */
export function redirectFor(pathname) {
  if (Object.hasOwn(current, pathname)) return current[pathname]
  for (const [pattern, target] of moved) {
    if (!pattern.test(pathname)) continue
    const next = pathname.replace(pattern, target)
    const last = next.slice(next.lastIndexOf('/') + 1)
    return next.endsWith('/') || last.includes('.') ? next : `${next}/`
  }
  return null
}

// A page with an address of its own (src/data/hosts.mjs) leaves the apex for it: its page, the page
// with index.html, and its Markdown twin. Only on ouroboros.bot itself, so a preview or a local
// build still serves the page at its path, where the checks read it.
const ownPage = /^(\/[^/]+\/)(index\.html|index\.md)?$|^(\/[^/]+)$/

/** The page's own address for an apex path that moved to its own host, or null. */
export function hostRedirectFor(url) {
  if (url.hostname !== 'ouroboros.bot') return null
  const match = url.pathname.match(ownPage)
  if (!match) return null
  const route = match[1] ?? `${match[3]}/`
  const home = ownHosts[route]
  if (!home) return null
  return match[2] === 'index.md' ? `${home}index.md` : home
}

/** A 301 to the new home (a 302 for an address whose target moves), keeping the query string, or null to fall through. */
export function redirectResponse(request) {
  const url = new URL(request.url)
  const moved = hostRedirectFor(url) ?? redirectFor(url.pathname)
  if (!moved) return null
  const target = new URL(moved, url)
  target.search = url.search
  return Response.redirect(target.toString(), Object.hasOwn(current, url.pathname) ? 302 : 301)
}
