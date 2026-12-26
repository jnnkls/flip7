import { useEffect, useRef, useState } from "react";
import { Backup, InstallHint, Reminder } from "./Backup";
import { Boundary } from "./Boundary";
import { Card } from "./Card";
import { History } from "./History";
import { Nav, useRoute } from "./Nav";
import { NewGame } from "./NewGame";
import { Players } from "./Players";
import { Podium } from "./Podium";
import { RunningGame } from "./RunningGame";
import { finish, type Game } from "./rules/game";
import type { Player } from "./rules/player";
import { Stats } from "./Stats";
import { archiveGame, drop, load, save } from "./storage";

const NOT_SAVED =
  "Die Änderung wurde nicht gespeichert. Bitte versuch es noch einmal.";

const NOT_LOADED =
  "Deine Daten konnten nicht geladen werden. Bitte starte die App neu oder importiere eine Sicherung.";

export function App() {
  const { page, id } = useRoute();
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [game, setGame] = useState<Game | null | undefined>(undefined);
  const [failure, setFailure] = useState("");
  const [done, setDone] = useState<Game | null>(null);
  const [rematch, setRematch] = useState<string[]>([]);
  const [due, setDue] = useState(false);

  // Counts writes, so a reload that was overtaken by a tap is not shown.
  const writes = useRef(0);

  useEffect(() => {
    const read = () => {
      if (document.hidden) return;
      const before = writes.current;
      Promise.all([
        load<Player[]>("players", []),
        load<Game | null>("game", null),
        load("backupDue", false),
      ]).then(
        ([p, g, d]) => {
          if (before !== writes.current) return;
          if (!Array.isArray(p)) return setFailure(NOT_LOADED);
          setFailure("");
          setPlayers(p);
          setGame(g);
          setDue(d);
        },
        () => setFailure(NOT_LOADED),
      );
    };
    read();
    // Another tab may have changed the data while this one was in the background.
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);

  // Start, discard and finish: switch the screen only once it is really stored.
  const change = async (write: () => Promise<void>, next: Game | null) => {
    setFailure("");
    writes.current++;
    try {
      await write();
      setGame(next);
      return true;
    } catch {
      setFailure(NOT_SAVED);
      return false;
    }
  };

  // Entries show at once, so the next tap builds on this one instead of on what storage last confirmed.
  // If saving fails, show what is really stored.
  async function edit<T>(
    key: string,
    next: T,
    before: T,
    show: (value: T) => void,
  ) {
    writes.current++;
    show(next);
    setFailure("");
    try {
      await save(key, next);
      return true;
    } catch {
      setFailure(NOT_SAVED);
      show(await load(key, before).catch(() => before));
      return false;
    }
  }

  const later = () =>
    drop("backupDue").then(
      () => setDue(false),
      () => {},
    );

  const gamePage = (players: Player[]) => {
    if (game)
      return (
        <RunningGame
          game={game}
          players={players}
          onChange={(g) => edit<Game | null>("game", g, game, setGame)}
          onDiscard={() => change(() => drop("game"), null)}
          onFinish={async () => {
            const decided = finish(game);
            if (!decided) return;
            const fin = { ...decided, finishedAt: Date.now() };
            if (await change(() => archiveGame(fin), null)) {
              setDone(fin);
              setDue(true);
            }
          }}
        />
      );
    if (done)
      return (
        <>
          <Podium
            game={done}
            players={players}
            onRematch={() => {
              setRematch(done.players);
              setDone(null);
            }}
            onClose={() => setDone(null)}
          />
          {due && <Reminder onLater={later} link />}
        </>
      );
    return (
      <>
        <div className="flex justify-center gap-3" aria-hidden="true">
          <Card value={3} tilt={-8} />
          <Card value={7} />
          <Card value={11} tilt={8} />
        </div>
        <NewGame
          players={players}
          initial={rematch}
          onStart={(g) => {
            setRematch([]);
            return change(() => save("game", g), g);
          }}
        />
        {due && <Reminder onLater={later} link />}
        <InstallHint />
      </>
    );
  };

  const playing = page === "" && !!game;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] max-w-md flex-col px-5 pb-28">
      <header className="pt-4">
        <h1
          className={`font-display font-black tracking-tight ${playing || page !== "" ? "text-xl" : "text-4xl"}`}
        >
          Flip<span className="text-accent">7</span> Tracker
        </h1>
      </header>

      <main className="flex flex-1 flex-col gap-6 py-4">
        {failure && (
          <p role="alert" className="font-bold text-accent">
            {failure}
          </p>
        )}
        <Boundary key={`${page}/${id}`}>
          {players && game !== undefined && (
            <>
              {page === "" && gamePage(players)}
              {page === "spieler" &&
                (id ? (
                  <Stats key={id} player={players.find((p) => p.id === id)} />
                ) : (
                  <Players
                    players={players}
                    inGame={game?.players ?? []}
                    onChange={(next) =>
                      edit<Player[]>("players", next, players, setPlayers)
                    }
                  />
                ))}
              {page === "historie" && <History players={players} open={id} />}
            </>
          )}
          {/* Also without readable data: importing a backup is the way out. */}
          {page === "sicherung" && (
            <Backup due={due} onDone={() => setDue(false)} onLater={later} />
          )}
        </Boundary>
      </main>

      {!playing && (
        <footer className="py-4 text-center text-sm text-muted">
          <p>
            Inoffizielle App: Zum Spielen brauchst du das echte Kartenspiel.
          </p>
          <a
            href="https://jnnkls.dev"
            className="inline-flex min-h-11 items-center px-3 underline underline-offset-4"
          >
            Made with 💚 by Jani &amp; Claude 🤖
          </a>
        </footer>
      )}
      <Nav page={page} due={due} />
    </div>
  );
}
