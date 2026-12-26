#!/usr/bin/env bash
# Works through the ready-for-agent GitHub issues in blocking order, one fresh headless Claude session per ticket.
# This script picks and closes the tickets; the session only implements and commits. Nothing is pushed.
# Runs on the subscription: when the usage limit hits, it sleeps until the reset and retries the same ticket.
# Usage: caffeinate -i scripts/run-tickets.sh   (env: MAX_TICKETS, BRANCH, MODEL, TIMEOUT_S, RESUME)
# RESUME=1 starts on a dirty tree: the first run continues the uncommitted work of the interrupted ticket.
set -euo pipefail

cd "$(dirname "$0")/.."
MAX_TICKETS="${MAX_TICKETS:-20}"
BRANCH="${BRANCH:-agent/flip7-tracker}"
MODEL="${MODEL:-sonnet}"
TIMEOUT_S="${TIMEOUT_S:-5400}"
LOG_DIR=".agent-runs"

# Read once: a run must not change the rules for the next one. The deny list guards against slips only;
# allowed commands such as node can still do anything the user can.
prompt="$(cat scripts/ticket-run-prompt.md)"
settings="$(cat scripts/ticket-run.settings.json)"

die() { echo "$*" >&2; exit 1; }

# Lowest open, unblocked ready-for-agent issue. Skips specs (they have sub-issues) and pull requests.
# Only issues written by the repo owner: the repo is public and the text drives an unattended agent.
next_ticket() {
  gh api --paginate 'repos/{owner}/{repo}/issues?state=open&labels=ready-for-agent&per_page=100' |
    jq -rs --argjson finished "[$finished]" 'add // [] | map(select(.pull_request == null and .author_association == "OWNER"
      and (.number | IN($finished[]) | not) and .sub_issues_summary.total == 0 and .issue_dependencies_summary.blocked_by == 0))
      | sort_by(.number) | first // empty | [.number, .html_url, .title] | @tsv'
}

if [[ -n "$(git status --porcelain)" && "${RESUME:-}" != 1 ]]; then
  die "Working tree not clean; commit or stash first (or RESUME=1 to continue the interrupted ticket)."
fi
if git show-ref --quiet "refs/heads/$BRANCH"; then git switch -q "$BRANCH"; else git switch -q -c "$BRANCH"; fi
mkdir -p "$LOG_DIR"

done_count=0
finished="" # tickets closed in this run, comma-separated
while ((done_count < MAX_TICKETS)); do
  ticket="$(next_ticket)"
  # GitHub's list lags behind a close, so a just unblocked ticket can take a moment to show up.
  for _ in 1 2 3 4 5 6; do
    [[ -z "$ticket" && -n "$finished" ]] || break
    sleep 10
    ticket="$(next_ticket)"
  done
  [[ -n "$ticket" ]] || { echo "No unblocked ready-for-agent ticket left."; exit 0; }
  IFS=$'\t' read -r number url title <<<"$ticket"
  log="$LOG_DIR/$(date +%Y%m%d-%H%M%S)-$number.json"
  echo "[$(date +%T)] #$number $title → $log"

  status=0
  # The timeout keeps a hung run (e.g. waiting for a signing prompt) from blocking the night.
  timeout "$TIMEOUT_S" mise exec -- \
    claude -p "/mattpocock-skills:implement $url" \
      --append-system-prompt "$prompt" \
      --model "$MODEL" \
      --settings "$settings" \
      --permission-mode dontAsk \
      --output-format json </dev/null >"$log" 2>&1 || status=$?
  # Tools may print to stderr before the JSON line, so parse only that line.
  result="$(grep '^{' "$log" | tail -1 | jq -r '.result // empty' 2>/dev/null | grep '^RESULT:' | tail -1 || true)"

  if [[ -z "$result" ]]; then
    # No RESULT line: the run was cut off. Usage limit → wait for the reset, then retry the same ticket.
    wait_s="$(python3 -I scripts/limit_wait.py "$log")"
    [[ -n "$wait_s" ]] || die "Run ended without RESULT (exit $status); see $log"
    echo "  usage limit; sleeping ${wait_s}s until $(date -r $(($(date +%s) + wait_s)) +%T), then retrying"
    sleep "$wait_s"
    continue
  fi

  echo "  $result"
  if [[ "$result" != "RESULT: DONE" ]]; then
    # Public repo: the agent's own words stay in the local log.
    gh issue comment "$number" --body "Unattended run stopped; the reason is in the local log." >/dev/null
    die "Stopping at #$number; fix the cause, then restart with RESUME=1."
  fi
  # Trust, but verify: committed, clean and green before the ticket closes and unblocks others.
  [[ -z "$(git status --porcelain)" ]] || die "Run reported DONE but left uncommitted changes."
  commit="$(git log -1 --format=%h --fixed-strings --grep="(#$number)")"
  [[ -n "$commit" ]] || die "Run reported DONE but no commit mentions (#$number)."
  mise exec -- npm run check >"${log%.json}-check.log" 2>&1 || die "npm run check fails after #$number; see ${log%.json}-check.log"

  gh issue close "$number" --comment "Implemented by an unattended run in $commit on branch \`$BRANCH\` (not pushed yet)." >/dev/null
  finished="${finished:+$finished,}$number"
  done_count=$((done_count + 1))
done
echo "Reached MAX_TICKETS=$MAX_TICKETS."
