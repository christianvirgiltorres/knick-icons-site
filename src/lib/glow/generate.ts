/**
 * Generate a self-contained animated "glow" variant from one standalone Knick SVG.
 * Pure: string in, string out. The library SVG stays the source of truth.
 *
 * Variants
 *   outer  a soft halo just outside the silhouette, with a light that glides around it
 *   inner  a slow breathing radiance inside the frosted glass window
 *   both   outer + inner
 *
 * Every Knick icon defines `knick-<name>-window` (the frosted glass body) and
 * `knick-<name>-rear` (the graphite body). The generator relies on both and fails loudly without them.
 * Animation is CSS inside the SVG, using transform and opacity only, and stops under
 * prefers-reduced-motion (the glow stays, still).
 */
export type GlowVariant = "outer" | "inner" | "both";
export const GLOW_VARIANTS: GlowVariant[] = ["outer", "inner", "both"];

/**
 * Which surface the variant is drawn for. A white glow disappears on white, so the light tone
 * swaps the palette: graphite halo and a dark gliding spot, smoky graphite breathing inside.
 */
export type GlowTone = "dark" | "light";
export const GLOW_TONES: GlowTone[] = ["dark", "light"];

const PALETTE = {
  dark: { halo: "#a4a4aa", haloOpacity: 0.42, glint: "#ffffff", shade: "#1c1c1f", shadeOpacity: 0.6, core: "#ffffff", corePeak: 0.62, rim: "#141416" },
  light: { halo: "#55555b", haloOpacity: 0.34, glint: "#111113", shade: "#ffffff", shadeOpacity: 0.9, core: "#2c2c30", corePeak: 0.5, rim: "#ffffff" },
} as const;

/** Extra room around the 24 x 24 art so the halo never clips at the viewBox edge. */
export const GLOW_PAD = 4;
export const GLOW_BOX = 24 + GLOW_PAD * 2;

export class GlowError extends Error {
  constructor(message: string, readonly fix: string) {
    super(message);
    this.name = "GlowError";
  }
}

export interface GlowOptions {
  tone?: GlowTone;
  /** Six-digit sRGB tint for the outer light. Omit to use the shipped palette. */
  outerColor?: string;
  /**
   * false emits a still frame. Needed because browsers don't apply prefers-reduced-motion inside
   * an SVG loaded as an <img>; the React wrapper swaps to the still file with <picture media>.
   */
  animate?: boolean;
}

export function generateGlow(name: string, source: string, variant: GlowVariant, { tone = "dark", animate = true, outerColor }: GlowOptions = {}): string {
  const c = PALETTE[tone];
  if (outerColor !== undefined && !/^#[0-9a-f]{6}$/i.test(outerColor)) {
    throw new RangeError("Outer glow color must be a six-digit hex color");
  }
  function mix(color: string, target: number, amount: number) {
    return "#" + [1, 3, 5].map(i => {
      const value = parseInt(color.slice(i, i + 2), 16);
      return Math.round(value + (target - value) * amount).toString(16).padStart(2, "0");
    }).join("");
  }
  const onDark = tone === "dark";
  const halo = outerColor ? mix(outerColor, onDark ? 255 : 0, onDark ? .12 : .18) : c.halo;
  const glint = outerColor ? mix(outerColor, onDark ? 255 : 0, onDark ? .58 : .42) : c.glint;
  const shade = outerColor ? mix(outerColor, onDark ? 0 : 255, .42) : c.shade;
  const prefix = `knick-${name}-`;
  for (const part of ["window", "rear"]) {
    if (!source.includes(`id="${prefix}${part}"`)) {
      throw new GlowError(`icons/${name}.svg has no #${prefix}${part}`, "the glow generator needs the standard Knick structure (a -window glass path and a -rear graphite group)");
    }
  }
  const body = source.match(/<svg\b[^>]*>([\s\S]*)<\/svg>/)?.[1];
  if (!body) throw new GlowError(`icons/${name}.svg is not an <svg> document`, "check the file in the library");

  const title = source.match(/<title\b[^>]*>([^<]*)<\/title>/)?.[1]?.trim() ?? name;
  const license = source.match(/<metadata>[\s\S]*?<\/metadata>/)?.[0] ?? "";
  const defs = body.match(/<defs>([\s\S]*?)<\/defs>/)?.[1]?.trimEnd() ?? "";
  // The visible drawing: everything after </defs>, minus title/metadata.
  const drawing = body.slice(body.indexOf("</defs>") + "</defs>".length).trim();

  // Rename ids so a glow variant can sit inline next to the original icon without collisions.
  const p = `kg-${name}-`;
  const rename = (s: string) => s.split(prefix).join(p);
  const id = (s: string) => `${p}${s}`;
  const outer = variant !== "inner";
  const inner = variant !== "outer";
  const min = -GLOW_PAD;

  const still = inner ? `.kg-core{opacity:${(c.corePeak * 0.6).toFixed(2)}}.kg-rim{opacity:.45}` : "";
  const animated = [
    outer && `.kg-orbit{transform-box:view-box;transform-origin:12px 12px;animation:kg-orbit 6s linear infinite}@keyframes kg-orbit{to{transform:rotate(360deg)}}`,
    inner &&
      `.kg-core{transform-box:fill-box;transform-origin:center;animation:kg-breathe 3.6s ease-in-out infinite}.kg-rim{animation:kg-rim 3.6s ease-in-out infinite}` +
        `@keyframes kg-breathe{0%,100%{opacity:.08;transform:scale(.92)}50%{opacity:${c.corePeak};transform:scale(1.03)}}@keyframes kg-rim{0%,100%{opacity:.75}50%{opacity:.2}}`,
    `@media (prefers-reduced-motion:reduce){${[outer && ".kg-orbit", inner && ".kg-core,.kg-rim"].filter(Boolean).join(",")}{animation:none}${still}}`,
  ].filter(Boolean).join("");
  // Keep the moving artwork, halo and clip in one coordinate system.
  const motion = animate && source.match(/<style data-knick-motion="">([\s\S]*?)<\/style>/)?.[1];
  const css = (animate ? animated : still) + (motion ? rename(motion) : "");

  const glowDefs = [
    `<g id="${id("art")}">${rename(drawing)}</g>`,
    outer &&
      `<filter id="${id("halo")}" filterUnits="userSpaceOnUse" x="${min}" y="${min}" width="${GLOW_BOX}" height="${GLOW_BOX}" color-interpolation-filters="sRGB">` +
        `<feMorphology in="SourceAlpha" operator="dilate" radius="0.5" result="d"/>` +
        `<feGaussianBlur in="d" stdDeviation="1.55" result="b"/>` +
        `<feComposite in="b" in2="SourceAlpha" operator="out" result="ring"/>` +
        `<feFlood flood-color="#fff"/><feComposite in2="ring" operator="in"/></filter>` +
        `<mask id="${id("halo-mask")}" maskUnits="userSpaceOnUse" x="${min}" y="${min}" width="${GLOW_BOX}" height="${GLOW_BOX}"><use href="#${id("art")}" filter="url(#${id("halo")})"/></mask>` +
        // A bright spot and a dark spot on opposite sides, orbiting the centre: light gliding over glass.
        `<radialGradient id="${id("glint")}" gradientUnits="userSpaceOnUse" cx="22" cy="12" r="10"><stop offset="0" stop-color="${glint}" stop-opacity="1"/><stop offset="1" stop-color="${glint}" stop-opacity="0"/></radialGradient>` +
        `<radialGradient id="${id("shade")}" gradientUnits="userSpaceOnUse" cx="2" cy="12" r="8"><stop offset="0" stop-color="${shade}" stop-opacity="1"/><stop offset="1" stop-color="${shade}" stop-opacity="0"/></radialGradient>`,
    inner &&
      `<clipPath id="${id("glass")}"><use href="#${id("window")}"/></clipPath>` +
        `<filter id="${id("core")}" filterUnits="userSpaceOnUse" x="${min}" y="${min}" width="${GLOW_BOX}" height="${GLOW_BOX}" color-interpolation-filters="sRGB">` +
        `<feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/>` +
        `<feComposite in="b" in2="SourceAlpha" operator="in" result="c"/>` +
        `<feFlood flood-color="${c.core}"/><feComposite in2="c" operator="in"/></filter>` +
        `<filter id="${id("rim")}" filterUnits="userSpaceOnUse" x="${min}" y="${min}" width="${GLOW_BOX}" height="${GLOW_BOX}" color-interpolation-filters="sRGB">` +
        `<feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/>` +
        `<feComposite in="SourceAlpha" in2="b" operator="out" result="e"/>` +
        `<feFlood flood-color="${c.rim}"/><feComposite in2="e" operator="in"/></filter>`,
  ]
    .filter(Boolean)
    .join("\n    ");

  const layers = [
    outer &&
      `<g mask="url(#${id("halo-mask")})">` +
        `<rect x="${min}" y="${min}" width="${GLOW_BOX}" height="${GLOW_BOX}" fill="${halo}" opacity="${c.haloOpacity}"/>` +
        `<g class="kg-orbit"><rect x="${min}" y="${min}" width="${GLOW_BOX}" height="${GLOW_BOX}" fill="url(#${id("glint")})"/>` +
        `<rect x="${min}" y="${min}" width="${GLOW_BOX}" height="${GLOW_BOX}" fill="url(#${id("shade")})" opacity="${c.shadeOpacity}"/></g></g>`,
    `<use href="#${id("art")}"/>`,
    inner &&
      `<g clip-path="url(#${id("glass")})">` +
        `<g class="kg-rim"><use href="#${id("window")}" filter="url(#${id("rim")})"/></g>` +
        `<g class="kg-core"><use href="#${id("window")}" filter="url(#${id("core")})"/></g></g>`,
  ]
    .filter(Boolean)
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${min} ${min} ${GLOW_BOX} ${GLOW_BOX}" width="${GLOW_BOX}" height="${GLOW_BOX}" role="img" aria-labelledby="${id("title")}">
  <title id="${id("title")}">${title} (glow ${variant}, ${tone} surface${animate ? "" : ", still"})</title>
  ${license}
${css ? `  <style>${css}</style>\n` : ""}  <defs>${rename(defs)}
    ${glowDefs}
  </defs>
  ${motion ? `<g class="${id("motion")}">${layers.replaceAll("\n  ", "")}</g>` : layers}
</svg>
`;
}

export interface GlowFile {
  /** Path relative to public/, e.g. icons-glow/outer/heart.light.still.svg */
  path: string;
  variant: GlowVariant;
  tone: GlowTone;
  animate: boolean;
  content: string;
}

/** File name convention for one generated file. Shared by the generator, the manifest and the UI. */
export function glowPath(name: string, variant: GlowVariant, tone: GlowTone = "dark", animate = true): string {
  return `icons-glow/${variant}/${name}${tone === "light" ? ".light" : ""}${animate ? "" : ".still"}.svg`;
}

/** Every glow file for one icon: 3 variants x 2 surfaces x (moving, still) = 12 files. */
export function glowFiles(name: string, source: string): GlowFile[] {
  const out: GlowFile[] = [];
  for (const variant of GLOW_VARIANTS)
    for (const tone of GLOW_TONES)
      for (const animate of [true, false])
        out.push({ path: glowPath(name, variant, tone, animate), variant, tone, animate, content: generateGlow(name, source, variant, { tone, animate }) });
  return out;
}
