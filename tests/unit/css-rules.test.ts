import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** Motion rules from DESIGN.md, enforced on every stylesheet. */
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".css") ? [p] : [];
  });

const sheets = [...files("app"), ...files("src")].map((p) => ({ p, css: readFileSync(p, "utf8") }));

describe("motion rules", () => {
  it("never uses transition: all", () => {
    for (const { p, css } of sheets) expect(css, p).not.toMatch(/transition\s*:\s*all/);
  });
  it("only transitions transform and opacity", () => {
    for (const { p, css } of sheets) {
      for (const m of css.matchAll(/transition\s*:\s*([^;}]+)/g)) {
        for (const part of m[1].split(",")) {
          const prop = part.trim().split(/\s+/)[0];
          expect(["transform", "opacity"], `${p}: ${m[0]}`).toContain(prop);
        }
      }
    }
  });
  it("never animates to or from scale(0)", () => {
    for (const { p, css } of sheets) expect(css, p).not.toMatch(/scale\(0\)/);
  });
  it("wraps every :hover in a (hover: hover) query", () => {
    for (const { p, css } of sheets) {
      const outside = css.replace(/@media \(hover: hover\)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
      expect(outside, p).not.toMatch(/:hover/);
    }
  });
  it("has a prefers-reduced-motion fallback", () => {
    expect(sheets.some(({ css }) => css.includes("prefers-reduced-motion: reduce"))).toBe(true);
  });
});
