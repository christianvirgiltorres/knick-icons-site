import { describe, it, expect } from "vitest";
import { customize, defaults, matches } from "@/lib/ember";
import { readFileSync } from "node:fs";
import { manifestSchema } from "@/lib/manifest/schema";
import manifest from "@/generated/manifest.json";

const icons = manifestSchema.parse(manifest).ember;
const files = JSON.parse(readFileSync("public/ember/catalog.json", "utf8"));

describe("Ember", () => {
  it("adds 30% more bloom headroom without changing ink opacity", () => {
    expect(defaults.strength).toBe(130);
    const sample = '<path data-layer="bloom" opacity="0.78"/><path data-layer="ink" opacity="1"/>';
    expect(customize(sample, {...defaults, strength:100})).toBe(sample.replace("0.78", "0.6"));
    expect(() => customize(sample, {...defaults, strength:131})).toThrow();
  });
  it("ships one standalone original for every icon and preserves neutral bytes", () => {
    expect(Object.keys(files)).toEqual(icons.map(i => i.name));
    expect(icons.length).toBeGreaterThanOrEqual(300);
    for (const {name} of icons) {
      const svg = readFileSync("public/ember/" + name + ".svg", "utf8");
      expect(customize(files[name], defaults)).toBe(svg);
      const adjusted = customize(svg, {...defaults, duo:true, ink:"#ab1200", bloom:"#655432", strength:40, size:64});
      expect(adjusted).toContain('width="64" height="64"');
      expect(adjusted).not.toMatch(/#15100f|#9e4340/);
      expect(adjusted).toContain("#655432");
      expect(adjusted.match(/ d="[^"]+"/g)).toEqual(svg.match(/ d="[^"]+"/g));
      const plain = customize(svg, {...defaults, strength:0});
      expect(plain).not.toMatch(/filter|feGaussianBlur|data-layer="bloom"|<defs>/);
      expect(plain.match(/<path [^>]+>/g)).toEqual(svg.match(/<path data-layer="(?:ink|secondary)"[^>]+>/g));
    }
  });
  it("rejects unsafe colors and sizes and searches by intent", () => {
    expect(() => customize(files.home, {...defaults, ink: 'url(#bad)'})).toThrow();
    expect(() => customize(files.home, {...defaults, size: NaN})).toThrow();
    expect(icons.filter(i => matches(i,"close")).map(i => i.name)).toContain("dismiss");
    expect(icons.filter(i => matches(i,"source control"))).toHaveLength(10);
  });
});
