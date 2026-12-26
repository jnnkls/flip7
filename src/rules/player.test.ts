import { describe, expect, it } from "vitest";
import { cleanName, removalFor } from "./player";

describe("cleanName", () => {
  it("trims names and rejects blank ones", () => {
    expect(cleanName("  Anna ")).toBe("Anna");
    expect(cleanName("")).toBeNull();
    expect(cleanName(" \t ")).toBeNull();
  });
});

describe("removalFor", () => {
  it("deletes a player who never played", () => {
    expect(removalFor("a", [])).toBe("delete");
    expect(removalFor("a", [{ players: ["b", "c"] }])).toBe("delete");
  });

  it("archives a player who took part in any game", () => {
    expect(removalFor("a", [{ players: ["b"] }, { players: ["a", "b"] }])).toBe(
      "archive",
    );
  });
});
