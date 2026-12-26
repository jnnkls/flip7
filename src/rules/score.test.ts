import { describe, expect, it } from "vitest";
import { isFlip7, type Modifier, roundScore, toggleCard } from "./score";

describe("toggleCard", () => {
  it("adds each card once and removes it on the second tap", () => {
    const r = toggleCard(toggleCard(undefined, 5), "x2");
    expect(r).toEqual({ numbers: [5], modifiers: ["x2"] });
    expect(toggleCard(r, 5)).toEqual({ numbers: [], modifiers: ["x2"] });
    expect(toggleCard(toggleCard(undefined, "+2"), "+2")).toBeUndefined();
  });

  it("lets an eighth number card not be selected and detects the Flip 7", () => {
    let r = undefined as ReturnType<typeof toggleCard>;
    for (const n of [0, 1, 2, 3, 4, 5, 6]) r = toggleCard(r, n);
    expect(isFlip7(r)).toBe(true);
    expect(toggleCard(r, 7)).toEqual(r);
    expect(isFlip7(toggleCard(r, 6))).toBe(false);
    expect(isFlip7({ bust: true })).toBe(false);
  });

  it("starts fresh from a bust", () => {
    expect(toggleCard({ bust: true }, 3)).toEqual({
      numbers: [3],
      modifiers: [],
    });
  });
});

describe("roundScore, order of operations", () => {
  it("doubles numbers only, then adds modifiers, then the Flip 7 bonus", () => {
    expect(
      roundScore({
        numbers: [0, 1, 2, 3, 4, 5, 6],
        modifiers: ["x2", "+10"],
      }),
    ).toBe(42 + 10 + 15);
  });
});

describe("roundScore", () => {
  it("sums number cards", () => {
    expect(roundScore({ numbers: [3, 5, 12], modifiers: [] })).toBe(20);
  });

  it("doubles the number cards with ×2, then adds +N modifiers", () => {
    expect(roundScore({ numbers: [3, 5], modifiers: ["x2", "+4"] })).toBe(20);
  });

  it("adds 15 for a Flip 7, where 0 counts as a number card", () => {
    expect(roundScore({ numbers: [0, 1, 2, 3, 4, 5, 6], modifiers: [] })).toBe(
      36,
    );
  });

  it("scores a bust and an empty result as 0", () => {
    expect(roundScore({ bust: true })).toBe(0);
    expect(roundScore({ numbers: [], modifiers: [] })).toBe(0);
  });

  it("gives ×2 alone nothing but counts other modifiers alone", () => {
    expect(roundScore({ numbers: [], modifiers: ["x2"] })).toBe(0);
    expect(roundScore({ numbers: [], modifiers: ["+6"] })).toBe(6);
  });
});

describe("official examples (rulebook edition 3.1, pages 5 and 10)", () => {
  const five = [3, 11, 5, 7, 10];
  it.each([
    ["numbers with +4", [11, 5, 12], ["+4"], 32],
    ["1. numbers only", five, [], 36],
    ["2. with x2", five, ["x2"], 72],
    ["3. with +10", five, ["+10"], 46],
    ["4. Flip 7", [...five, 9, 4], [], 64],
  ] as [string, number[], Modifier[], number][])(
    "%s",
    (_, numbers, modifiers, score) => {
      expect(roundScore({ numbers, modifiers })).toBe(score);
    },
  );
});
