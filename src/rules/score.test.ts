import { describe, expect, it } from "vitest";
import { roundScore } from "./score";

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
