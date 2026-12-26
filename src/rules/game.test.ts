import { describe, expect, it } from "vitest";
import {
  blockedCard,
  closeRound,
  copies,
  dealerOf,
  EMPTY,
  finish,
  missing,
  move,
  newestFirst,
  placements,
  putRound,
  ranking,
  setResult,
  startGame,
  status,
  totals,
  viewRound,
} from "./game";
import type { Modifier, Result } from "./score";

describe("status / placements / finish", () => {
  // A result worth n points (1..12): a single number card.
  const pts = (n: number): Result => ({ numbers: [n], modifiers: [] });
  const mk = (rounds: Record<string, number>[]) => ({
    players: ["a", "b", "c"],
    dealer: 0,
    rounds: rounds.map((x) =>
      Object.fromEntries(Object.entries(x).map(([k, v]) => [k, pts(v)])),
    ),
    current: {},
  });
  const many = (n: number, round: Record<string, number>) =>
    Array.from({ length: n }, () => round);
  it("is open below 200 and without rounds", () => {
    expect(status(mk([])).kind).toBe("open");
    expect(status(mk([{ a: 12 }])).kind).toBe("open");
  });
  it("decides on a sole leader at 200+", () => {
    expect(status(mk(many(17, { a: 12, b: 1 })))).toEqual({
      kind: "decided",
      winner: "a",
      total: 204,
    });
  });
  it("is a tie when the top is shared at 200+", () => {
    expect(status(mk(many(20, { a: 10, b: 10, c: 1 })))).toEqual({
      kind: "tie",
      players: ["a", "b"],
      total: 200,
    });
  });
  it("re-runs on a correction and keeps later rounds", () => {
    const g = mk(many(17, { a: 12, b: 1 }));
    const fixed = putRound(g, 0, { ...g, current: { a: EMPTY, b: pts(12) } });
    expect(fixed.rounds).toHaveLength(17);
    expect(status(fixed).kind).toBe("open");
  });
  it("shares ranks for equal totals", () => {
    const g = {
      players: ["a", "b", "c", "d"],
      dealer: 0,
      rounds: [{ a: pts(9), b: pts(5), c: pts(5), d: pts(1) }],
      current: {},
    };
    expect(placements(g)).toEqual([
      { id: "a", rank: 1 },
      { id: "b", rank: 2 },
      { id: "c", rank: 2 },
      { id: "d", rank: 4 },
    ]);
  });
  it("finishes only a decided game", () => {
    expect(finish(mk([{ a: 5 }]))).toBeNull();
    const g = { ...mk(many(17, { a: 12, b: 1 })), current: { a: pts(3) } };
    expect(finish(g)?.current).toEqual({});
  });
});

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

describe("impossible results", () => {
  const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
  const mk = (n: number) =>
    startGame(ids(n), 0) as NonNullable<ReturnType<typeof startGame>>;
  const cards = (numbers: number[], modifiers: Modifier[] = []) => ({
    numbers,
    modifiers,
  });

  it("counts copies per card, doubled from 19 players", () => {
    const g = mk(2);
    expect([0, 1, 2, 12].map((n) => copies(g, n))).toEqual([1, 1, 2, 12]);
    expect(copies(g, "x2")).toBe(1);
    expect(copies(mk(18), 12)).toBe(12);
    expect(copies(mk(19), 12)).toBe(24);
    expect(copies(mk(19), "+4")).toBe(2);
  });

  it("locks a used-up card and names who holds it", () => {
    let g = setResult(mk(3), "p0", cards([5], ["+2"]));
    expect(blockedCard(g, "p1", 5)).toBeNull();
    expect(blockedCard(g, "p1", "+2")).toEqual({ kind: "taken", by: ["p0"] });
    expect(blockedCard(g, "p0", "+2")).toBeNull();
    g = setResult(g, "p1", cards([2]));
    expect(blockedCard(g, "p2", 2)).toBeNull();
    g = setResult(g, "p2", cards([2]));
    expect(blockedCard(g, "p0", 2)).toEqual({
      kind: "taken",
      by: ["p1", "p2"],
    });
    expect(blockedCard(g, "p1", 2)).toBeNull();
  });

  it("frees cards on change or clear; busts and empty results use none", () => {
    let g = setResult(mk(2), "p0", cards([0]));
    expect(blockedCard(g, "p1", 0)).not.toBeNull();
    g = setResult(g, "p0", { bust: true });
    expect(blockedCard(g, "p1", 0)).toBeNull();
    g = setResult(setResult(g, "p0", cards([0])), "p0", undefined);
    expect(blockedCard(g, "p1", 0)).toBeNull();
    expect(blockedCard(setResult(g, "p0", EMPTY), "p1", 0)).toBeNull();
  });

  it("starts fresh each round", () => {
    const g = setResult(setResult(mk(2), "p0", cards([0])), "p1", EMPTY);
    const next = closeRound(g);
    expect(next && blockedCard(next, "p1", 0)).toBeNull();
  });

  it("allows two holders of a card with two decks", () => {
    let g = setResult(mk(19), "p0", cards([0]));
    expect(blockedCard(g, "p1", 0)).toBeNull();
    g = setResult(g, "p1", cards([0]));
    expect(blockedCard(g, "p2", 0)).toEqual({
      kind: "taken",
      by: ["p0", "p1"],
    });
  });

  it("prevents a second Flip 7", () => {
    // With one deck a card in the other Flip 7 is taken anyway; the Flip 7 guard matters with two decks.
    const two = setResult(mk(19), "p0", cards([1, 2, 3, 4, 5, 6, 7]));
    const six = setResult(two, "p1", cards([8, 9, 10, 11, 12, 0]));
    expect(blockedCard(six, "p1", 1)).toEqual({ kind: "flip7", by: "p0" });
  });
});

describe("correcting a closed round", () => {
  const cards = (...numbers: number[]) => ({ numbers, modifiers: [] });
  const start = startGame(["a", "b"], 0) as NonNullable<
    ReturnType<typeof startGame>
  >;
  const closed = closeRound(
    setResult(setResult(start, "a", cards(5)), "b", cards(1)),
  ) as NonNullable<ReturnType<typeof closeRound>>;
  const open = setResult(closed, "a", cards(0));
  const view = viewRound(open, 0) as NonNullable<ReturnType<typeof viewRound>>;

  it("recalculates totals and keeps the open round", () => {
    const next = putRound(open, 0, setResult(view, "a", { bust: true }));
    expect(totals(next)).toEqual({ a: 0, b: 1 });
    expect(next.current).toEqual(open.current);
    expect(viewRound(open, 1)).toBeNull();
  });

  it("applies the entry limits to the closed round only", () => {
    expect(blockedCard(view, "a", 1)).toEqual({ kind: "taken", by: ["b"] });
    expect(blockedCard(view, "a", 0)).toBeNull(); // only held in the open round
  });

  it("keeps one result per player when one is cleared", () => {
    const next = putRound(open, 0, setResult(view, "b", undefined));
    expect(next.rounds[0]?.b).toEqual(EMPTY);
  });
});

describe("ranking", () => {
  const card = (n: number) => ({ numbers: [n], modifiers: [] });
  const g = {
    ...(startGame(["a", "b", "c"], 0) as NonNullable<
      ReturnType<typeof startGame>
    >),
    rounds: [{ a: card(1), b: card(5), c: card(5) }],
  };
  it("orders by total, ties keep seat order", () => {
    expect(ranking(g)).toEqual(["b", "c", "a"]);
  });
  it("can rank earlier totals", () => {
    expect(ranking(g, { a: 3, b: 1, c: 2 })).toEqual(["a", "c", "b"]);
  });
});

describe("newestFirst", () => {
  const g = (finishedAt?: number) => ({
    players: ["a", "b"],
    dealer: 0,
    rounds: [],
    current: {},
    finishedAt,
  });

  it("sorts by date, newest first, keeping the stored index", () => {
    const list = newestFirst([g(10), g(30), g(20)]);
    expect(list.map((x) => x.index)).toEqual([1, 2, 0]);
  });

  it("puts undated games last and breaks ties by later storage", () => {
    const list = newestFirst([g(), g(5), g(5)]);
    expect(list.map((x) => x.index)).toEqual([2, 1, 0]);
  });
});
