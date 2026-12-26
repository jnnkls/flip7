import { useEffect, useState } from "react";
import { Badge, btn } from "./Players";
import { type Game, newestFirst, placements, totals } from "./rules/game";
import type { Player } from "./rules/player";
import { isFlip7, type Result, roundScore } from "./rules/score";
import { deleteGame, load } from "./storage";

const date = (g: Game) =>
  g.finishedAt
    ? new Date(g.finishedAt).toLocaleDateString("de-DE", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Datum unbekannt";

const MOD = (m: string) => (m === "x2" ? "×2" : m);

/** Cards of a result as text, for sight and VoiceOver alike. */
function describe(r: Result | undefined): string {
  if (!r) return "kein Ergebnis";
  if ("bust" in r) return "Verzockt, 0 Punkte";
  const cards = [...r.numbers, ...r.modifiers.map(MOD)].join(", ");
  return `${cards || "keine Karten"}${isFlip7(r) ? ", Flip 7" : ""}: ${roundScore(r)} Punkte`;
}

/** All finished games, newest first; opening one shows its placement and every round. Games can be deleted, not changed. */
export function History({
  players,
  onDeleted,
}: {
  players: Player[];
  /** Called after a game is really gone, so others can reload what they derived from the history. */
  onDeleted: () => void;
}) {
  const [games, setGames] = useState<Game[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [failure, setFailure] = useState("");

  useEffect(() => {
    load<Game[]>("games", []).then(setGames, () =>
      setFailure("Die Historie konnte nicht geladen werden."),
    );
  }, []);

  if (failure)
    return (
      <p role="alert" className="font-bold text-accent">
        {failure}
      </p>
    );
  if (!games) return null;

  const nameOf = (id: string) => players.find((x) => x.id === id)?.name ?? "?";
  const list = newestFirst(games);
  const shown = open === null ? undefined : games[open];

  const remove = async (index: number) => {
    if (!window.confirm("Dieses Spiel wirklich löschen?")) return;
    try {
      await deleteGame(index);
      setOpen(null);
      onDeleted();
    } catch {
      setFailure("Das Spiel konnte nicht gelöscht werden.");
    }
  };

  if (shown && open !== null) {
    const sums = totals(shown);
    return (
      <section aria-labelledby="history-h" className="w-full text-left">
        <h2 id="history-h" className="font-display text-xl font-bold">
          Spiel vom {date(shown)}
        </h2>
        <h3 className="mt-3 font-display text-lg font-bold">Platzierung</h3>
        <ol>
          {placements(shown).map(({ id, rank }) => {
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
                <span aria-hidden="true" className="flex-1 truncate font-bold">
                  {nameOf(id)}
                </span>
                <span aria-hidden="true" className="text-xl font-black">
                  {sums[id]}
                </span>
              </li>
            );
          })}
        </ol>
        {shown.rounds.map((round, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: rounds have no id and are never reordered
          <div key={i} className="mt-3">
            <h3 className="font-display text-lg font-bold">Runde {i + 1}</h3>
            <ul>
              {shown.players.map((id) => (
                <li key={id} className="py-1">
                  <span className="font-bold">{nameOf(id)}</span>
                  <span className="block text-sm text-muted">
                    {describe(round[id])}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <button
          type="button"
          className={`${btn} mt-4`}
          onClick={() => setOpen(null)}
        >
          Zurück
        </button>
        <button
          type="button"
          className={`${btn} mt-4 ml-2`}
          onClick={() => remove(open)}
        >
          Spiel löschen
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="history-h" className="w-full text-left">
      <h2 id="history-h" className="font-display text-xl font-bold">
        Historie
      </h2>
      {list.length === 0 ? (
        <p className="mt-1 text-muted">
          Noch keine beendeten Spiele. Sobald du eins beendest, findest du es
          hier.
        </p>
      ) : (
        <ul>
          {list.map(({ game, index }) => {
            const win = placements(game)[0];
            const names = game.players.map(nameOf).join(", ");
            return (
              <li key={index}>
                <button
                  type="button"
                  aria-label={`${date(game)}, ${names}, Gewinner ${nameOf(win?.id ?? "")}`}
                  className="flex min-h-11 w-full flex-col py-2 text-left"
                  onClick={() => setOpen(index)}
                >
                  <span className="font-bold">{date(game)}</span>
                  <span className="text-sm text-muted">
                    {names} · 🥇 {nameOf(win?.id ?? "")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
