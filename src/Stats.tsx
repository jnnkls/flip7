import { useEffect, useState } from "react";
import { btn } from "./Players";
import type { Game } from "./rules/game";
import type { Player } from "./rules/player";
import { type Stats as S, statsFor } from "./rules/stats";
import { load } from "./storage";

const pct = (x: number) => `${Math.round(x * 100)} %`;
const dec = (x: number) => x.toFixed(1).replace(".", ",");
const cardName = (c: number | string) => (c === "x2" ? "×2" : String(c));

/** Final totals as bars; the text label carries the same numbers for VoiceOver. */
function Chart({ totals }: { totals: number[] }) {
  const max = Math.max(1, ...totals);
  const w = 24; // room for 10 games, so a few bars stay slim
  return (
    <svg
      role="img"
      aria-label={`Endstände der letzten ${totals.length} Spiele, älteste zuerst: ${totals.join(", ")}`}
      viewBox={`0 0 ${10 * w} 100`}
      className="mt-2 h-32 w-full text-accent"
      preserveAspectRatio="none"
    >
      {totals.map((t, i) => {
        const h = (t / max) * 100;
        return (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: bars are positional
            key={i}
            x={i * w + 3}
            y={100 - h}
            width={w - 6}
            height={h}
            fill="currentColor"
          />
        );
      })}
    </svg>
  );
}

/** Statistics of one player over finished games; also for archived players. */
export function Stats({ player }: { player: Player | undefined }) {
  const [games, setGames] = useState<Game[] | null>(null);
  const [failure, setFailure] = useState("");

  useEffect(() => {
    load<Game[]>("games", []).then(setGames, () =>
      setFailure("Die Statistik konnte nicht geladen werden."),
    );
  }, []);

  if (!player)
    return (
      <p className="text-muted">
        Diesen Spieler gibt es nicht mehr.{" "}
        <a href="#/spieler" className="underline">
          Zu den Spielern
        </a>
      </p>
    );

  const s: S | null = games && statsFor(games, player.id);
  const rows: [string, string][] = s
    ? [
        ["Spiele", String(s.games)],
        ["Siege", String(s.wins)],
        ["Siegquote", pct(s.winRate)],
        ["Ø Platzierung", dec(s.averagePlacement)],
        ["Ø Rundenpunkte", dec(s.averageRound)],
        ["Beste Runde", String(s.bestRound)],
        ["Höchster Endstand", String(s.highestTotal)],
        ["Verzockt-Quote", pct(s.bustRate)],
        ["Flip 7", String(s.flip7s)],
        [
          "Häufigste Karten",
          s.topCards
            .map((t) => `${cardName(t.card)} (${t.count}×)`)
            .join(", ") || "–",
        ],
      ]
    : [];

  return (
    <section aria-labelledby="stats-h" className="w-full text-left">
      <a href="#/spieler" className={`${btn} mb-3 inline-flex items-center`}>
        ‹ Spieler
      </a>
      <h2 id="stats-h" className="font-display text-2xl font-bold">
        Statistik: {player.name}
      </h2>
      {failure && (
        <p role="alert" className="font-bold text-accent">
          {failure}
        </p>
      )}
      {games && !s && (
        <p className="mt-1 text-muted">
          {player.name} hat noch kein beendetes Spiel. Sobald ein Spiel beendet
          ist, erscheint hier die Statistik.
        </p>
      )}
      {s && (
        <>
          <dl className="mt-2">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-1">
                <dt className="text-muted">{k}</dt>
                <dd className="font-bold">{v}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-3 font-display text-lg font-bold">
            Letzte Endstände
          </h3>
          <Chart totals={s.recent} />
        </>
      )}
    </section>
  );
}
