import { allowedLabels, labelFor } from './readiness.mjs'

// The Lab's pieces and what each one is. The status bar on every /lab/*
// page reads this map. Origin: where the method came from. Experimental: a trial of
// ours. The harness's docs carry the harness's own label. Sub-pages inherit their
// piece's status.

// "Experimental", the readiness word (src/data/readiness.mjs), so one word means one
// thing on every page (taste review r5: "Experiment" here, "Experimental" there).
const harness = labelFor('harness')
export const labStatusTones = { ...allowedLabels, Origin: 'tag-today' }

export const labPieces = [
  { route: '/lab/story', status: 'Origin' },
  { route: '/lab/how-desk-started', status: 'Origin' },
  { route: '/lab/why', status: 'Origin' },
  { route: '/lab/what-is-an-agent-harness', status: 'Origin' },
  { route: '/lab/model-reviews', status: 'Experimental' },
  { route: '/lab/docs', status: harness.label, source: harness.source },
]

/** The Lab status for a path, or null when the path is not a Lab piece. */
export function labStatusFor(pathname) {
  const path = pathname.replace(/\/+$/, '')
  const piece = labPieces.find(({ route }) => path === route || path.startsWith(`${route}/`))
  return piece ? { status: piece.status, tone: labStatusTones[piece.status], source: piece.source } : null
}

/** The harness docs under /lab/docs/, in the order the docs index shows them. */
export const labDocs = [
  '/lab/docs/getting-started',
  '/lab/docs/bundles-and-psyche',
  '/lab/docs/continuity-and-memory',
  '/lab/docs/architecture',
  '/lab/docs/tasks-and-work',
  '/lab/docs/skills-and-prompts',
]
