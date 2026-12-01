import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { manifestSchema } from "@/lib/manifest/schema";
import { glowPath } from "@/lib/glow/generate";

const root = join(__dirname, "../..");
const manifest = manifestSchema.parse(JSON.parse(readFileSync(join(root, "src/generated/manifest.json"), "utf8")));

describe("committed manifest and public/icons-glow", () => {
  it("has every variant file of every icon on disk, with the byte size the manifest records", () => {
    const missing: string[] = [];
    for (const icon of manifest.icons) {
      for (const v of icon.variants) {
        const expectSize = (p: string, bytes: number) => {
          try {
            if (statSync(join(root, "public", p)).size !== bytes) missing.push(`${p} (size)`);
          } catch {
            missing.push(p);
          }
        };
        expectSize(glowPath(icon.name, v.variant, "dark"), v.dark);
        expectSize(glowPath(icon.name, v.variant, "light"), v.light);
        expectSize(glowPath(icon.name, v.variant, "dark", false), v.darkStill);
        expectSize(glowPath(icon.name, v.variant, "light", false), v.lightStill);
      }
    }
    expect(missing).toEqual([]);
  });

  it("has no stray files and totals match the stats", () => {
    const files = ["outer", "inner", "both"].flatMap((v) => readdirSync(join(root, "public/icons-glow", v)).map((f) => join("icons-glow", v, f)));
    expect(files.length).toBe(manifest.stats.glowFiles);
    expect(files.length).toBe(manifest.icons.length * 12);
    const total = files.reduce((n, f) => n + statSync(join(root, "public", f)).size, 0);
    expect(total).toBe(manifest.stats.glowTotalBytes);
  });
});
