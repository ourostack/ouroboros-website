# Runs a gh command again when GitHub answers with a rate limit or a server error, and fails at once on anything else.
# sync-brand.yml makes every gh call through it: a secondary rate limit used to fail a whole sync, which then waited
# for the next 10-minute run.
#   source scripts/gh-retry.sh; gh_retry gh pr list --head brand-sync
# GH_RETRY_TRIES (default 6) and GH_RETRY_SLEEP (seconds before the first retry, default 20, doubling) tune it.
# A spent hourly allowance comes back only at its reset, long after those tries. With GH_RETRY_RESET_WAIT set to the most
# seconds to wait for that (default 0, never), it sleeps until the reset GitHub reports and then tries again (#1057).
gh_reset_wait() {
  local most="${GH_RETRY_RESET_WAIT:-0}" reset left
  [ "$most" -gt 0 ] && grep -qiE 'API rate limit (already )?exceeded' "$1" || return 1
  # Asking for the rate limit costs nothing and works when the allowance is spent.
  reset=$(gh api rate_limit --jq '[.resources.core, .resources.graphql | select(.remaining == 0) | .reset] | max // empty' 2> /dev/null) || return 1
  [[ "$reset" =~ ^[0-9]+$ ]] || return 1
  left=$((reset - $(date +%s) + 2))
  [ "$left" -gt 0 ] && [ "$left" -le "$most" ] || return 1
  echo "$left"
}
gh_retry() {
  local tries="${GH_RETRY_TRIES:-6}" wait="${GH_RETRY_SLEEP:-20}" n=1 err out status left
  err=$(mktemp)
  while :; do
    out=$("$@" 2>"$err") && status=0 || status=$?
    if [ "$status" -eq 0 ]; then
      cat "$err" >&2
      rm -f "$err"
      printf '%s' "$out"
      [ -z "$out" ] || printf '\n'
      return 0
    fi
    cat "$err" >&2
    if [ "$n" -ge "$tries" ] || ! grep -qiE 'rate limit|abuse|secondary|HTTP 5[0-9][0-9]|timed out|timeout|connection (reset|refused)|EOF|temporarily' "$err"; then
      rm -f "$err"
      return "$status"
    fi
    if left=$(gh_reset_wait "$err"); then
      echo "gh_retry: the hourly allowance is spent, trying again at its reset in ${left}s" >&2
      sleep "$left"
    else
      echo "gh_retry: try $n of $tries failed, trying again in ${wait}s" >&2
      sleep "$wait"
      wait=$((wait * 2))
    fi
    n=$((n + 1))
  done
}
