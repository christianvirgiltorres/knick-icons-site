import type { Manifest } from "@/lib/manifest/schema";
import { formatDate, formatKB } from "@/lib/format";

export interface Milestone {
  value: string;
  label: string;
  /** Where the number comes from, shown under every card so it can be checked. */
  source: string;
}

const pct = (n: number, d: number) => (d === 0 ? "0%" : `${Math.round((n / d) * 100)}%`);

/** Every milestone is derived from the manifest. Nothing here is typed in by hand. */
export function deriveMilestones(m: Manifest): Milestone[] {
  const s = m.stats;
  const tagged = m.releases.length;
  return [
    { value: String(s.iconCount), label: "original icons", source: "count of icons/*.svg" },
    { value: String(s.reactComponents), label: "React components", source: "exports in dist/index.js" },
    { value: String(s.keywordTerms), label: "distinct search terms", source: "keywords.json" },
    { value: pct(s.onGrid24, s.iconCount), label: "drawn on the 24 × 24 grid", source: `${s.onGrid24}/${s.iconCount} have viewBox 0 0 24 24` },
    { value: pct(s.withTitle, s.iconCount), label: "carry an accessible <title>", source: `${s.withTitle}/${s.iconCount} files, checked on sync` },
    { value: String(s.unsafe), label: "scripts or remote references", source: `safety scan of all ${s.iconCount} files on sync` },
    { value: formatKB(s.medianBytes), label: "median file size", source: `${formatKB(s.totalBytes)} for the full set, license notice included` },
    { value: pct(s.withLicense, s.iconCount), label: `${m.package.license} notice in every file`, source: `${s.withLicense}/${s.iconCount} embed it in <metadata>` },
    { value: String(s.glowVariants), label: "glow variants per icon", source: "outer, inner and both, generated from each SVG in the library" },
    { value: s.glowFiles.toLocaleString("en-US"), label: "generated glow files", source: `${s.iconCount} icons × ${s.glowVariants} variants × dark/light × moving/still, ${(s.glowTotalBytes / 1e6).toFixed(1)} MB` },
    { value: formatKB(s.glowMedianBytes.outer), label: "median outer glow file", source: `inner ${formatKB(s.glowMedianBytes.inner)}, both ${formatKB(s.glowMedianBytes.both)}; moving dark-surface files` },
    { value: formatDate(s.firstCommit), label: "first commit", source: "git log" },
    { value: String(s.commitCount), label: s.commitCount === 1 ? "commit" : "commits", source: `${s.contributors} contributor${s.contributors === 1 ? "" : "s"}, git log` },
    { value: String(tagged), label: tagged === 1 ? "tagged release" : "tagged releases", source: tagged ? "GitHub releases and git tags" : `v${m.package.version} is untagged so far` },
    {
      value: m.github ? String(m.github.stars) : "–",
      label: m.github && m.github.stars === 1 ? "GitHub star" : "GitHub stars",
      source: m.github ? `GitHub API, fetched ${formatDate(m.github.fetchedAt)}` : "not fetched (offline sync)",
    },
  ];
}
