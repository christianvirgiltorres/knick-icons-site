import { it, expect } from "vitest";
import manifest from "../../src/generated/manifest.json";
import { glassFamilies, groupGlass } from "../../src/lib/glass";
import { iconSchema } from "../../src/lib/manifest/schema";

const icons = manifest.icons.map(icon => iconSchema.parse(icon));

it("places each Glass icon exactly once in a curated family", () => {
  expect(Object.values(glassFamilies).join(" ").split(" ").sort()).toEqual(icons.map(i => i.name).sort());
  expect([...groupGlass(icons, "", null).values()].flat()).toHaveLength(icons.length);
});

it("searches families, names and keywords without duplicates and respects tags", () => {
  const families = groupGlass(icons, "source control", null);
  expect(families.get("Source control & builds")?.[0].name).toBe("git-branch");
  expect([...groupGlass(icons, "file", null).values()].flat()[0].name).toBe("file");
  const results = [...groupGlass(icons, "play", null).values()].flat();
  expect(results.filter(icon => icon.name === "play")).toHaveLength(1);
  expect([...groupGlass(icons, "spacecraft", null).values()].flat()[0].name).toBe("rocket");
  expect([...groupGlass(icons, "", "media").values()].flat()).toHaveLength(icons.filter(i => i.keywords.includes("media")).length);
});
