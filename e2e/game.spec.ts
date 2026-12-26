import { expect, test } from "@playwright/test";

async function addPlayer(page: import("@playwright/test").Page, name: string) {
  await page.getByRole("button", { name: "Spieler hinzufügen" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
}

test("start, reorder, resume after reload, lock players, discard", async ({
  page,
}) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await expect(page.getByRole("button", { name: "Spiel starten" })).toHaveCount(
    0,
  );
  await addPlayer(page, "Ben");
  await addPlayer(page, "Cleo");

  const start = page.getByRole("button", { name: "Spiel starten" });
  await expect(start).toBeDisabled();
  await page.getByRole("checkbox", { name: /Anna/ }).check();
  await expect(start).toBeDisabled();
  await page.getByRole("checkbox", { name: /Ben/ }).check();
  await page.getByRole("checkbox", { name: /Cleo/ }).check();
  await page.getByRole("button", { name: "Cleo nach oben" }).click();
  const dealerBox = await page.getByLabel("Erster Geber").boundingBox();
  expect(dealerBox?.height).toBeGreaterThanOrEqual(44);
  await page.getByLabel("Erster Geber").selectOption({ label: "Ben" });
  await start.click();

  await expect(
    page.getByRole("heading", { name: "Laufendes Spiel" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Spiel starten" })).toHaveCount(
    0,
  );
  await page.reload();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
  await expect(page.getByRole("heading", { name: "Runde 1" })).toBeVisible();
  const rows = page
    .getByRole("listitem")
    .filter({ hasText: "Noch kein Ergebnis" });
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText("Anna");
  await expect(rows.nth(1)).toContainText("Cleo");
  await expect(rows.nth(2)).toContainText("Ben");
  await expect(rows.nth(2)).toContainText("Geber");
  await expect(rows.nth(0)).toContainText("0");

  await expect(
    page.getByRole("button", { name: /Anna entfernen/ }),
  ).toBeDisabled();

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Spiel verwerfen" }).click();
  await expect(
    page.getByRole("button", { name: "Spiel starten" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Spiel fortsetzen" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Anna entfernen" }),
  ).toBeEnabled();
});

test("record a round: cards, bust, Flip 7, change, close", async ({ page }) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await page.getByRole("checkbox", { name: /Anna/ }).check();
  await page.getByRole("checkbox", { name: /Ben/ }).check();
  await page.getByLabel("Erster Geber").selectOption({ label: "Anna" });
  await page.getByRole("button", { name: "Spiel starten" }).click();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();

  const close = page.getByRole("button", { name: "Runde abschließen" });
  await expect(close).toBeDisabled();
  await expect(page.getByText("Es fehlt noch: Anna, Ben")).toBeVisible();

  // Anna: ×2 on 3 and 5, then +4 = 20; a result can be changed, and a card toggled off.
  await page.getByRole("button", { name: /^Anna,/ }).click();
  for (const card of ["3", "5", "×2", "+4", "9"]) {
    await page.getByRole("button", { name: `Karte ${card}` }).click();
    await expect(
      page.getByRole("button", { name: `Karte ${card}` }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Karte 9" }).click();
  await expect(page.getByText("20 Punkte in dieser Runde")).toBeVisible();

  // Flip 7: seven number cards, the eighth is locked.
  for (const n of [0, 1, 2, 4]) {
    await page.getByRole("button", { name: `Karte ${n}`, exact: true }).click();
    await expect(
      page.getByRole("button", { name: `Karte ${n}`, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  await expect(page.getByText("Flip 7! +15 Punkte")).toHaveCount(0);
  await page.getByRole("button", { name: "Karte 6" }).click();
  await expect(page.getByText("Flip 7! +15 Punkte")).toBeVisible();
  await expect(page.getByRole("button", { name: "Karte 12" })).toBeDisabled();
  await page.getByRole("button", { name: "Fertig" }).click();

  // Ben: bust in one tap.
  await page.getByRole("button", { name: /^Ben,/ }).click();
  await page.getByRole("button", { name: "Verzockt" }).click();
  await expect(page.getByText("Verzockt: 0 Punkte")).toBeVisible();
  await page.getByRole("button", { name: "Fertig" }).click();

  await page.reload();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
  await expect(
    page.getByRole("button", { name: /^Ben,.*verzockt/ }),
  ).toBeVisible();
  await expect(close).toBeEnabled();
  await close.click();

  // Ranking: Anna 61 with a Flip 7, Ben busted; tap skips, tap again continues.
  await expect(
    page.getByRole("heading", { name: "Runde 1: Zwischenstand" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Animation überspringen" }).click();
  await expect(page.getByText("+61 · Flip 7")).toBeVisible();
  await expect(page.getByText("Verzockt 💥")).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: "Anna: 61 von 200" }),
  ).toHaveAttribute("aria-valuenow", "61");
  await page.getByRole("button", { name: "Nächste Runde" }).click();

  await expect(
    page.getByText(/Runde 1 abgeschlossen. Neuer Geber: Ben/),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Runde 2" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Anna, 61 Punkte/ }),
  ).toBeVisible();
  await expect(close).toBeDisabled();
});

test("impossible results: locked card names the holder, empty result confirms", async ({
  page,
}) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await page.getByRole("checkbox", { name: /Anna/ }).check();
  await page.getByRole("checkbox", { name: /Ben/ }).check();
  await page.getByRole("button", { name: "Spiel starten" }).click();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();

  await page.getByRole("button", { name: /^Anna,/ }).click();
  await page.getByRole("button", { name: "Karte 0" }).click();
  await page.getByRole("button", { name: "Karte +2" }).click();
  await page.getByRole("button", { name: "Fertig" }).click();

  await page.getByRole("button", { name: /^Ben,/ }).click();
  const zero = page.getByRole("button", { name: "Karte 0, gesperrt" });
  await expect(zero).toHaveAttribute("aria-disabled", "true");
  await zero.click({ force: true }); // Playwright waits for enabled on aria-disabled
  await expect(page.getByRole("status")).toContainText("Anna hat sie schon");
  await expect(page.getByText("0 Punkte in dieser Runde")).toBeVisible();

  // Empty result: needs confirmation, is not a bust, and frees nothing it never held.
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Leeres Ergebnis" }).click();
  await expect(
    page.getByRole("button", { name: "Leeres Ergebnis" }),
  ).toHaveAttribute("aria-pressed", "false");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Leeres Ergebnis" }).click();
  await expect(page.getByRole("button", { name: "Verzockt" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.getByRole("button", { name: "Fertig" }).click();
  await expect(
    page.getByRole("button", { name: /^Ben,.*0 in dieser Runde/ }),
  ).toBeVisible();

  // Clearing Anna's result frees her cards.
  await page.getByRole("button", { name: /^Anna,/ }).click();
  await page.getByRole("button", { name: "Karte 0" }).click();
  await page.getByRole("button", { name: "Karte +2" }).click();
  await page.getByRole("button", { name: "Fertig" }).click();
  await page.getByRole("button", { name: /^Ben,/ }).click();
  await expect(
    page.getByRole("button", { name: "Karte 0", exact: true }),
  ).toBeVisible();
});

async function playRound1(page: import("@playwright/test").Page) {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await page.getByRole("checkbox", { name: /Anna/ }).check();
  await page.getByRole("checkbox", { name: /Ben/ }).check();
  await page.getByRole("button", { name: "Spiel starten" }).click();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
  await page.getByRole("button", { name: /^Anna,/ }).click();
  await page.getByRole("button", { name: "Karte 5" }).click();
  await page.getByRole("button", { name: "Fertig" }).click();
  await page.getByRole("button", { name: /^Ben,/ }).click();
  await page.getByRole("button", { name: "Karte 9" }).click();
  await page.getByRole("button", { name: "Fertig" }).click();
  await page.getByRole("button", { name: "Runde abschließen" }).click();
}

/** Stores a game with `n` rounds of the given card per player (by name), without playing them. */
async function seed(
  page: import("@playwright/test").Page,
  cards: Record<string, number>,
  n: number,
) {
  await page.evaluate(
    async ([cards, n]) => {
      const db = await new Promise<IDBDatabase>((res, rej) => {
        const r = indexedDB.open("flip7", 1);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const store = (m: IDBTransactionMode) =>
        db.transaction("kv", m).objectStore("kv");
      const players = await new Promise<{ id: string; name: string }[]>(
        (res) => {
          const r = store("readonly").get("players");
          r.onsuccess = () => res(r.result);
        },
      );
      const round = Object.fromEntries(
        players.map((p) => [
          p.id,
          {
            numbers: [(cards as Record<string, number>)[p.name]],
            modifiers: [],
          },
        ]),
      );
      await new Promise<void>((res) => {
        const tx = db.transaction("kv", "readwrite");
        tx.objectStore("kv").put(
          {
            players: players.map((p) => p.id),
            dealer: 0,
            rounds: Array.from({ length: n as number }, () => round),
            current: {},
          },
          "game",
        );
        tx.oncomplete = () => res();
      });
    },
    [cards, n] as const,
  );
  await page.reload();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
}

test("end of game: tie goes on, correction re-checks, podium, rematch", async ({
  page,
}) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await addPlayer(page, "Cleo");

  await seed(page, { Anna: 10, Ben: 10, Cleo: 1 }, 20);
  await expect(
    page.getByText(/Gleichstand an der Spitze mit 200/),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Spiel beenden" })).toHaveCount(
    0,
  );

  await seed(page, { Anna: 12, Ben: 5, Cleo: 5 }, 17);
  await expect(page.getByText(/Anna führt allein mit 204/)).toBeVisible();

  // Correcting round 1 re-runs the check and keeps the other 16 rounds.
  await page.getByRole("button", { name: "Runde 1 korrigieren" }).click();
  await page.getByRole("button", { name: /^Anna,/ }).click();
  await page.getByRole("button", { name: "Karte 12" }).click();
  await page.getByRole("button", { name: "Fertig" }).click();
  await page.getByRole("button", { name: "Zurück" }).click();
  // 192 points: no longer decided, the game goes on.
  await expect(page.getByText(/Anna führt allein/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Spiel beenden" })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Runde 1 korrigieren" }).click();
  await page.getByRole("button", { name: /^Anna,/ }).click();
  await page.getByRole("button", { name: "Karte 12" }).click();
  await page.getByRole("button", { name: "Fertig" }).click();
  await page.getByRole("button", { name: "Zurück" }).click();
  await expect(page.getByText(/Anna führt allein mit 204/)).toBeVisible();

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Spiel beenden" }).click();
  await expect(
    page.getByRole("heading", { name: /Spiel beendet: Anna gewinnt/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("listitem", { name: /^Platz 1: Anna/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("listitem", { name: /^Platz 2: Ben/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("listitem", { name: /^Platz 2: Cleo/ }),
  ).toBeVisible();

  // Locked and stored: no game runs any more, also after a reload.
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Spiel fortsetzen" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Spiel starten" }),
  ).toBeVisible();
  // Players in a finished game are archived, not deleted.
  await expect(
    page.getByRole("button", { name: "Anna entfernen" }),
  ).toBeEnabled();
});

test("end of game: podium, rematch with the same players, reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await seed(page, { Anna: 12, Ben: 1 }, 17);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Spiel beenden" }).click();
  await expect(page.getByRole("button", { name: "Revanche" })).toBeVisible();
  const box = await page
    .getByRole("button", { name: "Revanche" })
    .boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await page.getByRole("button", { name: "Revanche" }).click();
  await expect(page.getByRole("checkbox", { name: /Anna/ })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: /Ben/ })).toBeChecked();
  await expect(
    page.getByRole("button", { name: "Spiel starten" }),
  ).toBeEnabled();
});

test("ranking: reduced motion shows the final state at once", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await playRound1(page);
  await expect(
    page.getByRole("progressbar", { name: "Ben: 9 von 200" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Nächste Runde" }),
  ).toBeVisible();
  // Rows keep seat order in the DOM; Ben (9) sits above Anna (5) on screen.
  const y = async (name: string) =>
    (await page.getByRole("progressbar", { name }).boundingBox())?.y ?? 0;
  expect(await y("Ben: 9 von 200")).toBeLessThan(await y("Anna: 5 von 200"));
});

test("ranking: reload during the animation loses nothing", async ({ page }) => {
  await playRound1(page);
  await expect(
    page.getByRole("button", { name: "Animation überspringen" }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
  await expect(page.getByRole("heading", { name: "Runde 2" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Ben, 9 Punkte/ }),
  ).toBeVisible();
});

test("correct an earlier round: limits, totals, open round kept, reload", async ({
  page,
}) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await page.getByRole("checkbox", { name: /Anna/ }).check();
  await page.getByRole("checkbox", { name: /Ben/ }).check();
  await page.getByRole("button", { name: "Spiel starten" }).click();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();

  // Round 1: Anna 5, Ben 1.
  await page.getByRole("button", { name: /^Anna,/ }).click();
  await page.getByRole("button", { name: "Karte 5" }).click();
  await page.getByRole("button", { name: "Fertig" }).click();
  await page.getByRole("button", { name: /^Ben,/ }).click();
  await page.getByRole("button", { name: "Karte 1", exact: true }).click();
  await page.getByRole("button", { name: "Fertig" }).click();
  await page.getByRole("button", { name: "Runde abschließen" }).click();
  await page.getByRole("button", { name: "Animation überspringen" }).click();
  await page.getByRole("button", { name: "Nächste Runde" }).click();

  // Open round 2: Anna has a 3 already.
  await page.getByRole("button", { name: /^Anna,/ }).click();
  await page.getByRole("button", { name: "Karte 3" }).click();
  await page.getByRole("button", { name: "Fertig" }).click();

  await page.getByRole("button", { name: "Runde 1 korrigieren" }).click();
  await page.getByRole("button", { name: /^Anna,/ }).click();
  // Ben holds the 1 in round 1, so it is locked here; the 3 of round 2 is not.
  await expect(
    page.getByRole("button", { name: "Karte 1, gesperrt" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Karte 3" }).click();
  await page.getByRole("button", { name: "Fertig" }).click();
  await expect(
    page.getByRole("button", { name: /^Anna, 8 Punkte/ }),
  ).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
  await expect(
    page.getByRole("button", { name: /^Anna, 8 Punkte, 3 in dieser Runde/ }),
  ).toBeVisible();
});

test("history: empty state, finished game listed, opened, deleted", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText(/Noch keine beendeten Spiele/)).toBeVisible();
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await seed(page, { Anna: 12, Ben: 1 }, 17);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Spiel beenden" }).click();
  await page.getByRole("button", { name: "Schließen" }).click();

  const entry = page.getByRole("button", { name: /Anna, Ben, Gewinner Anna/ });
  await expect(entry).toBeVisible();
  expect((await entry.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await page.reload();
  await entry.click();
  await expect(
    page.getByRole("listitem", { name: /^Platz 1: Anna, 204 Punkte/ }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Runde 17" })).toBeVisible();
  await expect(page.getByText("12: 12 Punkte").first()).toBeVisible();
  // Finished games cannot be changed.
  await expect(page.getByRole("button", { name: /korrigieren/ })).toHaveCount(
    0,
  );

  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Spiel löschen" }).click();
  await expect(page.getByRole("heading", { name: "Runde 17" })).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Spiel löschen" }).click();
  await expect(page.getByText(/Noch keine beendeten Spiele/)).toBeVisible();
});

test("statistics: empty state, finished game counted, updated by deleting", async ({
  page,
}) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await page.getByRole("button", { name: "Statistik von Anna" }).click();
  await expect(page.getByText(/noch kein beendetes Spiel/)).toBeVisible();
  await page.getByRole("button", { name: "Statistik schließen" }).click();

  await seed(page, { Anna: 12, Ben: 1 }, 17);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Spiel beenden" }).click();
  await page.getByRole("button", { name: "Schließen" }).click();

  const open = page.getByRole("button", { name: "Statistik von Anna" });
  expect((await open.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await open.click();
  await expect(page.getByText("Siegquote")).toBeVisible();
  await expect(page.getByText("100 %").first()).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Endstände der letzten 1 Spiele.*204/ }),
  ).toBeVisible();

  await page.getByRole("button", { name: /Anna, Ben, Gewinner Anna/ }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Spiel löschen" }).click();
  await expect(page.getByText(/noch kein beendetes Spiel/)).toBeVisible();
});

test("rapid taps: no card is lost while earlier taps are still being saved", async ({
  page,
}) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await page.getByRole("checkbox", { name: /Anna/ }).check();
  await page.getByRole("checkbox", { name: /Ben/ }).check();
  await page.getByRole("button", { name: "Spiel starten" }).click();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
  await page.getByRole("button", { name: /^Anna, 0 Punkte/ }).click();

  // Separate tasks without waiting for storage, like fast fingers.
  await page.evaluate(async () => {
    for (const label of ["Karte 12", "Karte 11", "Karte 10", "Karte 9"]) {
      document
        .querySelector<HTMLElement>(`button[aria-label="${label}"]`)
        ?.click();
      await new Promise((r) => setTimeout(r));
    }
  });
  await expect(page.getByText("42 Punkte in dieser Runde")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
  await expect(
    page.getByRole("button", { name: /^Anna, .*42 in dieser Runde/ }),
  ).toBeVisible();
});

test("a result that cannot be saved is reported and taken back", async ({
  page,
}) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await page.getByRole("checkbox", { name: /Anna/ }).check();
  await page.getByRole("checkbox", { name: /Ben/ }).check();
  await page.getByRole("button", { name: "Spiel starten" }).click();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
  await page.getByRole("button", { name: /^Anna, 0 Punkte/ }).click();
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await page.getByRole("button", { name: "Karte 12", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("nicht gespeichert");
  await expect(page.getByText("0 Punkte in dieser Runde")).toBeVisible();
});

test("a round that cannot be saved stays open", async ({ page }) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await page.getByRole("checkbox", { name: /Anna/ }).check();
  await page.getByRole("checkbox", { name: /Ben/ }).check();
  await page.getByRole("button", { name: "Spiel starten" }).click();
  await page.getByRole("button", { name: "Spiel fortsetzen" }).click();
  for (const name of ["Anna", "Ben"]) {
    await page.getByRole("button", { name: new RegExp(`^${name}, 0`) }).click();
    await page.getByRole("button", { name: "Verzockt" }).click();
    await page.getByRole("button", { name: "Fertig" }).click();
  }
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await page.getByRole("button", { name: "Runde abschließen" }).click();
  await expect(page.getByRole("alert")).toContainText("nicht gespeichert");
  await expect(page.getByRole("heading", { name: "Runde 1" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Runde abschließen" }),
  ).toBeEnabled();
});
