export const loadingShapes = [
  { name: "loading", label: "Sweep" },
  { name: "loading-dots", label: "Dots" },
  { name: "loading-spokes", label: "Spokes" },
  { name: "loading-pulse", label: "Pulse" },
];

export function isLoadingShape(name: string) {
  return loadingShapes.some((shape) => shape.name === name);
}

export function originalSrc(name: string, still = false) {
  return still && isLoadingShape(name) ? `/icons/still/${name}.svg` : `/icons/${name}.svg`;
}
