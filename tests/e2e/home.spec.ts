import { expect, test } from "@playwright/test";
import manifest from "../../src/generated/manifest.json";
import { defaults, blooms, inks } from "../../src/lib/ember";
import { encodeSettings } from "../../src/lib/bloom";

test("Knick home previews Bloom in context and opens both galleries", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Knick collections" });
  const hero = page.getByRole("region", { name: "Bloom", exact: true });
  await expect(nav.locator("[aria-current=page]")).toHaveText("Home");
  await expect(hero).toContainText(manifest.ember.length + " icons");
  await expect(page.getByRole("searchbox")).toHaveCount(0);
  await expect(hero.getByRole("link", { name: "Explore Bloom" })).toHaveAttribute("href", "/bloom");
  await page.locator("main img").evaluateAll(images => Promise.all(images.map(i => (i as HTMLImageElement).decode())));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  const examples = page.getByRole("region", {name: "Icons in use"});
  await hero.getByRole("button", { name: "Pine and Jade" }).click();
  const style = encodeSettings({ ...defaults, ink: inks.Pine, bloom: blooms.Jade });
  await expect(hero.getByRole("link", { name: "Explore Bloom" })).toHaveAttribute("href", "/bloom?style=" + style);
  await examples.getByRole("button", { name: "Weather" }).click();
  await examples.getByRole("button", { name: "Next day" }).click();
  const weather = examples.getByRole("group", {name: "Weather example"});
  await expect(weather).toContainText("Rain");
  const umbrella = hero.getByRole("link", { name: "Edit Umbrella" });
  const art = await umbrella.locator("img").getAttribute("src");
  expect(decodeURIComponent(art!)).toContain(inks.Pine);
  await expect(weather.locator("img").first()).toHaveAttribute("src", art!);
  await umbrella.click();
  await expect(page).toHaveURL(/\/bloom\?icon=umbrella&style=/);
  const editor = page.getByRole(page.viewportSize()!.width < 800 ? "dialog" : "complementary");
  await expect(editor.getByRole("img", { name: "Umbrella" })).toHaveAttribute("src", art!);
  if (page.viewportSize()!.width < 800) await editor.getByRole("button", { name: "Done" }).click();
  await nav.getByRole("link", { name: "Home", exact: true }).click();
  const glass = page.getByRole("link", {name: /Explore Glass/});
  await expect(glass).toContainText(manifest.icons.length + " icons");
  await glass.click();
  await expect(page).toHaveURL(/\/glass$/);
  await nav.getByRole("link", {name: "Knick home"}).click();
  await hero.getByRole("link", { name: "Explore Bloom" }).click();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await expect(nav.locator("[aria-current=page]")).toHaveText("Bloom");
});

test("older homepage links still reach Bloom styles and history", async ({ page }) => {
  const style = encodeSettings({ ...defaults, strength: 0 });
  await page.goto("/?style=" + style);
  await expect(page).toHaveURL(new RegExp("/bloom\\?style=" + style));
  await page.goto("/#releases");
  await expect(page).toHaveURL(/\/about#releases$/);
});
