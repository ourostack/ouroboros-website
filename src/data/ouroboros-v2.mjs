// The Ouroboros v2 Rust engine's current pre-release, the numbers pages cite from it
// and the commands that try it, in one place, so a new release changes this file and
// nothing else.
//
// Sources, all in ourostack/ouroboros:
// - v2-alpha.11 (commit d52ee7e): its release run passed the strict lived-in gate
//   (engine/tools/lived-in, scenarios A-H) on aarch64-apple-darwin and
//   x86_64-unknown-linux-gnu before packaging. Its archives for macOS, Linux and
//   Windows carry ouro-v2 and seven sense binaries; the companion apps build from source.
// - rust-v2-sim on that commit (push to main, Linux x86_64 release build):
//   ouro-eval bench cold start p95 17.33 ms, idle daemon RSS 12.74 MB with three
//   senses connected; ouro-eval 11 benchmarks, 102 assertions; ouro-sim 9
//   scenarios at 400 seeds.
// - ouro-v2 help --json: every command's --bundle defaults to the current folder, so
//   the commands run from inside the bundle. chat stays last: it reads the terminal,
//   so any line pasted after it would become a message.
export const v2Release = {
  tag: 'v2-alpha.11',
  url: 'https://github.com/ourostack/ouroboros/releases/tag/v2-alpha.11',
}

// Each value keeps its number beside its unit with a no-break space. The pages balance the notes (text-wrap: balance),
// so none ends on one word alone at 390px (Ouro check's lone-word rule). A no-break space between a note's last two
// words did that too, but broke the word in a post's 320px column, which is narrower than the pair.
export const v2Stats = [
  { value: '17\u00a0ms', label: 'Cold start', note: '95th percentile, measured in CI on Linux.' },
  { value: '12.7\u00a0MB', label: 'Idle memory', note: 'The daemon at rest with three senses connected, in the same CI run.' },
  { value: '102', label: 'Behavior checks', note: 'Across 11 benchmarks, from prompt-cache stability to secret redaction.' },
  { value: '8 / 8', label: 'Scenarios passed', note: 'A synthetic week on the real binaries, run on macOS and Linux before this release was packaged.' },
]

export const v2Commands = `cd ~/AgentBundles/your-agent.ouro
ouro-v2 doctor
ouro-v2 migrate-arc
ouro-v2 up
ouro-v2 chat`
