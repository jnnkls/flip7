import { expect, type Page, test } from "@playwright/test";
import { tab } from "./helpers";

// Regression tests for the findings of the final review.

const player = (id: string, name = id) => ({
  id,
  name,
  color: "#e11d48",
  emoji: "🦊",
  archived: false,
});
const n = (...numbers: number[]) => ({ numbers, modifiers: [] });
/** A game with `rounds` equal rounds in which each player holds the given cards. */
const game = (cards: Record<string, number[]>, rounds: number) => ({
  players: Object.keys(cards),
  dealer: 0,
  rounds: Array.from({ length: rounds }, () =>
    Object.fromEntries(Object.entries(cards).map(([id, c]) => [id, n(...c)])),
  ),
  current: {},
});

/** Writes raw values into the app's storage and reloads. */
async function store(page: Page, values: Record<string, unknown>) {
  await page.evaluate(async (values) => {
    const db = await new Promise<IDBDatabase>((res) => {
      const r = indexedDB.open("flip7", 1);
      r.onsuccess = () => res(r.result);
    });
    await new Promise<void>((res) => {
      const tx = db.transaction("kv", "readwrite");
      for (const [k, v] of Object.entries(values))
        tx.objectStore("kv").put(v, k);
      tx.oncomplete = () => res();
    });
  }, values);
  await page.reload();
}
const read = (page: Page, key: string) =>
  page.evaluate(async (key) => {
    const db = await new Promise<IDBDatabase>((res) => {
      const r = indexedDB.open("flip7", 1);
      r.onsuccess = () => res(r.result);
    });
    return new Promise<unknown>((res) => {
      const r = db.transaction("kv").objectStore("kv").get(key);
      r.onsuccess = () => res(r.result);
    });
  }, key);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Willkommen!" }),
  ).toBeVisible();
});

test("long names never widen a page or hide the dealer", async ({ page }) => {
  const long = "W".repeat(30);
  await page.setViewportSize({ width: 320, height: 600 });
  const g = game({ a: [12], b: [5] }, 1);
  await store(page, {
    players: [player("a", long), player("b", long)],
    games: [{ ...g, finishedAt: 5 }],
  });
  for (const hash of [
    "#/",
    "#/spieler",
    "#/spieler/a",
    "#/historie",
    "#/historie/0",
  ]) {
    await page.goto(`/${hash}`);
    await expect(page.getByText(long).first()).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      hash,
    ).toBeLessThanOrEqual(320);
  }
  await page.goto("/#/spieler");
  const name = await page.getByText(long).first().boundingBox();
  expect(name?.width).toBeGreaterThan(80);

  await store(page, { game: g });
  await page.goto("/#/");
  const badge = page.getByText("Geber", { exact: true });
  await expect(badge).toBeVisible();
  // Topmost at its own centre: not clipped by the truncated name.
  expect(
    await badge.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return (
        document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el
      );
    }),
  ).toBe(true);
});

test("each view of the game starts at its top, the entry returns to its player", async ({
  page,
}) => {
  const ids = Array.from({ length: 12 }, (_, i) => `P${i + 1}`);
  const cards = Object.fromEntries(ids.map((id) => [id, [12]]));
  await store(page, {
    players: ids.map((id) => player(id)),
    game: { ...game(cards, 0), current: game(cards, 1).rounds[0] },
  });
  await page.getByRole("button", { name: /^P12,/ }).click();
  await expect(page.getByRole("heading", { name: "P12" })).toBeInViewport();
  await page.getByRole("button", { name: "Fertig" }).click();
  await expect(page.getByRole("button", { name: /^P12,/ })).toBeFocused();
  await expect(page.getByRole("button", { name: /^P12,/ })).toBeInViewport();
  await page.getByRole("button", { name: "Runde abschließen" }).click();
  const heading = page.getByRole("heading", { name: /Zwischenstand/ });
  await expect(heading).toBeInViewport();
  await expect(heading).toBeFocused();
  // The rows are a list of their own, not swallowed by the button.
  await expect(page.getByRole("listitem")).toHaveCount(12);
});

test("shared second place gets the same medal", async ({ page }) => {
  await store(page, {
    players: [player("a"), player("b"), player("c")],
    game: game({ a: [12], b: [5], c: [5] }, 17),
  });
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Spiel beenden" }).click();
  await expect(page.getByText("🥇")).toHaveCount(1);
  await expect(page.getByText("🥈")).toHaveCount(2);
  await expect(page.getByText("🥉")).toHaveCount(0);
});

test("a decided game takes no further round", async ({ page }) => {
  await store(page, {
    players: [player("a"), player("b")],
    game: game({ a: [12], b: [5] }, 17),
  });
  await expect(
    page.getByRole("button", { name: "Spiel beenden" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Runde abschließen" }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^a,/ })).toBeDisabled();
  await page.getByRole("button", { name: "Runde 1 korrigieren" }).click();
  await expect(page.getByRole("button", { name: /^a,/ })).toBeEnabled();
});

test("correcting a bust to nothing asks first", async ({ page }) => {
  const g = game({ a: [12], b: [5] }, 1);
  await store(page, {
    players: [player("a"), player("b")],
    game: { ...g, rounds: [{ a: { bust: true }, b: n(5) }] },
  });
  let asked = 0;
  page.on("dialog", (d) => {
    asked++;
    d.dismiss();
  });
  await page.getByRole("button", { name: "Runde 1 korrigieren" }).click();
  await page.getByRole("button", { name: /^a,/ }).click();
  await page.getByRole("button", { name: "Verzockt" }).click();
  expect(asked).toBe(1);
  await expect(page.getByText("Verzockt: 0 Punkte")).toBeVisible();
});

test("a second tab neither duplicates, deletes nor overwrites the wrong thing", async ({
  page,
  context,
}) => {
  const decided = game({ a: [12], b: [5] }, 17);
  const players = [player("a"), player("b")];
  await store(page, { players, game: decided });
  const other = await context.newPage();
  await other.goto("/");
  for (const p of [page, other]) p.on("dialog", (d) => d.accept());
  await expect(
    other.getByRole("button", { name: "Spiel beenden" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Spiel beenden" }).click();
  await expect(page.getByRole("heading", { name: /gewinnt/ })).toBeVisible();
  await other.getByRole("button", { name: "Spiel beenden" }).click();
  await expect(other.getByRole("alert")).toBeVisible();
  expect(await read(page, "games")).toHaveLength(1);

  // Coming back to a tab shows what is stored now.
  await other.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(
    other.getByRole("heading", { name: "Neues Spiel" }),
  ).toBeVisible();

  const games = [1, 2, 3].map((finishedAt) => ({ ...decided, finishedAt }));
  await store(page, { games });
  await page.goto("/#/historie/1");
  await other.goto("/#/historie/1");
  for (const p of [page, other])
    await expect(
      p.getByRole("button", { name: "Spiel löschen" }),
    ).toBeVisible();
  await page.getByRole("button", { name: "Spiel löschen" }).click();
  await expect(page.getByRole("heading", { name: "Historie" })).toBeVisible();
  await other.getByRole("button", { name: "Spiel löschen" }).click();
  await expect(other.getByRole("alert")).toBeVisible();
  expect(await read(page, "games")).toEqual([games[0], games[2]]);
});

for (const [what, values, hash] of [
  ["players", { players: "x" }, "#/"],
  ["running game", { game: { players: ["a", "b"], dealer: 0 } }, "#/"],
  ["history", { games: [{}] }, "#/historie"],
] as const)
  test(`damaged ${what}: a message and a way to the backup, no blank app`, async ({
    page,
  }) => {
    await store(page, { players: [player("a"), player("b")], ...values });
    await page.goto(`/${hash}`);
    await expect(page.getByRole("alert")).toBeVisible();
    await tab(page, "Sicherung");
    await expect(
      page.getByRole("button", { name: "Sicherung exportieren" }),
    ).toBeVisible();
  });

test("an import that breaks half way leaves the old data", async ({ page }) => {
  await store(page, { players: [player("a", "Anna")] });
  await tab(page, "Sicherung");
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let calls = 0;
    IDBObjectStore.prototype.put = function (...args) {
      if (++calls === 2) throw new Error("boom");
      return put.apply(this, args);
    };
  });
  page.on("dialog", (d) => d.accept());
  await page.locator('input[type="file"]').setInputFiles({
    name: "x.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ app: "flip7", version: 1, players: [], games: [] }),
    ),
  });
  await expect(page.getByRole("alert")).toContainText("unverändert");
  expect(await read(page, "players")).toHaveLength(1);
});

test("history address without a number opens no game", async ({ page }) => {
  await store(page, {
    players: [player("a"), player("b")],
    games: [{ ...game({ a: [12], b: [5] }, 17), finishedAt: 5 }],
  });
  for (const hash of ["#/historie/", "#/historie/0x0"]) {
    await page.goto(`/${hash}`);
    await expect(page.getByRole("heading", { name: "Historie" })).toBeVisible();
  }
});

test("strict content security policy holds up to the podium", async ({
  page,
}) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/content security policy/i.test(m.text())) violations.push(m.text());
  });
  await store(page, {
    players: [player("a"), player("b")],
    game: { ...game({ a: [12], b: [5] }, 16), current: { a: n(12), b: n(5) } },
  });
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Runde abschließen" }).click();
  await page.getByRole("button", { name: "Animation überspringen" }).click();
  await page.getByRole("button", { name: "Nächste Runde" }).click();
  await page.getByRole("button", { name: "Spiel beenden" }).click();
  await expect(page.getByRole("heading", { name: /gewinnt/ })).toBeVisible();
  expect(violations).toEqual([]);
  // Foreign requests are blocked even if something slips through.
  expect(
    await page.evaluate(() =>
      fetch("https://example.invalid/").then(
        () => "sent",
        () => "failed",
      ),
    ),
  ).toBe("failed");
  expect(violations).toHaveLength(1);
});
