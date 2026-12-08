import { createElement, type ReactNode } from "react";

export interface PoseLayer { d: string; angle: number; scale: number }
export interface StateArtwork {
  pose: PoseLayer[];
  render: (pose: PoseLayer[], transforms: (string | undefined)[]) => ReactNode;
}

// State previews inline only the drawing primitives used by the exported state pairs.
// Fragment links stay inside this instance, including links through filters and masks.
const elements = new Set("defs g path use mask linearGradient radialGradient stop filter feOffset feGaussianBlur feComponentTransfer feFuncA feMerge feMergeNode".split(" "));
const attributes = new Set("id href d fill stroke stroke-width stroke-linejoin stroke-linecap fill-rule clip-rule opacity filter mask maskUnits transform x y width height x1 x2 y1 y2 cx cy r gradientUnits filterUnits color-interpolation-filters offset stop-color stop-opacity in dx dy stdDeviation type slope".split(" "));
const reactName = (attribute: string) => attribute.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

export function readStateArtwork(source: string, name: string, instance: string): StateArtwork {
  const svg = new DOMParser().parseFromString(source, "image/svg+xml").documentElement;
  const rear = svg.querySelector(`[id="knick-${name}-rear"]`);
  const glassWindow = svg.querySelector(`[id="knick-${name}-window"]`);
  const paths = Array.from(rear?.children ?? []).filter(shape => shape.localName === "path");
  if (svg.localName !== "svg" || !glassWindow || !paths.length) throw new Error(`Missing transition contours in ${name}`);
  const pose = paths.map(shape => {
    const d = shape.getAttribute("d");
    if (!d) throw new Error(`Empty transition contour in ${name}`);
    const angle = Number(shape.getAttribute("transform")?.match(/^rotate\(([-\d.]+) 12 12\)$/)?.[1] ?? 0);
    return { d, angle, scale: 1 };
  });
  type Draw = StateArtwork["render"];
  function prepare(el: Element, key: number): Draw {
    const tag = el.localName;
    if (!elements.has(tag)) throw new Error(`Unsupported transition artwork in ${name}`);
    const props: Record<string, string | number> = { key };
    for (const { name: attr, value } of Array.from(el.attributes)) {
      if (!attributes.has(attr)) throw new Error(`Unsupported transition attribute in ${name}`);
      if (attr === "href" || /url\s*\(/i.test(value)) {
        const target = attr === "href" ? value.match(/^#([\w-]+)$/) : value.match(/^url\(#([\w-]+)\)$/);
        if (!target) throw new Error(`Expected a local SVG reference in ${name}`);
        props[attr] = attr === "href" ? `#${instance}-${target[1]}` : `url(#${instance}-${target[1]})`;
      } else {
        props[reactName(attr)] = attr === "id" ? `${instance}-${value}` : value;
      }
    }

    // The shadow and the upper rim reference the same window as the moving face.
    const layer = el === glassWindow ? 0 : paths.indexOf(el);
    if (layer >= 0) {
      if (el !== glassWindow) props["data-state-layer"] = layer;
      return function drawContour(frame, transforms) {
        return createElement(tag, { ...props, d: frame[layer].d, transform: transforms[layer] });
      };
    }
    const children = Array.from(el.children, prepare);
    if (!children.length) {
      const staticNode = createElement(tag, props);
      return () => staticNode;
    }
    return function drawGroup(frame, transforms) {
      return createElement(tag, props, ...children.map(draw => draw(frame, transforms)));
    };
  }
  const artwork = Array.from(svg.children).filter(el => el.localName !== "metadata" && el.localName !== "title").map(prepare);
  return { pose, render: (frame, transforms) => artwork.map(draw => draw(frame, transforms)) };
}
