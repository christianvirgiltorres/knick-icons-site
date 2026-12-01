import { describe, expect, it } from "vitest";
import { buildSiteData, diffManifests, ManifestError } from "@/lib/manifest/build";
import { glowPath } from "@/lib/glow/paths";
import { inspectSvg } from "@/lib/manifest/inspect-svg";
import { snapshot, svg } from "./fixtures";
import { manifestOf as buildManifest } from "./fixtures";

describe("buildManifest", () => {
  it("builds a sorted, validated manifest with derived stats", () => {
    const m = buildManifest(snapshot());
    expect(m.icons.map((i) => i.name)).toEqual(["arrow-left", "arrow-right", "rocket"]);
    expect(m.icons[0].component).toBe("ArrowLeft");
    expect(m.stats.iconCount).toBe(3);
    expect(m.stats.withTitle).toBe(3);
    expect(m.stats.firstCommit).toBe("2026-12-01T11:18:56+08:00");
    expect(m.current).toMatchObject({ version: "0.2.0", tagged: false, releaseUrl: null });
  });

  it("marks the current version as tagged when a matching release exists", () => {
    const m = buildManifest(snapshot({ releases: [{ tag: "v0.2.0", name: "v0.2.0", date: "2026-12-02T00:00:00Z", notes: "", url: "https://github.com/x/y/releases/tag/v0.2.0", source: "github-release", prerelease: true }] }));
    expect(m.current.tagged).toBe(true);
    expect(m.current.releaseUrl).toContain("v0.2.0");
  });

  it("collects every problem with a fix instead of failing on the first", () => {
    const bad = snapshot({
      svgs: [
        { name: "Bad_Name", source: svg("x") },
        { name: "evil", source: svg("evil", '<script>alert(1)</script>') },
      ],
      keywords: { evil: "x", ghost: "nope" },
    });
    try {
      buildManifest(bad);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ManifestError);
      const issues = (e as ManifestError).issues;
      const text = issues.map((i) => `${i.where} ${i.problem}`).join("\n");
      expect(text).toMatch(/Bad_Name.*kebab-case/);
      expect(text).toMatch(/evil.*<script>/);
      expect(text).toMatch(/ghost.*no icons\/ghost\.svg/);
      expect(text).toMatch(/Bad_Name.*missing search keywords/);
      expect(issues.every((i) => i.fix.length > 0)).toBe(true);
    }
  });

  it("flags a stale React build", () => {
    expect(() => buildManifest(snapshot({ reactComponents: 2 }))).toThrow(/dist\/index\.js/);
  });

  it("rejects icons off the 24 x 24 grid", () => {
    expect(() => buildManifest(snapshot({ svgs: [{ name: "rocket", source: svg("rocket").replace("0 0 24 24", "0 0 32 32") }], keywords: { rocket: "a" }, reactComponents: 1 }))).toThrow(/viewBox/);
  });
});

describe("diffManifests", () => {
  it("ignores volatile fields and names icon-level changes", () => {
    const a = buildManifest(snapshot());
    const b = buildManifest(snapshot({ now: "2030-01-01T00:00:00Z", github: { stars: 9, forks: 0, openIssues: 0, fetchedAt: "x" } }));
    expect(diffManifests(a, b)).toEqual([]);
    const c = buildManifest(snapshot({ svgs: [...snapshot().svgs.filter((s) => s.name !== "rocket"), { name: "rocket", source: svg("rocket", "<path d='M0 0'/>") }] }));
    expect(diffManifests(a, c)).toContain("icon changed: rocket");
  });
});

describe("inspectSvg", () => {
  it("detects external references and handlers", () => {
    expect(inspectSvg('<svg viewBox="0 0 24 24"><image href="https://x.y/a.png"/></svg>').unsafe).toContain("references an external resource");
    expect(inspectSvg('<svg viewBox="0 0 24 24" onload="x()"></svg>').unsafe.length).toBeGreaterThan(0);
    expect(inspectSvg(svg("ok")).unsafe).toEqual([]);
  });
});

describe("glow variants in the site data", () => {
  it("lists outer, inner and both for every icon with byte sizes that match the generated files", () => {
    const { manifest, files } = buildSiteData(snapshot());
    expect(manifest.stats.glowVariants).toBe(3);
    expect(manifest.stats.glowFiles).toBe(manifest.icons.length * 12);
    let total = 0;
    for (const icon of manifest.icons) {
      expect(icon.variants.map((v) => v.variant)).toEqual(["outer", "inner", "both"]);
      for (const v of icon.variants) {
        const paths = { dark: glowPath(icon.name, v.variant, "dark"), light: glowPath(icon.name, v.variant, "light"), darkStill: glowPath(icon.name, v.variant, "dark", false), lightStill: glowPath(icon.name, v.variant, "light", false) };
        for (const [k, p] of Object.entries(paths)) {
          const content = files.get(p);
          expect(content, p).toBeDefined();
          expect(Buffer.byteLength(content!), p).toBe(v[k as keyof typeof paths]);
          total += v[k as keyof typeof paths];
        }
      }
    }
    expect(manifest.stats.glowTotalBytes).toBe(total);
    expect(files.size).toBe(manifest.icons.length * 13);
  });

  it("fails with a fix when the library is missing some glow files", () => {
    const glow = { ...snapshot().glow };
    delete glow["inner/rocket.light.still.svg"];
    try {
      buildSiteData(snapshot({ glow }));
      throw new Error("expected failure");
    } catch (e) {
      expect(e).toBeInstanceOf(ManifestError);
      const issue = (e as ManifestError).issues.find((i) => i.where === "glow/ (rocket)");
      expect(issue?.problem).toContain("inner/rocket.light.still.svg");
      expect(issue?.fix).toContain("scripts/build.py");
    }
  });

  it("fails once, with a fix, when the library predates glow/", () => {
    try {
      buildSiteData(snapshot({ glow: {} }));
      throw new Error("expected failure");
    } catch (e) {
      const issues = (e as ManifestError).issues.filter((i) => i.where.startsWith("glow/"));
      expect(issues).toHaveLength(1);
      expect(issues[0].fix).toContain("kn -- fetch");
    }
  });

  it("rejects glow files that belong to no icon", () => {
    expect(() => buildSiteData(snapshot({ glow: { ...snapshot().glow, "outer/ghost-icon.svg": "<svg/>" } }))).toThrow(/no matching icon/);
  });
});
