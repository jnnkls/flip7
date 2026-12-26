import { useEffect, useState } from "react";
import { cleanName, type Player, removalFor } from "./rules/player";
import { load } from "./storage";

const COLORS = [
  ["Rot", "#e11d48"],
  ["Orange", "#ea580c"],
  ["Gelb", "#ca8a04"],
  ["Grün", "#16a34a"],
  ["Blau", "#2563eb"],
  ["Lila", "#9333ea"],
] as const;
const EMOJIS = ["🦊", "🐼", "🐸", "🦄", "🐙", "🦖", "🐧", "🐝", "🦉", "🐢"];

type Draft = { id: string | null; name: string; color: string; emoji: string };

/** Each new player starts with a different look. */
const blank = (n: number): Draft => ({
  id: null,
  name: "",
  color: COLORS[n % COLORS.length]?.[1] ?? COLORS[0][1],
  emoji: EMOJIS[n % EMOJIS.length] ?? "🦊",
});

export const btn =
  "min-h-11 min-w-11 rounded-xl border-2 border-ink/30 px-3 font-bold disabled:opacity-40";

export function Badge({ p }: { p: Player }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-11 shrink-0 items-center justify-center rounded-full text-2xl"
      style={{ background: p.color }}
    >
      {p.emoji}
    </span>
  );
}

export function Players({
  players,
  inGame,
  onChange,
}: {
  players: Player[];
  /** Ids of players in the running game; they cannot be deleted or archived. */
  inGame: string[];
  onChange: (players: Player[]) => void;
}) {
  const [games, setGames] = useState<{ players: string[] }[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [failure, setFailure] = useState("");

  useEffect(() => {
    load<{ players: string[] }[]>("games", []).then(setGames, () =>
      setFailure(
        "Die Spiele konnten nicht geladen werden. Entfernen ist deshalb gerade nicht möglich.",
      ),
    );
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const name = cleanName(draft.name);
    if (!name) {
      setError("Bitte gib einen Namen ein.");
      return;
    }
    const { color, emoji } = draft;
    onChange(
      draft.id
        ? players.map((p) =>
            p.id === draft.id ? { ...p, name, color, emoji } : p,
          )
        : [
            ...players,
            { id: crypto.randomUUID(), name, color, emoji, archived: false },
          ],
    );
    setDraft(null);
    setError("");
  };

  const remove = (p: Player) => {
    if (!games) return;
    if (removalFor(p.id, games) === "archive") {
      onChange(
        players.map((x) => (x.id === p.id ? { ...x, archived: true } : x)),
      );
    } else if (window.confirm(`${p.name} wirklich löschen?`)) {
      onChange(players.filter((x) => x.id !== p.id));
    }
  };

  const setArchived = (p: Player, archived: boolean) =>
    onChange(players.map((x) => (x.id === p.id ? { ...x, archived } : x)));

  const row = (p: Player, actions: React.ReactNode) => (
    <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1">
      <Badge p={p} />
      <span className="min-w-24 flex-1 truncate text-lg font-bold">
        {p.name}
      </span>
      <span className="ml-auto flex gap-2">
        <a
          href={`#/spieler/${p.id}`}
          className={`${btn} inline-flex items-center justify-center`}
          aria-label={`Statistik von ${p.name}`}
        >
          📊
        </a>
        {actions}
      </span>
    </li>
  );

  const active = players.filter((p) => !p.archived);
  const archived = players.filter((p) => p.archived);

  return (
    <section aria-labelledby="players-h" className="w-full text-left">
      <h2 id="players-h" className="font-display text-2xl font-bold">
        Spieler
      </h2>

      {failure && (
        <p role="alert" className="font-bold text-accent">
          {failure}
        </p>
      )}
      {active.length === 0 && !draft && (
        <p className="mt-2 text-muted">Noch keine Spieler.</p>
      )}
      <ul className="mt-2">
        {active.map((p) =>
          row(
            p,
            <>
              <button
                type="button"
                className={btn}
                aria-label={`${p.name} bearbeiten`}
                onClick={() => setDraft({ ...p })}
              >
                ✏️
              </button>
              <button
                type="button"
                className={btn}
                aria-label={
                  inGame.includes(p.id)
                    ? `${p.name} entfernen (nicht möglich: spielt gerade mit)`
                    : `${p.name} entfernen`
                }
                disabled={!games || inGame.includes(p.id)}
                onClick={() => remove(p)}
              >
                🗑️
              </button>
            </>,
          ),
        )}
      </ul>

      {draft ? (
        <form onSubmit={submit} className="mt-3 flex flex-col gap-4" noValidate>
          <label className="flex flex-col gap-1 font-bold">
            Name
            <input
              className="min-h-11 rounded-xl border-2 border-ink/30 bg-paper px-3 text-lg font-normal"
              value={draft.name}
              maxLength={30}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              aria-invalid={error !== ""}
              aria-describedby={error ? "name-err" : undefined}
            />
          </label>
          {error && (
            <p id="name-err" role="alert" className="font-bold text-accent">
              {error}
            </p>
          )}
          <fieldset className="flex flex-wrap gap-2">
            <legend className="font-bold">Farbe</legend>
            {COLORS.map(([label, c]) => (
              <label key={c} className="relative">
                <input
                  type="radio"
                  name="color"
                  className="peer sr-only"
                  aria-label={label}
                  checked={draft.color === c}
                  onChange={() => setDraft({ ...draft, color: c })}
                />
                <span
                  className="block size-11 rounded-full border-4 border-transparent peer-checked:border-ink peer-focus-visible:outline-2"
                  style={{ background: c }}
                />
              </label>
            ))}
          </fieldset>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="font-bold">Emoji</legend>
            {EMOJIS.map((em) => (
              <label key={em}>
                <input
                  type="radio"
                  name="emoji"
                  className="peer sr-only"
                  aria-label={em}
                  checked={draft.emoji === em}
                  onChange={() => setDraft({ ...draft, emoji: em })}
                />
                <span className="flex size-11 items-center justify-center rounded-xl border-4 border-transparent text-2xl peer-checked:border-ink peer-focus-visible:outline-2">
                  {em}
                </span>
              </label>
            ))}
          </fieldset>
          <div className="flex gap-2">
            <button type="submit" className={`${btn} bg-accent text-bg`}>
              Speichern
            </button>
            <button
              type="button"
              className={btn}
              onClick={() => {
                setDraft(null);
                setError("");
              }}
            >
              Abbrechen
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className={`${btn} mt-3 bg-accent text-bg`}
          onClick={() => setDraft(blank(players.length))}
        >
          Spieler hinzufügen
        </button>
      )}

      {archived.length > 0 && (
        <>
          <h3 className="mt-6 font-display text-xl font-bold">Archiv</h3>
          <ul>
            {archived.map((p) =>
              row(
                p,
                <button
                  type="button"
                  className={btn}
                  aria-label={`${p.name} reaktivieren`}
                  onClick={() => setArchived(p, false)}
                >
                  Reaktivieren
                </button>,
              ),
            )}
          </ul>
        </>
      )}
    </section>
  );
}
