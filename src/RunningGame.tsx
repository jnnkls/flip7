import { useState } from "react";
import { CardButton } from "./Card";
import { arrive } from "./Nav";
import { Badge, btn } from "./Players";
import { Ranking } from "./Ranking";
import {
  blockedCard,
  closeRound,
  dealerOf,
  EMPTY,
  type Game,
  missing,
  putRound,
  setResult,
  status,
  totals,
  viewRound,
} from "./rules/game";
import type { Player } from "./rules/player";
import {
  type Card,
  isFlip7,
  type Modifier,
  roundScore,
  toggleCard,
} from "./rules/score";

const NUMBERS = Array.from({ length: 13 }, (_, i) => i);
const focus = (el: HTMLElement | null) => el?.focus();
const MODIFIERS: Modifier[] = ["+2", "+4", "+6", "+8", "+10", "x2"];

export function RunningGame({
  game,
  players,
  onChange,
  onDiscard,
  onFinish,
}: {
  game: Game;
  players: Player[];
  onFinish: () => void;
  /** Resolves to false if the change could not be saved and was taken back. */
  onChange: (game: Game) => Promise<boolean>;
  onDiscard: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  // Whose entry was open last: the list comes back at that row.
  const [last, setLast] = useState<string | null>(null);
  const [closed, setClosed] = useState("");
  const [note, setNote] = useState("");
  // The round is saved as soon as this shows, so a reload during the animation loses nothing.
  const [ranked, setRanked] = useState(false);
  // Index of the closed round being corrected; entry and limits then run on a view of it.
  const [past, setPast] = useState<number | null>(null);
  const view = past === null ? null : viewRound(game, past);
  const g = view ?? game;
  const change = (next: Game) =>
    onChange(view && past !== null ? putRound(game, past, next) : next);
  const sums = totals(game);
  const outcome = status(game);
  const over = !view && outcome.kind === "decided";
  const dealer = dealerOf(game, view ? (past ?? 0) : undefined);
  const nameOf = (id: string) => players.find((x) => x.id === id)?.name ?? "";
  const todo = missing(game);
  const discard = () => {
    if (window.confirm("Spiel verwerfen? Alle Punkte gehen verloren."))
      onDiscard();
  };
  const close = async () => {
    const next = closeRound(game);
    if (!next) return;
    setClosed(
      `Runde ${next.rounds.length} abgeschlossen. Neuer Geber: ${nameOf(dealerOf(next))}.`,
    );
    setLast(null);
    setRanked(true);
    if (!(await onChange(next))) {
      setRanked(false);
      setClosed("");
    }
  };

  const editor = editing && g.players.includes(editing) ? editing : null;
  const result = editor ? g.current[editor] : undefined;
  const held = result && !("bust" in result) ? result : null;
  const isEmpty = !!held && !held.numbers.length && !held.modifiers.length;

  const lockText = (card: Card): string | undefined => {
    const b = editor ? blockedCard(g, editor, card) : null;
    if (!b) return undefined;
    const label = String(card).replace("x", "×");
    return b.kind === "taken"
      ? `Karte ${label} ist weg: ${b.by.map(nameOf).join(" und ")} ${b.by.length > 1 ? "haben" : "hat"} sie schon.`
      : `Eine zweite Flip 7 gibt es in einer Runde nicht: ${nameOf(b.by)} hat sie schon.`;
  };
  const tap = (card: Card) => {
    const why = lockText(card);
    setNote(why ?? "");
    if (!why && editor) change(setResult(g, editor, toggleCard(result, card)));
  };
  const empty = () => {
    if (!editor) return;
    if (isEmpty) return change(setResult(g, editor, undefined));
    if (
      window.confirm(
        "Leeres Ergebnis? Die Person hat keine Karten und bekommt 0 Punkte, zählt aber nicht als verzockt.",
      )
    )
      change(setResult(g, editor, EMPTY));
  };

  if (ranked && game.rounds.length)
    return (
      <section aria-labelledby="game-h" className="w-full text-left">
        <h2
          key="ranking"
          id="game-h"
          ref={arrive}
          tabIndex={-1}
          className="font-display text-2xl font-bold outline-none"
        >
          {`Runde ${game.rounds.length}: Zwischenstand`}
        </h2>
        <Ranking
          game={game}
          players={players}
          onNext={() => setRanked(false)}
        />
      </section>
    );

  return (
    <section aria-labelledby="game-h" className="w-full text-left">
      <h2
        key={`${editor} ${past}`}
        id="game-h"
        ref={arrive}
        tabIndex={-1}
        className="font-display text-2xl font-bold outline-none"
      >
        {editor
          ? nameOf(editor)
          : view
            ? `Runde ${(past ?? 0) + 1} korrigieren`
            : over
              ? "Spiel entschieden"
              : `Runde ${game.rounds.length + 1}`}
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
                locked={lockText(n)}
                onToggle={() => tap(n)}
              />
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {MODIFIERS.map((m) => (
              <CardButton
                key={m}
                card={m}
                selected={!!held?.modifiers.includes(m)}
                locked={lockText(m)}
                onToggle={() => tap(m)}
              />
            ))}
          </div>
          <p role="status" className="mt-2 min-h-6 font-bold">
            {note}
          </p>
          <button
            type="button"
            aria-pressed={!!result && "bust" in result}
            className={`${btn} mt-3 ${result && "bust" in result ? "bg-accent text-bg" : ""}`}
            onClick={() => {
              const bust = !!result && "bust" in result;
              // A closed round keeps a result per player, so taking the bust back leaves the empty one.
              if (bust && view) return empty();
              change(setResult(g, editor, bust ? undefined : { bust: true }));
            }}
          >
            Verzockt
          </button>
          <button
            type="button"
            aria-pressed={isEmpty}
            className={`${btn} mt-3 ml-2 ${isEmpty ? "bg-accent text-bg" : ""}`}
            onClick={empty}
          >
            Leeres Ergebnis
          </button>
          <button
            type="button"
            className={`${btn} mt-3 ml-2 bg-accent text-bg`}
            onClick={() => {
              setNote("");
              setEditing(null);
            }}
          >
            Fertig
          </button>
        </>
      ) : (
        <>
          <ol className="mt-2">
            {game.players.map((id) => {
              const p = players.find((x) => x.id === id);
              if (!p) return null;
              const r = g.current[id];
              return (
                <li key={id} className="py-1">
                  <button
                    type="button"
                    ref={id === last ? focus : undefined}
                    disabled={over}
                    aria-label={`${p.name}, ${sums[id]} Punkte, ${r ? ("bust" in r ? "verzockt" : `${roundScore(r)} in dieser Runde`) : "noch kein Ergebnis"}`}
                    className="flex min-h-14 w-full items-center gap-3 text-left"
                    onClick={() => {
                      setNote("");
                      setEditing(id);
                      setLast(id);
                    }}
                  >
                    <Badge p={p} />
                    <span className="min-w-0 flex-1 text-lg font-bold">
                      <span className="flex items-center gap-2">
                        <span className="truncate">{p.name}</span>
                        {id === dealer && !over && (
                          <span className="shrink-0 rounded-lg border-2 border-ink/30 px-2 text-sm">
                            Geber
                          </span>
                        )}
                      </span>
                      {!over && (
                        <span className="block text-sm font-normal text-muted">
                          {r
                            ? "bust" in r
                              ? "Verzockt"
                              : `+${roundScore(r)}`
                            : "Noch kein Ergebnis"}
                        </span>
                      )}
                    </span>
                    <span className="text-2xl font-black" aria-hidden="true">
                      {sums[id]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {closed && !view && !over && (
            <p role="status" className="mt-2 font-bold">
              {closed}
            </p>
          )}
          {!view && outcome.kind === "decided" && (
            <div role="status" className="mt-2 font-bold">
              <p>
                {`${nameOf(outcome.winner)} führt allein mit ${outcome.total} Punkten: Das Spiel ist entschieden. Du kannst Runden noch korrigieren.`}
              </p>
              <button
                type="button"
                className={`${btn} mt-2 bg-accent text-bg`}
                onClick={() => {
                  if (
                    window.confirm(
                      "Spiel beenden? Danach lässt es sich nicht mehr ändern.",
                    )
                  )
                    onFinish();
                }}
              >
                Spiel beenden
              </button>
            </div>
          )}
          {!view && outcome.kind === "tie" && (
            <p role="status" className="mt-2 font-bold">
              {`Gleichstand an der Spitze mit ${outcome.total} Punkten (${outcome.players.map(nameOf).join(" und ")}): Noch eine Runde für alle.`}
            </p>
          )}
          {!view && !over && todo.length > 0 && (
            <p className="mt-2 text-muted">
              Es fehlt noch: {todo.map(nameOf).join(", ")}
            </p>
          )}
          {!view && !over && (
            <button
              type="button"
              className={`${btn} mt-3 bg-accent text-bg disabled:opacity-40`}
              disabled={todo.length > 0}
              onClick={close}
            >
              Runde abschließen
            </button>
          )}
          {view && (
            <button
              type="button"
              className={`${btn} mt-3 bg-accent text-bg`}
              onClick={() => {
                setLast(null);
                setPast(null);
              }}
            >
              Zurück
            </button>
          )}
          {!view && game.rounds.length > 0 && (
            <>
              <h3 className="mt-4 font-display text-lg font-bold">
                Runden korrigieren
              </h3>
              <div className="mt-1 flex flex-wrap gap-2">
                {game.rounds.map((_, i) => (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: rounds have no id; only appended
                    key={i}
                    type="button"
                    className={btn}
                    onClick={() => {
                      setLast(null);
                      setPast(i);
                    }}
                  >
                    {`Runde ${i + 1} korrigieren`}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {!editor && !view && (
        <button
          type="button"
          className={`${btn} mt-10 block`}
          onClick={discard}
        >
          Spiel verwerfen
        </button>
      )}
    </section>
  );
}
