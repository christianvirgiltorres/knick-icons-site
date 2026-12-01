/**
 * The only module that touches the outside world for the data pipeline:
 * the library checkout on disk, git, the GitHub REST API and the npm registry.
 * It returns a SourceSnapshot; all decisions live in src/lib/manifest/build.ts.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { SourceSnapshot } from "../../src/lib/manifest/build";
import type { Manifest, Release } from "../../src/lib/manifest/schema";

export const LIBRARY_REPO = "christianvirgiltorres/knick-icons";
export const LIBRARY_GALLERY = "https://christianvirgiltorres.github.io/knick-icons/";
export const DEFAULT_SOURCE = ".knick-source";

export class SourceError extends Error {
  constructor(message: string, readonly fix: string) {
    super(message);
    this.name = "SourceError";
  }
}

export function resolveSource(flag?: string): string {
  return resolve(flag ?? process.env.KNICK_SOURCE ?? DEFAULT_SOURCE);
}

export function assertSource(dir: string) {
  if (!existsSync(join(dir, "icons")) || !existsSync(join(dir, "package.json"))) {
    throw new SourceError(
      `No knick-icons checkout at ${dir}`,
      `run \`npm run kn -- fetch\` (clones ${LIBRARY_REPO} into ${DEFAULT_SOURCE}), or pass --source <path> / set KNICK_SOURCE`,
    );
  }
  if (!existsSync(join(dir, ".git"))) {
    throw new SourceError(`${dir} is not a git clone, so releases and history cannot be read`, "clone the library with git instead of downloading a zip: npm run kn -- fetch");
  }
}

const git = (dir: string, args: string[]) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8" }).trim();

function readCommits(dir: string): SourceSnapshot["commits"] {
  const out = git(dir, ["log", "--format=%H%x1f%aI%x1f%an%x1f%s"]);
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [hash, date, author, subject] = line.split("\x1f");
      return { hash, short: hash.slice(0, 7), date, author, subject };
    });
}

function readGitTags(dir: string): Release[] {
  const out = git(dir, ["for-each-ref", "refs/tags", "--format=%(refname:short)%x1f%(creatordate:iso-strict)%x1f%(contents:subject)"]);
  return out
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [tag, date, subject] = line.split("\x1f");
      return { tag, name: tag, date, notes: subject ?? "", url: `https://github.com/${LIBRARY_REPO}/releases/tag/${tag}`, source: "git-tag" as const, prerelease: /-|^v?0\./.test(tag) };
    });
}

async function api<T>(path: string): Promise<T> {
  const headers: Record<string, string> = { accept: "application/vnd.github+json", "user-agent": "knick-icons-site-kn" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new SourceError(`GitHub API ${path} returned ${res.status}`, "check your network, set GITHUB_TOKEN if rate-limited, or rerun with --offline to reuse the committed network facts");
  return (await res.json()) as T;
}

interface GhRelease { tag_name: string; name: string | null; published_at: string | null; created_at: string; body: string | null; html_url: string; prerelease: boolean; draft: boolean }
interface GhRepo { stargazers_count: number; forks_count: number; open_issues_count: number }

async function npmPublished(name: string): Promise<boolean> {
  const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(15000) });
  if (res.status === 404) return false;
  if (!res.ok) throw new SourceError(`npm registry returned ${res.status} for ${name}`, "rerun with --offline to reuse the committed npm status");
  return true;
}

/** The library's generated glow/ folder, as path-inside-glow -> contents. Empty when the library predates it. */
function readGlow(glowDir: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!existsSync(glowDir)) return out;
  for (const variant of readdirSync(glowDir, { withFileTypes: true })) {
    if (!variant.isDirectory()) continue;
    for (const f of readdirSync(join(glowDir, variant.name))) {
      if (f.endsWith(".svg")) out[`${variant.name}/${f}`] = readFileSync(join(glowDir, variant.name, f), "utf8");
    }
  }
  return out;
}

export async function readSource(dir: string, opts: { offline: boolean; previous: Manifest | null }): Promise<SourceSnapshot> {
  assertSource(dir);
  const iconDir = join(dir, "icons");
  const svgs = readdirSync(iconDir)
    .filter((f) => f.endsWith(".svg"))
    .map((f) => ({ name: f.slice(0, -4), source: readFileSync(join(iconDir, f), "utf8") }));
  const packageJson = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const keywordsPath = join(dir, "keywords.json");
  const keywords = existsSync(keywordsPath) ? JSON.parse(readFileSync(keywordsPath, "utf8")) : {};
  const distIndex = join(dir, "dist", "index.js");
  // One `export { Name } from "./slug.js";` line per icon component; the glow re-export (0.3.0+) lists several names and is not counted.
  const reactComponents = existsSync(distIndex) ? (readFileSync(distIndex, "utf8").match(/^export \{ [A-Z]\w* \} from "\.\/[a-z0-9-]+\.js";$/gm) ?? []).length : 0;
  const glow = readGlow(join(dir, "glow"));
  const commits = readCommits(dir);
  const tags = readGitTags(dir);

  let releases: Release[];
  let published: boolean;
  let github: Manifest["github"];
  if (opts.offline) {
    if (!opts.previous) throw new SourceError("--offline needs an existing src/generated/manifest.json to reuse network facts from", "run once without --offline");
    releases = opts.previous.releases;
    published = opts.previous.package.npmPublished;
    github = opts.previous.github;
  } else {
    const [ghReleases, repo, onNpm] = await Promise.all([
      api<GhRelease[]>(`/repos/${LIBRARY_REPO}/releases?per_page=100`),
      api<GhRepo>(`/repos/${LIBRARY_REPO}`),
      npmPublished(String(packageJson.name)),
    ]);
    const fromGithub: Release[] = ghReleases
      .filter((r) => !r.draft)
      .map((r) => ({ tag: r.tag_name, name: r.name || r.tag_name, date: r.published_at ?? r.created_at, notes: r.body ?? "", url: r.html_url, source: "github-release" as const, prerelease: r.prerelease }));
    const known = new Set(fromGithub.map((r) => r.tag));
    releases = [...fromGithub, ...tags.filter((t) => !known.has(t.tag))].sort((a, b) => b.date.localeCompare(a.date));
    published = onNpm;
    github = { stars: repo.stargazers_count, forks: repo.forks_count, openIssues: repo.open_issues_count, fetchedAt: new Date().toISOString() };
  }

  return {
    repo: LIBRARY_REPO,
    galleryUrl: LIBRARY_GALLERY,
    packageJson,
    keywords,
    svgs,
    glow,
    reactComponents,
    commits,
    releases,
    npmPublished: published,
    github,
    now: new Date().toISOString(),
  };
}

export function fetchSource(dir: string): string {
  if (existsSync(join(dir, ".git"))) {
    git(dir, ["pull", "--ff-only", "--quiet"]);
    return `updated ${dir}`;
  }
  execFileSync("git", ["clone", "--quiet", `https://github.com/${LIBRARY_REPO}.git`, dir], { stdio: "inherit" });
  return `cloned ${LIBRARY_REPO} into ${dir}`;
}
