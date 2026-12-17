import { readFileSync } from "node:fs";
import { join } from "node:path";
import { zipSync } from "fflate";
import { manifest } from "@/lib/data";
import { GLOW_TONES, GLOW_VARIANTS } from "@/lib/glow/generate";
import { variantFileName, variantSrc } from "@/components/GlowIcon";

const editions = [
  { variant: "original", surface: "dark" } as const,
  ...GLOW_VARIANTS.flatMap(variant => GLOW_TONES.map(surface => ({ variant, surface }))),
];

export function generateStaticParams() {
  return editions.map(({ variant, surface }) => ({ archive: `${variant}-${surface}.zip` }));
}

export async function GET(_: Request, { params }: { params: Promise<{archive: string}> }) {
  const { archive } = await params;
  const edition = editions.find(({ variant, surface }) => archive === `${variant}-${surface}.zip`);
  if (!edition) return new Response(null, { status: 404 });

  const { variant, surface } = edition;
  const files = Object.fromEntries(manifest.icons.map(({ name }) => [
    variantFileName(name, variant, surface),
    readFileSync(join(process.cwd(), "public", variantSrc(name, variant, surface))),
  ]));
  const bytes = zipSync(files, { level: 3, mtime: manifest.source.commitDate });
  const filename = variant === "original" ? "knick-glass.zip" : "knick-glass-" + archive;
  return new Response(new Uint8Array(bytes), { headers: {
    "Content-Type": "application/zip",
    "Content-Disposition": `attachment; filename="${filename}"`,
  } });
}
