export const motionPreference = "(prefers-reduced-motion: reduce)";

export function subscribeToMotion(onChange: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
