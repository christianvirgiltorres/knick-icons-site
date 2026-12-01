import type { Icon } from "./manifest/schema";

/** Normalise a query: lower-case, trim, treat spaces/underscores as hyphen-free tokens. */
export const tokenize = (q: string) => q.toLowerCase().trim().split(/[\s_]+/).filter(Boolean);

/**
 * Score one icon against a query. Higher is better, 0 means no match.
 * Every token must match somewhere (AND semantics), and the best field wins per token:
 * exact name 100, name segment 80, name prefix 60, keyword exact 50,
 * name substring 40, keyword prefix 30, component substring 10.
 */
export function scoreIcon(icon: Icon, query: string): number {
  const tokens = tokenize(query);
  if (tokens.length === 0) return 1;
  const segments = icon.name.split("-");
  const keywords = icon.keywords.map((k) => k.toLowerCase());
  let total = 0;
  for (const t of tokens) {
    let best = 0;
    if (icon.name === t || icon.name === tokens.join("-")) best = 100;
    else if (segments.includes(t)) best = 80;
    else if (icon.name.startsWith(t)) best = 60;
    else if (keywords.includes(t)) best = 50;
    else if (icon.name.includes(t)) best = 40;
    else if (keywords.some((k) => k.startsWith(t))) best = 30;
    else if (icon.component.toLowerCase().includes(t)) best = 10;
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

export function searchIcons(icons: Icon[], query: string, facet: string | null = null): Icon[] {
  const pool = facet ? icons.filter((i) => i.keywords.includes(facet)) : icons;
  if (tokenize(query).length === 0) return pool;
  return pool
    .map((icon) => ({ icon, score: scoreIcon(icon, query) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.icon.name.localeCompare(b.icon.name))
    .map((r) => r.icon);
}
