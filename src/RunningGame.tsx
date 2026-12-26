import { useState } from "react";
import { CardButton } from "./Card";
import { Badge, btn } from "./Players";
import {
  closeRound,
  dealerOf,
  type Game,
  missing,
  setResult,
  totals,
} from "./rules/game";
import type { Player } from "./rules/player";
import { isFlip7, type Modifier, roundScore, toggleCard } from "./rules/score";

const NUMBERS = Array.from({ length: 13 }, (_, i) => i);
const MODIFIERS: Modifier[] = ["+2", "+4", "+6", "+8", "+10", "x2"];

export function RunningGame({
  game,
  players,
  onChange,
  onDiscard,
}: {
  game: Game;
  players: Player[];
  onChange: (game: Game) => void;
  onDiscard: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [closed, setClosed] = useState("");
  const sums = totals(game);
  const dealer = dealerOf(game);
  const nameOf = (id: string) => players.find((x) => x.id === id)?.name ?? "";
  const todo = missing(game);
  const discard = () => {
    if (window.confirm("Spiel verwerfen? Alle Punkte gehen verloren."))
      onDiscard();
  };
  const close = () => {
    const next = closeRound(game);
    if (!next) return;
    setClosed(
      `Runde ${next.rounds.length} abgeschlossen. Neuer Geber: ${nameOf(dealerOf(next))}.`,
    );
    onChange(next);
  };

  const editor = editing && game.players.includes(editing) ? editing : null;
  const result = editor ? game.current[editor] : undefined;
  const held = result && !("bust" in result) ? result : null;

  return (
    <section aria-labelledby="game-h" className="w-full text-left">
      <h2 id="game-h" className="font-display text-2xl font-bold">
        {editor
          ? nameOf(editor)
          : open
            ? `Runde ${game.rounds.length + 1}`
            : "Laufendes Spiel"}
      </h2>
      {editor ? (
        <>
          <p className="mt-1 text-xl font-black" aria-live="polite">
            {result && "bust" in result
              ? "Verzockt: 0 Punkte"
              : `${result ? roundScore(result) : 0} Punkte in dieser Runde`}
          </p>
          {isFlip7(result) && (
            <p
              role="status"
              className="deal mt-2 rounded-xl border-4 border-ink bg-accent px-3 py-2 text-center font-display text-2xl font-black text-bg"
            >
              Flip 7! +15 Punkte 🎉
            </p>
          )}
          <div className="mt-3 grid grid-cols-5 gap-2">
            {NUMBERS.map((n) => (
              <CardButton
                key={n}
                card={n}
                selected={!!held?.numbers.includes(n)}
                disabled={
                  held?.numbers.length === 7 && !held.numbers.includes(n)
                }
                onToggle={() =>
                  onChange(setResult(game, editor, toggleCard(result, n)))
                }
              />
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {MODIFIERS.map((m) => (
              <CardButton
                key={m}
                card={m}
                selected={!!held?.modifiers.includes(m)}
                onToggle={() =>
                  onChange(setResult(game, editor, toggleCard(result, m)))
                }
              />
            ))}
          </div>
          <button
            type="button"
            aria-pressed={!!result && "bust" in result}
            className={`${btn} mt-3 ${result && "bust" in result ? "bg-accent text-bg" : ""}`}
            onClick={() =>
              onChange(
                setResult(
                  game,
                  editor,
                  result && "bust" in result ? undefined : { bust: true },
                ),
              )
            }
          >
            Verzockt
          </button>
          <button
            type="button"
            className={`${btn} mt-3 ml-2`}
            onClick={() => setEditing(null)}
          >
            Fertig
          </button>
        </>
      ) : open ? (
        <>
          <ol className="mt-2">
            {game.players.map((id) => {
              const p = players.find((x) => x.id === id);
              if (!p) return null;
              const r = game.current[id];
              return (
                <li key={id} className="py-1">
                  <button
                    type="button"
                    aria-label={`${p.name}, ${sums[id]} Punkte, ${r ? ("bust" in r ? "verzockt" : `${roundScore(r)} in dieser Runde`) : "noch kein Ergebnis"}`}
                    className="flex min-h-14 w-full items-center gap-3 text-left"
                    onClick={() => setEditing(id)}
                  >
                    <Badge p={p} />
                    <span className="flex-1 truncate text-lg font-bold">
                      {p.name}
                      {id === dealer && (
                        <span className="ml-2 rounded-lg border-2 border-ink/30 px-2 text-sm">
                          Geber
                        </span>
                      )}
                      <span className="block text-sm font-normal text-muted">
                        {r
                          ? "bust" in r
                            ? "Verzockt"
                            : `+${roundScore(r)}`
                          : "Noch kein Ergebnis"}
                      </span>
                    </span>
                    <span className="text-2xl font-black" aria-hidden="true">
                      {sums[id]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {closed && (
            <p role="status" className="mt-2 font-bold">
              {closed}
            </p>
          )}
          {todo.length > 0 && (
            <p className="mt-2 text-muted">
              Es fehlt noch: {todo.map(nameOf).join(", ")}
            </p>
          )}
          <button
            type="button"
            className={`${btn} mt-3 bg-accent text-bg disabled:opacity-40`}
            disabled={todo.length > 0}
            onClick={close}
          >
            Runde abschließen
          </button>
          <button
            type="button"
            className={`${btn} mt-3 ml-2`}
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
      {!editor && (
        <button type="button" className={`${btn} mt-3 ml-2`} onClick={discard}>
          Spiel verwerfen
        </button>
      )}
    </section>
  );
}
