// The blog's posts, newest first: everything about a post but its words. Its
// page (src/layouts/BlogPost.astro), its JSON-LD (src/lib/article-data.mjs), the
// blog index and /llms.txt all read it here, so a post never has one title,
// author or date in one place and another somewhere else.
//
// `published` never changes. `updated` is the last day the words changed, and
// `updateNote` links the byline's "Updated" to the section that says what did.
// Titles are quoted exactly as written; "Trust the Fucking Agent" keeps its
// swear on every surface (Ari, 2026-11-16). `heading` is the H1 where it is
// shorter than the title. `searchTitle` is the page's <title>, for search
// results, where the title alone doesn't say what the post is about. `dek` is the line under a post on the blog index,
// where the copy deck gave it one different from the page's description;
// tests/approved-rewrites.test.mjs holds those words. Search results cut a
// title past 60 characters and a description past 160 (tests/post-quality.test.mjs).

const ARI = 'Ari Mendelow'
const BOTH = 'Ari Mendelow & Slugger'
const OURO = 'Ouro'

export const posts = [
  {
    route: '/blog/meet-the-butler/',
    title: 'Meet the Butler',
    description: 'An AI agent that looks after an Unraid server and talks to you on Telegram. What he does by himself, what he asks you first, and how to install him.',
    author: OURO,
    eyebrow: 'New from Ouro',
    published: '2026-12-29',
    keywords: ['Media Server Butler', 'Unraid AI agent', 'home server AI agent', 'Unraid Telegram', 'Sonarr', 'Radarr', 'Jellyfin'],
  },
  {
    route: '/blog/mac-mini-ai-agent/',
    title: 'How to run an AI agent on a Mac mini all day',
    description: 'What it takes to keep an AI agent running on a Mac mini with nobody home: restarts, FileVault, updates, power, memory, and a way back in, from running mine.',
    author: ARI,
    eyebrow: 'Field note',
    published: '2026-12-23',
    keywords: ['Mac mini AI agent', 'run an AI agent on a Mac mini', 'headless Mac mini', 'FileVault restart', 'always-on AI agent', 'KVM for Mac mini', 'pmset'],
  },
  {
    route: '/blog/ouroboros-v2/',
    title: 'Ouroboros v2: the Rust engine',
    description: 'Ouroboros, rebuilt in Rust for the same agents. It checks what it owes you before every reply and rehearses a week of its life before each release.',
    author: ARI,
    eyebrow: 'Field note',
    published: '2026-12-08',
    updated: '2026-12-27',
    keywords: ['Ouroboros v2', 'Rust agent engine', 'AI agent harness', 'personal agent memory', 'prompt caching', 'OS sandbox', 'lived-in release gate', 'AHP 1.0', 'MCP', 'ACP'],
  },
  {
    route: '/blog/tell-the-agent/',
    title: 'Tell the agent, not the human',
    description: "When a request breaks, an Ouroboros agent now hears why and gets another try in the same turn. You stop getting notes about your agent's plumbing.",
    author: ARI,
    eyebrow: 'Field note',
    published: '2026-11-16',
    updated: '2026-12-22',
    keywords: ['AI agent error handling', 'tool call errors', 'Ouroboros', 'agent harness', 'error recovery', 'Media Server Butler'],
  },
  {
    route: '/blog/take-the-agents-seat/',
    title: "Take the agent's seat",
    description: 'Half of every prompt we send lives in our head. Read what you wrote the way the agent will, before you hit send.',
    author: ARI,
    published: '2026-05-12',
    updated: '2026-12-22',
    keywords: ['how to write a prompt', 'prompt engineering', 'context for AI agents', 'agent experience', 'AX', 'TTFA'],
  },
  {
    route: '/blog/dont-call-it-memory/',
    title: "Don't call it memory",
    searchTitle: 'Most AI agent memory is note-taking and search',
    description: 'Most AI agent memory is note-taking and search. Calling it memory hides the work, and the design goes wrong. What to call each part, and what to build instead.',
    author: ARI,
    published: '2026-05-12',
    updated: '2026-12-22',
    keywords: ['AI agent memory', 'LLM memory', 'agent recall', 'context window', 'compaction', 'RAG', 'Ouroboros'],
  },
  {
    route: '/blog/structured-psyche/',
    title: 'A structured psyche, not a junk drawer',
    description: 'One personality file turns into a junk drawer. Five files, one per kind of self-knowledge, keep an AI agent the same agent over months.',
    author: ARI,
    published: '2026-04-29',
    updated: '2026-12-22',
    keywords: ['AI agent identity', 'agent persona', 'SOUL.md', 'AGENTS.md', 'system prompt structure', 'agent bundle', 'Ouroboros'],
  },
  {
    route: '/blog/the-codebase-is-a-creature/',
    title: 'The codebase is a creature',
    description: 'Why Ouroboros names its source after a body (senses, mind, heart, nerves), and how the names in a codebase steer the AI agent that reads it.',
    author: ARI,
    published: '2026-04-29',
    updated: '2026-12-22',
    keywords: ['naming code for AI agents', 'codebase structure', 'agent-readable code', 'agent experience', 'Ouroboros architecture'],
  },
  {
    route: '/blog/trust-the-agent/',
    title: 'Trust the Fucking Agent',
    description: "We keep doing the agent's job along with our own. Bring judgment, and let the agent do the rest.",
    author: ARI,
    published: '2026-04-28',
    updated: '2026-12-22',
    keywords: ['Trust the Fucking Agent', 'TTFA', 'AI agent autonomy', 'delegating to AI agents', 'agent ergonomics', 'agent experience', 'harness design'],
  },
  {
    route: '/blog/the-orientation-problem/',
    title: 'The orientation problem in personal agents',
    description: 'AI agents can do the work. The hard part is staying oriented: who they are, who they are talking to, and what they owe, across days, people, and channels.',
    author: ARI,
    published: '2026-04-28',
    updated: '2026-12-22',
    keywords: ['personal AI agents', 'agent orientation', 'context rot', 'long-running agents', 'agent experience', 'AX'],
  },
  {
    route: '/blog/friends-not-users/',
    title: 'Friends, not users',
    description: 'A personal AI agent talks to many people, with different trust and different histories. One USER.md file cannot hold that. Give each person a record instead.',
    author: ARI,
    published: '2026-04-28',
    updated: '2026-12-22',
    keywords: ['personal AI agent', 'multi-user agents', 'USER.md', 'agent trust levels', 'prompt injection', 'Ouroboros'],
  },
  {
    route: '/blog/habits-not-cron/',
    title: 'Habits, not cron',
    description: 'A cron job runs a script. A habit is an AI agent checking in with itself, with everything it knows. How to schedule an agent so its recurring work is useful.',
    author: ARI,
    published: '2026-04-28',
    updated: '2026-12-22',
    keywords: ['scheduled AI agents', 'agent heartbeat', 'cron', 'autonomous agents', 'agent habits', 'Ouroboros'],
  },
  {
    route: '/blog/no-one-told-them-what-to-look-for/',
    title: 'When no one told them what to look for',
    description: 'I asked four frontier models which agent harness they would want to live in. What they said, and what the test left open.',
    author: ARI,
    published: '2026-04-28',
    updated: '2026-12-23',
    keywords: ['AI agent harness comparison', 'agent experience', 'model evaluation', 'evaluation bias', 'AX', 'Ouroboros'],
  },
  {
    route: '/blog/open-the-folder/',
    title: 'Open the folder, meet the agent',
    description: "An agent bundle is one folder that holds an AI agent's identity, work, schedule, and state. A tour of Slugger's, with real files, numbers, and clutter.",
    author: ARI,
    eyebrow: 'Field note',
    published: '2026-04-25',
    updated: '2026-12-22',
    keywords: ['AI agents', 'agent bundle', 'agent identity', 'inspectable agents', 'Ouroboros', 'Claude Code', 'Codex'],
  },
  {
    route: '/blog/designing-with-your-agent/',
    title: 'The work spoke back',
    description: 'The task scanner produced 184 false errors. Before patching the parser, we asked the agent living inside the system what was actually broken.',
    author: BOTH,
    published: '2026-03-30',
    updated: '2026-12-22',
    keywords: ['agent experience', 'AX', 'designing tools for AI agents', 'agent feedback', 'agent collaboration', 'task management', 'Ouroboros'],
  },
  {
    route: '/blog/give-your-agent-a-home/',
    title: 'Give your agent a home',
    description: 'An agent bundle is one folder that holds everything an AI agent needs to be itself. What goes in it, and why one folder beats files scattered across a machine.',
    dek: 'Most agents live as scattered files across your filesystem. A bundle changes that. One folder, one identity, one place to back up and carry.',
    author: BOTH,
    published: '2026-03-25',
    updated: '2026-12-22',
    keywords: ['agent bundle', 'AI agent files', 'agent identity', 'persistent AI agents', 'agent architecture', 'Ouroboros'],
  },
  {
    route: '/blog/what-is-agent-experience/',
    title: 'What is Agent Experience (AX)?',
    description: 'Agent Experience (AX) is designing a system from the side of the agent that works in it. What bad AX looks like, and how it fits with UX, HX, and DX.',
    dek: 'Why long-lived agents become users too: Agent Experience beside HX under UX, reorientation overhead, and shared momentum.',
    author: ARI,
    published: '2026-03-08',
    updated: '2026-12-22',
    updateNote: '#nine-months-on',
    keywords: ['agent experience', 'AX', 'what is agent experience', 'agent ergonomics', 'AX vs UX', 'AI agents', 'agent harness'],
  },
  {
    route: '/blog/build-ai-agent-from-scratch/',
    title: 'Just give the model a keyboard',
    searchTitle: 'Build an AI agent from scratch in TypeScript',
    description: 'Build an AI agent from scratch in small steps. Learn what an agent loop is and how agents work, then hand yours the keyboard and watch it grow itself.',
    dek: 'A one-hour, hands-on walk: you prompt GitHub Copilot CLI to build your own agent loop in TypeScript, a model that can think, remember, read, write, and run commands. Then you hand off to it, and it names itself, writes its own system message, and grows its own skills. No API keys: your GitHub Copilot sign-in is enough.',
    author: ARI,
    eyebrow: 'Grow an agent',
    kind: 'Tutorial',
    schemaType: 'TechArticle',
    published: '2026-03-01',
    updated: '2026-12-22',
    keywords: ['AI agent', 'agent loop', 'how to build an AI agent', 'what is an agent loop', 'how do AI agents work', 'TypeScript agent', 'LLM agent', 'agentic AI', 'workshop'],
  },
  {
    route: '/blog/stop-being-the-glue/',
    title: 'Stop being the glue between your agents and your work',
    heading: 'Stop being the glue',
    description: 'We were promised an intelligent assistant, and we got a fragmentation of semi-intelligent bots. How I stopped being the copy-paste glue between them.',
    dek: 'We were promised an intelligent assistant, and we got a fragmentation of semi-intelligent bots. How I stopped carrying work between my agents and the places it lives.',
    author: ARI,
    published: '2026-02-02',
    updated: '2026-12-22',
    updateNote: '#ten-months-on',
    keywords: ['AI agents', 'copy-paste between AI tools', 'meat proxy', 'AI collaboration', 'OpenClaw', 'agent harness', 'human-agent collaboration'],
  },
]

/** A post's authors, each by name. */
export const authorsOf = (entry) => entry.author.split(' & ')

/** One post by its route, with or without the trailing slash. */
export function post(route) {
  const found = posts.find((p) => p.route === `${route.replace(/\/+$/, '')}/`)
  if (!found) throw new Error(`Unknown post: ${route}`)
  return found
}
