import { describe, expect, it } from "vitest";
import { dealerOf, move, startGame, totals } from "./game";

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
  const game = { players: ["a", "b", "c"], dealer: 2, rounds: [] };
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
          { a: 10, b: 5 },
          { a: 3, c: 7 },
        ],
      }),
    ).toEqual({ a: 13, b: 5, c: 7 });
  });
});
