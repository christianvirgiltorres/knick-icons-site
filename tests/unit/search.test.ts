import { describe, expect, it } from "vitest";
import { scoreIcon, searchIcons } from "@/lib/search";
import { snapshot } from "./fixtures";
import { manifestOf as buildManifest } from "./fixtures";

const { icons } = buildManifest(snapshot());

describe("search ranking", () => {
  it("returns everything for an empty query", () => {
    expect(searchIcons(icons, "  ")).toHaveLength(3);
  });
  it("ranks exact name over segment over keyword", () => {
    const rocket = icons.find((i) => i.name === "rocket")!;
    const left = icons.find((i) => i.name === "arrow-left")!;
    expect(scoreIcon(rocket, "rocket")).toBeGreaterThan(scoreIcon(left, "arrow"));
    expect(scoreIcon(left, "arrow")).toBeGreaterThan(scoreIcon(left, "back"));
  });
  it("matches keywords and requires every token", () => {
    expect(searchIcons(icons, "launch").map((i) => i.name)).toEqual(["rocket"]);
    expect(searchIcons(icons, "arrow back").map((i) => i.name)).toEqual(["arrow-left"]);
    expect(searchIcons(icons, "arrow launch")).toEqual([]);
  });
  it("treats 'arrow left' like the full name", () => {
    expect(searchIcons(icons, "arrow left")[0].name).toBe("arrow-left");
  });
  it("filters by facet", () => {
    expect(searchIcons(icons, "", "forward").map((i) => i.name)).toEqual(["arrow-right"]);
  });
});
