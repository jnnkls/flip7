import { expect, test } from "@playwright/test";

async function addPlayer(page: import("@playwright/test").Page, name: string) {
  await page.getByRole("button", { name: "Spieler hinzufügen" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
}

test("backup: export, import restores, bad files leave data alone, reminder can be dismissed", async ({
  page,
}) => {
  // No share sheet in the test browser: forces the download fallback.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: () => false });
  });
  await page.goto("/");
  await addPlayer(page, "Anna");

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Sicherung exportieren" }).click();
  const path = await (await download).path();
  await expect(page.getByText("Sicherung erstellt.")).toBeVisible();

  await addPlayer(page, "<b>Bea</b>");
  const input = page.locator('input[type="file"]');

  // Foreign file: rejected, data untouched, no confirm needed.
  await input.setInputFiles({
    name: "x.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"hello":1}'),
  });
  await expect(page.getByRole("alert")).toHaveText(
    "Das ist keine Sicherung dieser App.",
  );
  await expect(
    page.getByText("<b>Bea</b>", { exact: true }).first(),
  ).toBeVisible();

  // Valid file: warns first, then replaces everything.
  page.once("dialog", (d) => {
    expect(d.message()).toContain("ersetzt");
    d.accept();
  });
  await input.setInputFiles(path);
  await expect(page.getByText("Anna", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("<b>Bea</b>", { exact: true })).toHaveCount(0);

  // Reminder after a finished game: shown, dismissable, stays gone.
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res) => {
      const r = indexedDB.open("flip7", 1);
      r.onsuccess = () => res(r.result);
    });
    await new Promise<void>((res) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(true, "backupDue");
      tx.oncomplete = () => res();
    });
  });
  await page.reload();
  await expect(page.getByText(/Zeit für eine Sicherung/)).toBeVisible();
  await page.getByRole("button", { name: "Später" }).click();
  await page.reload();
  await expect(page.getByText(/Zeit für eine Sicherung/)).toHaveCount(0);
});
