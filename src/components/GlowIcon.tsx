import { originalSrc, isLoadingShape } from "@/lib/loading-shapes";
import type { CSSProperties } from "react";
import { GLOW_BOX, glowPath, type GlowVariant } from "@/lib/glow/generate";

export type IconVariant = "original" | GlowVariant;
export type Surface = "dark" | "light";

export const ICON_VARIANTS: IconVariant[] = ["original", "outer", "inner", "both"];

/** Public URL of the file for one icon, variant and surface. */
export function variantSrc(name: string, variant: IconVariant, surface: Surface = "dark", still = false): string {
  return variant === "original" ? originalSrc(name, still) : `/${glowPath(name, variant, surface, !still)}`;
}

/** Download file name, e.g. heart.svg, heart-outer.svg, heart-inner-light.svg */
export function variantFileName(name: string, variant: IconVariant, surface: Surface = "dark"): string {
  return variant === "original" ? `${name}.svg` : `${name}-${variant}${surface === "light" ? "-light" : ""}.svg`;
}

interface Props {
  name: string;
  variant?: IconVariant;
  surface?: Surface;
  /** Size of the icon itself. A glow file is drawn larger and pulled back, so layout stays size x size. */
  size?: number;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  onLoad?: () => void;
  /** Always use the still frame, e.g. for small previews where motion is not worth a repaint every frame. */
  still?: boolean;
}

/**
 * Renders a Knick icon or one of its generated glow variants.
 * Browsers ignore prefers-reduced-motion inside an SVG <img>, so the document swaps to the
 * still file with <picture media> (docs/decisions/0006).
 */
export function GlowIcon({ name, variant = "original", surface = "dark", size = 24, alt = "", className, style, onLoad, still = false }: Props) {
  if (variant === "original") {
    const img = <img src={originalSrc(name, still)} width={size} height={size} alt={alt} className={className} style={style} onLoad={onLoad} decoding="async" />;
    if (still || !isLoadingShape(name)) return img;
    return <picture><source media="(prefers-reduced-motion: reduce)" srcSet={originalSrc(name, true)} />{img}</picture>;
  }
  const drawn = (size * GLOW_BOX) / 24;
  const bleed = (drawn - size) / 2;
  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={variantSrc(name, variant, surface, true)} />
      <img
        src={variantSrc(name, variant, surface, still)}
        width={drawn}
        height={drawn}
        alt={alt}
        className={className}
        style={{ margin: -bleed, maxWidth: "none", ...style }}
        onLoad={onLoad}
        decoding="async"
        data-glow={`${variant}/${surface}${still ? "/still" : ""}`}
      />
    </picture>
  );
}
