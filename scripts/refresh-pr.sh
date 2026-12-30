#!/usr/bin/env bash
# Proposes one refreshed file to main through one pull request, from one branch, with auto-merge on, so it
# merges when its site-checks pass. The workflow that rewrote the file runs this right after, in its checkout
# of main. The checkout's git credentials and GH_TOKEN are both the Ouro Merge Keeper app's;
# .github/workflows/refresh-ouromd-release.yml says why it isn't the workflow's own token.
#
#   bash scripts/refresh-pr.sh ouromd   # public/ouro-md/stable.json, from scripts/refresh-ouromd-release.mjs
#   bash scripts/refresh-pr.sh status   # src/data/status.json, from scripts/refresh-status.mjs
#
#   - main already has what the file says: an open refresh pull request is closed and its branch deleted.
#   - Otherwise the change is committed on top of main and force-pushed to the branch, unless the branch
#     already holds that exact tree: pushing it again would only restart the pull request's checks.
#     The pull request is opened, or retitled when it names something else (a newer change came, or an
#     earlier run stopped after its push), so changes never pile up as
#     separate pull requests. Auto-merge goes on with the title as the squash subject, and after a
#     push it goes off and on again, so it names the new head and title.
#
# Every gh call goes through gh_retry (scripts/gh-retry.sh). tests/refresh-pr.test.mjs runs this
# script against a local git remote and a fake gh.

set -euo pipefail
# shellcheck source=scripts/gh-retry.sh
source "$(dirname "${BASH_SOURCE[0]}")/gh-retry.sh"

summary=${GITHUB_STEP_SUMMARY:-/dev/null}
run="${GITHUB_WORKFLOW:-A local run} (run ${GITHUB_RUN_ID:-local})"
merges="Auto-merge is on: this merges when site-checks passes, and the merge deploys it."

case "${1:-}" in
  ouromd)
    branch=ouromd-refresh/latest
    file=public/ouro-md/stable.json
    version=$(node -p "require('./$file').version")
    what="v$version"
    current="main already points the Ouro MD download at $what"
    title="Point the Ouro MD download at $what"
    body="Ouro MD $what is its latest release: $(node -p "require('./$file').releaseURL"). $run rewrote $file from it, so the download page offers it. $merges A newer release updates this pull request instead of opening another."
    ;;
  status)
    branch=status-refresh/latest
    file=src/data/status.json
    what=$(node -p "Object.entries(require('./$file')).map(([id, s]) => id + ' ' + (s.label ?? (s.maintenance ? 'in maintenance' : 'not in maintenance'))).join(', ')")
    current="main already has each project's status ($what)"
    title="Say what each project's README says about its status"
    body="The projects' READMEs now say: $what. $run rewrote $file from them, so every page that names a status follows. $merges A newer change updates this pull request instead of opening another."
    ;;
  *) echo "usage: refresh-pr.sh ouromd|status" >&2; exit 2 ;;
esac

say() { echo "$1" | tee -a "$summary"; }
open_pr() { gh_retry gh pr list --head "$branch" --base main --state open --json number --jq '.[0].number // empty'; }

if git diff --quiet HEAD -- "$file"; then
  number=$(open_pr)
  if [ -n "$number" ]; then
    gh_retry gh pr close "$number" --delete-branch --comment "$current, so this pull request isn't needed." > /dev/null
    say "$current, so #$number is closed."
  else
    say "$current."
  fi
  exit 0
fi

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git switch -q -C "$branch"
git add "$file"
git commit -q -m "$title"

if git fetch -q --depth=1 origin "refs/heads/$branch" 2> /dev/null && git diff --quiet FETCH_HEAD HEAD; then
  sha=$(git rev-parse FETCH_HEAD)
  pushed=false
else
  git push -q --force origin "HEAD:refs/heads/$branch"
  sha=$(git rev-parse HEAD)
  pushed=true
fi

number=$(open_pr)
if [ -z "$number" ]; then
  url=$(gh_retry gh pr create --base main --head "$branch" --title "$title" --body "$body")
  number=${url##*/}
elif [ "$pushed" = true ] || [ "$(gh_retry gh pr view "$number" --json title --jq .title)" != "$title" ]; then
  gh_retry gh pr edit "$number" --title "$title" --body "$body" > /dev/null
fi
[[ "$number" =~ ^[0-9]+$ ]] || { echo "::error::No pull request number for $branch (got '$number')."; exit 1; }

# An explicit squash message: GitHub's default credits the commit's bot author in a Co-authored-by line,
# which the org ruleset on main refuses.
subject="$title (#$number)"
armed=$(gh_retry gh pr view "$number" --json autoMergeRequest --jq '.autoMergeRequest.commitHeadline // empty')
if [ "$pushed" = true ] || [ "$armed" != "$subject" ]; then
  if [ -n "$armed" ]; then gh_retry gh pr merge "$number" --disable-auto > /dev/null; fi
  if ! gh_retry gh pr merge "$number" --auto --squash --match-head-commit "$sha" --subject "$subject" --body "$body"; then
    # GitHub sometimes answers the request with an error and turns auto-merge on all the same.
    state=$(gh_retry gh pr view "$number" --json state,autoMergeRequest --jq 'if .state == "MERGED" or .autoMergeRequest != null then "on" else "off" end')
    [ "$state" = on ] || { echo "::error::Could not turn auto-merge on for #$number ($branch at $sha)."; exit 1; }
  fi
fi

if [ "$pushed" = true ]; then
  say "Pushed $what to $branch ($sha). #$number merges when site-checks passes."
else
  say "$branch already holds $what on main ($sha). #$number merges when site-checks passes."
fi
