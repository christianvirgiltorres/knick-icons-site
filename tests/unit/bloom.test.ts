import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { bloomCatalog, bloomReact, encodeSettings, readSettings, bloomLink } from "@/lib/bloom";
import { defaults, matches, svgUrl } from "@/lib/ember";
import manifest from "@/generated/manifest.json";
import { manifestSchema } from "@/lib/manifest/schema";

const m = manifestSchema.parse(manifest);
const catalog = bloomCatalog(m.ember, m.icons);

it("groups all Bloom names exactly once and retains family and intent search", () => {
  expect(catalog.map(i => i.name).sort()).toEqual(m.ember.map(i => i.name).sort());
  for (const [query, expected] of [["developer","git-branch"],["playback","play"],["magnifying glass","search"],["chat & mail","messages"]]) {
    expect(catalog.filter(i => matches(i,query)).map(i => i.name)).toContain(expected);
  }
});

it("round trips exact styles and rejects invalid link values", () => {
  const custom = {...defaults, ink:"#e69162", strength:0, duo:true, size:192, lighten:75};
  expect(readSettings(encodeSettings(custom))).toEqual(custom);
  for (const raw of [null, "bad", "123456.654321.solid.0.131.24", "aaaaaa.bbbbbb.duo.00.0.1", "ffffff.123456.solid.NaN.0.24"]) {
    expect(readSettings(raw)).toBeNull();
  }
  const link = new URL(bloomLink("https://example.org/bloom?icon=star#icons", "heart", custom));
  expect(link.searchParams.get("icon")).toBe("heart");
  expect(readSettings(link.searchParams.get("style"))).toEqual(custom);
  expect(link.hash).toBe("");
});

it("embeds the complete selected SVG in a standalone React component", () => {
  const svg = readFileSync("public/ember/arrow-left.svg", "utf8");
  const jsx = bloomReact("arrow-left",svg,24);
  expect(jsx).toContain("function BloomArrowLeft(");
  expect(jsx).toContain(svgUrl(svg));
});
