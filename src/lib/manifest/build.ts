import { createHash } from "node:crypto";
import { inspectSvg } from "./inspect-svg";
import { glowFiles, GLOW_VARIANTS, GlowError, type GlowFile } from "../glow/generate";
import { ICON_NAME, manifestSchema, type Commit, type Manifest, type Release } from "./schema";

/** Everything the pipeline reads from the library, already loaded. No I/O here. */
export interface SourceSnapshot {
  repo: string;
  galleryUrl: string | null;
  packageJson: Record<string, unknown>;
  keywords: Record<string, unknown>;
  svgs: { name: string; source: string }[];
  ember?: { name: string; family: string; source: string }[];
  reactComponents: number;
  commits: Omit<Commit, "url">[];
  releases: Release[];
  npmPublished: boolean;
  github: Manifest["github"];
  now: string;
}

export interface Issue {
  where: string;
  problem: string;
  fix: string;
}

export class ManifestError extends Error {
  constructor(readonly issues: Issue[]) {
    super(`${issues.length} problem(s) in the icon library:\n` + issues.map((i) => `  - ${i.where}: ${i.problem}\n    fix: ${i.fix}`).join("\n"));
    this.name = "ManifestError";
  }
}

export const componentName = (name: string) =>
  name.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");

/** Count the generated per-icon exports. The package entry point also exports glow helpers. */
export function countIconExports(index: string, icons: { name: string }[]): number {
  const exports = new Set(index.split(/\r?\n/).map((line) => line.trim()));
  return icons.filter(({ name }) => exports.has(`export { ${componentName(name)} } from "./${name}.js";`)).length;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
};

/** The manifest plus every generated public file, so sync can write them and check can diff them. */
export interface SiteData {
  manifest: Manifest;
  /** path relative to public/ -> exact contents */
  files: Map<string, string>;
}

export function buildSiteData(snap: SourceSnapshot): SiteData {
  const files = new Map<string, string>();
  const glow = new Map<string, GlowFile[]>();
  const issues: Issue[] = [];
  if (snap.ember?.length) {
    const artwork: Record<string, string> = {};
    for (const { name, source } of snap.ember) {
      const facts = inspectSvg(source);
      if (!ICON_NAME.test(name) || facts.unsafe.length || !facts.hasLicense || !facts.title ||
          facts.viewBox !== "0 0 24 24" || !source.includes('data-layer="ink"') ||
          !source.includes('data-layer="bloom"') || /<(?!\/?(?:svg|title|metadata|defs|filter|feGaussianBlur|g|path)\b)/i.test(source) ||
          /(?:href\s*=|url\((?!#)|\sstyle\s*=)/i.test(source)) {
        issues.push({where: `ember/${name}.svg`, problem: "Invalid layered SVG", fix: "Check paints, metadata and local filters"});
        continue;
      }
      files.set(`ember/${name}.svg`, source);
      artwork[name] = source;
    }
    files.set("ember/catalog.json", JSON.stringify(artwork));
  }
  for (const { name, source } of snap.svgs) {
    files.set(`icons/${name}.svg`, source);
    const still = source.replace(/  <style data-knick-motion="">[\s\S]*?<\/style>\n/, "");
    if (still !== source) files.set(`icons/still/${name}.svg`, still);
    try {
      const g = glowFiles(name, source);
      glow.set(name, g);
      for (const f of g) files.set(f.path, f.content);
    } catch (e) {
      if (e instanceof GlowError) issues.push({ where: `icons/${name}.svg`, problem: e.message, fix: e.fix });
      else throw e;
    }
  }
  // Report glow problems together with any manifest problems, so one run lists every fix.
  try {
    const manifest = buildManifest(snap, glow);
    if (issues.length) throw new ManifestError(issues);
    return { manifest, files };
  } catch (e) {
    if (e instanceof ManifestError && issues.length) throw new ManifestError([...issues, ...e.issues.filter((i) => !i.where.includes("variants") && !i.where.includes("glow"))]);
    throw e;
  }
}

export function buildManifest(snap: SourceSnapshot, glow: Map<string, GlowFile[]> = new Map()): Manifest {
  const issues: Issue[] = [];
  const names = new Set(snap.svgs.map((s) => s.name));

  if (snap.svgs.length === 0) {
    issues.push({ where: "icons/", problem: "no .svg files found", fix: "point --source at a knick-icons checkout (it must contain icons/*.svg)" });
  }
  for (const key of Object.keys(snap.keywords)) {
    if (!names.has(key)) issues.push({ where: `keywords.json["${key}"]`, problem: "has keywords but no icons/" + key + ".svg", fix: "add the SVG or remove the keywords entry in the library" });
  }

  const icons = snap.svgs
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ name, source }) => {
      const where = `icons/${name}.svg`;
      const facts = inspectSvg(source);
      if (!ICON_NAME.test(name)) issues.push({ where, problem: "file name is not kebab-case", fix: "rename the file, e.g. ArrowLeft.svg -> arrow-left.svg" });
      for (const u of facts.unsafe) issues.push({ where, problem: u, fix: "icons must be static drawings; remove it in the library" });
      if (facts.viewBox !== "0 0 24 24") issues.push({ where, problem: `viewBox is "${facts.viewBox}", expected "0 0 24 24"`, fix: "redraw or re-export the icon on the 24 x 24 grid" });
      const kw = snap.keywords[name];
      if (typeof kw !== "string" || !kw.trim()) issues.push({ where: `keywords.json["${name}"]`, problem: "missing search keywords", fix: `add "${name}": "word word word" to keywords.json in the library` });
      return {
        name,
        component: componentName(name),
        title: facts.title ?? componentName(name),
        keywords: typeof kw === "string" ? kw.split(/\s+/).filter(Boolean) : [],
        bytes: Buffer.byteLength(source, "utf8"),
        gradients: facts.gradients,
        sha256: createHash("sha256").update(source).digest("hex"),
        variants: GLOW_VARIANTS.map((variant) => {
          const files = (glow.get(name) ?? []).filter((f) => f.variant === variant);
          const size = (tone: string, animate: boolean) => Buffer.byteLength(files.find((f) => f.tone === tone && f.animate === animate)?.content ?? "", "utf8");
          return { variant, dark: size("dark", true), light: size("light", true), darkStill: size("dark", false), lightStill: size("light", false) };
        }),
        _facts: facts,
      };
    });

  const pkg = snap.packageJson;
  const version = typeof pkg.version === "string" ? pkg.version : "";
  if (!version) issues.push({ where: "package.json", problem: "has no version", fix: 'add "version": "x.y.z" to the library package.json' });
  if (snap.commits.length === 0) issues.push({ where: "git", problem: "no commits found", fix: "the source must be a git clone, not a downloaded zip: run npm run kn -- fetch" });
  if (snap.reactComponents && snap.reactComponents !== icons.length) {
    issues.push({ where: "dist/index.js", problem: `exports ${snap.reactComponents} components but there are ${icons.length} SVGs`, fix: "run `npm run build` in the library and commit dist/" });
  }

  if (issues.length) throw new ManifestError(issues);

  const termCounts = new Map<string, number>();
  for (const i of icons) for (const k of new Set(i.keywords)) termCounts.set(k, (termCounts.get(k) ?? 0) + 1);
  const facets = [...termCounts.entries()]
    .filter(([, c]) => c >= 3)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([term, count]) => ({ term, count }));

  const repoUrl = `https://github.com/${snap.repo}`;
  const history = snap.commits.map((c) => ({ ...c, url: `${repoUrl}/commit/${c.hash}` }));
  const head = history[0];
  const currentRelease = snap.releases.find((r) => r.tag.replace(/^v/, "") === version) ?? null;
  const peer = (pkg.peerDependencies as Record<string, string> | undefined)?.react ?? null;

  const manifest: Manifest = {
    schemaVersion: 1,
    source: { repo: snap.repo, url: repoUrl, galleryUrl: snap.galleryUrl, commit: head.hash, commitDate: head.date },
    package: {
      name: String(pkg.name ?? ""),
      version,
      description: String(pkg.description ?? ""),
      license: String(pkg.license ?? ""),
      reactPeer: peer,
      npmPublished: snap.npmPublished,
    },
    current: {
      version,
      tagged: currentRelease !== null,
      releaseUrl: currentRelease?.url ?? null,
      date: currentRelease?.date ?? head.date,
    },
    icons: icons.map(({ _facts, ...icon }) => (void _facts, icon)),
    ember: (snap.ember ?? []).map(({name, family, source}) => ({name, family, title: inspectSvg(source).title ?? name})),
    facets,
    releases: snap.releases,
    history,
    stats: {
      iconCount: icons.length,
      reactComponents: snap.reactComponents,
      keywordTerms: termCounts.size,
      totalBytes: icons.reduce((n, i) => n + i.bytes, 0),
      medianBytes: median(icons.map((i) => i.bytes)),
      withTitle: icons.filter((i) => i._facts.title).length,
      onGrid24: icons.filter((i) => i._facts.viewBox === "0 0 24 24").length,
      withLicense: icons.filter((i) => i._facts.hasLicense).length,
      unsafe: 0,
      commitCount: history.length,
      contributors: new Set(history.map((c) => c.author)).size,
      firstCommit: history[history.length - 1].date,
      glowVariants: GLOW_VARIANTS.length,
      glowFiles: [...glow.values()].reduce((n, g) => n + g.length, 0),
      glowTotalBytes: [...glow.values()].flat().reduce((n, f) => n + Buffer.byteLength(f.content, "utf8"), 0),
      glowMedianBytes: Object.fromEntries(
        GLOW_VARIANTS.map((v) => [v, median(icons.map((i) => i.variants.find((x) => x.variant === v)!.dark))]),
      ) as Manifest["stats"]["glowMedianBytes"],
    },
    github: snap.github,
    generatedAt: snap.now,
  };

  const parsed = manifestSchema.safeParse(manifest);
  if (!parsed.success) {
    throw new ManifestError(parsed.error.issues.map((i) => ({ where: `manifest.${i.path.join(".")}`, problem: i.message, fix: "fix the library value this field is generated from" })));
  }
  return parsed.data;
}

/** Fields that legitimately change without the library changing. */
const VOLATILE = new Set(["generatedAt", "github"]);

export function stableView(m: Manifest): Record<string, unknown> {
  return Object.fromEntries(Object.entries(m).filter(([k]) => !VOLATILE.has(k)));
}

/** Human-readable list of top-level drift between two manifests. Empty means in sync. */
export function diffManifests(committed: Manifest, fresh: Manifest): string[] {
  const out: string[] = [];
  const a = stableView(committed);
  const b = stableView(fresh);
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (JSON.stringify(a[key]) === JSON.stringify(b[key])) continue;
    if (key === "icons") {
      const before = new Map(committed.icons.map((i) => [i.name, i.sha256]));
      const after = new Map(fresh.icons.map((i) => [i.name, i.sha256]));
      for (const n of after.keys()) if (!before.has(n)) out.push(`icon added: ${n}`);
      for (const n of before.keys()) if (!after.has(n)) out.push(`icon removed: ${n}`);
      for (const [n, h] of after) if (before.has(n) && before.get(n) !== h) out.push(`icon changed: ${n}`);
      const kwChanged = fresh.icons.filter((i) => {
        const old = committed.icons.find((o) => o.name === i.name);
        return old && old.sha256 === i.sha256 && JSON.stringify(old) !== JSON.stringify(i);
      });
      for (const i of kwChanged) out.push(`icon metadata changed: ${i.name}`);
    } else {
      out.push(`${key} changed`);
    }
  }
  return out;
}
