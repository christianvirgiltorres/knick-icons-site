import { describe, expect, it } from "vitest";
import { morphPath } from "@/features/icon-detail/morph-path";

describe("morphPath", () => {
  it("interpolates matching curve commands and preserves the exact endpoints", () => {
    const a = "M2 8C4 8 6 12 8 12Z";
    const b = "M4 6C6 8 7 10 9 14Z";
    const morph = morphPath(a, b);
    expect(morph(0)).toBe(a);
    expect(morph(0.5)).toBe("M3 7C5 8 6.5 11 8.5 13Z");
    expect(morph(1)).toBe(b);
  });

  it("swaps incompatible paths at the end of the transition", () => {
    const a = "M2 8L4 8Z";
    const b = "M4 6Q5 8 6 10Z";
    expect(morphPath(a, b)(0.5)).toBe(a);
    expect(morphPath(a, b)(1)).toBe(b);
  });
});
