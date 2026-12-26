import { expect, type Page } from "@playwright/test";

/** Opens a page through the floating menu. */
export async function tab(page: Page, name: string) {
  await page
    .getByRole("navigation", { name: "Hauptmenü" })
    .getByRole("link", { name: new RegExp(`^${name}`) })
    .click();
}

/** Adds a player on the players page and returns to the game page. */
export async function addPlayer(page: Page, name: string) {
  await tab(page, "Spieler");
  await page.getByRole("button", { name: "Spieler hinzufügen" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(
    page.getByRole("button", { name: `${name} bearbeiten` }),
  ).toBeVisible();
  await tab(page, "Spiel$");
}
