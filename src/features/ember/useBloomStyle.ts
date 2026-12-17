import { useEffect, useState } from "react";
import { defaults, type Settings } from "@/lib/ember";
import { encodeSettings, paletteKey, readSettings, storageKey } from "@/lib/bloom";

export function useBloomStyle() {
  const [settings, setSettings] = useState(defaults);
  const [palettes, setPalettes] = useState<string[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const shared = readSettings(new URLSearchParams(location.search).get("style"));
    queueMicrotask(() => {
      try {
        setSettings(shared ?? readSettings(localStorage.getItem(storageKey)) ?? defaults);
        const saved = localStorage.getItem(paletteKey)?.split(",") ?? [];
        setPalettes(saved.filter(item => readSettings(item)));
      } catch {
        setUnavailable(true);
        setSettings(shared ?? defaults);
      }
      setReady(true);
    });
  }, []);

  function save(key: string, value: string) {
    try { localStorage.setItem(key, value); }
    catch { setUnavailable(true); }
  }

  function apply(next: Settings) {
    setSettings(next);
    save(storageKey, encodeSettings(next));
  }

  function togglePalette(value: string) {
    const next = palettes.includes(value) ? palettes.filter(item => item !== value) : [...palettes, value];
    setPalettes(next);
    save(paletteKey, next.join(","));
  }

  return { settings, apply, palettes, togglePalette, ready, unavailable };
}
