// Readiness: the one place a page may get a status label from.
//
// The label words are fixed. No page may call anything "stable",
// "supported" or "production-ready", because nothing we ship has earned
// those words yet. tests/readiness.test.mjs enforces both rules against this
// module and against every built page. Re-check each detail before publishing.

export const allowedLabels = {
  'Alpha': 'tag-alpha',
  'Beta': 'tag-alpha',
  'Use today': 'tag-today',
  'Experimental': 'tag-exp',
  'Not open yet': 'tag-closed',
  'Under construction': 'tag-alpha',
  'Coming soon': 'tag-exp',
}

/** @type {{ id: string, name: string, label: keyof typeof allowedLabels, detail: string }[]} */
export const readiness = [
  { id: 'desk-claude-code-macos', name: 'Claude Code on macOS', label: 'Use today', detail: 'Tested daily' },
  { id: 'desk-claude-code-linux', name: 'Claude Code on Linux', label: 'Use today', detail: 'Full test suite runs in CI' },
  { id: 'desk-claude-code-windows', name: 'Claude Code on Windows', label: 'Use today', detail: 'Full test suite runs in CI' },
  { id: 'desk-copilot-cli', name: 'GitHub Copilot CLI', label: 'Use today', detail: 'Tested daily' },
  { id: 'desk-openclaw', name: 'OpenClaw', label: 'Experimental', detail: "Ships a native OpenClaw plugin, and hasn't been proven in daily use yet" },
  { id: 'desk-codex', name: 'Codex', label: 'Experimental', detail: 'Connects through Desk’s MCP server; no native Codex plugin yet' },
  { id: 'desk-ouroboros', name: 'Ouroboros', label: 'Experimental', detail: "Loads as one of the agent's bundled plugins, and hasn't been proven in daily use yet" },
  { id: 'desk-hosted', name: 'Hosted Desk on claude.ai', label: 'Experimental', detail: 'Open to anyone, with Apple or an email address' },
  { id: 'ouro-md', name: 'Ouro MD', label: 'Use today', detail: 'macOS 15 or later' },
  { id: 'ouro-hx', name: 'Ouro UI', label: 'Use today', detail: 'For every interface you build' },
  { id: 'shepherd', name: 'Ouro Shepherd', label: 'Experimental', detail: 'Watches, messages, and archives the Copilot app’s sessions; terminals through Ouroboros' },
  { id: 'flow-review', name: 'flow-review', label: 'Experimental', detail: 'New versions are released automatically once checks pass' },
  { id: 'friends', name: 'Friends', label: 'Experimental', detail: 'On npm, and used by Ouroboros every day' },
  { id: 'butler', name: 'Butler', label: 'Alpha', detail: 'Installs on Unraid 7.2 or newer with one script' },
  { id: 'housesitter', name: 'housesitter', label: 'Experimental', detail: 'Unlocked FileVault on a real Mac mini, hands-off' },
  { id: 'harness', name: 'The Ouroboros harness', label: 'Beta', detail: 'Our Agent Experience lab' },
  { id: 'factory', name: 'The factory', label: 'Under construction', detail: 'Dashboard and method in development' },
]

export function entry(id) {
  const found = readiness.find((item) => item.id === id)
  if (!found) throw new Error(`Unknown readiness id: ${id}`)
  return found
}

export function labelFor(id) {
  const { label } = entry(id)
  return { label, tone: allowedLabels[label] }
}

export const deskHosts = readiness.filter((item) => item.id.startsWith('desk-'))
