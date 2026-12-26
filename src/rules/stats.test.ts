import { describe, expect, it } from "vitest";
import { EMPTY, type Game } from "./game";
import type { Result } from "./score";
import { statsFor } from "./stats";

const n = (...numbers: number[]): Result => ({ numbers, modifiers: [] });
const BUST: Result = { bust: true };
const game = (rounds: Record<string, Result>[], finishedAt: number): Game => ({
  players: ["a", "b"],
  dealer: 0,
  rounds,
  current: {},
  finishedAt,
});

describe("statsFor", () => {
  it("is null without finished games of the player", () => {
    expect(statsFor([], "a")).toBeNull();
    expect(statsFor([game([{ a: n(1), b: n(2) }], 1)], "z")).toBeNull();
  });

  it("derives everything from finished games", () => {
    const g1 = game(
      [
        { a: n(12, 11, 10, 9, 8, 7, 6), b: BUST }, // 63 + 15
        { a: BUST, b: EMPTY },
        { a: { numbers: [5], modifiers: ["x2"] }, b: n(1) }, // 10
      ],
      1,
    );
    const g2 = game([{ a: n(5), b: n(200) }], 2); // b wins
    const s = statsFor([g1, g2], "a");
    expect(s).toMatchObject({
      games: 2,
      wins: 1,
      winRate: 0.5,
      averagePlacement: 1.5,
      bestRound: 78,
      highestTotal: 88,
      flip7s: 1,
      recent: [88, 5],
    });
    expect(s?.bustRate).toBeCloseTo(1 / 4);
    expect(s?.averageRound).toBeCloseTo((78 + 0 + 10 + 5) / 4);
    expect(s?.topCards[0]).toEqual({ card: 5, count: 2 });
    // An empty result counts as a round but not as a bust.
    const b = statsFor([g1], "b");
    expect(b?.bustRate).toBeCloseTo(1 / 3);
  });

  it("does not divide by zero for games without rounds", () => {
    const s = statsFor([game([], 1)], "a");
    expect(s).toMatchObject({ averageRound: 0, bustRate: 0, bestRound: 0 });
  });

  it("charts only the last 10 games, oldest first", () => {
    const games = Array.from({ length: 12 }, (_, i) =>
      game([{ a: n(i + 1), b: n(1) }], i),
    );
    expect(statsFor(games, "a")?.recent).toEqual([
      3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
  });
});
