import { expect, test } from "@playwright/test";

test("players: create, edit, reject blank, delete, survive reload and offline", async ({
  page,
  context,
}) => {
  await page.goto("/#/spieler");
  await page.getByRole("button", { name: "Spieler hinzufügen" }).click();
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Bitte gib einen Namen ein.",
  );

  await page.getByLabel("Name").fill("  Anna ");
  await page.locator('label:has(input[aria-label="Blau"])').click();
  await page.locator('label:has(input[aria-label="🐼"])').click();
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText("Anna", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Anna bearbeiten" }).click();
  await page.getByLabel("Name").fill("Bea");
  await page.getByRole("button", { name: "Speichern" }).click();

  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("Bea", { exact: true })).toBeVisible();
  await expect(page.getByText("🐼")).toBeVisible();
  const box = await page
    .getByRole("button", { name: "Bea entfernen" })
    .boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Bea entfernen" }).click();
  await expect(page.getByText("Bea", { exact: true })).toHaveCount(0);
});

test("archived players are listed separately and can be reactivated", async ({
  page,
}) => {
  await page.goto("/#/spieler");
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const req = indexedDB.open("flip7", 1);
        req.onupgradeneeded = () => req.result.createObjectStore("kv");
        req.onsuccess = () => {
          const tx = req.result.transaction("kv", "readwrite");
          tx.objectStore("kv").put(
            [
              {
                id: "1",
                name: "Carl",
                color: "#e11d48",
                emoji: "🦊",
                archived: true,
              },
            ],
            "players",
          );
          tx.oncomplete = () => resolve();
        };
      }),
  );
  await page.reload();
  await expect(page.getByRole("heading", { name: "Archiv" })).toBeVisible();
  await page.getByRole("button", { name: "Carl reaktivieren" }).click();
  await expect(page.getByRole("heading", { name: "Archiv" })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Carl bearbeiten" }),
  ).toBeVisible();
});

test("a failed save is reported and not shown as saved", async ({ page }) => {
  await page.goto("/#/spieler");
  await page.getByRole("button", { name: "Spieler hinzufügen" }).click();
  await page.getByLabel("Name").fill("Dora");
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByRole("alert")).toContainText("nicht gespeichert");
  await expect(page.getByText("Dora", { exact: true })).toHaveCount(0);
});

test("unreadable storage shows an error instead of an empty list", async ({
  page,
}) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("broken", "UnknownError");
    };
  });
  await page.goto("/#/spieler");
  await expect(
    page.getByRole("alert").filter({ hasText: "Daten konnten nicht geladen" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Spieler hinzufügen" }),
  ).toHaveCount(0);
});
