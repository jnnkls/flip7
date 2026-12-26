import { useEffect, useState } from "react";
import { Backup } from "./Backup";
import { Card } from "./Card";
import { History } from "./History";
import { NewGame } from "./NewGame";
import { Players } from "./Players";
import { Podium } from "./Podium";
import { RunningGame } from "./RunningGame";
import { finish, type Game } from "./rules/game";
import type { Player } from "./rules/player";
import { Stats } from "./Stats";
import { archiveGame, drop, load, save } from "./storage";

export function App() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [game, setGame] = useState<Game | null | undefined>(undefined);
  const [failure, setFailure] = useState("");
  const [done, setDone] = useState<Game | null>(null);
  const [rematch, setRematch] = useState<string[]>([]);
  const [finishes, setFinishes] = useState(0);
  const [stats, setStats] = useState<Player | null>(null);

  useEffect(() => {
    load<Game | null>("game", null).then(setGame, () =>
      setFailure("Das laufende Spiel konnte nicht geladen werden."),
    );
  }, []);

  // Show a game only once it is really stored, and drop it only once it is really gone.
  const change = async (write: () => Promise<void>, next?: Game | null) => {
    setFailure("");
    try {
      await write();
      if (next !== undefined) setGame(next);
      return true;
    } catch {
      setFailure(
        "Die Änderung wurde nicht gespeichert. Bitte versuch es noch einmal.",
      );
      return false;
    }
  };

  // Entries show at once, so the next tap builds on this one instead of on what storage last confirmed.
  const edit = async (next: Game) => {
    setGame(next);
    const saved = await change(() => save("game", next));
    if (!saved) setGame(await load("game", game ?? null).catch(() => game));
    return saved;
  };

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
        {game === null && (
          <h2 className="font-display text-2xl font-bold">Noch keine Spiele</h2>
        )}
        <p className="max-w-xs text-muted">
          Inoffizielle App: Zum Spielen brauchst du das echte Kartenspiel.
        </p>
        {failure && (
          <p role="alert" className="font-bold text-accent">
            {failure}
          </p>
        )}
        {game ? (
          <RunningGame
            game={game}
            players={players}
            onChange={edit}
            onDiscard={() => change(() => drop("game"), null)}
            onFinish={async () => {
              const decided = finish(game);
              if (!decided) return;
              const fin = { ...decided, finishedAt: Date.now() };
              if (await change(() => archiveGame(fin), null)) {
                setDone(fin);
                setFinishes((n) => n + 1);
              }
            }}
          />
        ) : done ? (
          <Podium
            game={done}
            players={players}
            onRematch={() => {
              setRematch(done.players);
              setDone(null);
            }}
            onClose={() => setDone(null)}
          />
        ) : (
          game === null && (
            <NewGame
              players={players}
              initial={rematch}
              onStart={(g) => {
                setRematch([]);
                return change(() => save("game", g), g);
              }}
            />
          )
        )}
        {stats && (
          <Stats
            key={`s${finishes}`}
            player={stats}
            onClose={() => setStats(null)}
          />
        )}
        <Players
          key={finishes}
          onStats={setStats}
          inGame={game?.players ?? []}
          onChange={setPlayers}
        />
        <History
          key={`h${finishes}`}
          players={players}
          onDeleted={() => setFinishes((n) => n + 1)}
        />
        <Backup key={`b${finishes}`} />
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
