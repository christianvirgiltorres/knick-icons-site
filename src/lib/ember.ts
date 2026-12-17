export const inks = {
  Carbon: "#15100f", Graphite: "#383434", Ash: "#575455", Cacao: "#51281b",
  Pine: "#0b4336", Navy: "#102d5e", Plum: "#4c2148",
};
export const blooms = {
  Ember: "#9e4340", Apricot: "#d46f30", Ochre: "#bb8a26", Jade: "#298560",
  Lagoon: "#267a97", Iris: "#5954c2", Orchid: "#a54995",
};

// Source SVGs carry the full halo. Keep 100% at the original release intensity.
export const maxBloom = 130;
export const defaults = { ink: inks.Carbon, bloom: blooms.Ember, strength: maxBloom, lighten: 0, duo: false, size: 24 };
export type Settings = typeof defaults;

function mixWhite(color: string, amount: number) {
  return "#" + [1, 3, 5].map(i => {
    const channel = parseInt(color.slice(i, i + 2), 16);
    return Math.round(channel + (255 - channel) * amount).toString(16).padStart(2, "0");
  }).join("");
}

// Keep the original shapes, local filter IDs, relative opacities and license.
export function customize(source: string, settings: Settings) {
  const { ink, bloom, strength, lighten, duo, size } = settings;
  if (![ink, bloom].every(color => /^#[0-9a-f]{6}$/i.test(color)) ||
      ![strength, lighten, size].every(Number.isInteger) || strength < 0 || strength > maxBloom ||
      lighten < 0 || lighten > 75 || size < 16 || size > 192) throw Error("Invalid Ember settings");
  const primary = mixWhite(ink, lighten / 100);
  const secondary = duo ? mixWhite(primary, 0.46) : primary;
  // Ember's definitions and filtered groups are reserved for the colored halo.
  // Remove them completely for editors that rasterize any SVG with filters.
  const artwork = strength === 0 ? source
    .replace(/\s*<defs>[\s\S]*?<\/defs>/, "")
    .replace(/\s*<g filter="[^"]+">\s*<path data-layer="bloom"[^>]+\/>\s*<\/g>/g, "") : source;
  return artwork.replace('width="24" height="24"', `width="${size}" height="${size}"`)
    .replace(/<path data-layer="(ink|secondary|bloom)"[^>]+>/g, (path, role) => {
      if (role === "bloom") {
        return path.replace("#9e4340", bloom).replace(/opacity="([\d.]+)"/, (_, alpha) =>
          `opacity="${Number((Number(alpha) * strength / maxBloom).toFixed(5))}"`);
      }
      return path.replace("#15100f", role === "ink" ? primary : secondary);
    });
}

export function svgUrl(svg: string) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const aliases: Record<string, string> = {
  dismiss: "close cancel x", add: "plus new", subtract: "minus", person: "user profile",
  people: "users team", "loading-ring": "spinner progress", "loading-spokes": "spinner",
  "wi-fi": "wifi", "wi-fi-off": "wifi offline", edit: "pencil", delete: "trash bin",
  settings: "gear cog preferences", "sign-out": "logout", "sign-in": "login", send: "paper plane",
  "mouse-pointer": "cursor", mail: "email envelope", "more": "ellipsis dots",
  checkmark: "tick confirm done", search: "magnifier magnifying glass find lookup", "pull-request": "git pr",
  "arrow-sync": "reload refresh", "bell": "notification", "pin": "location marker",
  play: "playback music audio start", pause: "playback music audio stop", camera: "photo photograph",
  "menu": "hamburger navigation", "star": "favourite favorite rating", "heart": "favorite favourite love like",
  "previous-track": "back song audio", "next-track": "skip forward song audio",
  "folder-open": "directory files", "music-notes": "song audio", "volume": "speaker sound on",
  calendar: "schedule dates", "bar-chart": "graph metrics analytics", "moon": "night dark mode",
  "message-dots": "typing conversation", "sliders": "settings adjustments", "external-link": "open new tab",
};

export function bloomKeywords(icon: {name: string; family: string; keywords?: string[]; originalFamily?: string}) {
  const related = /code|infrastructure|source control/i.test(icon.family) ? "developer programming" : "";
  const tags = [...(icon.keywords ?? []), ...(aliases[icon.name] ?? "").split(" "), ...related.split(" ")];
  if (icon.originalFamily && icon.family !== icon.originalFamily) tags.push(icon.originalFamily.toLowerCase());
  return [...new Set(tags.filter(Boolean))];
}

export function matches(icon: Parameters<typeof bloomKeywords>[0], query: string) {
  const haystack = [icon.name, icon.family, ...bloomKeywords(icon)].join(" ").toLowerCase();
  return query.toLowerCase().split(/[\s_-]+/).every(term => haystack.includes(term));
}
