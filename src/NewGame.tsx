import { useState } from "react";
import { arrive } from "./Nav";
import { Badge, btn } from "./Players";
import { type Game, move, startGame } from "./rules/game";
import type { Player } from "./rules/player";

export function NewGame({
  players,
  initial = [],
  onStart,
}: {
  players: Player[];
  /** Pre-selected seat order, e.g. for a rematch. */
  initial?: string[];
  onStart: (game: Game) => void;
}) {
  const [order, setOrder] = useState<string[]>(initial);
  const [dealer, setDealer] = useState(""); // "" = draw at random
  const [dragging, setDragging] = useState<number | null>(null);

  const active = players.filter((p) => !p.archived);
  const byId = new Map(active.map((p) => [p.id, p]));
  // Players archived or deleted meanwhile drop out of the selection.
  const seats = order.filter((id) => byId.has(id));
  const dealerIndex = seats.indexOf(dealer);

  const toggle = (id: string) =>
    setOrder(
      seats.includes(id) ? seats.filter((x) => x !== id) : [...seats, id],
    );

  const drag = (e: React.PointerEvent) => {
    if (dragging === null) return;
    const over = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>("[data-seat]");
    const to = over ? Number(over.dataset.seat) : dragging;
    if (to !== dragging) {
      setOrder(move(seats, dragging, to));
      setDragging(to);
    }
  };

  const start = () => {
    const first =
      dealerIndex >= 0 ? dealerIndex : Math.floor(Math.random() * seats.length);
    const game = startGame(seats, first);
    if (game) onStart(game);
  };

  if (active.length < 2)
    return (
      <section className="text-center">
        <h2
          ref={arrive}
          tabIndex={-1}
          className="outline-none font-display text-2xl font-bold"
        >
          Willkommen!
        </h2>
        <p className="mt-2 text-muted">
          Lege mindestens zwei Spieler an, um ein Spiel zu starten.
        </p>
        <a
          href="#/spieler"
          className={`${btn} mt-4 inline-flex items-center bg-accent text-bg`}
        >
          Spieler anlegen
        </a>
      </section>
    );

  return (
    <section aria-labelledby="new-h" className="w-full text-left">
      <h2
        id="new-h"
        ref={arrive}
        tabIndex={-1}
        className="outline-none font-display text-2xl font-bold"
      >
        Neues Spiel
      </h2>
      <fieldset className="mt-2 min-w-0">
        <legend className="font-bold">Wer spielt mit?</legend>
        {active.map((p) => (
          <label key={p.id} className="flex min-h-11 items-center gap-3 py-1">
            <input
              type="checkbox"
              className="size-6"
              checked={seats.includes(p.id)}
              onChange={() => toggle(p.id)}
            />
            <Badge p={p} />
            <span className="flex-1 truncate text-lg font-bold">{p.name}</span>
          </label>
        ))}
      </fieldset>

      {seats.length > 0 && (
        <>
          <h3 className="mt-4 font-bold">Sitzreihenfolge</h3>
          <ol className="mt-1" onPointerMove={drag}>
            {seats.map((id, i) => {
              const p = byId.get(id) as Player;
              return (
                <li
                  key={id}
                  data-seat={i}
                  className={`flex items-center gap-2 py-1 ${dragging === i ? "opacity-60" : ""}`}
                >
                  <span
                    aria-hidden="true"
                    className="flex min-h-11 min-w-8 touch-none items-center justify-center text-2xl text-muted"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDragging(i);
                    }}
                    onPointerUp={() => setDragging(null)}
                    onPointerCancel={() => setDragging(null)}
                  >
                    ⠿
                  </span>
                  <Badge p={p} />
                  <span className="flex-1 truncate text-lg font-bold">
                    {p.name}
                  </span>
                  <button
                    type="button"
                    className={btn}
                    aria-label={`${p.name} nach oben`}
                    disabled={i === 0}
                    onClick={() => setOrder(move(seats, i, i - 1))}
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    className={btn}
                    aria-label={`${p.name} nach unten`}
                    disabled={i === seats.length - 1}
                    onClick={() => setOrder(move(seats, i, i + 1))}
                  >
                    ▼
                  </button>
                </li>
              );
            })}
          </ol>

          <label className="mt-4 flex flex-col gap-1 font-bold">
            Erster Geber
            <select
              className="h-11 rounded-xl border-2 border-ink/30 bg-paper px-3 text-lg font-normal"
              value={dealerIndex >= 0 ? dealer : ""}
              onChange={(e) => setDealer(e.target.value)}
            >
              <option value="">Zufällig</option>
              {seats.map((id) => (
                <option key={id} value={id}>
                  {byId.get(id)?.name}
                </option>
              ))}
            </select>
          </label>
        </>
      )}

      <button
        type="button"
        className={`${btn} mt-4 bg-accent text-bg`}
        disabled={seats.length < 2}
        onClick={start}
      >
        Spiel starten
      </button>
      {seats.length < 2 && (
        <p className="mt-1 text-sm text-muted">Mindestens 2 Spieler nötig.</p>
      )}
    </section>
  );
}
