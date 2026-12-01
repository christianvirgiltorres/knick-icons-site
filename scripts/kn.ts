#!/usr/bin/env -S npx tsx
/**
 * kn: the lever for this repo. One small CLI that agents and humans use to
 * sync data from the knick-icons library, detect drift, and verify the site.
 * Run `npm run kn -- help` or `npm run kn -- <command> --help`.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { buildManifest, diffManifests, ManifestError } from "../src/lib/manifest/build";
import { manifestSchema, type Manifest } from "../src/lib/manifest/schema";
import { generateGlow, GlowError, GLOW_TONES, GLOW_VARIANTS, type GlowVariant } from "../src/lib/glow/generate";
import { assertSource, fetchSource, readSource, resolveSource, SourceError } from "./lib/source";

const MANIFEST = "src/generated/manifest.json";
const PUBLIC_ICONS = "public/icons";

const HELP: Record<string, string> = {
  main: `kn - data pipeline and verification lever for the Knick icons site

Usage: npm run kn -- <command> [options]

Commands (start with doctor):
  doctor     Check the environment and tell you what to fix next
  fetch      Clone or update the knick-icons library into .knick-source
  sync       Regenerate ${MANIFEST} and ${PUBLIC_ICONS}/ from the library
  check      Fail if the committed data has drifted from the library (CI uses this)
  releases   Print the current version, releases and history the site shows
  verify     Run lint, typecheck, unit tests, check, build and the Playwright suite
  glow       (experimental) Generate animated glow variants of icons into public/icons-glow/

Global options:
  --source <path>   Library checkout (default: $KNICK_SOURCE or .knick-source)
  --json            Machine-readable output on stdout
  -h, --help        Help for a command

Exit codes: 0 ok, 1 check/verify failed, 2 bad input or environment.`,
  doctor: `kn doctor [--json]
Checks: node version, library checkout, manifest validity, manifest vs library commit,
public/icons count, Playwright browser, Vercel link. Each failing check prints a fix.`,
  fetch: `kn fetch [--source <path>]
Clones https://github.com/christianvirgiltorres/knick-icons into the source dir,
or fast-forwards it if it already exists.`,
  sync: `kn sync [--dry-run] [--offline] [--json] [--source <path>]
Reads icons/*.svg, keywords.json, package.json, dist/index.js and git history from the
library, plus GitHub releases/stars and npm status, validates everything, then writes
${MANIFEST} and copies the SVGs into ${PUBLIC_ICONS}/.
  --dry-run   Validate and report what would change; write nothing
  --offline   Skip network; reuse releases, npm status and GitHub stats from the committed manifest`,
  check: `kn check [--offline] [--json] [--source <path>]
Rebuilds the manifest in memory and compares it with the committed one (ignoring
generatedAt and GitHub stats), and compares ${PUBLIC_ICONS}/ byte-for-byte with the library.
Exits 1 with a list of differences; fix with \`npm run kn -- sync\`.`,
  releases: `kn releases [--json]
Prints what the Releases section renders, from the committed manifest. No network.`,
  glow: `kn glow <icon...> [--variant outer|inner|both|all] [--dry-run] [--json] [--source <path>]
Experimental. Reads icons/<icon>.svg from the library and writes
public/icons-glow/<variant>/<icon>.svg (for dark surfaces) and <icon>.light.svg (for light
surfaces), plus .still.svg frames for reduced motion: a self-contained animated variant (CSS transform/opacity
inside the SVG, still under prefers-reduced-motion, 4px padding so the halo never clips).
  --variant   outer (gliding halo), inner (breathing glass), both, or all (default: all)
  --all       every icon in the library instead of naming them`,
  verify: `kn verify [--json] [--skip-build] [--base-url <url>]
Runs, in order: lint, typecheck, unit tests, check --offline, next build, Playwright e2e.
--base-url runs only the Playwright suite against a deployed URL (e.g. production).`,
};

type Out = Record<string, unknown>;
let JSON_MODE = false;
const print = (human: string, data: Out) => {
  if (JSON_MODE) process.stdout.write(JSON.stringify(data, null, 2) + "\n");
  else process.stdout.write(human + "\n");
};
function fail(code: number, message: string, fix?: string, extra: Out = {}): never {
  if (JSON_MODE) process.stdout.write(JSON.stringify({ ok: false, error: message, fix, ...extra }, null, 2) + "\n");
  else process.stderr.write(`kn: ${message}\n${fix ? `next: ${fix}\n` : ""}`);
  process.exit(code);
}

const readCommitted = (): Manifest | null => {
  if (!existsSync(MANIFEST)) return null;
  const parsed = manifestSchema.safeParse(JSON.parse(readFileSync(MANIFEST, "utf8")));
  if (!parsed.success) fail(2, `${MANIFEST} does not match the schema: ${parsed.error.issues[0]?.message}`, "run npm run kn -- sync to regenerate it");
  return parsed.data;
};

async function build(source: string, offline: boolean) {
  try {
    return await readSource(source, { offline, previous: readCommitted() }).then(buildManifest);
  } catch (e) {
    if (e instanceof SourceError) fail(2, e.message, e.fix);
    if (e instanceof ManifestError) fail(2, e.message, "fix the library (it is the source of truth), then rerun sync", { issues: e.issues });
    throw e;
  }
}

function iconDrift(source: string): string[] {
  const want = new Map(readdirSync(join(source, "icons")).filter((f) => f.endsWith(".svg")).map((f) => [f, readFileSync(join(source, "icons", f))]));
  const have = existsSync(PUBLIC_ICONS) ? readdirSync(PUBLIC_ICONS).filter((f) => f.endsWith(".svg")) : [];
  const out: string[] = [];
  for (const f of have) if (!want.has(f)) out.push(`public/icons/${f} is not in the library`);
  for (const [f, buf] of want) {
    const p = join(PUBLIC_ICONS, f);
    if (!existsSync(p)) out.push(`public/icons/${f} is missing`);
    else if (!readFileSync(p).equals(buf)) out.push(`public/icons/${f} differs from the library`);
  }
  return out;
}

/** Collapse long runs of the same kind of change so output stays readable. */
function summarize(lines: string[]): string[] {
  const groups = new Map<string, string[]>();
  for (const l of lines) {
    const kind = l.replace(/^public\/icons\/\S+ /, "public/icons/<file> ").replace(/^(icon [a-z ]+): .*/, "$1");
    groups.set(kind, [...(groups.get(kind) ?? []), l]);
  }
  return [...groups.entries()].flatMap(([kind, ls]) => (ls.length > 8 ? [`${ls.length} x ${kind}`] : ls));
}

const commands: Record<string, (v: Record<string, string | boolean | undefined>, positionals?: string[]) => Promise<void> | void> = {
  help() {
    print(HELP.main, { commands: Object.keys(HELP).filter((k) => k !== "main") });
  },

  doctor(v) {
    const checks: { name: string; ok: boolean; detail: string; fix?: string }[] = [];
    const major = Number(process.versions.node.split(".")[0]);
    checks.push({ name: "node", ok: major >= 20, detail: process.version, fix: "install Node 20 or newer (CI uses 24)" });
    const source = resolveSource(v.source as string | undefined);
    let sourceOk = true;
    try { assertSource(source); } catch (e) { sourceOk = false; checks.push({ name: "library checkout", ok: false, detail: (e as Error).message, fix: (e as SourceError).fix }); }
    const committed = readCommitted();
    checks.push({ name: "manifest", ok: !!committed, detail: committed ? `${committed.stats.iconCount} icons, v${committed.package.version}` : "missing", fix: "npm run kn -- sync" });
    if (sourceOk) {
      const head = execFileSync("git", ["-C", source, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
      checks.unshift({ name: "library checkout", ok: true, detail: `${source} @ ${head.slice(0, 7)}` });
      if (committed) checks.push({ name: "manifest is current", ok: committed.source.commit === head, detail: `manifest ${committed.source.commit.slice(0, 7)} vs library ${head.slice(0, 7)}`, fix: "npm run kn -- sync" });
    }
    const publicCount = existsSync(PUBLIC_ICONS) ? readdirSync(PUBLIC_ICONS).filter((f) => f.endsWith(".svg")).length : 0;
    checks.push({ name: "public icons", ok: !!committed && publicCount === committed.stats.iconCount, detail: `${publicCount} files`, fix: "npm run kn -- sync" });
    let pw = false;
    try { pw = existsSync(execFileSync("node", ["-e", "console.log(require('playwright-core').chromium.executablePath())"], { encoding: "utf8" }).trim()); } catch {}
    checks.push({ name: "playwright chromium", ok: pw, detail: pw ? "installed" : "missing", fix: "npx playwright install chromium" });
    const linked = existsSync(".vercel/project.json") ? JSON.parse(readFileSync(".vercel/project.json", "utf8")).projectName ?? "linked" : null;
    checks.push({ name: "vercel link", ok: true, detail: linked ? `linked to ${linked}` : "not linked (only needed for CLI deploys; main auto-deploys)" });
    const ok = checks.every((c) => c.ok);
    print(checks.map((c) => `${c.ok ? "ok  " : "FAIL"} ${c.name}: ${c.detail}${!c.ok && c.fix ? `\n     fix: ${c.fix}` : ""}`).join("\n"), { ok, checks });
    if (!ok) process.exit(1);
  },

  fetch(v) {
    const source = resolveSource(v.source as string | undefined);
    const msg = fetchSource(source);
    print(msg, { ok: true, source, message: msg });
  },

  async sync(v) {
    const source = resolveSource(v.source as string | undefined);
    const manifest = await build(source, !!v.offline);
    const committed = readCommitted();
    const changes = committed ? diffManifests(committed, manifest) : ["manifest created"];
    const iconChanges = iconDrift(source);
    if (!v["dry-run"]) {
      mkdirSync("src/generated", { recursive: true });
      writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
      rmSync(PUBLIC_ICONS, { recursive: true, force: true });
      mkdirSync(PUBLIC_ICONS, { recursive: true });
      for (const f of readdirSync(join(source, "icons")).filter((f) => f.endsWith(".svg"))) writeFileSync(join(PUBLIC_ICONS, f), readFileSync(join(source, "icons", f)));
    }
    const verb = v["dry-run"] ? "would write" : "wrote";
    print(
      `${verb} ${MANIFEST}: ${manifest.stats.iconCount} icons, v${manifest.package.version}, ${manifest.releases.length} releases, ${manifest.history.length} commits (library @ ${manifest.source.commit.slice(0, 7)})\n` +
        (changes.length || iconChanges.length ? summarize([...changes, ...iconChanges]).map((c) => `  ~ ${c}`).join("\n") : "  no content changes"),
      { ok: true, dryRun: !!v["dry-run"], manifest: MANIFEST, iconCount: manifest.stats.iconCount, version: manifest.package.version, releases: manifest.releases.length, commit: manifest.source.commit, changes, iconChanges },
    );
  },

  async check(v) {
    const source = resolveSource(v.source as string | undefined);
    const committed = readCommitted();
    if (!committed) fail(1, `${MANIFEST} is missing`, "npm run kn -- sync");
    const fresh = await build(source, !!v.offline);
    const drift = [...diffManifests(committed, fresh), ...iconDrift(source)];
    if (drift.length) fail(1, `site data has drifted from the library (${drift.length} difference(s)):\n${summarize(drift).map((d) => `  ~ ${d}`).join("\n")}`, "npm run kn -- sync, review the diff, commit", { drift });
    print(`in sync with ${committed.source.repo} @ ${committed.source.commit.slice(0, 7)} (${committed.stats.iconCount} icons, v${committed.package.version})`, { ok: true, commit: committed.source.commit, iconCount: committed.stats.iconCount });
  },

  releases() {
    const m = readCommitted();
    if (!m) fail(2, `${MANIFEST} is missing`, "npm run kn -- sync");
    print(
      [`current: v${m.current.version} ${m.current.tagged ? "(tagged)" : "(from package.json, not tagged yet)"}`,
       `releases: ${m.releases.length ? m.releases.map((r) => `${r.tag} ${r.date.slice(0, 10)} [${r.source}]`).join(", ") : "none published"}`,
       `history (${m.history.length}):`, ...m.history.map((c) => `  ${c.short} ${c.date.slice(0, 10)} ${c.subject}`)].join("\n"),
      { current: m.current, releases: m.releases, history: m.history },
    );
  },

  glow(v, positionals: string[] = []) {
    const source = resolveSource(v.source as string | undefined);
    try { assertSource(source); } catch (e) { fail(2, (e as Error).message, (e as SourceError).fix); }
    const available = readdirSync(join(source, "icons")).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4));
    const names = v.all ? available : positionals;
    if (!names.length) fail(2, "name at least one icon, e.g. kn glow search heart", "npm run kn -- glow --help");
    const unknown = names.filter((n) => !available.includes(n));
    if (unknown.length) fail(2, `unknown icon(s): ${unknown.join(", ")}`, "use the file name without .svg, e.g. arrow-left");
    const wanted = (v.variant as string | undefined) ?? "all";
    if (wanted !== "all" && !GLOW_VARIANTS.includes(wanted as GlowVariant)) fail(2, `unknown variant "${wanted}"`, `use one of ${GLOW_VARIANTS.join(", ")}, all`);
    const variants = wanted === "all" ? GLOW_VARIANTS : [wanted as GlowVariant];
    const written: { icon: string; variant: string; path: string; bytes: number; sourceBytes: number }[] = [];
    for (const name of names) {
      const src = readFileSync(join(source, "icons", `${name}.svg`), "utf8");
      for (const variant of variants) for (const tone of GLOW_TONES) for (const animate of [true, false]) {
        let out: string;
        try { out = generateGlow(name, src, variant, { tone, animate }); } catch (e) {
          if (e instanceof GlowError) fail(2, e.message, e.fix);
          throw e;
        }
        const path = join("public/icons-glow", variant, `${name}${tone === "light" ? ".light" : ""}${animate ? "" : ".still"}.svg`);
        if (!v["dry-run"]) { mkdirSync(join("public/icons-glow", variant), { recursive: true }); writeFileSync(path, out); }
        written.push({ icon: name, variant, path, bytes: Buffer.byteLength(out), sourceBytes: Buffer.byteLength(src) });
      }
    }
    print(
      `${v["dry-run"] ? "would write" : "wrote"} ${written.length} glow file(s):\n` + written.map((w) => `  ${w.path}  ${(w.bytes / 1024).toFixed(1)} KB (source ${(w.sourceBytes / 1024).toFixed(1)} KB, +${(((w.bytes - w.sourceBytes) / w.sourceBytes) * 100).toFixed(0)}%)`).join("\n"),
      { ok: true, dryRun: !!v["dry-run"], files: written },
    );
  },

  verify(v) {
    const base = v["base-url"] as string | undefined;
    const steps: [string, string, string[], Record<string, string>?][] = base
      ? [["e2e", "npx", ["playwright", "test"], { BASE_URL: base }]]
      : [
          ["lint", "npm", ["run", "lint", "--silent"]],
          ["typecheck", "npx", ["tsc", "--noEmit"]],
          ["unit", "npx", ["vitest", "run"]],
          ["check", "npx", ["tsx", "scripts/kn.ts", "check", "--offline"]],
          ...(v["skip-build"] ? [] : [["build", "npx", ["next", "build"]] as [string, string, string[]]]),
          ["e2e", "npx", ["playwright", "test"]],
        ];
    const results: { step: string; ok: boolean; ms: number }[] = [];
    for (const [step, cmd, args, env] of steps) {
      const t = Date.now();
      if (!JSON_MODE) process.stderr.write(`\n▶ ${step}: ${cmd} ${args.join(" ")}\n`);
      const r = spawnSync(cmd, args, { stdio: JSON_MODE ? "pipe" : "inherit", env: { ...process.env, ...env } });
      results.push({ step, ok: r.status === 0, ms: Date.now() - t });
      if (r.status !== 0) {
        if (JSON_MODE) results[results.length - 1] = { ...results[results.length - 1], ...{ output: String(r.stdout ?? "").slice(-4000) + String(r.stderr ?? "").slice(-4000) } };
        fail(1, `verify failed at step "${step}"`, step === "check" ? "npm run kn -- sync" : `rerun the step on its own: ${cmd} ${args.join(" ")}`, { results });
      }
    }
    print(`\nverify passed: ${results.map((r) => `${r.step} ${(r.ms / 1000).toFixed(1)}s`).join(", ")}`, { ok: true, results });
  },
};

async function main() {
  const [cmd = "help", ...rest] = process.argv.slice(2);
  let values: Record<string, string | boolean | undefined>;
  let positionals: string[] = [];
  try {
    ({ values, positionals } = parseArgs({
      args: rest,
      options: {
        source: { type: "string" }, json: { type: "boolean" }, help: { type: "boolean", short: "h" },
        "dry-run": { type: "boolean" }, offline: { type: "boolean" }, "skip-build": { type: "boolean" }, "base-url": { type: "string" },
        variant: { type: "string" }, all: { type: "boolean" },
      },
      strict: true,
      allowPositionals: cmd === "glow",
    }));
  } catch (e) {
    fail(2, (e as Error).message, `npm run kn -- ${cmd} --help`);
  }
  JSON_MODE = !!values.json;
  if (cmd === "--help" || cmd === "-h") return commands.help(values);
  const run = commands[cmd];
  if (!run) fail(2, `unknown command "${cmd}"`, "npm run kn -- help");
  if (values.help) return print(HELP[cmd] ?? HELP.main, { command: cmd, help: HELP[cmd] });
  await run(values, positionals);
}

main().catch((e) => fail(2, e instanceof Error ? e.stack ?? e.message : String(e)));
