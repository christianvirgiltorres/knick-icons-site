import { expect, test } from "@playwright/test";

test("lab: renders every glow variant and is linked from the footer", async ({ page }) => {
  const res = await page.goto("/lab/glow", { waitUntil: "networkidle" });
  expect(res?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const imgs = page.locator("main img");
  await expect(imgs).toHaveCount(4 * 2 * 2 * 3);
  for (let i = 0; i < (await imgs.count()); i += 6) await imgs.nth(i).scrollIntoViewIfNeeded();
  await expect
    .poll(() => imgs.evaluateAll((els) => (els as HTMLImageElement[]).filter((e) => !e.complete || e.naturalWidth === 0).length), { timeout: 15_000 })
    .toBe(0);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sw).toBeLessThanOrEqual(0);
  await page.goto("/");
  await expect(page.locator('footer a[href="/lab/glow"]')).toHaveCount(1);
});

test("lab: reduced motion swaps to the still files", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/lab/glow", { waitUntil: "networkidle" });
  const srcs = await page.locator("main img[data-glow]").evaluateAll((els) => (els as HTMLImageElement[]).map((e) => e.currentSrc));
  expect(srcs.length).toBeGreaterThan(0);
  expect(srcs.every((s) => s.endsWith(".still.svg"))).toBe(true);
  await ctx.close();
});
