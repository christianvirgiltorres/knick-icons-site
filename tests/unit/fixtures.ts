import { buildSiteData, type SourceSnapshot } from "@/lib/manifest/build";
import { glowEntries } from "@/lib/glow/paths";

/** Stand-in for the library's generated glow/ folder: 12 distinct files per icon. */
export const fakeGlow = (names: string[]) =>
  Object.fromEntries(names.flatMap((n) => glowEntries(n).map((e) => [e.libraryPath, `<svg xmlns="http://www.w3.org/2000/svg"><!-- ${e.libraryPath} --></svg>\n`])));

/** The manifest exactly as `kn sync` would build it, glow variants included. */
export const manifestOf = (snap: SourceSnapshot) => buildSiteData(snap).manifest;

export const svg = (name: string, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" role="img" aria-labelledby="knick-${name}-title">
  <title id="knick-${name}-title">${name}</title>
  <metadata>MIT License</metadata>
  <defs><linearGradient id="knick-${name}-a"/></defs>${extra}
  <path id="knick-${name}-rear" d="M3 3h18v18H3z" fill="#333"/>
  <path id="knick-${name}-window" d="M1 1h22v22H1z" fill="url(#knick-${name}-a)"/>
</svg>`;

export function snapshot(over: Partial<SourceSnapshot> = {}): SourceSnapshot {
  const base: Omit<SourceSnapshot, "glow"> = {
    repo: "christianvirgiltorres/knick-icons",
    galleryUrl: "https://christianvirgiltorres.github.io/knick-icons/",
    packageJson: { name: "knick-icons", version: "0.2.0", description: "d", license: "MIT", peerDependencies: { react: "^18.0.0 || ^19.0.0" } },
    keywords: { "arrow-left": "back previous return", rocket: "launch spacecraft deploy", "arrow-right": "forward next" },
    svgs: [
      { name: "rocket", source: svg("rocket") },
      { name: "arrow-left", source: svg("arrow-left") },
      { name: "arrow-right", source: svg("arrow-right") },
    ],
    reactComponents: 3,
    commits: [
      { hash: "a".repeat(40), short: "aaaaaaa", date: "2026-12-01T11:29:25+08:00", author: "C", subject: "second" },
      { hash: "b".repeat(40), short: "bbbbbbb", date: "2026-12-01T11:18:56+08:00", author: "C", subject: "first" },
    ],
    releases: [],
    npmPublished: false,
    github: null,
    now: "2026-12-01T00:00:00.000Z",
    ...over,
  };
  return { ...base, glow: over.glow ?? fakeGlow(base.svgs.map((s) => s.name)) };
}
