import { type Game, possible } from "./game";
import type { Player } from "./player";
import type { Modifier, Result } from "./score";

const VERSION = 1;

/** Everything the app stores: the players, the finished games and the running game (if any). */
export type Data = { players: Player[]; games: Game[]; game: Game | null };

/** The file content for `data`: versioned, with a marker so foreign JSON is recognised. */
export function exportData(data: Data): string {
  return JSON.stringify({ app: "flip7", version: VERSION, ...data }, null, 2);
}

class Bad extends Error {}
const need = (ok: boolean, why: string): void => {
  if (!ok) throw new Bad(why);
};
const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);
const str = (x: unknown, max: number): string => {
  need(typeof x === "string" && x.length <= max, "Ein Text ist ungültig.");
  return x as string;
};
const MODIFIERS = ["+2", "+4", "+6", "+8", "+10", "x2"];

function player(x: unknown): Player {
  need(isObj(x), "Ein Spieler ist ungültig.");
  const p = x as Record<string, unknown>;
  need(typeof p.archived === "boolean", "Ein Spieler ist ungültig.");
  // Ids are object keys: "toString" would find the built-in one. Colours end up in CSS: no url().
  need(!(String(p.id) in Object.prototype), "Ein Spieler ist ungültig.");
  need(
    /^#([0-9a-f]{3}){1,2}$/i.test(str(p.color, 20)),
    "Ein Spieler ist ungültig.",
  );
  return {
    id: str(p.id, 100),
    name: str(p.name, 100),
    color: str(p.color, 20),
    emoji: str(p.emoji, 20),
    archived: p.archived as boolean,
  };
}

function result(x: unknown): Result {
  need(isObj(x), "Ein Ergebnis ist ungültig.");
  const r = x as Record<string, unknown>;
  if ("bust" in r) {
    need(r.bust === true, "Ein Ergebnis ist ungültig.");
    return { bust: true };
  }
  const { numbers, modifiers } = r;
  need(
    Array.isArray(numbers) &&
      Array.isArray(modifiers) &&
      numbers.length <= 7 &&
      new Set(numbers).size === numbers.length &&
      numbers.every((n) => Number.isInteger(n) && n >= 0 && n <= 12) &&
      new Set(modifiers).size === modifiers.length &&
      modifiers.every((m) => MODIFIERS.includes(m)),
    "Ein Ergebnis ist ungültig.",
  );
  return { numbers: numbers as number[], modifiers: modifiers as Modifier[] };
}

function round(x: unknown, seated: string[]): Record<string, Result> {
  need(isObj(x), "Eine Runde ist ungültig.");
  const out: Record<string, Result> = {};
  for (const [id, r] of Object.entries(x as object)) {
    need(seated.includes(id), "Eine Runde nennt einen Spieler ohne Platz.");
    out[id] = result(r);
  }
  return out;
}

function game(x: unknown, known: Set<string>): Game {
  need(isObj(x), "Ein Spiel ist ungültig.");
  const g = x as Record<string, unknown>;
  const { players, dealer, rounds } = g;
  need(
    Array.isArray(players) &&
      players.length >= 2 &&
      new Set(players).size === players.length &&
      players.every((id) => typeof id === "string" && known.has(id)),
    "Ein Spiel nennt unbekannte oder doppelte Spieler.",
  );
  const seated = players as string[];
  need(
    Number.isInteger(dealer) &&
      (dealer as number) >= 0 &&
      (dealer as number) < seated.length,
    "Ein Spiel hat einen ungültigen Geber.",
  );
  need(Array.isArray(rounds), "Ein Spiel hat keine Runden.");
  const out: Game = {
    players: seated,
    dealer: dealer as number,
    rounds: (rounds as unknown[]).map((r) => round(r, seated)),
    current: round(g.current ?? {}, seated),
  };
  need(
    out.rounds.every((r) => possible(out, r)) &&
      possible(out, out.current, false),
    "Eine Runde ist mit diesem Kartenspiel nicht möglich.",
  );
  if (g.finishedAt !== undefined) {
    need(
      typeof g.finishedAt === "number" && Number.isFinite(g.finishedAt),
      "Ein Spiel hat ein ungültiges Datum.",
    );
    out.finishedAt = g.finishedAt as number;
  }
  return out;
}

/** Checks file text and returns clean data (unknown fields dropped), or a German message saying why not. */
export function parseBackup(text: string): { data: Data } | { error: string } {
  try {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new Bad("Die Datei ist keine gültige Sicherung.");
    }
    need(
      isObj(raw) && (raw as { app?: unknown }).app === "flip7",
      "Das ist keine Sicherung dieser App.",
    );
    const f = raw as Record<string, unknown>;
    need(
      typeof f.version === "number" && Number.isInteger(f.version),
      "Die Datei ist keine gültige Sicherung.",
    );
    need(
      (f.version as number) <= VERSION,
      "Die Sicherung stammt aus einer neueren Version der App. Bitte aktualisiere die App.",
    );
    need(
      (f.version as number) === VERSION,
      "Die Datei ist keine gültige Sicherung.",
    );
    need(
      Array.isArray(f.players) && Array.isArray(f.games),
      "Die Datei ist unvollständig.",
    );
    const players = (f.players as unknown[]).map(player);
    const known = new Set(players.map((p) => p.id));
    need(known.size === players.length, "Spieler kommen doppelt vor.");
    const games = (f.games as unknown[]).map((g) => game(g, known));
    const running = f.game == null ? null : game(f.game, known);
    return { data: { players, games, game: running } };
  } catch (e) {
    if (e instanceof Bad) return { error: e.message };
    throw e;
  }
}
