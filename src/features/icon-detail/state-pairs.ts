interface StatePair {
  label: string;
  states: readonly { name: string; label: string }[];
  collapse?: { layer: number; x: number; y: number };
}

export const statePairs: readonly StatePair[] = [
  { label: "Add and dismiss", states: [{ name: "add", label: "Add" }, { name: "dismiss", label: "Dismiss" }] },
  { label: "Playback", states: [{ name: "play", label: "Play" }, { name: "pause", label: "Pause" }] },
  { label: "Checkbox", states: [{ name: "checkbox", label: "Unchecked" }, { name: "checkbox-checked", label: "Checked" }] },
  { label: "Volume", collapse: { layer: 1, x: 18.75, y: 12 }, states: [{ name: "volume-on", label: "Sound on" }, { name: "volume-off", label: "Muted" }] },
  { label: "Package state", states: [{ name: "package", label: "Closed" }, { name: "package-open", label: "Open" }] },
  { label: "Toggle state", states: [{ name: "toggle-left", label: "Off" }, { name: "toggle-right", label: "On" }] },
  { label: "File transfer", states: [{ name: "file-download", label: "Download" }, { name: "file-upload", label: "Upload" }] },
  { label: "Split direction", states: [{ name: "split-horizontal", label: "Horizontal" }, { name: "split-vertical", label: "Vertical" }] },
  { label: "Grip direction", states: [{ name: "grip-horizontal", label: "Horizontal" }, { name: "grip-vertical", label: "Vertical" }] },
];

export type { StatePair };

export function findStatePair(name: string) {
  return statePairs.find((pair) => pair.states.some((state) => state.name === name));
}
