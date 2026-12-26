import { describe, expect, it } from "vitest";
import {
  closeRound,
  dealerOf,
  missing,
  move,
  setResult,
  startGame,
  totals,
} from "./game";

describe("startGame", () => {
  it("needs at least 2 players", () => {
    expect(startGame([], 0)).toBeNull();
    expect(startGame(["a"], 0)).toBeNull();
  });
  it("has no upper limit", () => {
    const ids = Array.from({ length: 30 }, (_, i) => `p${i}`);
    expect(startGame(ids, 5)?.players).toHaveLength(30);
  });
  it("rejects duplicates and a dealer outside the seats", () => {
    expect(startGame(["a", "a"], 0)).toBeNull();
    expect(startGame(["a", "b"], 2)).toBeNull();
    expect(startGame(["a", "b"], -1)).toBeNull();
  });
  it("starts with no rounds", () => {
    expect(startGame(["a", "b"], 1)).toEqual({
      players: ["a", "b"],
      dealer: 1,
      rounds: [],
      current: {},
    });
  });
});

describe("move", () => {
  it("moves an item and keeps the input", () => {
    const list = ["a", "b", "c"];
    expect(move(list, 0, 2)).toEqual(["b", "c", "a"]);
    expect(list).toEqual(["a", "b", "c"]);
  });
  it("clamps and ignores bad indexes", () => {
    expect(move(["a", "b"], 1, 5)).toEqual(["a", "b"]);
    expect(move(["a", "b"], 1, -3)).toEqual(["b", "a"]);
    expect(move(["a", "b"], 4, 0)).toEqual(["a", "b"]);
  });
});

describe("dealerOf / totals", () => {
  const game = { players: ["a", "b", "c"], dealer: 2, rounds: [], current: {} };
  const cards = (...numbers: number[]) => ({ numbers, modifiers: [] });
  it("passes the deal on each round", () => {
    expect(dealerOf(game)).toBe("c");
    expect(dealerOf(game, 1)).toBe("a");
    expect(dealerOf(game, 3)).toBe("c");
  });
  it("sums round scores per player", () => {
    expect(totals(game)).toEqual({ a: 0, b: 0, c: 0 });
    expect(
      totals({
        ...game,
        rounds: [
          { a: cards(10), b: cards(5) },
          { a: cards(3), c: { bust: true as const } },
        ],
      }),
    ).toEqual({ a: 13, b: 5, c: 0 });
  });
});

describe("recording a round", () => {
  const game = startGame(["a", "b", "c"], 0) as NonNullable<
    ReturnType<typeof startGame>
  >;
  const cards = (...numbers: number[]) => ({ numbers, modifiers: [] });

  it("saves results in any order and lets them change or clear", () => {
    const g1 = setResult(game, "c", cards(4));
    expect(missing(g1)).toEqual(["a", "b"]);
    const g2 = setResult(g1, "c", { bust: true });
    expect(g2.current.c).toEqual({ bust: true });
    expect(missing(setResult(g2, "c", undefined))).toEqual(["a", "b", "c"]);
    expect(setResult(game, "x", cards(1))).toBe(game);
  });

  it("closes only when everyone has a result, then moves the dealer on", () => {
    let g = setResult(setResult(game, "a", cards(5, 6)), "b", {
      bust: true,
    });
    expect(closeRound(g)).toBeNull();
    g = setResult(g, "c", cards(0));
    const closed = closeRound(g);
    expect(closed?.current).toEqual({});
    expect(closed && totals(closed)).toEqual({ a: 11, b: 0, c: 0 });
    expect(closed && dealerOf(closed)).toBe("b");
  });
});
