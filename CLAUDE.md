# flip7-pwa

Flip7 Tracker: iPhone PWA (React, Tailwind, German UI) for keeping score in the card game Flip 7. Local-only, no backend, no login. Hosted statically on GitHub Pages at `flip7.jnnkls.dev`.

## Commands

- `caffeinate -i scripts/run-tickets.sh`: works through the open `ready-for-agent` issues in blocking order, one headless `claude -p "/mattpocock-skills:implement <url>"` each, on branch `agent/flip7-tracker`. Never pushes; closes each ticket after a commit and a green `npm run check`. Env: `MAX_TICKETS`, `BRANCH`, `MODEL` (default sonnet), `TIMEOUT_S`, `RESUME=1` (continue an interrupted ticket on a dirty tree). Waits out usage limits. Logs in `.agent-runs/`. Rules for the runs: `scripts/ticket-run-prompt.md`, permissions: `scripts/ticket-run.settings.json`. Commits are signed via 1Password, which must sign without a prompt.
- `scripts/run-tickets.test.sh`: tests the runner with fake `gh` and `claude`.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues (`jnnkls/flip7`), via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Status (2026-12-26)

- Done: agent skills configured.
- Done: design agreed and signed off (`GLOSSARY.md`, `docs/adr/`).
- Done: spec published as https://github.com/jnnkls/flip7/issues/1.
- Done: 13 tickets published as sub-issues of the spec (#2 to #14) with native blocking edges; start with #2.
- Done: unattended ticket runner; `lefthook.yml` is prepared, `npm run check` comes with #2.
- Open: implementation; custom domain in GitHub Pages first, then the CNAME `flip7` -> `jnnkls.github.io` (a dangling CNAME can be hijacked); README (German) must state that the app only tracks scores and statistics and that the physical card game is needed to play; commands and architecture not documented yet; no code yet.
- Later: backend with accounts and live sync.
