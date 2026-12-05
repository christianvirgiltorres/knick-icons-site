const NUMBER = /-?(?:\d+\.?\d*|\.\d+)/g;

/** Prepare a tween only when both contours have the same SVG commands and point counts. */
export function morphPath(from: string, to: string): (progress: number) => string {
  if (from === to) return () => to;

  const template = to.split(NUMBER);
  const fromTemplate = from.split(NUMBER);
  if (template.length !== fromTemplate.length || template.some((part, i) => part !== fromTemplate[i])) {
    return (progress) => progress < 1 ? from : to;
  }

  const start = Array.from(from.matchAll(NUMBER), ([value]) => Number(value));
  const end = Array.from(to.matchAll(NUMBER), ([value]) => Number(value));
  return (progress) => {
    if (progress === 0) return from;
    if (progress === 1) return to;
    let path = template[0];
    for (let i = 0; i < end.length; i++) {
      const value = start[i] + (end[i] - start[i]) * progress;
      path += Number(value.toFixed(3)) + template[i + 1];
    }
    return path;
  };
}
