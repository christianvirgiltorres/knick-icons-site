/** The three mappings reviewed against their original 24-unit Knick drawings. */
const profiles = {
  camera: { shade: ["shell", "face-glass"], smooth: ["shell", "ring", "face-glass"], darken: .28 },
  microphone: { shade: ["face"], smooth: ["face", "bevel"], darken: .18 },
  headphones: { shade: ["graphite", "frost"], smooth: ["frost", "bevel"], darken: .28 },
} as const;

type Pilot = keyof typeof profiles;
export interface MaterialSettings {
  shade: number;
  depth: number;
  smoothness: number;
}

/** Takes a trusted catalog SVG. Each render starts from the authored values. */
export function renderPilotMaterial(icon: Pilot, source: string, settings: MaterialSettings): string {
  if (!Object.hasOwn(profiles, icon)) throw new RangeError("Unknown pilot icon");
  const { shade, depth, smoothness } = settings;
  if (![shade, depth, smoothness].every(n => Number.isInteger(n) && n >= 0 && n <= 100)) {
    throw new RangeError("Material values must be whole numbers from 0 to 100");
  }
  if (shade === 50 && depth === 50 && smoothness === 50) return source;

  const doc = new DOMParser().parseFromString(source, "image/svg+xml");
  const prefix = "#knick-" + icon + "-";
  function node(selector: string) {
    const matches = doc.querySelectorAll(selector);
    if (matches.length !== 1) throw new Error("Pilot drawing no longer matches " + selector);
    return matches[0];
  }
  const profile = profiles[icon];
  if (shade !== 50) {
    const lighter = shade < 50;
    const amount = Math.abs(shade - 50) / 50 * (lighter ? .26 : profile.darken);
    for (const gradient of profile.shade) {
      for (const stop of node(prefix + gradient).children) {
        const color = stop.getAttribute("stop-color");
        if (!color || !/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Expected an authored RGB stop");
        const rgb = [1, 3, 5].map(start => {
          const channel = parseInt(color.slice(start, start + 2), 16);
          return Math.round(channel + ((lighter ? 255 : 0) - channel) * amount).toString(16).padStart(2, "0");
        });
        stop.setAttribute("stop-color", "#" + rgb.join(""));
      }
    }
  }
  if (smoothness !== 50) {
    const delta = (smoothness - 50) / 50;
    for (const gradient of profile.smooth) {
      const ramp = node(prefix + gradient);
      // Spread the painted ramp around its midpoint, without touching path or stroke geometry.
      // A radial gradient uses radius as its axis; linear gradients have two endpoints.
      const factor = 1 + delta * .48;
      if (ramp.localName === "radialGradient") {
        ramp.setAttribute("r", String(Number(ramp.getAttribute("r")) * factor));
      } else {
        for (const axis of ["x", "y"]) {
          const start = Number(ramp.getAttribute(axis + "1"));
          const end = Number(ramp.getAttribute(axis + "2"));
          const spread = (end - start) * (factor - 1) / 2;
          ramp.setAttribute(axis + "1", (start - spread).toFixed(3));
          ramp.setAttribute(axis + "2", (end + spread).toFixed(3));
        }
      }
    }
  }
  if (depth !== 50) {
    const delta = (depth - 50) / 50;
    const scale = 1 + delta * .78;
    const density = 1 + delta * .48;
    function multiply(element: Element, key: string, factor: number) {
      element.setAttribute(key, (Number(element.getAttribute(key)) * factor).toFixed(3));
    }
    // The microphone foot already casts into the last pixel row. Keep its high-depth
    // travel lateral and hold the cast density at its authored value.
    const raisedMic = icon === "microphone" && delta > 0;
    const horizontal = raisedMic ? 1 + 3.4 * delta : scale;
    const vertical = raisedMic ? 1 : scale;
    function shift(element: Element, yScale = vertical) {
      const translated = /^translate\(([-.\d]+) ([-.\d]+)\)$/.exec(element.getAttribute("transform") ?? "");
      if (!translated) throw new Error("Missing authored depth translation");
      element.setAttribute("transform", `translate(${(+translated[1] * horizontal).toFixed(3)} ${(+translated[2] * yScale).toFixed(3)})`);
    }
    if (icon === "camera") {
      const shadow = node(`svg > use[href="${prefix}rear"][filter]`);
      shift(shadow, delta > 0 ? 1 + 1.6 * delta : vertical);
      multiply(shadow, "opacity", density);
      shift(node(`svg > use[href="${prefix}rear"][transform]:not([filter])`), delta > 0 ? 1 + 2.5 * delta : vertical);
    } else {
      const offset = node(prefix + "cast feOffset");
      multiply(offset, "dx", horizontal);
      multiply(offset, "dy", vertical);
      if (!raisedMic) multiply(node(prefix + "cast feFuncA"), "slope", density);
      shift(icon === "microphone" ? node(prefix + "rear") : node(`g[mask] > use[href="${prefix}window"][transform]`));
    }
  }
  return new XMLSerializer().serializeToString(doc);
}
