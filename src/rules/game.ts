import { type Card, isFlip7, type Result, roundScore } from "./score";

/** Player id -> result. */
type Round = Record<string, Result>;

/** A running game: seat order, index of the first dealer, closed rounds and the open round. */
export type Game = {
  players: string[];
  dealer: number;
  rounds: Round[];
  current: Round;
  /** Set by the UI when the game is archived (ms since epoch); the rules have no clock. */
  finishedAt?: number;
};

/** Finished games newest first, each with its index in the stored list (the identity for deleting). Games without a date come last. */
export function newestFirst(games: Game[]): { game: Game; index: number }[] {
  return games
    .map((game, index) => ({ game, index }))
    .sort(
      (a, b) =>
        (b.game.finishedAt ?? 0) - (a.game.finishedAt ?? 0) ||
        b.index - a.index,
    );
}

/** A new game, or null if it needs at least 2 distinct players or the dealer is not seated. */
export function startGame(order: string[], dealer: number): Game | null {
  if (order.length < 2 || new Set(order).size !== order.length) return null;
  if (!Number.isInteger(dealer) || dealer < 0 || dealer >= order.length)
    return null;
  return { players: order, dealer, rounds: [], current: {} };
}

/** Copy of the list with the item at `from` moved to `to` (clamped to the list). */
export function move<T>(list: T[], from: number, to: number): T[] {
  if (from < 0 || from >= list.length) return list;
  const next = [...list];
  next.splice(
    Math.max(0, Math.min(to, list.length - 1)),
    0,
    ...next.splice(from, 1),
  );
  return next;
}

/** The dealer rotates through the seat order, one seat per round. */
export function dealerOf(game: Game, round = game.rounds.length): string {
  return game.players[(game.dealer + round) % game.players.length] as string;
}

export function totals(game: Game): Record<string, number> {
  return Object.fromEntries(
    game.players.map((id) => [
      id,
      game.rounds.reduce((sum, r) => sum + (r[id] ? roundScore(r[id]) : 0), 0),
    ]),
  );
}

/** Player ids by total, highest first; equal totals keep seat order. */
export function ranking(
  game: Game,
  sums: Record<string, number> = totals(game),
): string[] {
  return [...game.players].sort((a, b) => (sums[b] ?? 0) - (sums[a] ?? 0));
}

export const TARGET = 200;

/** After the closed rounds: nobody at 200 yet, a sole leader at 200+ (decided), or a tie at the top at 200+ (another round). */
export type Status =
  | { kind: "open" }
  | { kind: "decided"; winner: string; total: number }
  | { kind: "tie"; players: string[]; total: number };

/** Derived from all closed rounds, so a correction of any round re-runs it. */
export function status(game: Game): Status {
  const sums = totals(game);
  const top = Math.max(...game.players.map((id) => sums[id] ?? 0));
  if (top < TARGET) return { kind: "open" };
  const leaders = game.players.filter((id) => sums[id] === top);
  return leaders.length === 1
    ? { kind: "decided", winner: leaders[0] as string, total: top }
    : { kind: "tie", players: leaders, total: top };
}

/** Final placement by total; equal totals share a rank (1, 2, 2, 4). */
export function placements(game: Game): { id: string; rank: number }[] {
  const sums = totals(game);
  const order = ranking(game, sums);
  return order.map((id) => ({
    id,
    rank: order.findIndex((o) => sums[o] === sums[id]) + 1,
  }));
}

/** The game as finished (open round dropped), or null while it is not decided. */
export function finish(game: Game): Game | null {
  return status(game).kind === "decided" ? { ...game, current: {} } : null;
}

/** Sets or (with undefined) clears a seated player's result in the open round. */
export function setResult(
  game: Game,
  id: string,
  result: Result | undefined,
): Game {
  if (!game.players.includes(id)) return game;
  const { [id]: _, ...rest } = game.current;
  return { ...game, current: result ? { ...rest, [id]: result } : rest };
}

/** The explicit empty result: no cards, 0 points, not a bust. */
export const EMPTY: Result = { numbers: [], modifiers: [] };

/** Copies of a card per round: one 0, one 1, n of each n from 2 to 12, one per modifier; doubled from 19 players (two decks). */
export function copies(game: Game, card: Card): number {
  const base = typeof card === "number" ? Math.max(1, card) : 1;
  return game.players.length >= 19 ? base * 2 : base;
}

/** Why a card cannot be added for a player: used up (held by `by`) or a second Flip 7. */
export type Block =
  { kind: "taken"; by: string[] } | { kind: "flip7"; by: string };

const holds = (r: Result | undefined, card: Card): boolean =>
  !!r &&
  !("bust" in r) &&
  (typeof card === "number"
    ? r.numbers.includes(card)
    : r.modifiers.includes(card));

/** A block if the player cannot take the card now; null if free, or already held (so it can be put back). */
export function blockedCard(game: Game, id: string, card: Card): Block | null {
  const r = game.current[id];
  if (holds(r, card)) return null;
  const by = game.players.filter(
    (p) => p !== id && holds(game.current[p], card),
  );
  if (by.length >= copies(game, card)) return { kind: "taken", by };
  const mine = r && !("bust" in r) ? r.numbers.length : 0;
  const other = game.players.find((p) => p !== id && isFlip7(game.current[p]));
  if (typeof card === "number" && mine === 6 && other)
    return { kind: "flip7", by: other };
  return null;
}

/** Players without a result in the open round, in seat order. */
export function missing(game: Game): string[] {
  return game.players.filter((id) => !game.current[id]);
}

/** Whether a closed round can have happened: a result per player, no more copies of a card than the deck has, one Flip 7 at most. */
export function possible(game: Game, round: Round, closed = true): boolean {
  const results = game.players.map((id) => round[id]);
  const cards = results.flatMap<Card>((r) =>
    r && !("bust" in r) ? [...r.numbers, ...r.modifiers] : [],
  );
  return (
    (!closed || results.every(Boolean)) &&
    results.filter((r) => isFlip7(r)).length <= 1 &&
    [...new Set(cards)].every(
      (c) => cards.filter((x) => x === c).length <= copies(game, c),
    )
  );
}

/** Closes the open round, or returns null while someone has no result or the game is already decided. The dealer moves on by itself. */
export function closeRound(game: Game): Game | null {
  if (missing(game).length || status(game).kind === "decided") return null;
  return { ...game, rounds: [...game.rounds, game.current], current: {} };
}

/** The game with closed round `i` in the place of the open one, so entry and limits work on it unchanged. Null if there is no such round. */
export function viewRound(game: Game, i: number): Game | null {
  const r = game.rounds[i];
  return r ? { ...game, current: r } : null;
}

/** Writes an edited view of round `i` back; the open round is kept. A cleared result becomes the empty result, as a closed round has one per player. */
export function putRound(game: Game, i: number, view: Game): Game {
  if (!game.rounds[i]) return game;
  const round = Object.fromEntries(
    game.players.map((id) => [id, view.current[id] ?? EMPTY]),
  );
  return { ...game, rounds: game.rounds.map((r, j) => (j === i ? round : r)) };
}
