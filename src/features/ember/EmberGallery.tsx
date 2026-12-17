"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GalleryHeader } from "../gallery/GalleryHeader";
import { CollectionIntro } from "../gallery/CollectionIntro";
import { BloomDetails } from "./BloomDetails";
import { useBloomStyle } from "./useBloomStyle";
import { bloomLink, encodeSettings, readSettings, presets, type BloomIcon as Icon } from "@/lib/bloom";
import { blooms, inks, customize, defaults, matches, maxBloom, svgUrl, type Settings } from "@/lib/ember";
import { CopyButton } from "@/components/CopyButton";
import s from "../gallery/gallery.module.css";


type Artwork = Record<string, string>;

function Swatches({ label, colors, value, change }: {
  label: string; colors: Record<string, string>; value: string; change: (color: string) => void;
}) {
  const preset = Object.entries(colors).find(([, color]) => value === color)?.[0];
  return <div role="group" aria-label={label}>
    <div className={s.row}>{label}<span>{preset ?? value}</span></div>
    <div className={s.swatches}>
      {Object.entries(colors).map(([name, color]) =>
        <button key={name} title={name} aria-label={name} aria-pressed={color === value}
          onClick={() => change(color)}><span style={{ backgroundColor: color }} /></button>)}
      <label title={"Custom " + label} className={s.picker}>+
        <input type="color" aria-label={"Custom " + label} value={value} onChange={e => change(e.target.value)} />
      </label>
    </div>
  </div>;
}

function Slider({ label, value, min = 0, max = 100, unit = "%", change }: {
  label: string; value: number; min?: number; max?: number; unit?: string; change: (n: number) => void;
}) {
  return <label className={s.slider}>
    <span className={s.row}>{label}<span>{value}{unit}</span></span>
    <input style={{ backgroundSize: `${100 * (value - min) / (max - min)}% 4px, 100% 4px` }} type="range" aria-label={label} aria-valuetext={value + unit} min={min} max={max} value={value}
      onChange={e => change(e.target.valueAsNumber)} />
  </label>;
}

const Grid = memo(function Grid({ icons, art, settings, selected, select }: {
  icons: Icon[]; art: Artwork; settings: Settings; selected: string; select: (name: string) => void;
}) {
  const groups = new Map<string, Icon[]>();
  for (const icon of icons) {
    if (!groups.has(icon.family)) groups.set(icon.family, []);
    groups.get(icon.family)!.push(icon);
  }
  return <>{Array.from(groups, ([family, items]) => <section className={s.group} key={family}>
    <h2>{family}</h2>
    <div className={s.grid}>{items.map(({ name, title }) =>
      <button key={name} title={title} aria-label={title} aria-pressed={name === selected} onClick={() => select(name)}>
        <img loading="lazy" alt="" width="36" height="36" src={svgUrl(customize(art[name], settings))} />
      </button>)}</div>
  </section>)}</>;
});

interface Props {
  icons: Icon[];
  revision: string;
  repo: string;
  version: string;
  license: string;
}

export function EmberGallery({ icons, revision, repo, version, license }: Props) {
  const [art, setArt] = useState<Artwork | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState("");
  const [selected, setSelected] = useState("star");
  const [tab, setTab] = useState<"color" | "usage" | null>("color");
  const [dark, setDark] = useState(false);
  const { settings, apply, palettes, togglePalette, ready, unavailable } = useBloomStyle();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const families = useMemo(() => [...new Set(icons.map(i => i.family))], [icons]);
  const results = useMemo(() => icons.filter(icon => (!family || family === icon.family) && matches(icon, query)), [icons, query, family]);
  const active = results.find(icon => icon.name === selected) ?? results[0] ?? icons.find(icon => icon.name === selected) ?? icons[0];
  const svg = art ? customize(art[active.name], settings) : "";
  const url = svgUrl(svg);
  const update = (change: Partial<Settings>) => apply({ ...settings, ...change });
  const encoded = encodeSettings(settings);

  // Let the selected preview follow the pointer without repainting the full collection during a drag.
  const [delayed, setDelayed] = useState(defaults);
  useEffect(() => {
    const timer = setTimeout(() => setDelayed(settings), 220);
    return () => clearTimeout(timer);
  }, [settings]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/ember/catalog.json?v=" + revision, {signal: controller.signal}).then(async response => {
      if (!response.ok) throw Error("Catalog unavailable");
      const data: Artwork = await response.json();
      if (icons.some(i => !data[i.name]?.startsWith("<svg "))) throw Error("Missing artwork");
      setArt(data);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [icons, revision]);

  useEffect(() => {
    if (["#install", "#milestones", "#releases"].includes(location.hash)) {
      location.replace(location.hash === "#install" ? "/docs#install" : "/about" + location.hash);
      return;
    }
    const media = window.matchMedia("(max-width: 799px)");
    const sheet = dialog.current;
    const resize = () => { if (!media.matches) sheet?.close(); };
    media.addEventListener("change", resize);
    const params = new URLSearchParams(location.search);
    const name = params.get("icon") ?? params.get("bloom");
    const shortcut = (event: KeyboardEvent) => {
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !dialog.current?.open &&
          !/INPUT|SELECT|TEXTAREA/.test((event.target as HTMLElement).tagName)) {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", shortcut);
    if (name && icons.some(icon => icon.name === name)) {
      queueMicrotask(() => {
        setQuery("");
        setFamily("");
        setSelected(name);
        setTab("color");
      });
      if (media.matches && !sheet?.open) sheet?.showModal();
    }
    return () => {
      sheet?.close();
      media.removeEventListener("change", resize);
      window.removeEventListener("keydown", shortcut);
    };
  }, [icons]);

  // Keep address-bar links current even when filtering switches the preview implicitly.
  useEffect(() => {
    if (!ready) return;
    const loc = new URL(location.href);
    if (query || family || loc.searchParams.has("icon") || loc.searchParams.has("bloom")) {
      loc.searchParams.delete("bloom");
      loc.searchParams.set("icon", active.name);
    }
    if (encoded !== encodeSettings(defaults) || loc.searchParams.has("style")) loc.searchParams.set("style", encoded);
    if (loc.href !== location.href) history.replaceState(null, "", loc);
  }, [ready, active.name, encoded, query, family]);

  const select = useCallback((name: string) => {
    setSelected(name);
    const loc = new URL(location.href);
    loc.searchParams.set("icon", name);
    history.replaceState(null, "", loc);
    if (window.matchMedia("(max-width: 799px)").matches && !dialog.current?.open) dialog.current?.showModal();
  }, []);

  function step(direction: number) {
    if (!results.length) return;
    const index = results.indexOf(active);
    select(results[(index + direction + results.length) % results.length].name);
  }

  function edit() {
    setTab("color");
    select(active.name);
    if (!dialog.current?.open) requestAnimationFrame(() => document.querySelector<HTMLElement>("aside input[type=color]")?.focus());
  }

  const editor = <>
    <div className={s.row}>
      <strong>{active.title}</strong>
      <button className={s.backdrop} aria-label="Dark preview" aria-pressed={dark}
        title="Switch preview background" onClick={() => setDark(!dark)}>◐ {dark ? "Dark" : "Light"}</button>
      <button className={s.mobile} onClick={() => dialog.current?.close()}>Done</button>
    </div>
    <div className={s.preview} data-dark={dark}>
      <button aria-label="Previous icon" disabled={!results.length} onClick={() => step(-1)}>‹</button>
      {art && <img src={url} alt={active.title} width={104} height={104} />}
      <button aria-label="Next icon" disabled={!results.length} onClick={() => step(1)}>›</button>
    </div>
    {art && <div className={s.actions}>
      <CopyButton label="Copy SVG" key={svg} value={svg} />
      <a className="btn btn-primary" href={url} download={active.name + ".svg"}>Download</a>
      <CopyButton label="Copy link" key={active.name + encoded} value={() => bloomLink(location.href, active.name, settings)} />
    </div>}
    <div className={s.tabs}>
      <button aria-expanded={tab === "color"} onClick={() => setTab(tab === "color" ? null : "color")}>Adjust color</button>
      <button aria-expanded={tab === "usage"} onClick={() => setTab(tab === "usage" ? "color" : "usage")}>Usage</button>
      <button onClick={() => { apply(defaults); setDark(false); }}>Reset</button>
    </div>
    {tab === "usage" && art && <BloomDetails key={active.name} icon={active} svg={svg} size={settings.size} repo={repo} onNavigate={() => dialog.current?.close()} />}
    {tab === "color" && <div className={s.controls}>
      <Swatches label="Ink" colors={inks} value={settings.ink} change={ink => update({ ink })} />
      <Slider label="Lighten ink" max={75} value={settings.lighten} change={lighten => update({ lighten })} />
      <div className={s.row}>Tone
        <div className={s.mode}>
          {["Solid", "Duo"].map((text,i) => <button key={text} aria-pressed={settings.duo === Boolean(i)}
            onClick={() => update({duo: Boolean(i)})}>{text}</button>)}
        </div>
      </div>
      {settings.duo && !svg.includes('data-layer="secondary"') && <small>Single shape · one ink tone</small>}
      <Swatches label="Bloom" colors={blooms} value={settings.bloom} change={bloom => update({ bloom })} />
      <Slider label="Bloom strength" max={maxBloom} value={settings.strength} change={strength => update({ strength })} />
      <Slider label="Export size" min={16} max={192} unit=" px" value={settings.size} change={size => update({ size })} />
      <div className={s.row}>
        <div className={s.sizes}>{[16,24,32].map(size => <button key={size} aria-label={size + " pixels"}
          onClick={() => update({size})} aria-pressed={size === settings.size}>
          {art && <img alt="" width={size} height={size} src={url} />}{size}</button>)}</div>
        <button onClick={() => togglePalette(encoded)}>{palettes.includes(encoded) ? "Unsave" : "Save palette"}</button>
      </div>
      {palettes.length > 0 && <div className={s.palettes} aria-label="Saved palettes" role="group">
        {palettes.map(value => {
          const saved = readSettings(value)!;
          return <button key={value} aria-pressed={value === encoded} title={saved.ink + " / " + saved.bloom}
            aria-label={`Apply ${saved.ink} and ${saved.bloom}, ${saved.size} pixels`} onClick={() => apply(saved)}>
            <span style={{background: saved.ink}} /><span style={{background: saved.bloom}} /></button>;
        })}
      </div>}
      {unavailable && <small>Browser storage unavailable. Copy a link to keep your settings.</small>}
      <details className={s.hints}><summary>How the controls work</summary>
        <p>Ink draws the shape. Duo lightens secondary shapes. Bloom adds a soft edge. Set it to 0% for a filter-free SVG, 100% for the original glow or 130% for the strongest glow.</p>
        <p>Colors and size apply to every icon in the ZIP. The preview background stays here. Palettes save in this browser.</p>
      </details>
    </div>}
  </>;

  const style = Object.entries(presets).find(([, preset]) => encodeSettings({ ...preset, size: settings.size }) === encoded)?.[0] ?? "Custom";
  return <div className={s.page}>
    <GalleryHeader collection="Bloom" repo={repo} version={version} count={icons.length} files={art ? () =>
      Object.fromEntries(icons.map(({ name }) => [name + ".svg", customize(art[name], settings)])) : null} />
    <main className={`container ${s.layout}`}>
      <div>
        <CollectionIntro collection="Bloom" license={license}
          count={results.length === icons.length ? `${icons.length} icons` : `${results.length} of ${icons.length} icons`}
          select={name => { setQuery(""); setFamily(""); select(name); }}
          src={name => art?.[name] ? svgUrl(customize(art[name], settings)) : `/ember/${name}.svg`}>
          <div className={s.presets} role="group" aria-label="Collection style">
            {Object.entries(presets).map(([label, preset]) => <button key={label} aria-pressed={style === label}
              onClick={() => apply({...preset, size: settings.size})}>{label}</button>)}
            <button aria-pressed={style === "Custom"} onClick={edit}>Custom</button>
          </div>
        </CollectionIntro>
        <div className={s.search}>
          <input ref={input} type="search" placeholder="Search icons or families" aria-label="Search Bloom" value={query}
            onChange={e => setQuery(e.target.value)} />
          <select aria-label="Filter by family" className={s.category} value={family}
            onChange={e => { setFamily(e.target.value); setQuery(""); }}>
            <option value="">All families</option>
            {families.map(label => <option key={label}>{label}</option>)}
          </select>
          <button className={s.mobile} disabled={!art} onClick={edit}>Adjust color</button>
        </div>
        <div id="icons">
          {failed ? <p role="alert">Couldn’t load Bloom. <button onClick={() => location.reload()}>Reload</button></p> :
            !art ? <p role="status">Loading icons…</p> :
            !results.length ? <p>No matches. <button onClick={() => { setQuery(""); setFamily(""); }}>Clear search</button></p> :
            <Grid icons={results} art={art} settings={delayed} selected={active.name} select={select} />}
        </div>
      </div>
      <aside aria-label="Icon editor" className={s.panel}>{editor}</aside>
      <dialog aria-label="Icon editor" className={s.sheet} ref={dialog}>{editor}</dialog>
    </main>
  </div>;
}
