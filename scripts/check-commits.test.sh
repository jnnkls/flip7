#!/usr/bin/env bash
# Tests check-commits.sh in a throwaway repo.
set -euo pipefail
script="$(cd "$(dirname "$0")" && pwd)/check-commits.sh"
dir=$(mktemp -d); trap 'rm -rf "$dir"' EXIT; cd "$dir"
git init -q
commit() { git -c user.name=t -c user.email=t@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q --allow-empty -m "$1"; }
zero=0000000000000000000000000000000000000000
commit "whatever"; base=$(git rev-parse HEAD)
commit "feat(ui)!: good"; good=$(git rev-parse HEAD)
commit "oops"; commit "fix: good again"; head=$(git rev-parse HEAD)
"$script" "$base" "$good"
"$script" "$zero" "$head"
"$script" "$head" "$head"
if "$script" "$base" "$head" 2>/dev/null; then echo "bad subject accepted"; exit 1; fi
if "$script" "$zero" "$base" 2>/dev/null; then echo "bad tip accepted"; exit 1; fi
echo "check-commits: ok"
