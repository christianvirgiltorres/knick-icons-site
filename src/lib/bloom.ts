import type { Manifest } from "./manifest/schema";
import { defaults, maxBloom, svgUrl, type Settings } from "./ember";

type Entry = Manifest["ember"][number];

// Keep the library's original family terms searchable when neighboring rows merge.
const families: Record<string, string> = {
  "Sound & video": "Playback & recording", "Media controls": "Playback & recording",
  "Privacy & status": "Privacy & status", "Access & status": "Privacy & status",
  "Tools & layout": "Tools & layout", "Views & layout": "Tools & layout",
  "Conversation": "People & messages", "Chat & mail": "People & messages",
  "Workspace": "Workspace & files", "Files & media": "Workspace & files", "File management": "Workspace & files",
  "Editor tools": "Text editing", "Code & builds": "Code editor",
  "Systems & storage": "Infrastructure", "Metrics & billing": "Data & checkout",
};

export function bloomCatalog(entries: Entry[], glass: Manifest["icons"]) {
  const keywords = new Map(glass.map(icon => [icon.name, icon.keywords]));
  const grouped = new Map<string, Entry[]>();
  for (const icon of entries) {
    const family = families[icon.family] ?? icon.family;
    const row = grouped.get(family) ?? [];
    if (icon.name === "star") row.unshift(icon);
    else row.push(icon);
    grouped.set(family, row);
  }
  return [...grouped].flatMap(([family, items]) => items.map(icon => ({
    ...icon, family, originalFamily: icon.family, keywords: keywords.get(icon.name) ?? [],
  })));
}

export type BloomIcon = ReturnType<typeof bloomCatalog>[number];
export const storageKey = "knick.bloom.v1";
export const paletteKey = "knick.palettes.v1";

// Only accept complete settings. A malformed link or old saved palette cannot enter the SVG renderer.
export function readSettings(raw: string | null): Settings | null {
  if (!raw) return null;
  const [ink, bloom, tone, lighten, strength, size, ...extra] = raw.split(".");
  if (extra.length || ![ink,bloom].every(v => /^[a-f0-9]{6}$/i.test(v)) ||
    !["solid","duo"].includes(tone) || ![lighten,strength,size].every(v => /^\d{1,3}$/.test(v)) ||
    +lighten > 75 || +strength > maxBloom || +size < 16 || +size > 192) return null;
  return { ink: "#" + ink, bloom: "#" + bloom, duo: tone === "duo", lighten: +lighten, strength: +strength, size: +size };
}

export function encodeSettings(s: Settings) {
  return [s.ink.slice(1), s.bloom.slice(1), s.duo ? "duo" : "solid", s.lighten, s.strength, s.size].join(".");
}

export function bloomLink(href: string, name: string, settings: Settings) {
  const url = new URL(href);
  url.searchParams.set("icon", name);
  url.searchParams.set("style", encodeSettings(settings));
  url.hash = "";
  return url.href;
}

export const presets = {
  Original: defaults,
  Monochrome: { ...defaults, strength: 0 },
  Duo: { ...defaults, duo: true },
};

export function bloomComponent(name: string) {
  return "Bloom" + name.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join("");
}

// An isolated SVG image keeps filter IDs local when multiple copies share a page.
export function bloomReact(name: string, svg: string, size: number) {
  return `const src = ${JSON.stringify(svgUrl(svg))};

export default function ${bloomComponent(name)}({ size = ${size}, alt = "" } = {}) {
  return <img src={src} width={size} height={size} alt={alt} />;
}`;
}
