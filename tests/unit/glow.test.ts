import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { generateGlow, GlowError, GLOW_VARIANTS } from "@/lib/glow/generate";

const icon = (n: string) => readFileSync(`public/icons/${n}.svg`, "utf8");

describe("generateGlow", () => {
  it("pads the viewBox so the halo never clips", () => {
    expect(generateGlow("search", icon("search"), "outer")).toContain('viewBox="-4 -4 32 32"');
  });
  it("renames every id so variants can sit inline next to originals", () => {
    const out = generateGlow("heart", icon("heart"), "both");
    expect(out).not.toMatch(/knick-heart-/);
    expect(out).toContain('id="kg-heart-window"');
  });
  it("animates only transform and opacity, and stops under reduced motion", () => {
    const out = generateGlow("heart", icon("heart"), "both");
    const keyframes = out.match(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})+\}/g) ?? [];
    expect(keyframes.length).toBe(3); // orbit, breathe, rim
    for (const k of keyframes) {
      for (const prop of k.matchAll(/([a-z-]+):/g)) expect(["opacity", "transform"]).toContain(prop[1]);
    }
    expect(out).toContain("prefers-reduced-motion:reduce");
  });
  it("emits a still frame with no animation", () => {
    const out = generateGlow("search", icon("search"), "inner", { animate: false });
    expect(out).not.toContain("@keyframes");
    expect(out).toContain(".kg-core{opacity:");
  });
  it("only includes the layers a variant needs", () => {
    expect(generateGlow("search", icon("search"), "outer")).not.toContain("kg-core");
    expect(generateGlow("search", icon("search"), "inner")).not.toContain("halo-mask");
  });
  it("uses a graphite palette for light surfaces", () => {
    expect(generateGlow("search", icon("search"), "outer", { tone: "light" })).toContain('fill="#55555b"');
  });
  it("tints visible outer layers and retains the neutral alpha mask on both surfaces", () => {
    const render = (tone: "light" | "dark", outerColor: string) =>
      generateGlow("camera", icon("camera"), "outer", { tone, outerColor, animate: false });
    const dark = render("dark", "#307cff");
    const light = render("light", "#307cff");
    expect(dark).toContain('fill="#498cff"');
    expect(light).toContain('fill="#2766d1"');
    for (const result of [dark, light]) expect(result).toContain('<feFlood flood-color="#fff"/>');
    expect(() => render("dark", "blue")).toThrow(RangeError);
  });
  it("fails loudly without the standard Knick structure", () => {
    expect(() => generateGlow("x", '<svg viewBox="0 0 24 24"></svg>', "outer")).toThrow(GlowError);
  });
  it("works for every icon in the library (so it scales to all of them)", () => {
    const names = readdirSync("public/icons").filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4));
    expect(names.length).toBeGreaterThan(100);
    for (const n of names) for (const v of GLOW_VARIANTS) expect(() => generateGlow(n, icon(n), v)).not.toThrow();
  });
});
