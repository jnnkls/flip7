import { useEffect, useState } from "react";
import { Badge } from "./Players";
import { type Game, ranking, TARGET, totals } from "./rules/game";
import type { Player } from "./rules/player";
import { isFlip7, roundScore } from "./rules/score";

const ROW = 76; // px per row
const DURATION = 1800; // ms

const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Ranking after the last closed round: totals count up, rows move to their new place. A tap skips, another continues. */
export function Ranking({
  game,
  players,
  onNext,
}: {
  /** The game with the round just closed as its last round. */
  game: Game;
  players: Player[];
  onNext: () => void;
}) {
  const [t, setT] = useState(() => (reduced() ? 1 : 0));
  const finished = t >= 1;
  useEffect(() => {
    if (finished) return;
    const start = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const p = Math.min(1, (now - start) / DURATION);
      setT(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [finished]);

  const last = game.rounds[game.rounds.length - 1] ?? {};
  const before = totals({ ...game, rounds: game.rounds.slice(0, -1) });
  const after = totals(game);
  const from = ranking(game, before);
  const to = ranking(game, after);
  const done = finished;
  const moved = t >= 0.4;
  const nameOf = (id: string) => players.find((x) => x.id === id)?.name ?? "";

  return (
    <div>
      <p role="status" className="sr-only">
        {done &&
          `Zwischenstand: ${to.map((id, i) => `${i + 1}. ${nameOf(id)} ${after[id]} Punkte`).join(", ")}`}
      </p>
      <div className="relative mt-2">
        <ol className="relative" style={{ height: game.players.length * ROW }}>
          {game.players.map((id) => {
            const p = players.find((x) => x.id === id);
            if (!p) return null;
            const r = last[id];
            const now = Math.round(
              (before[id] ?? 0) + ((after[id] ?? 0) - (before[id] ?? 0)) * t,
            );
            const place = (moved ? to : from).indexOf(id);
            return (
              <li
                key={id}
                className="absolute inset-x-0 flex h-[72px] items-center gap-3 rounded-xl border-4 border-ink bg-paper px-2 motion-safe:transition-transform motion-safe:duration-700"
                style={{ transform: `translateY(${place * ROW}px)` }}
              >
                <span className="w-6 text-center text-lg font-black">
                  {place + 1}
                </span>
                <Badge p={p} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{p.name}</span>
                  <span className="block text-sm text-muted">
                    {r && "bust" in r
                      ? "Verzockt 💥"
                      : `+${r ? roundScore(r) : 0}${isFlip7(r) ? " · Flip 7 🎉" : ""}`}
                  </span>
                  <span
                    role="progressbar"
                    aria-label={`${p.name}: ${now} von ${TARGET}`}
                    aria-valuemin={0}
                    aria-valuemax={TARGET}
                    aria-valuenow={Math.min(now, TARGET)}
                    className="mt-1 block h-2 overflow-hidden rounded-full bg-ink/15"
                  >
                    <span
                      className="block h-full bg-accent"
                      style={{
                        width: `${Math.min(100, (now / TARGET) * 100)}%`,
                      }}
                    />
                  </span>
                </span>
                <span className="text-2xl font-black" aria-hidden="true">
                  {now}
                </span>
              </li>
            );
          })}
        </ol>
        {/* Lies over the whole ranking: a tap anywhere counts, yet the rows stay readable for VoiceOver. */}
        <button
          type="button"
          aria-label={done ? "Nächste Runde" : "Animation überspringen"}
          className="relative -mt-[var(--rows)] flex w-full items-end pt-[var(--rows)] text-left font-bold text-muted"
          style={
            {
              "--rows": `${game.players.length * ROW}px`,
            } as React.CSSProperties
          }
          onClick={() => (done ? onNext() : setT(1))}
        >
          <span className="flex min-h-11 items-center">
            {done ? "Tippen für die nächste Runde" : "Tippen zum Überspringen"}
          </span>
        </button>
      </div>
    </div>
  );
}
