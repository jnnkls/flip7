import { expect, test } from "@playwright/test";

test("home screen shows the empty state and footer link", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Noch keine Spiele" }),
  ).toBeVisible();
  const footer = page.getByRole("link", {
    name: "Made with 💚 by Jani & Claude 🤖",
  });
  await expect(footer).toHaveAttribute("href", "https://jnnkls.dev");
});

test("tap targets are at least 44px", async ({ page }) => {
  await page.goto("/");
  const box = await page.getByRole("link", { name: /Made with/ }).boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
});

test("manifest is installable and portrait", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.orientation).toBe("portrait");
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
});

test("loads offline after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // now controlled by the service worker
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Noch keine Spiele" }),
  ).toBeVisible();
});

test("reduced motion disables the card animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const name = await page
    .locator('[aria-label="Karte 7"]')
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(name).toBe("none");
});

test("dark mode changes the background", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const light = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  await page.emulateMedia({ colorScheme: "dark" });
  const dark = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  expect(dark).not.toBe(light);
});
