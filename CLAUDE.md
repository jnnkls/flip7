# flip7-pwa

Flip7 Tracker: iPhone PWA (React, Tailwind, German UI) for keeping score in the card game Flip 7. Local-only, no backend, no login. Hosted statically on GitHub Pages at `flip7.jnnkls.dev`.

## Commands

- `caffeinate -i scripts/run-tickets.sh`: works through the open `ready-for-agent` issues in blocking order, one headless `claude -p "/mattpocock-skills:implement <url>"` each, on branch `agent/flip7-tracker`. Never pushes; closes each ticket after a commit and a green `npm run check`. Env: `MAX_TICKETS`, `BRANCH`, `MODEL` (default sonnet), `TIMEOUT_S`, `RESUME=1` (continue an interrupted ticket on a dirty tree). Waits out usage limits. Logs in `.agent-runs/`. Rules for the runs: `scripts/ticket-run-prompt.md`, permissions: `scripts/ticket-run.settings.json`. Commits are signed via 1Password, which must sign without a prompt.
- `scripts/run-tickets.test.sh`: tests the runner with fake `gh` and `claude`.
- `npm run dev`: dev server. `npm run build`: static site in `dist/` (with service worker).
- `npm run check`: everything in one go: biome, tsc, knip, `npm audit` (high), gitleaks (`gitleaks dir`), vitest, build, Playwright WebKit. Run by lefthook (pre-commit) and CI (`.github/workflows/ci.yml`). Needs `npx playwright install webkit` once and `gitleaks` on the PATH.
- `scripts/check-commits.sh <base> <head>` (test: `scripts/check-commits.test.sh`): Conventional Commits check for CI; locally `wizard commit-msg` does it.
- `npm run test:unit` / `npm run test:e2e`: the two test seams alone. `npm run icons`: redraws `public/*.png`.

## Architecture

- Vite + React + TypeScript + Tailwind v4 (`@tailwindcss/vite`); PWA via `vite-plugin-pwa` (workbox `generateSW`, precaches everything, auto update). Manifest lives in `vite.config.ts`.
- `src/rules/`: pure rules module (seam 1, tested with vitest next to the code). No UI, storage or clock.
- `src/` UI: `App.tsx`, `Card.tsx` (virtual card), `index.css` (colour tokens, light/dark via `prefers-color-scheme`, `.deal` animation off under reduced motion). No scoring logic in the UI.
- `e2e/`: Playwright against `vite preview` in WebKit at iPhone 15 size (seam 2), incl. offline test.
- Release: a push to `main` runs `ci.yml` (commit check, `npm run check`, then `deploy` publishes the tested `dist` to GitHub Pages). `release-please.yml` keeps version and `CHANGELOG.md` in a release PR (first release 0.1.0); it does not gate the deploy.
- Dependencies are pinned exactly; Dependabot updates them. Assets: `THIRD_PARTY.md`.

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
- Done (#2): installable offline app shell (home empty state, retro card, dark mode, footer), German README with the unofficial notice, check command, CI, Dependabot, `roundScore` as first rule.
- Done (#4): manage players (`src/Players.tsx`, create/edit/delete/archive/reactivate, persisted in IndexedDB via `src/storage.ts`; `cleanName` and `removalFor` in `src/rules/player.ts`). No games exist yet, so the archive branch is only covered at the rules seam; the UI reads `games` from storage (empty) until a later ticket writes them.
- Done (#5): start and resume a game (`src/NewGame.tsx`: select, seat order by pointer drag or ▲▼ buttons, first dealer or random; `src/RunningGame.tsx`: continue/discard; rules in `src/rules/game.ts`). The one running game is stored under key `game` and deleted on discard; players in it cannot be removed. Rounds are `Record<playerId, score>[]`, empty until a later ticket. Drag is only checked by hand (e2e uses the buttons).
- Done (#6): record and score a round (`RunningGame.tsx` editor with `CardButton`; `toggleCard`/`isFlip7` in `rules/score.ts`, `setResult`/`missing`/`closeRound` in `rules/game.ts`). Game now stores raw `Result`s: `rounds: Round[]` plus the open `current` round (player id -> result); scores are derived by `totals`. Games stored by #5 without `current` are not migrated (nothing released). Not yet: corrections of closed rounds, end of game at 200.
- Done (#7): impossible results prevented (`copies`/`blockedCard`/`EMPTY` in `rules/game.ts`: per-round deck limits, doubled from 19 players, second Flip 7 guard; locked cards stay tappable with `aria-disabled` and explain who holds them; "Leeres Ergebnis" needs a confirm and is not a bust). Limits only look at the open round. Not enforced in `setResult` itself, only via `blockedCard` in the UI.
- Done (#8): correct earlier rounds (`viewRound`/`putRound` in `rules/game.ts`: a closed round is edited as a view in place of the open one, so entry and deck limits are reused; a cleared result becomes the empty result; the open round is untouched; UI: "Runde n korrigieren" buttons in `RunningGame.tsx`). Corrections of old rounds do not re-check limits against later edits of other rounds beyond that round itself.
- Done (#9): animated ranking after closing a round (`src/Ranking.tsx`, `ranking` in `rules/game.ts`): totals count up, rows slide to their new place, progress bar toward 200, round score/bust/Flip 7 per row; tap skips, tap again continues; reduced motion shows the final state at once. The round is saved before the screen shows, so a reload goes straight back to the game (the ranking is not shown again). Timing/sliding only checked by hand; e2e covers skip, final order and reduced motion.
- Done (#10): end of game with podium (`status`/`placements`/`finish`/`TARGET` in `rules/game.ts`; status is derived from all closed rounds, so corrections re-run it; "Spiel beenden" appears only for a sole leader at 200+, a tie shows a message and play goes on). `archiveGame` in `storage.ts` appends the game to `games` (the history) and deletes `game` in one transaction. `src/Podium.tsx`: podium, CSS confetti (hidden under reduced motion), full placement with shared ranks, rematch pre-selects the same players in `NewGame` (`initial`). The podium is not shown again after a reload. Confetti timing only checked by hand; e2e seeds games via IndexedDB.
- Done (#11): game history (`src/History.tsx` under the player list: newest first via `newestFirst` in `rules/game.ts`, detail with placement and all rounds as text, delete with confirm via `deleteGame(index)` in `storage.ts`; no edit path). `finishedAt` is set by `App` when archiving (rules have no clock); older archived games without it show "Datum unbekannt". Deleting bumps the key so `Players` reloads (a player may become deletable again).
- Done (#12): player statistics (`statsFor` in `rules/stats.ts` over finished games only; `src/Stats.tsx` opened by the 📊 button of each player row, also archived ones; SVG bar chart of the last 10 final totals with a text label for VoiceOver; friendly empty state; reloaded via the `finishes` key when a game is deleted). Chart has no animation. Bar scaling and dark mode only checked by eye in code, e2e covers empty state, values, chart label, delete.
- Done (#13): backup and data safety (`src/rules/backup.ts`: `exportData`/`parseBackup` validate a versioned file strictly and return clean data or a German message; `src/Backup.tsx`: export via share sheet with download fallback, import with warning and `replaceAll` in one transaction then reload, reminder from the `backupDue` key set by `archiveGame` and cleared by export/"Später", Safari-tab install hint, `navigator.storage.persist()`). Backup covers players, games and the running game only. Share sheet and Safari hint only checked by hand reasoning (e2e forces the download fallback). Names are rendered by React as text only.
- Done: dark mode card contrast, visible storage errors, CI versions pinned. Every `save`/`load` caller must show a failure to the user and fall back to what is really stored (see `src/Players.tsx`).
- Done: rapid card taps no longer lose cards (`edit` in `src/App.tsx` shows an entry at once and takes it back if saving fails); the official rulebook examples are tests.
- Done: separate pages with a floating bottom menu (`src/Nav.tsx`, hash routes `#/`, `#/spieler[/<id>]`, `#/historie[/<index>]`, `#/sicherung`). `src/App.tsx` owns players, the running game and the backup reminder; every other view loads what it needs when opened. The game page goes straight into the open round. This supersedes the single-page notes in #4 to #13 above ("Spiel fortsetzen", reload keys, `onStats`).
- Done: final reviews (breaker, security-reviewer) of f553a6e; confirmed findings fixed with regression tests (`e2e/review.spec.ts`, `backup.test.ts`, `run-tickets.test.sh`). New rules: a decided game takes no further round (`closeRound` returns null); imports reject impossible rounds, non-hex colours and ids that are built-in object keys; strict CSP meta tag in the build (`vite.config.ts`), so no inline scripts and no foreign requests; `Boundary` keeps the menu and the backup page usable on damaged data; the app reloads its data when it comes back to the foreground; games are deleted by content, not index. Give the heading of a new game view `ref={arrive}` (`Nav.tsx`: scroll to top, focus).
- Prepared (#3): deploy and release workflows (above). The CNAME `flip7` -> `jnnkls.github.io` already exists although Pages is not set up yet; nobody serves the name, and a `_github-pages-challenge-jnnkls` TXT record is there (whether GitHub shows the domain as verified is not checked). Still to do, in this order: Pages with source "GitHub Actions" and the custom domain, allow Actions to create pull requests (release-please), push and merge, enforce HTTPS, check install, offline and update on the live address.
- Known limits: the runner's deny list only guards against slips (allowed commands such as `node` can still push; a sandbox would be the real fix); an app update reloads the page and drops a half-typed player form; the menu label "Sicherung" overflows at 150 % root font size.
- Open: remaining tickets (#3, #14); #14 now only lacks the real iPhone test; CI has never run yet (nothing pushed); manual check of install and offline on a real iPhone; VoiceOver not checked on a device.
- Later: backend with accounts and live sync.
