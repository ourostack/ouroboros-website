import modelReviews from './model-reviews.json' with { type: 'json' }
import { getModelReviewClaims } from '../lib/model-review-claims.mjs'
import { ogSceneFor } from './scenes.mjs'

/*
  Open Graph metadata — single source of truth for every shareable page.

  HOW IT WORKS:
  - Every page route on the site has an entry in `pageOg` below.
  - Each page imports `ogPathFor` and passes the result to <Layout ogImage="...">.
  - The dynamic OG image endpoint at src/pages/og/[...slug].jpg.ts imports
    this manifest and renders one JPEG per entry at build time: the title set
    over the page's storybook scene (its `og` scene in src/data/scenes.mjs,
    served byte for byte from /brand/storybook/og/).
  - On every push to main, Cloudflare Pages runs `astro build`, which
    pre-renders all OG images from this file. Update copy here, ship,
    done — no manual regeneration ever.

  ADDING A NEW PAGE:
  1. Add an entry to pageOg below with the page's route as the key
  2. In the page's Astro frontmatter, import ogPathFor and pass it to Layout:
       import { ogPathFor } from '../data/og'
       const ogImage = ogPathFor('/your-route')
       ...
       <Layout ogImage={ogImage} ...>
  3. Done. Next deploy generates the OG image automatically.

  RULES (matching the design system header at the top of global.css):
  - Sentence case for all titles. NEVER Title Case.
  - Keep the title <70 chars so it stays large on mobile previews.
  - Subtitle is optional, used for context. Keep it <120 chars.
  - Tag is optional, shown as a small uppercase eyebrow above the title.
    IMPORTANT: the tag must make sense when someone sees the OG card in
    isolation (on Twitter, Slack, etc) with NO page context. Don't reuse
    a section eyebrow from inside the page if it'd be confusing without
    that context. e.g. the home page has a "Reviews" section eyebrow but
    the home OG card omits the tag entirely because "Reviews" alone would
    read as "reviews of what?" to a fresh viewer. When in doubt, omit it.
*/

// The approved product renders in src/og/marks, shown small beside the wordmark. Pages without one show Ouro.
export type OgMark = 'ouro' | 'desk' | 'ouro-md' | 'factory' | 'friends' | 'shepherd' | 'butler'

export interface OgEntry {
  title: string
  subtitle?: string
  tag?: string
  mark?: OgMark
  // A feature card, for the few pages shared widely on their own: the title set
  // larger on a cream plate down the left, a short deck under it, and the
  // scene's cast at full strength beside it (FEATURE in src/pages/og/[...slug].jpg.ts).
  // The deck says what the reader gets; keep it under 90 characters.
  feature?: { deck: string }
}

const { winner, allChose, winnerCount, totalReviews } = getModelReviewClaims(modelReviews)
// The Lab card states the method first, then the result, both from the data.
const reviewWinner = winner === 'Ouroboros' ? 'ours' : winner
const labReviewSummary = `We gave frontier models ${modelReviews.harnesses.length} public agent harnesses and asked which they'd choose to work inside. ${allChose ? `Each one tested picked ${reviewWinner}.` : `${winnerCount} of ${totalReviews} tested picked ${reviewWinner}.`}`

export const pageOg: Record<string, OgEntry> = {
  '/': {
    title: 'How can humans and agents do more together?',
    subtitle: "Ari Mendelow's workshop: tools for working with agents, how he uses them, and where it all started.",
  },
  '/approach': {
    title: 'How Ari works with agents.',
    subtitle: 'Three acts, three failure modes, and five principles for working with agents on jobs that take days.',
    tag: 'How I work',
  },
  '/brief': {
    title: 'Hand this to your agent.',
    subtitle: 'Five principles for working with agents, written for your agent to read. No install.',
  },
  '/desk': {
    title: 'Your agents’ context belongs to you.',
    subtitle: 'Desk keeps their work as plain Markdown in Git you own, for Claude Code and Copilot CLI, alone or with a team on Crew.',
    tag: 'Desk',
    mark: 'desk',
  },
  '/butler': {
    title: 'Media Server Butler looks after your home server.',
    subtitle: 'He notices when something your household counts on stops working, fixes what he is allowed to, and tells you the rest.',
    tag: 'Media Server Butler',
    mark: 'butler',
  },
  '/butler/guide': {
    title: 'Looking after your Butler.',
    subtitle: 'Install him, connect your media apps, back him up, update him, and remove him if you ever want to.',
    tag: 'Media Server Butler',
    mark: 'butler',
  },
  '/housesitter': {
    title: 'housesitter: your agent Mac, back after a restart.',
    subtitle: 'A small KVM beside the Mac unlocks FileVault after a panic, power-cycles a hang, and messages you only when it needs you.',
    tag: 'housesitter',
  },
  '/shepherd': {
    title: 'Ouro Shepherd: your Copilot app’s sessions, kept as work.',
    subtitle: 'It knows which sessions are busy and why, how big each history has grown, and can message or archive them.',
    tag: 'Ouro Shepherd',
    mark: 'shepherd',
  },
  '/flow-review': {
    title: 'flow-review: see what your users would see, before you merge.',
    subtitle: 'Real browsers, every size and theme, fixed checks, and a cropped picture of each failure. A filmstrip catches what one screenshot misses.',
    tag: 'flow-review',
  },
  '/ouro-md': {
    title: 'Ouro MD: Markdown that renders as you type.',
    subtitle: 'A native Markdown editor for macOS 15 or later. Live updates, quiet marks where your agent changed things.',
    tag: 'Ouro MD',
    mark: 'ouro-md',
  },
  '/ouro-md/download': {
    title: 'Ouro MD: Markdown that renders as you type.',
    subtitle: 'A native macOS Markdown editor, free to download.',
    tag: 'Download Ouro MD',
    mark: 'ouro-md',
  },
  '/apps': {
    title: 'Fresh from the workshop, ready to install.',
    subtitle: 'Ouro MD, Ouroboros, Ouro Shepherd, Ouro UI, Desk, and Butler: small, sharp tools for people and their agents.',
    tag: 'Ouro apps',
  },
  '/lab': {
    title: 'The harness: where all of this started.',
    subtitle: 'Slugger, the Ouroboros harness, and the model reviews. Our Agent Experience lab.',
    tag: 'Lab',
  },
  '/lab/why': {
    title: 'Persistence is not enough.',
    subtitle: 'Why long-lived agents need structured identity.',
    tag: 'Why Ouroboros',
  },
  '/lab/story': {
    title: 'Code a model can use, not code that uses a model.',
    subtitle: 'How a plugin for an OpenClaw agent named Slugger turned into a harness built from scratch.',
    tag: 'Origin story',
  },
  '/lab/how-desk-started': {
    title: 'Slugger wrote himself a to-do list. It grew into Desk.',
    subtitle: 'How an OpenClaw agent\'s task folder became Desk, Crew, and every desk I run.',
    tag: 'Origin story',
  },
  '/lab/what-is-an-agent-harness': {
    title: 'What is an agent harness?',
    subtitle: 'Everything around an AI model that makes it an agent. Its parts, one message followed through a real one, and what broke in mine.',
    tag: 'Guide',
  },
  '/lab/model-reviews': {
    title: 'Which agent harness do frontier models prefer?',
    subtitle: labReviewSummary,
    tag: 'Reviews',
  },
  '/lab/docs': {
    title: 'Docs for humans. Skills for agents.',
    subtitle: 'The website explains the what. Your agent fetches the how.',
    tag: 'Documentation',
  },
  '/blog': {
    title: 'Essays on working with agents.',
    subtitle: 'Agent Experience, persistent agents, and software designed for the agents working inside it.',
    tag: 'Blog',
  },
  '/blog/open-the-folder': {
    title: 'Open the folder, meet the agent.',
    subtitle: "An Ouro agent keeps its whole self in one folder you can read. A tour of Slugger's, clutter included.",
    tag: 'Ouroboros',
  },
  '/blog/ouroboros-v2': {
    title: 'Ouroboros v2: the Rust engine.',
    subtitle: 'Same agents, new engine: it checks what it owes you before every reply and won’t call a reminder done until it’s sent.',
    tag: 'Ouroboros',
  },
  '/blog/meet-the-butler': {
    title: 'Meet the Butler.',
    subtitle: 'An AI agent that looks after an Unraid server and talks to you on Telegram.',
    tag: 'Media Server Butler',
    mark: 'butler',
  },
  '/blog/mac-mini-ai-agent': {
    title: 'How to run an AI agent on a Mac mini all day.',
    subtitle: 'Restarts, FileVault, updates, power, memory, and a way back in, from running mine.',
    tag: 'Field note',
  },
  '/blog/tell-the-agent': {
    title: 'Tell the agent, not the human.',
    subtitle: 'When a request breaks, an Ouroboros agent now hears why and gets another try in the same turn.',
    tag: 'Ouroboros',
  },
  '/blog/trust-the-agent': {
    title: 'Trust the Fucking Agent.',
    subtitle: "We keep doing the agent's job along with our own. Bring judgment, and let the agent do the rest.",
    tag: 'Essay',
  },
  '/blog/take-the-agents-seat': {
    title: "Take the agent's seat.",
    subtitle: 'Half of every prompt we send lives in our head. Read what you wrote the way the agent will, before you hit send.',
    tag: 'Essay',
  },
  '/blog/dont-call-it-memory': {
    title: "Don't call it memory.",
    subtitle: 'Most agent memory is note-taking and search. Calling it memory gets the design wrong.',
    tag: 'Essay',
  },
  '/blog/structured-psyche': {
    title: 'A structured psyche, not a junk drawer.',
    subtitle: "Five files, one per kind of self-knowledge, keep an agent itself over months.",
    tag: 'Essay',
  },
  '/blog/the-codebase-is-a-creature': {
    title: 'The codebase is a creature.',
    subtitle: 'Senses in, mind between, hands out: how code names steer the agent that reads them.',
    tag: 'Essay',
  },
  '/blog/the-orientation-problem': {
    title: 'The orientation problem in personal agents.',
    subtitle: 'Agents can do the work. The hard part is staying clear on who they are, who you are, and what they owe.',
    tag: 'Essay',
  },
  '/blog/friends-not-users': {
    title: 'Friends, not users.',
    subtitle: "A personal agent talks to many people. One file about the user can't hold that.",
    tag: 'Essay',
  },
  '/blog/habits-not-cron': {
    title: 'Habits, not cron.',
    subtitle: 'A cron job runs a script. A habit is the agent checking in with itself.',
    tag: 'Essay',
  },
  '/blog/no-one-told-them-what-to-look-for': {
    title: 'When no one told them what to look for.',
    subtitle: 'Four models chose the agent harness they would live in.',
    tag: 'Essay',
  },
  '/blog/give-your-agent-a-home': {
    title: 'Give your agent a home.',
    subtitle: 'One folder. One identity. One place to back up, move, and grow.',
    tag: 'Essay',
  },
  '/blog/what-is-agent-experience': {
    title: 'What is Agent Experience (AX)?',
    subtitle: 'The side of UX that appears when an agent has to stay oriented inside the system it inhabits.',
    tag: 'Essay',
  },
  '/blog/designing-with-your-agent': {
    title: 'The work spoke back.',
    subtitle: 'The task scanner produced 184 false errors. Before patching the parser, we asked the agent inside the system what was actually broken.',
    tag: 'Essay',
  },
  '/blog/stop-being-the-glue': {
    title: 'Stop being the glue between your agents and your work.',
    subtitle: 'Stop carrying work between your agents and the places it lives. Give your agent a door.',
    tag: 'Essay',
  },
  '/blog/build-ai-agent-from-scratch': {
    title: 'Just give the model a keyboard.',
    subtitle: 'A one-hour, hands-on walk: prompt GitHub Copilot CLI to build your own agent loop in TypeScript, then hand off to it.',
    tag: 'Grow an agent',
    feature: { deck: 'Build your own agent loop with GitHub Copilot CLI. One hour, no API keys.' },
  },
  '/privacy': {
    title: 'Privacy.',
    subtitle: 'What this site, Desk, the factory, and Ouro MD collect, in plain language.',
  },
  '/terms': {
    title: 'Terms.',
    subtitle: 'The plain-language terms for this site and our open-source tools.',
  },
  // The 404 shares its own card, the mountain lookout, not the home's (taste review r3).
  '/404': {
    title: 'Lost in the coils.',
    subtitle: 'At the mountain lookout, a jade robot checks its compass by the signpost and lantern while Ouro rests on the bench.',
  },

  // ── Each review transcript: its own card, titled with the page's own h1 (the
  // model's name), on the reviews' shared scene (taste review r5). Added below. ──

  // ── Docs sub-pages ──
  '/lab/docs/getting-started': {
    title: 'Get started with Ouroboros in 3 minutes.',
    subtitle: 'Install v2 and run one command. The serpent guide handles the rest.',
    tag: 'Operator guide',
  },
  '/lab/docs/bundles-and-psyche': {
    title: 'Psyche files: five files that define your agent.',
    subtitle: 'An agent bundle is the portable self. The psyche is the part that helps the agent stay oriented to who it is.',
    tag: 'Operator guide',
  },
  '/lab/docs/continuity-and-memory': {
    title: 'Agent memory that surfaces before you think.',
    subtitle: 'The diary is the shelf, the journal is the desk, habits are the rhythm.',
    tag: 'Operator guide',
  },
  '/lab/docs/architecture': {
    title: 'Heart, mind, senses: code named for the agent inside.',
    subtitle: 'Ouroboros uses a body metaphor because naming and structure affect how an agent navigates the code it has to inhabit.',
    tag: 'Operator guide',
  },
  '/lab/docs/tasks-and-work': {
    title: 'A place to put the work.',
    subtitle: 'Task cards, work directories, a compact board in every prompt, and self-repair tooling when things drift.',
    tag: 'Operator guide',
  },
  '/lab/docs/skills-and-prompts': {
    title: 'Skills vs prompts: when to use each.',
    subtitle: 'Prompts for quick questions. Skills for repeatable operator flows that need the latest local truth.',
    tag: 'Operator guide',
  },
}

for (const review of modelReviews.reviews) {
  pageOg[`/lab/model-reviews/${review.provider}`] = {
    title: review.displayName,
    subtitle: `Full transcript of ${review.displayName}'s evaluation: ${review.rounds} rounds of research across ${review.searchCount} searches and ${review.fetchCount} URL fetches.`,
    tag: 'Reviews',
  }
}

// Convert a route path (e.g. '/lab/why' or '/lab/give-your-agent-a-home') to
// the slug used in the OG image filename. Home is special-cased to 'home'.
//
//   '/'                              → 'og-home'
//   '/lab/why'                      → 'og-lab-why'
//   '/lab/give-your-agent-a-home'   → 'og-lab-give-your-agent-a-home'
export function slugFor(routePath: string): string {
  if (routePath === '/' || routePath === '') return 'og-home'
  return 'og-' + routePath.replace(/^\//, '').replace(/\//g, '-')
}

// The full ogImage path the page should pass to <Layout ogImage="...">.
//
//   ogPathFor('/')      → '/og/og-home.jpg'
//   ogPathFor('/lab/why')   → '/og/og-lab-why.jpg'
export function ogPathFor(routePath: string): string {
  return `/og/${slugFor(routePath)}.jpg`
}

// The storybook scene a route's card is set in (src/data/scenes.mjs).
export function ogSceneForRoute(routePath: string): string {
  return ogSceneFor(routePath)
}

// Reverse lookup: given a slug (the URL parameter), find the route path
// that produced it. Used by the OG image endpoint.
export function routePathForSlug(slug: string): string | null {
  for (const route of Object.keys(pageOg)) {
    if (slugFor(route) === slug) return route
  }
  return null
}
