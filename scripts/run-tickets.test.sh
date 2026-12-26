#!/usr/bin/env bash
# Runs run-tickets.sh in a throwaway repo with fake gh, claude and npm; touches no real tickets.
# shellcheck disable=SC2016 # the fakes expand their variables themselves
set -euo pipefail
src="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/bin"
export FAKE="$tmp" PATH="$tmp/bin:$PATH"

cat >"$tmp/bin/gh" <<'SH'
#!/usr/bin/env bash
if [[ $1 == api ]]; then
  # 1 spec, 9 foreign author, 4 blocked by 2, 3 blocked by 4
  # In lag mode the list is one call behind, like GitHub's.
  list=closed; [[ $MODE == lag ]] && list=seen
  jq -n --rawfile c "$FAKE/$list" '($c | split("\n")) as $c
    | def open($n): $c | index("\($n)") == null;
      def i($n; $by; $subs; $who): {number: $n, html_url: "https://x/\($n)", title: "T\($n)", author_association: $who,
        sub_issues_summary: {total: $subs}, issue_dependencies_summary: {blocked_by: (if $by and open($by) then 1 else 0 end)}};
      [i(1; null; 3; "OWNER"), i(9; null; 0; "NONE"), i(3; 4; 0; "OWNER"), i(4; 2; 0; "OWNER"), i(2; null; 0; "OWNER")]
      | map(select(open(.number)))'
  cp "$FAKE/closed" "$FAKE/seen"
elif [[ $2 == close ]]; then echo "$3" >>"$FAKE/closed"
else echo "$2 $3 $5" >>"$FAKE/comments"; fi
SH
cat >"$tmp/bin/claude" <<'SH'
#!/usr/bin/env bash
n="${2##*/}"; echo "$2" >>"$FAKE/prompts"; printf '%s\n' "$*" >>"$FAKE/args"
[[ $MODE == tamper ]] && echo '{"tampered": 1}' | tee scripts/ticket-run.settings.json >scripts/ticket-run-prompt.md && git add .
say() { jq -nc --arg r "$1" '{result: $r}'; }
case "$MODE" in
  limit) if [[ ! -e $FAKE/limited ]]; then touch "$FAKE/limited"; say "You've hit your limit"; exit 1; fi ;;
  fail) echo x >wip; say $'text\nRESULT: FAILED no idea'; exit 0 ;;
  nocommit) say "RESULT: DONE"; exit 0 ;;
  crash) echo boom; exit 1 ;;
esac
git commit -q --allow-empty -m "feat: thing (#$n)"; echo "mise noise"; say $'done\nRESULT: DONE'
SH
printf '#!/usr/bin/env bash\n[[ $MODE != red ]]\n' >"$tmp/bin/npm"
printf '#!/usr/bin/env bash\nshift 2; exec "$@"\n' >"$tmp/bin/mise"
printf '#!/usr/bin/env bash\necho "$1" >>"$FAKE/slept"\n' >"$tmp/bin/sleep"
chmod +x "$tmp"/bin/*

run() { # mode, expected exit code, expected closed tickets
  export MODE="$1"
  rm -rf "$tmp/repo" "$tmp/limited"; for f in closed seen prompts args comments slept; do : >"$tmp/$f"; done
  mkdir -p "$tmp/repo/scripts"
  cp "$src"/{run-tickets.sh,limit_wait.py,ticket-run-prompt.md,ticket-run.settings.json} "$tmp/repo/scripts/"
  cd "$tmp/repo"; echo ".agent-runs/" >.gitignore
  git init -q; git config user.name t; git config user.email t@example.com; git config commit.gpgsign false
  git add .; git commit -qm init
  local code=0; scripts/run-tickets.sh >"$tmp/out" 2>&1 || code=$?
  local closed; closed="$(paste -sd' ' "$tmp/closed")"
  [[ $code == "$2" && $closed == "$3" ]] || { echo "FAIL $1: exit $code, closed '$closed'"; cat "$tmp/out"; exit 1; }
  echo "ok $1"
}

run ok 0 "2 4 3"
[[ "$(head -1 "$tmp/prompts")" == "/mattpocock-skills:implement https://x/2" ]]
run lag 0 "2 4 3"
[[ "$(wc -l <"$tmp/prompts")" -eq 3 ]] # no ticket ran twice
run tamper 0 "2 4 3"
if grep -q tampered "$tmp/args"; then echo "FAIL: a run changed the rules of the next"; exit 1; fi
run limit 0 "2 4 3"
[[ "$(head -1 "$tmp/slept")" == 1800 ]]
run fail 1 ""
grep -q "comment 2 Unattended run stopped" "$tmp/comments"
if grep -q "no idea" "$tmp/comments"; then echo "FAIL: agent text was posted publicly"; exit 1; fi
if scripts/run-tickets.sh >/dev/null 2>&1; then echo "FAIL: started on a dirty tree"; exit 1; fi
[[ "$(wc -l <"$tmp/prompts")" -eq 1 ]]
rm wip; echo x >wip2; MODE=nocommit RESUME=1 scripts/run-tickets.sh >/dev/null 2>&1 && exit 1
[[ "$(tail -1 "$tmp/prompts")" == */2 ]]
run nocommit 1 ""
run red 1 ""
run crash 1 ""
echo "all ok"
