import type { Icon } from "./manifest/schema";

export const GITHUB_INSTALL = (repo: string) => `npm install github:${repo}`;

export function reactImport(icon: Pick<Icon, "component">, pkg = "knick-icons"): string {
  return `import { ${icon.component} } from "${pkg}";`;
}

export function reactUsage(icon: Pick<Icon, "component" | "title">, size = 24): string {
  return `<${icon.component} size={${size}} title="${icon.title.replace(/"/g, "&quot;")}" />`;
}

export function imgTag(icon: Pick<Icon, "name">, size = 24): string {
  return `<img src="/icons/${icon.name}.svg" width="${size}" height="${size}" alt="">`;
}

export const svgPath = (name: string) => `/icons/${name}.svg`;
