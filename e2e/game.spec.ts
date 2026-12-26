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
  const rows = page.getByRole("listitem").filter({ hasText: "Punkte" });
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
