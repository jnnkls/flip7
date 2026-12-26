# Local-only storage without backend or login

All data lives in IndexedDB on the one iPhone that keeps score. A backend would require a login, which we want to avoid, and a PWA cannot sync to iCloud on its own. Backups are a manual file export and import, for example to iCloud Drive.

## Considered Options

- **Backend with database**: rejected, needs accounts and hosting for private data.
- **SQLite (WASM)**: rejected, extra download with no benefit at this data size.
- **CloudKit JS**: rejected, needs an Apple sign-in and a paid developer account.

## Consequences

- No live view on other devices. Accounts and live sync are wanted eventually but explicitly out of scope for now; adding them supersedes this ADR.
- Data is bound to the app's origin: changing the domain means export and import. The app is hosted as a static site on GitHub Pages under `flip7.jnnkls.dev` rather than `jnnkls.github.io/flip7`, so the host can change later without losing data and storage is not shared with other Pages projects.
- Removing the app from the home screen deletes the data, so the app reminds users to back up after each game.
