<!-- ourostack:brand:start -->
<p align="center">
  <a href="https://github.com/ourostack"><img src="https://raw.githubusercontent.com/ourostack/.github/main/brand/headers/ouroboros-website.webp" alt="A pale-jade glass robot with a brass compass and Ouro on a timber bench at a mountain lookout, beside a carved oak signpost and its lantern" width="100%"></a>
</p>
<!-- ourostack:brand:end -->

# ouroboros.bot

How to collaborate with agents: Ari Mendelow's approach, the tools that support it ([Desk](https://github.com/ourostack/desk), [Ouro MD](https://github.com/ourostack/ouro-md) and [the factory](https://ourostack.github.io/factory/)), the blog, and the Lab: the [Ouroboros harness](https://github.com/ourostack/ouroboros) and Slugger's story, where the method came from.

Built with [Astro](https://astro.build) and [Tailwind CSS v4](https://tailwindcss.com), served by a Cloudflare Worker.

## Read the site

- [Homepage](https://ouroboros.bot/)
- [The approach](https://ouroboros.bot/approach/)
- [Hand this to your agent](https://ouroboros.bot/brief/) ([plain text](https://ouroboros.bot/brief.md))
- [Desk](https://desk.ouroboros.bot/) and [Ouro MD](https://ouroboros.bot/ouro-md/)
- [The story](https://ouroboros.bot/lab/story/) and [the Lab](https://ouroboros.bot/lab/)
- [Blog](https://ouroboros.bot/blog/)

## Desk's page lives at desk.ouroboros.bot

Desk's one page is built here (`src/pages/desk.astro`) and served at [desk.ouroboros.bot](https://desk.ouroboros.bot/) by its own Worker (`src/worker/desk.mjs`, `wrangler-desk.jsonc`), which reads the site's Worker over a service binding, so the two hosts never drift. `ouroboros.bot/desk/` sends visitors there with a 301; a preview or a local build still serves the page at `/desk/`.

## Moved: Ouro HX's page

Ouro HX's page moved to [ui.ouroboros.bot](https://ui.ouroboros.bot/) on 2026-11-07. The Ouro UI site is the one home for Ouro UI, HX and AX, and `ouroboros.bot/ouro-hx/` forwards there with a 301. New pages and copy about HX, UI or AX are written in [ourostack/ouro-ui](https://github.com/ourostack/ouro-ui) under `site/`, never here.

## Development

```sh
npm install
npm run dev        # local dev server at localhost:4321
npm run build      # production build to ./dist/
npm test           # build, then run the tests in tests/ against dist/
npm run preview    # preview production build locally
```

## Structure

```
src/
  components/      # Nav, Footer, Lab heroes and docs shell
  data/            # OG manifest, readiness and Lab status, principles, model-review data
  layouts/         # Base HTML layout
  pages/           # Routes: approach, brief, desk, ouro-md, blog/, lab/, privacy, terms (llms.txt, llms-full.txt and the Markdown twin of each page llms.txt lists are written after the build by lib/page-markdown.mjs and lib/llms.mjs; the brief's twin, public/brief.md, is written by hand)
  styles/          # Global CSS + Tailwind theme
  worker/          # Cloudflare Worker and the old-URL redirect map
public/
  brand/           # Logos and app icons
  brief.md         # The brief for agents
tests/             # node:test suites
```

`AGENTS.md` has the rules for changing the site.
