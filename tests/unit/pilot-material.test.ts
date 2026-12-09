import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { renderPilotMaterial } from "@/lib/material/pilot";

const neutral = { shade: 50, depth: 50, smoothness: 50 };

it.each(["camera", "microphone", "headphones"] as const)("returns the authored %s file byte for byte at neutral", icon => {
  const source = readFileSync(`public/icons/${icon}.svg`, "utf8");
  expect(renderPilotMaterial(icon, source, neutral)).toBe(source);
});

it.each([NaN, Infinity, 1.5, -1, 101])("rejects invalid material value %s before parsing", value => {
  for (const key of Object.keys(neutral)) {
    expect(() => renderPilotMaterial("camera", "", { ...neutral, [key]: value })).toThrow(RangeError);
  }
});
