# Flip7 Tracker

Eine iPhone-App (PWA) zum Mitzählen beim Kartenspiel **Flip 7**: Spieler anlegen, Karten pro Runde antippen, Punkte, Rangliste und Statistiken ansehen.

**App öffnen: https://flip7.jnnkls.dev** (in Safari über „Teilen“ zum Home-Bildschirm hinzufügen)

> **Hinweis:** Dies ist eine **inoffizielle** App und steht in keiner Verbindung zum Hersteller. Sie dient **nur dazu, Punkte und Statistiken festzuhalten**. Zum Spielen brauchst du das **physische Kartenspiel**. „Flip 7“ ist eine Marke von USAopoly, Inc.; der Name wird hier nur beschreibend verwendet. Die App enthält keine offiziellen Grafiken oder Logos.

Alle Daten bleiben lokal auf dem Gerät (kein Konto, kein Server, kein Tracking). Die App funktioniert nach dem ersten Laden offline und lässt sich zum Home-Bildschirm hinzufügen.

## Entwicklung

```sh
npm install
npx playwright install webkit
npm run dev        # Entwicklungsserver
npm run check      # alle Prüfungen und Tests (biome, tsc, knip, audit, gitleaks, vitest, WebKit-E2E)
```

Siehe `CLAUDE.md` für Architektur und Befehle.

---

Made with 💚 by [Jani & Claude 🤖](https://jnnkls.dev)
