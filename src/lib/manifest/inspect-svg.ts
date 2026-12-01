/**
 * Pure, dependency-free inspection of one standalone Knick SVG.
 * It reports facts and problems; it never throws.
 */
export interface SvgFacts {
  title: string | null;
  viewBox: string | null;
  width: string | null;
  height: string | null;
  hasLicense: boolean;
  gradients: number;
  /** Anything a static icon must never contain (scripts, handlers, remote refs). */
  unsafe: string[];
}

const attr = (tag: string, name: string): string | null => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? m[1] : null;
};

export function inspectSvg(source: string): SvgFacts {
  const root = source.match(/<svg\b[^>]*>/)?.[0] ?? "";
  const title = source.match(/<title\b[^>]*>([^<]*)<\/title>/)?.[1]?.trim() || null;
  const unsafe: string[] = [];
  if (/<script\b/i.test(source)) unsafe.push("contains <script>");
  if (/\son[a-z]+\s*=/i.test(source)) unsafe.push("contains an inline event handler (on*=)");
  if (/<foreignObject\b/i.test(source)) unsafe.push("contains <foreignObject>");
  if (/(?:href|xlink:href)\s*=\s*"(?!#)[^"]+"/i.test(source)) unsafe.push("references an external resource");
  if (/javascript:/i.test(source)) unsafe.push("contains a javascript: URL");
  return {
    title,
    viewBox: attr(root, "viewBox"),
    width: attr(root, "width"),
    height: attr(root, "height"),
    hasLicense: /<metadata>[\s\S]*MIT License[\s\S]*<\/metadata>/.test(source),
    gradients: (source.match(/<(?:linear|radial)Gradient\b/g) ?? []).length,
    unsafe,
  };
}
