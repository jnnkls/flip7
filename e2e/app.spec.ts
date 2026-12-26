import { expect, test } from "@playwright/test";
import { addPlayer, tab } from "./helpers";

test("home screen shows the empty state and footer link", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Willkommen!" }),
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
    page.getByRole("heading", { name: "Willkommen!" }),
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
    await expect(page.locator('[aria-label="Karte 7"]')).toBeVisible();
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

test("menu: every page has its address, survives a reload and the back button", async ({
  page,
}) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Hauptmenü" });
  for (const [name, heading] of [
    ["Spieler", "Spieler"],
    ["Historie", "Historie"],
    ["Sicherung", "Sicherung"],
  ] as const) {
    await tab(page, name);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(1);
    await expect(nav.locator('[aria-current="page"]')).toHaveText(name);
  }
  await page.reload();
  await expect(page.getByRole("heading", { name: "Sicherung" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Historie" })).toBeVisible();
  await page.goto("/#/gibt-es-nicht");
  await expect(
    page.getByRole("heading", { name: "Willkommen!" }),
  ).toBeVisible();
  for (const link of await nav.getByRole("link").all())
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test("menu floats over the page but never covers its end", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Anna", "Ben", "Cleo", "Dora", "Emil", "Fine"])
    await addPlayer(page, name);
  const nav = page.getByRole("navigation", { name: "Hauptmenü" });
  const before = await nav.boundingBox();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const after = await nav.boundingBox();
  expect(after?.y).toBe(before?.y);
  const last = await page
    .getByRole("link", { name: /Made with/ })
    .boundingBox();
  expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(
    after?.y ?? 0,
  );
});

test("new players start with different looks", async ({ page }) => {
  await page.goto("/");
  await addPlayer(page, "Anna");
  await addPlayer(page, "Ben");
  await tab(page, "Spieler");
  await expect(page.getByText("🦊")).toHaveCount(1);
  await expect(page.getByText("🐼")).toHaveCount(1);
});
