import { describe, expect, it } from "vitest";
import { type Data, exportData, parseBackup } from "./backup";

const p = (id: string) => ({
  id,
  name: `<b>${id}</b>`,
  color: "#fff",
  emoji: "🦊",
  archived: false,
});
const data: Data = {
  players: [p("a"), p("b")],
  games: [
    {
      players: ["a", "b"],
      dealer: 1,
      rounds: [
        { a: { numbers: [1, 2], modifiers: ["x2"] }, b: { bust: true } },
      ],
      current: {},
      finishedAt: 5,
    },
  ],
  game: {
    players: ["b", "a"],
    dealer: 0,
    rounds: [],
    current: { a: { numbers: [], modifiers: [] } },
  },
};
const file = (patch: object) =>
  JSON.stringify({ ...JSON.parse(exportData(data)), ...patch });

describe("backup", () => {
  it("restores exactly what was exported", () => {
    expect(parseBackup(exportData(data))).toEqual({ data });
  });
  it("accepts no running game", () => {
    const d = { ...data, game: null };
    expect(parseBackup(exportData(d))).toEqual({ data: d });
  });
  it.each([
    ["not json", "{"],
    ["a list", "[]"],
    ["foreign", JSON.stringify({ version: 1, players: [], games: [] })],
    ["newer", file({ version: 2 })],
    ["version 0", file({ version: 0 })],
    ["no games", file({ games: undefined })],
    ["duplicate players", file({ players: [p("a"), p("a")] })],
    ["unknown player in game", file({ players: [p("a")] })],
    ["bad dealer", file({ game: { ...data.game, dealer: 2 } })],
    [
      "card 13",
      file({
        game: {
          ...data.game,
          rounds: [{ a: { numbers: [13], modifiers: [] } }],
        },
      }),
    ],
    [
      "duplicate card",
      file({
        game: {
          ...data.game,
          rounds: [{ a: { numbers: [1, 1], modifiers: [] } }],
        },
      }),
    ],
    [
      "round for unseated player",
      file({ game: { ...data.game, rounds: [{ z: { bust: true } }] } }),
    ],
    ...["toString", "constructor", "__proto__"].map((id) => [
      `player id ${id}`,
      file({ players: [p("a"), p("b"), p(id)] }),
    ]),
    [
      "colour that loads a foreign address",
      file({ players: [{ ...p("a"), color: "url(//a.co/x)" }, p("b")] }),
    ],
    [
      "more copies of a card than the deck has",
      file({
        game: {
          ...data.game,
          current: {
            a: { numbers: [0], modifiers: [] },
            b: { numbers: [0], modifiers: [] },
          },
        },
      }),
    ],
    [
      "closed round with a missing result",
      file({ game: { ...data.game, rounds: [{ a: { bust: true } }] } }),
    ],
    ["name not text", file({ players: [{ ...p("a"), name: 5 }, p("b")] })],
  ])("rejects %s", (_, text) => {
    expect(parseBackup(text)).toHaveProperty("error");
  });
  it("drops unknown fields", () => {
    const r = parseBackup(file({ players: [{ ...p("a"), evil: 1 }, p("b")] }));
    expect(r).toEqual({ data });
  });
});
