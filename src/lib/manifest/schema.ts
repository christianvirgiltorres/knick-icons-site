import { z } from "zod";

/**
 * The manifest is the only data the site reads. It is generated from the
 * knick-icons library by `npm run kn -- sync` and must never be edited by hand.
 */

export const ICON_NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export const iconSchema = z.object({
  name: z.string().regex(ICON_NAME, "icon names are kebab-case, e.g. arrow-left"),
  component: z.string().regex(/^[A-Z][A-Za-z0-9]*$/),
  title: z.string().min(1),
  keywords: z.array(z.string().min(1)),
  bytes: z.number().int().positive(),
  gradients: z.number().int().nonnegative(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  /** Generated glow variants (see docs/decisions/0004). Byte sizes of each generated file. */
  variants: z
    .array(
      z.object({
        variant: z.enum(["outer", "inner", "both"]),
        dark: z.number().int().positive(),
        light: z.number().int().positive(),
        darkStill: z.number().int().positive(),
        lightStill: z.number().int().positive(),
      }),
    )
    .length(3, "every icon must list the outer, inner and both glow variants"),
});

export const commitSchema = z.object({
  hash: z.string().regex(/^[a-f0-9]{40}$/),
  short: z.string().min(7),
  date: z.string().datetime({ offset: true }),
  subject: z.string().min(1),
  author: z.string().min(1),
  url: z.string().url(),
});

export const releaseSchema = z.object({
  tag: z.string().min(1),
  name: z.string().min(1),
  date: z.string().datetime({ offset: true }),
  notes: z.string(),
  url: z.string().url(),
  source: z.enum(["github-release", "git-tag"]),
  prerelease: z.boolean(),
});

export const manifestSchema = z.object({
  schemaVersion: z.literal(1),
  source: z.object({
    repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/),
    url: z.string().url(),
    galleryUrl: z.string().url().nullable(),
    commit: z.string().regex(/^[a-f0-9]{40}$/),
    commitDate: z.string().datetime({ offset: true }),
  }),
  package: z.object({
    name: z.string().min(1),
    version: z.string().regex(/^\d+\.\d+\.\d+(?:-[\w.]+)?$/, "package.json version must be semver"),
    description: z.string(),
    license: z.string().min(1),
    reactPeer: z.string().nullable(),
    npmPublished: z.boolean(),
  }),
  current: z.object({
    version: z.string(),
    tagged: z.boolean(),
    releaseUrl: z.string().url().nullable(),
    date: z.string().datetime({ offset: true }),
  }),
  icons: z.array(iconSchema).min(1),
  ember: z.array(z.object({
    name: z.string().regex(ICON_NAME), title: z.string().min(1), family: z.string().min(1),
  })).default([]),
  facets: z.array(z.object({ term: z.string(), count: z.number().int().positive() })),
  releases: z.array(releaseSchema),
  history: z.array(commitSchema).min(1),
  stats: z.object({
    iconCount: z.number().int().positive(),
    reactComponents: z.number().int().nonnegative(),
    keywordTerms: z.number().int().nonnegative(),
    totalBytes: z.number().int().positive(),
    medianBytes: z.number().int().positive(),
    withTitle: z.number().int().nonnegative(),
    onGrid24: z.number().int().nonnegative(),
    withLicense: z.number().int().nonnegative(),
    unsafe: z.literal(0),
    commitCount: z.number().int().positive(),
    contributors: z.number().int().positive(),
    firstCommit: z.string().datetime({ offset: true }),
    glowVariants: z.number().int().positive(),
    glowFiles: z.number().int().positive(),
    glowTotalBytes: z.number().int().positive(),
    /** Median size of the moving dark-surface file, per variant. */
    glowMedianBytes: z.object({ outer: z.number().int(), inner: z.number().int(), both: z.number().int() }),
  }),
  /** Volatile, network-derived facts. Excluded from drift checks. */
  github: z
    .object({ stars: z.number().int(), forks: z.number().int(), openIssues: z.number().int(), fetchedAt: z.string() })
    .nullable(),
  generatedAt: z.string(),
});

export type Manifest = z.infer<typeof manifestSchema>;
export type Icon = z.infer<typeof iconSchema>;
export type Commit = z.infer<typeof commitSchema>;
export type Release = z.infer<typeof releaseSchema>;
