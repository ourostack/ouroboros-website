// The Ouroboros v2 Rust engine: the state it is in, where its releases are, the numbers
// pages cite and the commands that move an agent to it, all in one place.
//
// The state's word is the harness's label in readiness.mjs, and what it means is the
// block between the v2-state markers in ourostack/ouroboros's README.md, which every v2
// release page also opens with. When v2 leaves beta, change those two, and v2Meaning here; the tests read both from here.
//
// Sources for the numbers, all in ourostack/ouroboros at v2-2.0.7 (commit c1fcb4cab):
// - its release run (52141508979) passed the strict lived-in gate (engine/tools/lived-in),
//   25 of 25, on aarch64-apple-darwin and x86_64-unknown-linux-gnu before packaging.
// - rust-v2-sim (run 52141509017, Linux x86_64 release build): ouro-eval bench cold start
//   p95 19.23 ms, idle daemon RSS 18.57 MB with three senses connected; ouro-eval 11
//   benchmarks, 103 assertions; ouro-sim at 400 seeds.
// - ouro-v2 help --json: every command's --bundle defaults to the current folder, so
//   the commands run from inside the bundle. chat stays last: it reads the terminal,
//   so any line pasted after it would become a message.
import { labelFor } from './readiness.mjs'

export const v2State = labelFor('harness').label.toLowerCase()
export const v2Meaning = 'Our own agents run on it every day and you can go back a release if one breaks something, but commands and settings may still change, and a message to or from a busy agent can arrive late or get lost.'

// The README gets this section when ourostack/ouroboros#4200 merges. Until then this is that
// pull request's copy; afterwards, go back to https://github.com/ourostack/ouroboros#install-v2.
export const v2Install = 'https://github.com/ourostack/ouroboros/blob/5bc4d44d287a25b68bf02eeaa6f464f89308b73e/README.md#install-v2'
// Browse v2 releases; the install command updates to the newest release before use.
export const v2Releases = 'https://github.com/ourostack/ouroboros/releases?q=%22Ouroboros+v2%22&expanded=true'

// Each value keeps its number beside its unit with a no-break space. The pages balance the notes (text-wrap: balance),
// so none ends on one word alone at 390px (Ouro check's lone-word rule). A no-break space between a note's last two
// words did that too, but broke the word in a post's 320px column, which is narrower than the pair.
export const v2Stats = [
  { value: '19\u00a0ms', label: 'Cold start', note: '95th percentile on v2-2.0.7, measured in CI on Linux.' },
  { value: '18.6\u00a0MB', label: 'Idle memory', note: 'The daemon at rest with three senses connected, in the same CI run.' },
  { value: '103', label: 'Behavior checks', note: 'Across 11 benchmarks, from prompt-cache stability to secret redaction.' },
  { value: '25 / 25', label: 'Scenarios passed', note: 'A synthetic week on the real binaries, run on macOS and Linux before this release was packaged.' },
]

export const v2Commands = `cd ~/AgentBundles/your-agent.ouro
ouro-v2 doctor
ouro-v2 migrate-arc
ouro-v2 up
ouro-v2 chat`
