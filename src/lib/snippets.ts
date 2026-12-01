import type { Icon } from "./manifest/schema";

export const GITHUB_INSTALL = (repo: string) => `npm install github:${repo}`;

export function reactImport(icon: Pick<Icon, "component">, pkg = "knick-icons"): string {
  return `import { ${icon.component} } from "${pkg}";`;
}

export function reactUsage(icon: Pick<Icon, "component" | "title">, size = 24): string {
  return `<${icon.component} size={${size}} title="${icon.title.replace(/"/g, "&quot;")}" />`;
}

export function imgTag(icon: Pick<Icon, "name">, size = 24, src = `/icons/${icon.name}.svg`): string {
  return `<img src="${src}" width="${size}" height="${size}" alt="">`;
}

/** JSX for the GlowIcon component (see Install). Dark is the default surface, so it is omitted. */
export function glowUsage(icon: Pick<Icon, "name">, variant: "outer" | "inner" | "both", surface: "dark" | "light" = "dark"): string {
  return `<GlowIcon name="${icon.name}" variant="${variant}"${surface === "light" ? ' surface="light"' : ""} />`;
}

export const svgPath = (name: string) => `/icons/${name}.svg`;
