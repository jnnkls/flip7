import { Card } from "./Card";
import { Players } from "./Players";

export function App() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5">
      <header className="pt-8">
        <h1 className="font-display text-4xl font-black tracking-tight">
          Flip<span className="text-accent">7</span> Tracker
        </h1>
        <p className="mt-1 text-muted">Punkte zählen für dein Kartenspiel</p>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 py-10 text-center">
        <div className="flex gap-3" aria-hidden="true">
          <Card value={3} tilt={-8} />
          <Card value={7} />
          <Card value={11} tilt={8} />
        </div>
        <h2 className="font-display text-2xl font-bold">Noch keine Spiele</h2>
        <p className="max-w-xs text-muted">
          Hier erscheinen bald deine Spieler und Spiele. Inoffizielle App: Zum
          Spielen brauchst du das echte Kartenspiel.
        </p>
        <Players />
      </main>

      <footer className="py-6 text-center text-sm">
        <a
          href="https://jnnkls.dev"
          className="inline-flex min-h-11 items-center px-3 text-muted underline underline-offset-4"
        >
          Made with 💚 by Jani &amp; Claude 🤖
        </a>
      </footer>
    </div>
  );
}
