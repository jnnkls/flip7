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

for (const colorScheme of ["light", "dark"] as const) {
  test(`card numbers are readable in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    const ratios = await page
      .locator('[aria-label^="Karte"]')
      .evaluateAll((cards) => {
        const ctx = document.createElement("canvas").getContext("2d");
        if (!ctx) throw new Error("no canvas");
        // Painting resolves any CSS colour syntax to plain RGB.
        const luminance = (color: string) => {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 1, 1);
          const [r = 0, g = 0, b = 0] = [
            ...ctx.getImageData(0, 0, 1, 1).data,
          ].map((v) => {
            const c = v / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        return cards.map((card) => {
          const style = getComputedStyle(card);
          const a = luminance(style.color);
          const b = luminance(style.backgroundColor);
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      });
    expect(ratios).toHaveLength(3);
    for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
}
