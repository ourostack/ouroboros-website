#!/usr/bin/env bash
# Proposes the refreshed public/ouro-md/stable.json to main through one pull request, from one branch,
# ouromd-refresh/latest, with auto-merge on, so it merges when its site-checks pass.
# .github/workflows/refresh-ouromd-release.yml runs it in a checkout of main right after
# scripts/refresh-ouromd-release.mjs rewrote the file. The checkout's git credentials and GH_TOKEN are
# both the Ouro Merge Keeper app's; the workflow says why it isn't the workflow's own token.
#
#   - main already names the newest release: an open refresh pull request is closed and its branch deleted.
#   - Otherwise the change is committed on top of main and force-pushed to the branch, unless the branch
#     already holds that exact tree: pushing it again would only restart the pull request's checks.
#     The pull request is opened, or retitled when it names another release (a newer one came, or an
#     earlier run stopped after its push), so releases never pile up as
#     separate pull requests. Auto-merge goes on with the title as the squash subject, and after a
#     push it goes off and on again, so it names the new head and title.
#
# Every gh call goes through gh_retry (scripts/gh-retry.sh). tests/ouromd-refresh.test.mjs runs this
# script against a local git remote and a fake gh.
#   bash scripts/ouromd-refresh-pr.sh

set -euo pipefail
# shellcheck source=scripts/gh-retry.sh
source "$(dirname "${BASH_SOURCE[0]}")/gh-retry.sh"

branch=ouromd-refresh/latest
file=public/ouro-md/stable.json
summary=${GITHUB_STEP_SUMMARY:-/dev/null}
version=$(node -p "require('./$file').version")
release=$(node -p "require('./$file').releaseURL")

say() { echo "$1" | tee -a "$summary"; }
open_pr() { gh_retry gh pr list --head "$branch" --base main --state open --json number --jq '.[0].number // empty'; }

if git diff --quiet HEAD -- "$file"; then
  number=$(open_pr)
  if [ -n "$number" ]; then
    gh_retry gh pr close "$number" --delete-branch --comment "main already points the Ouro MD download at v$version, so this pull request isn't needed." > /dev/null
    say "main already points the Ouro MD download at v$version, so #$number is closed."
  else
    say "main already points the Ouro MD download at v$version."
  fi
  exit 0
fi

title="Point the Ouro MD download at v$version"
body="Ouro MD v$version is its latest release: $release. ${GITHUB_WORKFLOW:-Refresh Ouro MD release metadata} (run ${GITHUB_RUN_ID:-local}) rewrote $file from it, so the download page offers it. Auto-merge is on: this merges when site-checks passes, and the merge deploys it. A newer release updates this pull request instead of opening another."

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
  say "Pushed v$version to $branch ($sha). #$number merges when site-checks passes."
else
  say "$branch already holds v$version on main ($sha). #$number merges when site-checks passes."
fi
