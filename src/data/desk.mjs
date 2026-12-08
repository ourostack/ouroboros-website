// The words and sample desk behind Desk's page (src/pages/desk.astro, served at
// desk.ouroboros.bot). One place, so the page, its islands and the tests read the same lines.
//
// The sample desk is the one the playback already shows (DeskPlayback.astro): Spoonjoy's recipe
// import, Ouro MD's print preview, mendelow.me's hero and an App Store build waiting on review.
// Its cards follow Desk's real task.md format (plugins/desk/skills/task-card-format in
// ourostack/desk); the tracks, dates and steps are a dramatization.
import { deskSetupUrl } from './principles.mjs'

/** How to install Desk, one tab per host. `status` is a readiness id (src/data/readiness.mjs). */
export const installs = [
  {
    value: 'any',
    label: 'Any agent',
    title: 'Give your agent',
    code: `${deskSetupUrl}\nset this up`,
    note: 'Paste this into the agent you already use. It reads the setup guide, asks you one question, and sets up the rest.',
  },
  {
    value: 'claude',
    label: 'Claude Code',
    title: 'In a terminal',
    code: 'claude plugin marketplace add ourostack/desk\nclaude plugin install desk@ourostack',
    note: 'Then start a new session. Desk finds your desk, or offers to make one.',
  },
  {
    value: 'copilot',
    label: 'Copilot CLI',
    title: 'In a terminal',
    code: 'copilot plugin marketplace add ourostack/desk\ncopilot plugin install desk@ourostack',
    note: 'Then start Copilot with copilot --agent desk:worker.',
  },
  {
    value: 'openclaw',
    label: 'OpenClaw',
    title: 'In a terminal',
    code: 'openclaw plugins install desk --marketplace ourostack/desk',
    note: "Experimental. Desk ships a native OpenClaw plugin, and we haven't tested this install end to end yet.",
  },
]

const card = ({ title, status, track, created, updated, extra = '', heading, next, body = '' }) =>
  `---\nschema_version: 1\ntitle: "${title}"\nstatus: ${status}\ncreated: "${created}"\nupdated: "${updated}"\ntrack: ${track}${extra}\n---\n\n# ${heading}\n\n**Next step:** ${next}\n${body}`

/** The board: Desk's statuses in order, and the sample cards in each. */
export const board = [
  {
    status: 'drafting',
    label: 'Drafting',
    tasks: [
      {
        id: 'spoonjoy/meal-planner', heading: 'Plan a week of dinners',
        file: card({ title: 'meal-planner', status: 'drafting', track: 'spoonjoy', created: '2026-12-08T07:40:00Z', updated: '2026-12-08T07:40:00Z', heading: 'Plan a week of dinners', next: 'agree with Ari what a plan holds.' }),
      },
    ],
  },
  {
    status: 'processing',
    label: 'Processing',
    tasks: [
      {
        id: 'spoonjoy/recipe-import', heading: 'Import recipes from the old site', next: 'run the three test recipes',
        file: card({
          title: 'recipe-import', status: 'processing', track: 'spoonjoy', created: '2026-12-07T21:14:00Z', updated: '2026-12-08T08:02:00Z',
          extra: '\nrequester: "ari"\nvalidator: "ari"', heading: 'Import recipes from the old site', next: 'run the three test recipes.',
          body: '\n## Done when\n\n- Every recipe on the old site opens in Spoonjoy, photos and all.\n- The three test recipes match their originals.\n\n## Progress log\n\n- 2026-12-07: planned with Ari in Claude Code. He said go.\n- 2026-12-08: picked up in Copilot CLI on the Mac mini.\n',
        }),
      },
      {
        id: 'ouro-md/print-preview', heading: 'Print preview', next: 'check margins on A4 and Letter',
        file: card({ title: 'print-preview', status: 'processing', track: 'ouro-md', created: '2026-12-05T16:20:00Z', updated: '2026-12-07T18:45:00Z', heading: 'Print preview', next: 'check margins on A4 and Letter.' }),
      },
    ],
  },
  {
    status: 'blocked',
    label: 'Blocked',
    tasks: [
      {
        id: 'spoonjoy/app-store', heading: 'Ship to the App Store', blocker: 'waiting on App Review',
        file: card({ title: 'app-store', status: 'blocked', track: 'spoonjoy', created: '2026-12-01T10:00:00Z', updated: '2026-12-06T09:30:00Z', heading: 'Ship to the App Store', next: 'answer App Review if they ask anything.', body: '\n## Blocker\n\nWaiting on App Review since December 6.\n' }),
      },
    ],
  },
  {
    status: 'validating',
    label: 'Validating',
    tasks: [
      {
        id: 'mendelow-me/hero', heading: 'A new hero for mendelow.me', next: "waiting on Ari's review",
        file: card({ title: 'hero', status: 'validating', track: 'mendelow-me', created: '2026-12-03T12:00:00Z', updated: '2026-12-07T22:10:00Z', heading: 'A new hero for mendelow.me', next: "waiting on Ari's review of the preview." }),
      },
    ],
  },
  {
    status: 'done',
    label: 'Done',
    tasks: [
      {
        id: 'spoonjoy/shopping-list', heading: 'Shopping list from a recipe',
        file: card({
          title: 'shopping-list', status: 'done', track: 'spoonjoy', created: '2026-11-28T09:00:00Z', updated: '2026-12-02T17:05:00Z',
          extra: '\nevidence:\n  kind: commit\n  ref: 3f2c9a1', heading: 'Shopping list from a recipe', next: 'none. Ari accepted it on December 2.',
        }),
      },
    ],
  },
]

/** The report that ends a job, in the shape Desk's stop hook checks (hooks/lib/delivery-stop.cjs). */
export const signoff = 'Asked: Import the recipes from the old site.\nDelivered: All 212 recipes open in Spoonjoy, photos and all, and the three test recipes match their originals (npm test, exit 0, commit 8c41d07).\nAccept or send back?'

/** Crew: one repository, a desk each, and the shared folders. */
export const crewPeople = ['Maya', 'Theo', 'Ari']

export const crewTree = [
  { path: '_shared/landscape/', kind: 'shared', note: 'Facts the team relies on' },
  { path: '_shared/decisions/', kind: 'shared', note: 'What the team agreed' },
  { path: '_shared/tracks/', kind: 'shared', note: 'Work several people share' },
  ...crewPeople.map((person) => ({ path: `desks/${person.toLowerCase()}/`, kind: 'desk', person, note: `${person}'s work and views` })),
]

/** Three questions, each answered from the place that holds that kind of answer. */
export const crewAnswers = [
  { ask: 'When does the venue open?', kind: 'A fact', from: '_shared/landscape/venue.md', answer: 'Doors at 6pm.' },
  { ask: 'What does Theo think of the launch date?', kind: "Theo's view", from: 'desks/theo/notes/launch.md', answer: "He'd rather wait a week for the print run." },
  { ask: 'What did we decide?', kind: 'Agreed', from: '_shared/decisions/2026-11-30-launch-date.md', answer: 'Launch on December 12.' },
]

/** The decision the twin shows: one file, read as a page and as Markdown. */
export const decision = {
  path: '_shared/decisions/2026-11-30-launch-date.md',
  title: 'Launch on December 12',
  date: 'November 30, 2026',
  by: 'Maya, Theo and Ari',
  status: 'Agreed',
  body: [
    'We launch on Friday, December 12, with the printed menus.',
    'Theo asked for a week more for the print run. The printer confirmed a December 10 delivery, so we keep the date.',
  ],
  supersedes: 'December 5',
}

export const decisionFile = `---
title: Launch on December 12
date: 2026-11-30
status: agreed
decided_by: [maya, theo, ari]
supersedes: launch on December 5
---

We launch on Friday, December 12, with the printed menus.

Theo asked for a week more for the print run. The printer
confirmed a December 10 delivery, so we keep the date.
`

// The last change to the file, as git shows it, with its colours (Ouro HX's CodeBlock reads them).
const red = (s) => `\u001b[31m${s}\u001b[0m`
const green = (s) => `\u001b[32m${s}\u001b[0m`
const dim = (s) => `\u001b[2m${s}\u001b[0m`
export const decisionDiff = [
  dim('commit 5d0e2b7  Maya, November 30'),
  dim('    Keep December 12: the printer confirmed'),
  '',
  dim('@@ -9,2 +9,2 @@'),
  red('-Theo asked for a week more for the print run. We may'),
  red('-move the date once the printer confirms.'),
  green('+Theo asked for a week more for the print run. The printer'),
  green('+confirmed a December 10 delivery, so we keep the date.'),
].join('\n')

/** The rungs from one person to a team. A rung that isn't ready to use today names its readiness id. */
export const ladder = [
  {
    title: 'On your machine',
    body: 'Plain Markdown in a Git repository on your disk. No account and no server, and Desk is open source under the MIT license.',
  },
  {
    title: 'In the harnesses you use',
    body: 'Claude Code and GitHub Copilot CLI every day, with OpenClaw and Ouroboros experimental. Desk adds nineteen tools, so your agent’s context window stays free for your work.',
  },
  {
    title: 'With your team',
    body: 'Crew turns one repository into a workspace for several people and their agents: a desk each, shared tracks, and decisions anyone can find.',
  },
  {
    status: 'desk-hosted',
    title: 'From a web chat',
    body: 'Hosted Desk lets claude.ai work in your desk over MCP. It works from your own Git repository, so you can leave whenever you like.',
  },
]
