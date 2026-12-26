import { useState } from "react";
import { Badge, btn } from "./Players";
import { dealerOf, type Game, totals } from "./rules/game";
import type { Player } from "./rules/player";

export function RunningGame({
  game,
  players,
  onDiscard,
}: {
  game: Game;
  players: Player[];
  onDiscard: () => void;
}) {
  const [open, setOpen] = useState(false);
  const sums = totals(game);
  const dealer = dealerOf(game);
  const discard = () => {
    if (window.confirm("Spiel verwerfen? Alle Punkte gehen verloren."))
      onDiscard();
  };

  return (
    <section aria-labelledby="game-h" className="w-full text-left">
      <h2 id="game-h" className="font-display text-2xl font-bold">
        {open ? `Runde ${game.rounds.length + 1}` : "Laufendes Spiel"}
      </h2>
      {open ? (
        <>
          <ol className="mt-2">
            {game.players.map((id) => {
              const p = players.find((x) => x.id === id);
              if (!p) return null;
              return (
                <li key={id} className="flex items-center gap-3 py-1">
                  <Badge p={p} />
                  <span className="flex-1 truncate text-lg font-bold">
                    {p.name}
                    {id === dealer && (
                      <span className="ml-2 rounded-lg border-2 border-ink/30 px-2 text-sm">
                        Geber
                      </span>
                    )}
                  </span>
                  <span className="text-2xl font-black">
                    {sums[id]}
                    <span className="sr-only"> Punkte</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            className={`${btn} mt-3`}
            onClick={() => setOpen(false)}
          >
            Zurück
          </button>
        </>
      ) : (
        <button
          type="button"
          className={`${btn} mt-2 bg-accent text-bg`}
          onClick={() => setOpen(true)}
        >
          Spiel fortsetzen
        </button>
      )}
      <button type="button" className={`${btn} mt-3 ml-2`} onClick={discard}>
        Spiel verwerfen
      </button>
    </section>
  );
}
