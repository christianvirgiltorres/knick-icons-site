import { GLOW_BOX } from "@/lib/glow/generate";

export type GlowOption = "original" | "outer" | "inner" | "both";

/**
 * Prototype React wrapper for a glow variant. `size` is the size of the icon itself;
 * the padded glow file is drawn larger and pulled back with negative margins, so the
 * layout box stays `size` x `size` and the halo spills over without clipping.
 */
export function GlowIcon({ name, option, tone, size, alt = "" }: { name: string; option: GlowOption; tone: "dark" | "light"; size: number; alt?: string }) {
  if (option === "original") return <img src={`/icons/${name}.svg`} width={size} height={size} alt={alt} />;
  const drawn = (size * GLOW_BOX) / 24;
  const bleed = (drawn - size) / 2;
  const file = tone === "dark" ? `${name}.svg` : `${name}.light.svg`;
  const still = file.replace(/\.svg$/, ".still.svg");
  // Browsers ignore prefers-reduced-motion inside an SVG <img>, so the document picks the still file.
  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={`/icons-glow/${option}/${still}`} />
      <img
      src={`/icons-glow/${option}/${file}`}
      width={drawn}
      height={drawn}
      alt={alt}
      style={{ margin: -bleed, maxWidth: "none" }}
      data-glow={`${option}/${file}`}
      />
    </picture>
  );
}
