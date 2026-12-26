import { type Game, newestFirst, placements, totals } from "./game";
import { type Card, isFlip7, roundScore } from "./score";

export type Stats = {
  games: number;
  wins: number;
  /** wins / games, 0..1 */
  winRate: number;
  averagePlacement: number;
  averageRound: number;
  bestRound: number;
  highestTotal: number;
  /** busts / rounds, 0..1; an empty result is not a bust */
  bustRate: number;
  flip7s: number;
  /** Up to 3 cards held most often, most frequent first. */
  topCards: { card: Card; count: number }[];
  /** Final totals of the last 10 games, oldest first. */
  recent: number[];
};

/** Statistics of one player over finished games only, or null if they have none. */
export function statsFor(finished: Game[], id: string): Stats | null {
  const mine = newestFirst(finished)
    .map((x) => x.game)
    .filter((g) => g.players.includes(id));
  if (!mine.length) return null;

  const finals = mine.map((g) => totals(g)[id] ?? 0);
  const ranks = mine.map(
    (g) => placements(g).find((p) => p.id === id)?.rank ?? 0,
  );
  const results = mine.flatMap((g) =>
    g.rounds.flatMap((r) => (r[id] ? [r[id]] : [])),
  );
  const scores = results.map(roundScore);
  const counts = new Map<Card, number>();
  for (const r of results)
    if (!("bust" in r))
      for (const c of [...r.numbers, ...r.modifiers])
        counts.set(c, (counts.get(c) ?? 0) + 1);

  const wins = ranks.filter((r) => r === 1).length;
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  // No rounds is possible in odd stored data: guard every division.
  const per = (n: number, d: number) => (d ? n / d : 0);
  return {
    games: mine.length,
    wins,
    winRate: wins / mine.length,
    averagePlacement: sum(ranks) / mine.length,
    averageRound: per(sum(scores), scores.length),
    bestRound: Math.max(0, ...scores),
    highestTotal: Math.max(...finals),
    bustRate: per(results.filter((r) => "bust" in r).length, results.length),
    flip7s: results.filter(isFlip7).length,
    topCards: [...counts]
      .map(([card, count]) => ({ card, count }))
      .sort(
        (a, b) =>
          b.count - a.count ||
          String(a.card).localeCompare(String(b.card), "en", { numeric: true }),
      )
      .slice(0, 3),
    recent: finals.slice(0, 10).reverse(),
  };
}
