import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// Runs the real installer with macOS's own tools and the network replaced by
// stand-ins, so it runs anywhere.
const installer = fs.readFileSync(new URL('../public/ouro-md-install.sh', import.meta.url), 'utf8')
const zip = 'the app, zipped'
const sha256 = createHash('sha256').update(zip).digest('hex')

function install({ githubLatest = 'v1.2.3', stable = 'v1.2.2', bashrc = '' } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ouro-md-install-'))
  const bin = path.join(root, 'bin')
  const home = path.join(root, 'home')
  fs.mkdirSync(bin)
  fs.mkdirSync(home)
  // A folder in the startup file's place can't be written to, even by root.
  if (bashrc === null) fs.mkdirSync(path.join(home, '.bashrc'))
  else fs.writeFileSync(path.join(home, '.bashrc'), bashrc)
  fs.writeFileSync(path.join(home, 'addon.sh'), "alias md='mkdir -p'\n")
  const tool = (name, body) => fs.writeFileSync(path.join(bin, name), `#!/bin/bash\n${body}\n`, { mode: 0o755 })
  tool('uname', 'echo Darwin')
  tool('xattr', 'exit 0')
  tool('codesign', 'exit 0')
  tool('PlistBuddy', `case "$2" in *Version*) cat "$OURO_TEST_ROOT/version" ;; *) echo bot.ouro.md ;; esac`)
  tool('ditto', `if [ "$1" = -x ]; then mkdir -p "$4/Ouro MD.app/Contents"; : > "$4/Ouro MD.app/Contents/Info.plist"; else cp -R "$1" "$2"; fi`)
  tool('curl', `
url=; out=
while [ $# -gt 0 ]; do
  case "$1" in -o) out="$2"; shift ;; -w) shift ;; https://*) url="$1" ;; esac
  shift
done
echo "$url" >> "$OURO_TEST_ROOT/asked"
version="\${url##*/Ouro-MD-}"; version="\${version%.zip}"; version="\${version%.manifest.json}"
case "$url" in
  */releases/latest) [ -n "$OURO_TEST_LATEST" ] || { echo 'curl: (6) Could not resolve host: github.com' >&2; exit 6; }; printf 'https://github.com/ourostack/ouro-md/releases/tag/%s' "$OURO_TEST_LATEST" ;;
  */stable.json) [ -n "$OURO_TEST_STABLE" ] || exit 22; printf '{\\n  "releaseTag": "%s"\\n}\\n' "$OURO_TEST_STABLE" ;;
  */releases/download/*.zip) printf '%s' "$version" > "$OURO_TEST_ROOT/version"; printf '%s' '${zip}' > "$out" ;;
  */releases/download/*.manifest.json) printf '{"version": "%s", "bundleIdentifier": "bot.ouro.md", "sha256": "${sha256}"}' "$version" ;;
  *) exit 22 ;;
esac`)
  const script = installer
    .replaceAll('/usr/libexec/PlistBuddy', 'PlistBuddy')
    .replaceAll('/usr/bin/codesign', 'codesign')
    .replace(/\/System\/Library\/\S+\/lsregister/, 'true')
  const run = spawnSync('bash', {
    input: script,
    encoding: 'utf8',
    env: {
      PATH: `${bin}:${process.env.PATH}`, HOME: home, SHELL: '/bin/bash', TMPDIR: root, OURO_MD_NO_OPEN: '1',
      OURO_MD_INSTALL_DIR: path.join(root, 'Applications'),
      OURO_TEST_ROOT: root, OURO_TEST_LATEST: githubLatest, OURO_TEST_STABLE: stable,
    },
  })
  const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
  const result = {
    status: run.status, stdout: run.stdout, stderr: run.stderr, asked: read('asked'), bashrc: bashrc === null ? null : read('home/.bashrc'),
    installed: fs.existsSync(path.join(root, 'Applications/Ouro MD.app')),
  }
  fs.rmSync(root, { recursive: true, force: true })
  return result
}

const alias = `alias md='open -a "Ouro MD"'`

test('installs the newest release without the GitHub API, and adds md', () => {
  const run = install()
  assert.equal(run.status, 0, run.stderr)
  assert.ok(run.installed)
  assert.match(run.stdout, /Installed Ouro MD 1\.2\.3/)
  assert.doesNotMatch(run.asked, /api\.github\.com/)
  assert.ok(run.bashrc.includes(alias))
  assert.match(run.stdout, /md some-file\.md/)
})

test("installs the site's recorded release when GitHub's latest page doesn't answer", () => {
  const run = install({ githubLatest: '' })
  assert.equal(run.status, 0, run.stderr)
  assert.match(run.stdout, /Installed Ouro MD 1\.2\.2/)
})

test('says what to do when no release can be found', () => {
  const run = install({ githubLatest: '', stable: '' })
  assert.equal(run.status, 1)
  assert.ok(!run.installed)
  assert.match(run.stderr, /Could not resolve host: github\.com/)
  assert.match(run.stderr, /Try again in a few minutes, or use the Download button on https:\/\/ouroboros\.bot\/ouro-md\/\./)
})

for (const [where, bashrc] of [
  ['an alias in a file the shell loads', '. ~/addon.sh\n'],
  ['a function', 'md() { mkdir -p "$1"; }\n'],
]) {
  test(`leaves an md that is ${where} alone, and says so`, () => {
    const run = install({ bashrc })
    assert.equal(run.status, 0, run.stderr)
    assert.equal(run.bashrc, bashrc)
    assert.match(run.stderr, /already has an 'md' command/)
    assert.doesNotMatch(run.stdout, /md some-file\.md   \(/)
  })
}

test('leaves an md alias in the startup file itself alone, and adds its own only once', () => {
  const theirs = "alias md='glow'\n"
  assert.equal(install({ bashrc: theirs }).bashrc, theirs)
  const again = install({ bashrc: `${alias}\n` })
  assert.equal(again.bashrc, `${alias}\n`)
  assert.match(again.stdout, /already set/)
})

test('a commented-out alias does not count as set', () => {
  const run = install({ bashrc: `# ${alias}\n` })
  assert.ok(run.bashrc.endsWith(`\n${alias}\n`), run.bashrc)
})

test('finishes when the startup file cannot be written', () => {
  const run = install({ bashrc: null })
  assert.equal(run.status, 0, run.stderr)
  assert.match(run.stderr, /Couldn't write to ~\/\.bashrc/)
  assert.match(run.stdout, /Next:/)
})

test("adds nothing when the shell's startup stops the check", () => {
  const bashrc = 'exit 0\n'
  const run = install({ bashrc })
  assert.equal(run.status, 0, run.stderr)
  assert.equal(run.bashrc, bashrc)
  assert.ok(run.stderr.includes(alias), 'It shows the line to add')
})
