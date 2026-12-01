import { describe, expect, it } from "vitest";
import { GITHUB_INSTALL, glowUsage, imgTag, reactImport, reactUsage } from "@/lib/snippets";
import { variantFileName, variantSrc } from "@/components/GlowIcon";
import { formatPeerRange } from "@/lib/format";
import { deriveMilestones } from "@/features/milestones/derive";
import { snapshot } from "./fixtures";
import { manifestOf as buildManifest } from "./fixtures";

describe("snippets", () => {
  const icon = { name: "shield-check", component: "ShieldCheck", title: 'Shield "check"' };
  it("generates the React import and usage", () => {
    expect(reactImport(icon)).toBe('import { ShieldCheck } from "knick-icons";');
    expect(reactUsage(icon, 20)).toBe('<ShieldCheck size={20} title="Shield &quot;check&quot;" />');
  });
  it("generates an img tag and the GitHub install", () => {
    expect(imgTag(icon)).toBe('<img src="/icons/shield-check.svg" width="24" height="24" alt="">');
    expect(GITHUB_INSTALL("a/b")).toBe("npm install github:a/b");
  });
  it("formats peer ranges", () => {
    expect(formatPeerRange("^18.0.0 || ^19.0.0")).toBe("18 and 19");
    expect(formatPeerRange(">=17 <20")).toBe(">=17 <20");
  });
});

describe("milestones", () => {
  it("derives every card from the manifest and cites a source", () => {
    const ms = deriveMilestones(buildManifest(snapshot()));
    expect(ms.find((m) => m.label === "original icons")?.value).toBe("3");
    expect(ms.find((m) => m.label.includes("tagged release"))?.value).toBe("0");
    expect(ms.every((m) => m.source.length > 0)).toBe(true);
  });
});

describe("glow snippets and file names", () => {
  it("builds the GlowIcon JSX, omitting the default dark surface", () => {
    expect(glowUsage({ name: "heart" }, "outer")).toBe('<GlowIcon name="heart" variant="outer" />');
    expect(glowUsage({ name: "heart" }, "inner", "light")).toBe('<GlowIcon name="heart" variant="inner" surface="light" />');
  });
  it("maps variants to the generated files and download names", () => {
    expect(variantSrc("heart", "original")).toBe("/icons/heart.svg");
    expect(variantSrc("heart", "outer")).toBe("/icons-glow/outer/heart.svg");
    expect(variantSrc("heart", "both", "light", true)).toBe("/icons-glow/both/heart.light.still.svg");
    expect(variantFileName("heart", "original")).toBe("heart.svg");
    expect(variantFileName("heart", "outer")).toBe("heart-outer.svg");
    expect(variantFileName("heart", "inner", "light")).toBe("heart-inner-light.svg");
  });
});
