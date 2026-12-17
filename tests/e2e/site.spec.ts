import { expect, test, type Page } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { strFromU8, unzipSync } from "fflate";
import { statePairs } from "../../src/features/icon-detail/state-pairs";
import manifest from "../../src/generated/manifest.json";

const svgFiles = readdirSync("public/icons").filter((f) => f.endsWith(".svg"));

async function openPage(page: Page, path = "/glass") {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  const res = await page.goto(path, { waitUntil: "networkidle" });
  expect(res?.status(), "page responds 200").toBe(200);
  return errors;
}

const scrollTo = (page: Page, id: string) => page.evaluate((i) => document.getElementById(i)!.scrollIntoView({ behavior: "instant" }), id);

test("data: manifest icon count equals SVG files, and the UI shows it", async ({ page }) => {
  expect(manifest.icons.length).toBe(svgFiles.length);
  expect(manifest.stats.iconCount).toBe(svgFiles.length);
  const errors = await openPage(page);
  await expect(page.getByTestId("result-count")).toHaveText(`${svgFiles.length} icons`);
  await expect(page.getByTestId("icon-grid").locator("[data-icon]")).toHaveCount(svgFiles.length);
  await expect(page.locator("h1")).toContainText("Glass");
  await openPage(page, "/about");
  await expect(page.locator("#hero-title")).toContainText(`${svgFiles.length} graphite-and-frost`);
  await expect(page.getByTestId("current-release")).toContainText(`v${manifest.package.version}`);
  const pkg = manifest.package.version;
  expect(pkg).toMatch(/^\d+\.\d+\.\d+/);
  expect(errors, "no console errors").toEqual([]);
});

test("icons: every grid image loads and renders", async ({ page }) => {
  await openPage(page);
  await scrollTo(page, "icons");
  const imgs = page.getByTestId("icon-grid").locator("img");
  const n = await imgs.count();
  for (let i = 0; i < n; i += 12) await imgs.nth(i).scrollIntoViewIfNeeded();
  await imgs.last().scrollIntoViewIfNeeded();
  // Lazy images on a cold CDN can still be in flight; poll until every one has decoded (or time out).
  await expect
    .poll(
      () => imgs.evaluateAll((els) => (els as HTMLImageElement[]).filter((e) => !e.complete || e.naturalWidth === 0).map((e) => e.getAttribute("src"))),
      { message: "broken or unloaded icon images", timeout: 20_000 },
    )
    .toEqual([]);
});

test("search: ranks by name and keywords, and shows an empty state", async ({ page }) => {
  await openPage(page);
  const box = page.getByTestId("icon-search");
  await box.fill("spacecraft");
  await expect(page.getByTestId("icon-grid").locator("[data-icon]").first()).toHaveAttribute("data-icon", "rocket");
  await box.fill("arrow");
  await expect(page.locator("[data-icon]").first()).toHaveAttribute("data-icon", "arrow-clockwise");
  const names = await page.getByTestId("icon-grid").locator("[data-icon]").evaluateAll((els) => els.map((e) => e.getAttribute("data-icon")));
  expect(names.length).toBeGreaterThan(3);
  const namedArrows = manifest.icons.filter((icon) => icon.name.split("-").includes("arrow"));
  expect(names.slice(0, namedArrows.length)).toEqual(namedArrows.map((icon) => icon.name));
  expect(names.slice(namedArrows.length)).toContain("mouse-pointer");
  await box.fill("zzqxv");
  await expect(page.getByText(/No icon matches/)).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page.getByTestId("result-count")).toHaveText(`${svgFiles.length} icons`);
});

test("family plates show actual-size controls and open the family in display order", async ({ page }) => {
  await openPage(page, "/about");
  const plates = page.getByRole("group", { name: "Featured icon families" });
  const previous = plates.getByRole("link", { name: "Inspect Track Previous" });
  await expect(previous.locator("img")).toHaveCSS("width", "24px");
  await previous.click();
  const sheet = page.getByTestId("icon-detail");
  await expect(sheet.getByRole("heading", { name: "Track Previous" })).toBeVisible();
  await sheet.getByRole("button", { name: "Next icon" }).click();
  await expect(sheet.getByRole("heading", { name: "Play", exact: true })).toBeVisible();
});

test("Glass families, tag filtering and navigation follow the visible order", async ({ page }) => {
  await openPage(page);
  await expect(page.locator("#icons h2").first()).toHaveText("Essentials");
  const tag = page.getByRole("combobox", { name: "Filter by tag" });
  await tag.selectOption("media");
  await expect(page.locator('[data-icon="shuffle"]')).toBeVisible();
  await expect(page.locator('[data-icon="diamond"]')).toHaveCount(0);
  await tag.selectOption("");
  await page.getByTestId("icon-search").fill("source control");
  await expect(page.locator("#icons h2").first()).toHaveText("Source control & builds");
  await page.locator('[data-icon="git-branch"]').click();
  await page.getByRole("button", { name: "Next icon" }).click();
  await expect(page).toHaveURL(/icon=git-commit/);
});

test("Glass ZIP matches the selected variant and surface across the full set", async ({page}) => {
  await openPage(page, "/glass?icon=heart");
  const detail = page.getByTestId("icon-detail");
  await detail.getByRole("button", { name: "Outer" }).click();
  await detail.getByRole("button", { name: "Light", exact: true }).click();
  if (page.viewportSize()!.width < 800) await detail.getByRole("button", { name: "Close details" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /Download all/ }).click();
  const files = unzipSync(readFileSync(await (await download).path()));
  expect(Object.keys(files)).toHaveLength(svgFiles.length);
  for (const {name} of manifest.icons) {
    expect(strFromU8(files[name + "-outer-light.svg"])).toBe(readFileSync("public/icons-glow/outer/" + name + ".light.svg", "utf8"));
  }
});

test("detail sheet: copy SVG, copy React import, copy name, download", async ({ page }) => {
  await openPage(page);
  await page.getByTestId("icon-search").fill("rocket");
  await page.locator('[data-icon="rocket"]').click();
  const sheet = page.getByTestId("icon-detail");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("heading", { name: "Rocket" })).toBeVisible();
  expect(page.url()).toContain("icon=rocket");

  const read = () => page.evaluate(() => navigator.clipboard.readText());
  await sheet.getByRole("button", { name: "Copy SVG" }).click();
  await expect(sheet.getByRole("button", { name: "Copied" }).first()).toBeVisible();
  await expect.poll(read).toBe(readFileSync("public/icons/rocket.svg", "utf8"));

  await sheet.locator('[data-copy="Copy React"]').click();
  await expect.poll(read).toBe('import { Rocket } from "knick-icons";');
  await sheet.locator('[data-copy="Copy name"]').click();
  await expect.poll(read).toBe("rocket");

  const [download] = await Promise.all([page.waitForEvent("download"), sheet.getByTestId("download-svg").click()]);
  expect(download.suggestedFilename()).toBe("rocket.svg");
  const path = await download.path();
  expect(readFileSync(path!, "utf8")).toBe(readFileSync("public/icons/rocket.svg", "utf8"));

  if (page.viewportSize()!.width < 800) {
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(page).not.toHaveURL(/icon=/);
  } else {
    await page.locator('[data-icon="rocket"]').focus();
    await expect(sheet).toBeVisible();
  }
});

test("detail sheet: deep link opens it and arrows step through icons", async ({ page }) => {
  await openPage(page, "/?icon=rocket");
  const sheet = page.getByTestId("icon-detail");
  await expect(sheet.getByRole("heading", { name: "Rocket" })).toBeVisible();
  await sheet.getByRole("button", { name: "Next icon" }).click();
  await expect(sheet.getByRole("heading", { name: "Rocket" })).toBeHidden();
  if (page.viewportSize()!.width < 800) {
    await sheet.getByRole("button", { name: "Close details" }).click();
    await expect(sheet).toBeHidden();
  } else {
    await page.keyboard.press("ArrowLeft");
    await expect(sheet.getByRole("heading", { name: "Rocket" })).toBeVisible();
  }
});

test("layout: no horizontal scroll and the sticky nav stays aligned", async ({ page }) => {
  await openPage(page);
  await page.locator('[data-icon="loading"]').scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator("header nav").first().evaluate(n => n.getBoundingClientRect().top)).toBe(0);
  await openPage(page, "/about");
  for (const id of ["icons", "install", "milestones", "releases"]) {
    await scrollTo(page, id);
    const { sw, vw, navTop } = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      vw: window.innerWidth,
      navTop: document.querySelector("header")!.getBoundingClientRect().top,
    }));
    expect(sw, `no horizontal scroll at ${id}`).toBeLessThanOrEqual(vw);
    expect(navTop, `nav is sticky at ${id}`).toBe(0);
  }
  const [navLeft, contentLeft] = await page.evaluate(() => [
    document.querySelector("header nav")!.getBoundingClientRect().left,
    document.querySelector("#icons .container")!.getBoundingClientRect().left,
  ]);
  expect(Math.abs(navLeft - contentLeft), "nav aligns with content").toBeLessThanOrEqual(1);
});

test("a11y basics: alt text, labels, names, contrast", async ({ page }) => {
  await openPage(page);
  const problems = await page.evaluate(() => {
    const out: string[] = [];
    document.querySelectorAll("img").forEach((i) => { if (!i.hasAttribute("alt")) out.push(`img without alt: ${i.src}`); });
    document.querySelectorAll("button, a").forEach((el) => {
      const name = (el.getAttribute("aria-label") || el.textContent || "").trim();
      if (!name) out.push(`unnamed ${el.tagName}: ${el.outerHTML.slice(0, 80)}`);
    });
    document.querySelectorAll("input").forEach((i) => { if (!i.closest("label") && !i.getAttribute("aria-label")) out.push("unlabelled input"); });
    if (document.querySelectorAll("h1").length !== 1) out.push("expected exactly one h1");
    return out;
  });
  expect(problems).toEqual([]);

  // Contrast spot checks (WCAG AA): body copy 4.5:1, large display text 3:1.
  const ratios = await page.evaluate(() => {
    const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const bgOf = (el: Element): number[] => {
      for (let e: Element | null = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (c.length >= 3 && (c[3] ?? 1) > 0.9) return c.slice(0, 3);
      }
      return [255, 255, 255];
    };
    const ratio = (sel: string) => {
      const el = document.querySelector(sel)!;
      const c = parse(getComputedStyle(el).color);
      const bg = bgOf(el);
      const a = c[3] ?? 1;
      const fg = c.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
      const [l1, l2] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    };
    return {
      family: ratio("#icons h2"),
      count: ratio('[data-testid="result-count"]'),
      footer: ratio("footer p:last-child"),
    };
  });
  for (const [k, v] of Object.entries(ratios)) expect(v, k).toBeGreaterThanOrEqual(4.5);
});

test("keyboard: '/' focuses search, Enter on a cell opens it", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "keyboard shortcuts are a desktop affordance");
  await openPage(page);
  await page.keyboard.press("/");
  await expect(page.getByTestId("icon-search")).toBeFocused();
  await page.keyboard.type("trophy");
  await page.locator('[data-icon="trophy"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("icon-detail").getByRole("heading", { name: "Trophy" })).toBeVisible();
});

test("variants: switcher swaps the preview, and copy/download follow the variant and surface", async ({ page }) => {
  await openPage(page, "/?icon=heart");
  const sheet = page.getByTestId("icon-detail");
  await expect(sheet.getByRole("heading", { name: "Heart" })).toBeVisible();
  const switcher = sheet.getByTestId("variant-switcher");
  await expect(switcher.getByRole("button", { name: "Original" })).toHaveAttribute("aria-pressed", "true");
  const read = () => page.evaluate(() => navigator.clipboard.readText());
  const preview = sheet.locator('img[alt^="Heart icon preview"]');

  for (const [variant, surface, file, dl] of [
    ["Outer", "Dark", "public/icons-glow/outer/heart.svg", "heart-outer.svg"],
    ["Outer", "Light", "public/icons-glow/outer/heart.light.svg", "heart-outer-light.svg"],
    ["Both", "Dark", "public/icons-glow/both/heart.svg", "heart-both.svg"],
  ] as const) {
    await switcher.getByRole("button", { name: variant }).click();
    await sheet.getByRole("button", { name: surface, exact: true }).click();
    await expect(preview).toHaveAttribute("src", "/" + file.slice("public/".length));
    await expect.poll(() => preview.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
    const [download] = await Promise.all([page.waitForEvent("download"), sheet.getByTestId("download-svg").click()]);
    expect(download.suggestedFilename()).toBe(dl);
    expect(readFileSync((await download.path())!, "utf8"), "download is byte-identical to the generated file").toBe(readFileSync(file, "utf8"));
    await sheet.getByRole("button", { name: "Copy SVG" }).click();
    await expect.poll(read).toBe(readFileSync(file, "utf8"));
  }
  await sheet.locator('[data-copy="Copy React"]').click();
  await expect.poll(read).toBe('<GlowIcon name="heart" variant="both" />');

  await switcher.getByRole("button", { name: "Inner" }).click();
  await sheet.getByRole("button", { name: "Light", exact: true }).click();
  await expect(sheet.getByTestId("variant-note")).toContainText("smoke");
});

test("variants: the grid glows at most one icon, only the hovered or focused one", async ({ page }) => {
  await openPage(page);
  // Hover glow is gated on (hover: hover); touch devices get it on focus or when the panel is open.
  const canHover = await page.evaluate(() => matchMedia("(hover: hover)").matches);
  await scrollTo(page, "icons");
  const grid = page.getByTestId("icon-grid");
  await expect(grid.locator("img[data-glow]")).toHaveCount(0);
  if (canHover) {
    await grid.locator('[data-icon="heart"]').hover();
    await expect(grid.locator('[data-icon="heart"] img[data-glow="outer/dark"]')).toHaveCount(1);
    await grid.locator('[data-icon="home"]').hover();
    await expect(grid.locator("img[data-glow]")).toHaveCount(1);
    await expect(grid.locator('[data-icon="home"] img[data-glow]')).toHaveCount(1);
    await page.mouse.move(0, 0);
    await expect(grid.locator("img[data-glow]")).toHaveCount(0);
  } else {
    await grid.locator('[data-icon="heart"]').focus();
    await expect(grid.locator("img[data-glow]")).toHaveCount(1);
  }
});

test("variants: reduced motion shows the still frame in the detail panel", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/?icon=heart", { waitUntil: "networkidle" });
  const sheet = page.getByTestId("icon-detail");
  await sheet.getByTestId("variant-switcher").getByRole("button", { name: "Outer" }).click();
  const preview = sheet.locator('img[alt^="Heart icon preview"]');
  await expect.poll(() => preview.evaluate((e: HTMLImageElement) => e.currentSrc)).toMatch(/\/icons-glow\/outer\/heart\.still\.svg$/);
  await ctx.close();
});

test("loading shapes keep the glow selection and expose a motion-safe original", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openPage(page, "/?icon=loading");
  const detail = page.getByTestId("icon-detail");
  const shapes = detail.getByRole("group", { name: "Loading shape" });
  const preview = detail.locator('img[alt*="icon preview"]');
  await shapes.getByRole("button", { name: "Dots" }).click();
  await expect(page).toHaveURL(/icon=loading-dots/);
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/icons\/still\/loading-dots\.svg$/);
  await detail.getByRole("button", { name: "Inner", exact: true }).click();
  await shapes.getByRole("button", { name: "Pulse" }).click();
  await expect(detail.getByRole("button", { name: "Inner", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(/inner\/loading-pulse\.still\.svg$/);
});

test("playback morphs between the exported Play and Pause contours", async ({ page }) => {
  await openPage(page, "/?icon=play");
  const detail = page.getByTestId("icon-detail");
  const states = detail.getByRole("group", { name: "Playback" });
  const shape = detail.locator('svg[aria-label*="icon preview"] path[data-state-layer="0"]');
  const play = readFileSync("public/icons/play.svg", "utf8").match(/-window" d="([^"]+)"/)![1];
  const pause = readFileSync("public/icons/pause.svg", "utf8").match(/-window" d="([^"]+)"/)![1];
  await expect(shape).toHaveAttribute("d", play);

  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await states.getByRole("button", { name: "Pause" }).evaluate((button: HTMLButtonElement) => button.click());
  await page.clock.runFor(100);
  const middle = await shape.getAttribute("d");
  expect(middle).not.toEqual(play);
  expect(middle).not.toEqual(pause);
  await page.clock.runFor(300);
  await expect(shape).toHaveAttribute("d", pause);
  await expect(page).toHaveURL(/icon=pause/);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await states.getByRole("button", { name: "Play" }).evaluate((button: HTMLButtonElement) => button.click());
  await expect(detail.getByRole("img", { name: /Play icon preview/ })).toHaveAttribute("src", "/icons/play.svg");
});

test("moving state previews paint the same shaded artwork as the downloads", async ({ page }) => {
  for (const { name } of statePairs.flatMap(pair => pair.states)) {
    await page.goto(`/?icon=${name}`);
    const preview = page.getByTestId("icon-detail").locator('svg[aria-label*="icon preview"]');
    await expect(preview.locator('[data-state-layer="0"]')).toHaveCount(1);
    const difference = await preview.evaluate(async (svg, source) => {
      async function pixels(root: Element) {
        const size = 96;
        const copy = root.cloneNode(true) as Element;
        copy.setAttribute("width", String(size));
        copy.setAttribute("height", String(size));
        const img = new Image();
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copy));
        await img.decode();
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#252528";
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, size, size).data;
      }
      const exported = new DOMParser().parseFromString(source, "image/svg+xml").documentElement;
      const [actual, expected] = await Promise.all([pixels(svg), pixels(exported)]);
      return actual.reduce((sum, value, i) => sum + Math.abs(value - expected[i]), 0) / actual.length;
    }, readFileSync(`public/icons/${name}.svg`, "utf8"));
    expect(difference, name).toBeLessThan(0.25);
  }
});
