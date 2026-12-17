import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
import manifest from "../../src/generated/manifest.json";

test("Ember · browse, search, select and decode every icon", async ({page}) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/bloom");
  await expect(page.getByRole("heading", {level: 1})).toContainText("Bloom");
  await expect(page.getByRole("navigation", {name: "Knick collections"}).locator("[aria-current=page]")).toHaveText("Bloom");
  const icons = page.locator("#icons button img");
  await expect(icons).toHaveCount(manifest.ember.length);
  const broken = await icons.evaluateAll(async nodes => {
    const bad: string[] = [];
    for (const el of nodes as HTMLImageElement[]) {
      el.loading = "eager";
      try { await el.decode(); } catch { bad.push(el.parentElement?.title ?? "?"); }
      const doc = new DOMParser().parseFromString(decodeURIComponent(el.src.split(",")[1]), "image/svg+xml");
      const ink = [...doc.querySelectorAll('[data-layer="ink"], [data-layer="secondary"]')];
      if (!ink.length || ink.some(path => path.closest("[filter]")) || doc.querySelector("image, parsererror")) {
        bad.push(el.parentElement?.title + " has filtered or missing ink");
      }
    }
    return bad;
  });
  expect(broken).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const search = page.getByRole("searchbox");
  await search.fill("no match at all");
  await page.getByRole("button", {name:"Clear search"}).click();
  await search.fill("source control");
  await expect(icons).toHaveCount(10);
  await page.locator("#icons").getByRole("button",{name:"Git branch"}).click();
  await expect(page).toHaveURL(/icon=git-branch/);
  await page.getByRole("button",{name:"Next icon"}).click();
  await expect(page).toHaveURL(/icon=git-commit/);
  await page.getByRole("button",{name:"Previous icon"}).click();
  await expect(page).toHaveURL(/icon=git-branch/);
  if ((page.viewportSize()?.width ?? 0) < 800) {
    await page.getByRole("button",{name:"Done"}).click();
    await page.getByRole("button",{name:"Adjust color"}).click();
    await expect(page.getByRole("dialog")).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("Ember · color, tone, sliders, copied SVG, file, entire ZIP and reset agree", async ({page}) => {
  await page.goto("/ember?icon=bar-chart");
  const mobile = (page.viewportSize()?.width ?? 0) < 800;
  const editor = page.getByRole(mobile ? "dialog" : "complementary");
  const button = (name: string) => editor.getByRole("button", {name, exact:true});
  const preview = editor.getByRole("img",{name:"Bar chart"});
  const read = async () => decodeURIComponent((await preview.getAttribute("src"))!.split(",")[1]);
  await expect(preview).toBeVisible();
  const initial = await read();
  expect(initial).toBe(readFileSync("public/ember/bar-chart.svg","utf8"));
  const strength = editor.getByRole("slider", {name:"Bloom strength"});
  await expect(strength).toHaveAttribute("max", "130");
  await expect(strength).toHaveValue("130");
  await strength.fill("100");
  expect(await read()).not.toBe(initial);
  await strength.fill("130");
  expect(await read()).toBe(initial);
  await button("Adjust color").click();
  await expect(editor.getByRole("slider")).toHaveCount(0);
  await button("Adjust color").click();
  await button("Dark preview").click();
  await expect(button("Dark preview")).toHaveAttribute("aria-pressed","true");
  await button("Pine").click();
  expect(await read()).toContain("#0b4336");
  await button("Iris").click();
  expect(await read()).toContain("#5954c2");
  await editor.getByLabel("Custom Ink").fill("#001234");
  await editor.getByLabel("Custom Bloom").fill("#ab4599");
  await button("Duo").click();
  const duo = await read();
  expect(duo).toContain("#001234");
  expect(duo).toContain("#ab4599");
  await button("Solid").click();
  expect(await read()).not.toBe(duo);
  await button("Duo").click();
  for (const [name, value] of [["Lighten ink","20"],["Bloom strength","39"],["Export size","96"]]) {
    const range = editor.getByRole("slider",{name});
    const before = await read();
    await range.fill(value);
    await expect(range).toHaveValue(value);
    expect(await read()).not.toBe(before);
  }
  const output = await read();
  expect(output).toContain('width="96" height="96"');
  await button("Copy SVG").click();
  await expect(button("Copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(output);
  const svg = page.waitForEvent("download");
  await editor.getByRole("link",{name:"Download",exact:true}).click();
  expect(readFileSync(await (await svg).path(), "utf8")).toBe(output);
  if (mobile) await button("Done").click();
  const zip = page.waitForEvent("download");
  await page.getByRole("button",{name:/Download all/}).click();
  const files = unzipSync(readFileSync(await (await zip).path()));
  expect(Object.keys(files)).toHaveLength(manifest.ember.length);
  expect(strFromU8(files["bar-chart.svg"])).toBe(output);
  expect(Object.values(files).every(file => strFromU8(file).includes('width="96" height="96"'))).toBe(true);
  if (mobile) await page.getByRole("button",{name:"Adjust color"}).click();
  await button("16 pixels").click();
  await expect(editor.getByRole("slider",{name:"Export size"})).toHaveValue("16");
  await button("Reset").click();
  await expect(strength).toHaveValue("130");
  expect(await read()).toBe(initial);
  await editor.getByRole("slider", {name:"Bloom strength"}).fill("0");
  expect(await read()).not.toMatch(/filter|feGaussianBlur|data-layer="bloom"/);
  expect(await read()).toContain('data-layer="ink"');
});


test("Bloom and Glass switch from the collection bar and preserve deep links", async ({page}) => {
  await page.goto("/?bloom=git-branch");
  await expect(page.getByRole("img", { name: "Git branch" })).toBeVisible();
  if (page.viewportSize()!.width < 800) await page.getByRole("button", {name: "Done"}).click();
  await page.getByRole("link", { name: "Glass", exact: true }).click();
  await expect(page.getByRole("heading", {level: 1})).toContainText("Glass");
  await expect(page.getByRole("navigation", {name: "Knick collections"}).locator("[aria-current=page]")).toHaveText("Glass");
  await page.getByRole("link", { name: "Bloom", exact: true }).click();
  await expect(page.getByRole("heading", {level: 1})).toContainText("Bloom");
});

test("Bloom · families, palettes, reload, links and React all agree", async ({page}) => {
  const mobile = page.viewportSize()!.width < 800;
  await page.goto("/bloom");
  const grid = page.locator("#icons");
  const editor = page.getByRole(mobile ? "dialog" : "complementary");
  await page.getByLabel("Filter by family").selectOption("Navigation");
  await expect(grid.locator("h2")).toHaveText("Navigation");
  await page.getByLabel("Filter by family").selectOption("");
  await grid.getByRole("button", {name:"Heart", exact:true}).click();
  if (mobile) await editor.getByText("Done").click();
  await page.getByRole("searchbox").fill("calendar");
  await expect(page).toHaveURL(/icon=calendar/);
  await grid.getByRole("button", {name:"Calendar"}).click();
  await editor.getByRole("button", {name:"Pine"}).click();
  await editor.getByLabel("Bloom strength").fill("0");
  await editor.getByText("Save palette").click();
  await editor.getByText("Copy link").click();
  await expect(editor.getByText("Copied")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await page.reload();
  await expect(editor.getByLabel("Bloom strength")).toHaveValue("0");
  await editor.getByText("Reset").click();
  await editor.getByRole("group", {name:"Saved palettes"}).getByRole("button").click();
  await expect(editor.getByLabel("Bloom strength")).toHaveValue("0");
  await editor.getByText("Reset").click();
  await page.goto(link);
  await page.reload();
  await expect(editor.getByLabel("Bloom strength")).toHaveValue("0");
  await expect(editor.getByRole("img", {name:"Calendar"})).toBeVisible();
  const src = await editor.getByRole("img", {name:"Calendar"}).getAttribute("src");
  await editor.getByText("Usage", {exact:true}).click();
  await editor.getByText("Copy React").click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(src);
  await editor.getByText("Read the Bloom guide", {exact:false}).click();
  await page.getByText("React with your custom colors").click();
  await page.getByText("Try Star").click();
  await expect(editor.getByRole("img", {name:"Star"})).toBeVisible();
  // Opening a shared style must leave the local Reset preference intact on a fresh link.
  await expect(editor.getByLabel("Bloom strength")).toHaveValue("130");
});

test("Examples use real artwork, and docs match each set", async ({page}) => {
  for (const [set, path, guide] of [["Bloom","/bloom","/docs"],["Glass","/glass","/about#install"]]) {
    await page.goto(path);
    await page.getByRole("button",{name:set + " in use", exact:false}).click();
    const examples = page.getByRole("region",{name:"Icons in use"});
    for (const name of ["Music","Weather","Dock","Messages","Camera","Files"]) {
      await examples.getByRole("button", {name,exact:true}).first().click();
      const scene = examples.getByRole("group",{name:name+" example"});
      await scene.getByRole("button").first().click();
      await scene.locator("img").evaluateAll(async images => Promise.all(images.map(img => (img as HTMLImageElement).decode())));
    }
    const nav = page.getByRole("navigation", {name:"Knick collections"});
    if (page.viewportSize()!.width < 761) await nav.getByRole("button", {name:"About, docs and links"}).click();
    const docs = nav.getByRole("link", {name:"Docs",exact:true});
    await expect(docs).toHaveAttribute("href", guide);
    await docs.click();
    await page.waitForURL("**"+guide);
    await expect(page.locator("#install").filter({visible:true})).toBeVisible();
  }
});
