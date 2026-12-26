#!/usr/bin/env bash
# Usage: check-commits.sh <base> <head>. Fails if a commit subject in base..head is not a Conventional Commit.
# CI only: the local hook uses `wizard commit-msg`, which is not publicly installable.
set -euo pipefail

range="$1..$2"
# New branch (base is all zeros) or force push: only the tip can be checked.
git cat-file -e "$1^{commit}" 2>/dev/null || range="$2^!"

subjects=$(git log --no-merges --format=%s "$range")
[ -n "$subjects" ] || exit 0
bad=$(grep -vE '^(feat|fix|chore|ci|build|docs|refactor|test|perf)(\([^)]+\))?!?: .+' <<<"$subjects" || true)
if [ -n "$bad" ]; then
  printf 'Not a Conventional Commit:\n%s\n' "$bad" >&2
  exit 1
fi
