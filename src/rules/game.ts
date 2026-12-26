import { type Result, roundScore } from "./score";

/** Player id -> result. */
type Round = Record<string, Result>;

/** A running game: seat order, index of the first dealer, closed rounds and the open round. */
export type Game = {
  players: string[];
  dealer: number;
  rounds: Round[];
  current: Round;
};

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

/** Players without a result in the open round, in seat order. */
export function missing(game: Game): string[] {
  return game.players.filter((id) => !game.current[id]);
}

/** Closes the open round, or returns null while someone has no result. The dealer moves on by itself. */
export function closeRound(game: Game): Game | null {
  if (missing(game).length) return null;
  return { ...game, rounds: [...game.rounds, game.current], current: {} };
}
