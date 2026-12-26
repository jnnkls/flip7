import { arrive } from "./Nav";
import { Badge, btn } from "./Players";
import { type Game, placements, totals } from "./rules/game";
import type { Player } from "./rules/player";

const MEDAL = ["🥇", "🥈", "🥉"];
const HEIGHT = ["h-32", "h-24", "h-16"];
const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 53) % 100,
  delay: ((i * 37) % 20) / 10,
  hue: (i * 47) % 360,
}));

/** Finished game: podium for the first three places, confetti, full placement below. */
export function Podium({
  game,
  players,
  onRematch,
  onClose,
}: {
  game: Game;
  players: Player[];
  onRematch: () => void;
  onClose: () => void;
}) {
  const sums = totals(game);
  const list = placements(game);
  const nameOf = (id: string) => players.find((x) => x.id === id)?.name ?? "";
  const top = list.slice(0, 3);
  // Visual order: 2nd, 1st, 3rd.
  const stage = [top[1], top[0], top[2]].filter((x) => x !== undefined);

  return (
    <section aria-labelledby="podium-h" className="w-full text-left">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden motion-reduce:hidden"
      >
        {CONFETTI.map((c) => (
          <span
            key={c.left}
            className="confetti absolute top-0 block h-3 w-2 rounded-sm"
            style={{
              left: `${c.left}%`,
              animationDelay: `${c.delay}s`,
              background: `hsl(${c.hue} 85% 55%)`,
            }}
          />
        ))}
      </div>
      <h2
        id="podium-h"
        ref={arrive}
        tabIndex={-1}
        className="outline-none font-display text-2xl font-bold"
      >
        {`Spiel beendet: ${nameOf(top[0]?.id ?? "")} gewinnt!`}
      </h2>
      <div className="mt-4 flex items-end justify-center gap-2">
        {stage.map((s) => {
          const p = players.find((x) => x.id === s.id);
          return (
            <div
              key={s.id}
              className="deal flex w-1/3 flex-col items-center text-center"
            >
              <span className="text-3xl" aria-hidden="true">
                {MEDAL[s.rank - 1]}
              </span>
              {p && <Badge p={p} />}
              <span className="w-full truncate font-bold">{nameOf(s.id)}</span>
              <span
                className={`${HEIGHT[s.rank - 1]} mt-1 flex w-full items-start justify-center rounded-t-xl border-4 border-ink bg-accent pt-1 text-xl font-black text-bg`}
              >
                {sums[s.id]}
              </span>
            </div>
          );
        })}
      </div>
      <h3 className="mt-5 font-display text-lg font-bold">Platzierung</h3>
      <ol className="mt-1">
        {list.map(({ id, rank }) => {
          const p = players.find((x) => x.id === id);
          return (
            <li
              key={id}
              aria-label={`Platz ${rank}: ${nameOf(id)}, ${sums[id]} Punkte`}
              className="flex min-h-11 items-center gap-3 py-1"
            >
              <span aria-hidden="true" className="w-6 text-center font-black">
                {rank}
              </span>
              {p && <Badge p={p} />}
              <span
                aria-hidden="true"
                className="flex-1 truncate text-lg font-bold"
              >
                {nameOf(id)}
              </span>
              <span aria-hidden="true" className="text-2xl font-black">
                {sums[id]}
              </span>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        className={`${btn} mt-4 bg-accent text-bg`}
        onClick={onRematch}
      >
        Revanche
      </button>
      <button type="button" className={`${btn} mt-4 ml-2`} onClick={onClose}>
        Schließen
      </button>
    </section>
  );
}
