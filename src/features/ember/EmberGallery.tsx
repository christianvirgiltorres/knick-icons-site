"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GalleryHeader } from "../gallery/GalleryHeader";
import type { Manifest } from "@/lib/manifest/schema";
import { blooms, inks, customize, defaults, matches, maxBloom, svgUrl, type Settings } from "@/lib/ember";
import { CopyButton } from "@/components/CopyButton";
import s from "../gallery/gallery.module.css";

type Icon = Manifest["ember"][number];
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
    <input type="range" aria-label={label} aria-valuetext={value + unit} min={min} max={max} value={value}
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

export function EmberGallery({ icons, revision }: {icons: Icon[]; revision: string}) {
  const [art, setArt] = useState<Artwork | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(icons[0].name);
  const [settings, setSettings] = useState(defaults);
  const [expanded, setExpanded] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  // Keep the editor live during drags. Avoid decoding hundreds of images for
  // every input event, especially on mobile where the grid is behind a sheet.
  const [delayed, setDelayed] = useState(defaults);
  useEffect(() => {
    const timer = setTimeout(() => setDelayed(settings), 220);
    return () => clearTimeout(timer);
  }, [settings]);
  const [dark, setDark] = useState(false);
  const results = useMemo(() => icons.filter(icon => matches(icon, query)), [icons, query]);
  const active = results.find(icon => icon.name === selected) ?? results[0] ?? icons.find(icon => icon.name === selected) ?? icons[0];
  const svg = art ? customize(art[active.name], settings) : "";
  const url = svgUrl(svg);
  const update = (change: Partial<Settings>) => setSettings(prev => ({ ...prev, ...change }));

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
      location.replace("/about" + location.hash);
      return;
    }
    const media = window.matchMedia("(max-width: 799px)");
    const resize = () => { if (!media.matches) dialog.current?.close(); };
    media.addEventListener("change", resize);
    const name = new URLSearchParams(location.search).get(location.pathname === "/" ? "bloom" : "icon");
    if (name && icons.some(icon => icon.name === name)) {
      queueMicrotask(() => setSelected(name));
      if (media.matches) dialog.current?.showModal();
    }
    return () => media.removeEventListener("change", resize);
  }, [icons]);

  const select = useCallback((name: string) => {
    setSelected(name);
    const loc = new URL(location.href);
    loc.searchParams.set(loc.pathname === "/" ? "bloom" : "icon", name);
    history.replaceState(null, "", loc);
    if (window.matchMedia("(max-width: 799px)").matches && !dialog.current?.open) dialog.current?.showModal();
  }, []);

  function step(direction: number) {
    if (!results.length) return;
    const index = results.indexOf(active);
    select(results[(index + direction + results.length) % results.length].name);
  }

  const editor = <>
    <div className={s.row}>
      <strong>{active.title}</strong>
      <button className={s.backdrop} aria-label="Dark preview" aria-pressed={dark}
        title="Switch preview background" onClick={() => setDark(!dark)}>◐</button>
      <button className={s.mobile} onClick={() => dialog.current?.close()}>Done</button>
    </div>
    <div className={s.preview} data-dark={dark}>
      <button aria-label="Previous icon" disabled={!results.length} onClick={() => step(-1)}>‹</button>
      {art && <img src={url} alt={active.title} width={116} height={116} />}
      <button aria-label="Next icon" disabled={!results.length} onClick={() => step(1)}>›</button>
    </div>
    {art && <div className={s.actions}>
      <CopyButton label="Copy SVG" key={svg} value={svg} />
      <a className="btn btn-primary" href={url} download={active.name + ".svg"}>Download</a>
    </div>}
    <button className={s.toggle} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      Adjust color <span aria-hidden="true">{expanded ? "−" : "+"}</span>
    </button>
    {expanded && <div className={s.controls}>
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
        <button onClick={() => setSettings(defaults)}>Reset</button>
      </div>
    </div>}
  </>;

  return <div className={s.page}>
    <GalleryHeader collection="Bloom" count={icons.length} files={art ? () =>
      Object.fromEntries(icons.map(({ name }) => [name + ".svg", customize(art[name], settings)])) : null} />
    <main className={`container ${s.layout}`}>
      <div>
        <h1>Bloom <span>{icons.length} icons</span></h1>
        <div className={s.search}>
          <input type="search" placeholder="Search icons or families" aria-label="Search Bloom" value={query}
            onChange={e => setQuery(e.target.value)} />
          <button className={s.mobile} disabled={!art} onClick={() => { setExpanded(true); select(active.name); }}>Adjust color</button>
        </div>
        <div id="icons">
          {failed ? <p role="alert">Couldn’t load Bloom. <button onClick={() => location.reload()}>Reload</button></p> :
            !art ? <p role="status">Loading icons…</p> :
            !results.length ? <p>No matches. <button onClick={() => setQuery("")}>Clear search</button></p> :
            <Grid icons={results} art={art} settings={delayed} selected={active.name} select={select} />}
        </div>
      </div>
      <aside aria-label="Icon editor" className={s.panel}>{editor}</aside>
      <dialog aria-label="Icon editor" className={s.sheet} ref={dialog}>{editor}</dialog>
    </main>
  </div>;
}
