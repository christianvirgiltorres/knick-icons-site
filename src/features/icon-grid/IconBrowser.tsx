"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Icon } from "@/lib/manifest/schema";
import { groupGlass } from "@/lib/glass";
import { GalleryHeader } from "@/features/gallery/GalleryHeader";
import { IconDetail } from "@/features/icon-detail/IconDetail";
import type { IconVariant, Surface } from "@/components/GlowIcon";
import { originalSrc, isLoadingShape } from "@/lib/loading-shapes";
import { GridGlow } from "./GridGlow";
import s from "../gallery/gallery.module.css";
import styles from "./grid.module.css";

interface Props {
  icons: Icon[];
  facets: { term: string; count: number }[];
  repo: string;
}

function writeParams(next: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [k, v] of Object.entries(next)) {
    if (v) url.searchParams.set(k, v);
    else url.searchParams.delete(k);
  }
  window.history.replaceState(null, "", url);
}

export function IconBrowser({ icons, facets, repo }: Props) {
  const [query, setQuery] = useState("");
  const [facet, setFacet] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [variant, setVariant] = useState<IconVariant>("original");
  const [surface, setSurface] = useState<Surface>("dark");
  const input = useRef<HTMLInputElement>(null);
  const groups = useMemo(() => groupGlass(icons, query, facet), [icons, query, facet]);
  const results = useMemo(() => [...groups.values()].flat(), [groups]);
  const active = icons.find(icon => icon.name === selected) ?? results[0] ?? icons[0];
  const glowing = hovered ?? focused;

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const icon = params.get("icon");
    const tag = params.get("tag");
    queueMicrotask(() => {
      setQuery(params.get("q") ?? "");
      if (facets.some(f => f.term === tag)) setFacet(tag);
      if (icons.some(i => i.name === icon)) setSelected(icon);
    });
  }, [icons, facets]);

  const open = useCallback((name: string | null) => {
    setSelected(name);
    writeParams({ icon: name });
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    const list = results.includes(active) ? results : icons;
    open(list[(list.indexOf(active) + dir + list.length) % list.length].name);
  }, [active, results, icons, open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(target.tagName) || target.isContentEditable || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "/" && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        input.current?.focus();
      }
      if (selected && e.key === "ArrowRight") step(1);
      if (selected && e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, step]);

  function filter(q: string, tag: string | null) {
    setQuery(q);
    setFacet(tag);
    setSelected(null);
    writeParams({ q, tag, icon: null });
  }

  return <div className={`${s.page} ${s.glass} on-stage`}>
    <GalleryHeader collection="Glass" count={icons.length} archive={`/glass/download/${variant}-${variant === "original" ? "dark" : surface}.zip`} />
    <main className={`container ${s.layout}`}>
      <div>
        <h1>Glass <span aria-live="polite" data-testid="result-count">
          {results.length === icons.length ? `${icons.length} icons` : `${results.length} of ${icons.length} icons`}
        </span></h1>
        <div className={s.search}>
          <input type="search" ref={input} placeholder="Icons or families" aria-label="Search Glass"
            autoComplete="off" spellCheck={false} value={query} onChange={e => filter(e.target.value, facet)} data-testid="icon-search" />
          <select className={styles.filter} aria-label="Filter by tag" value={facet ?? ""}
            onChange={e => filter(query, e.target.value || null)}>
            <option value="">All tags</option>
            {facets.map(({ term, count }) => <option key={term} value={term}>{term} ({count})</option>)}
          </select>
        </div>
        <div id="icons" data-testid="icon-grid">
          {Array.from(groups, ([family, items]) => <section className={s.group} key={family}>
            <h2>{family}</h2>
            <div className={s.grid}>{items.map(icon => (
              <button key={icon.name} type="button" className={styles.cell} title={icon.title}
                aria-label={icon.title} data-icon={icon.name} aria-pressed={icon === active}
                onClick={() => open(icon.name)}
                onPointerEnter={e => { if (e.pointerType === "mouse" && matchMedia("(hover: hover)").matches) setHovered(icon.name); }}
                onPointerLeave={() => setHovered(h => h === icon.name ? null : h)}
                onFocus={e => { if (e.currentTarget.matches(":focus-visible")) setFocused(icon.name); }}
                onBlur={() => setFocused(f => f === icon.name ? null : f)}>
                <span className={styles.art} data-moving={isLoadingShape(icon.name) || undefined}>
                  <img className={styles.original} src={originalSrc(icon.name, true)} alt="" width={40} height={40} loading="lazy" decoding="async" />
                  {glowing === icon.name && <GridGlow name={icon.name} />}
                </span>
              </button>
            ))}</div>
          </section>)}
          {!results.length && <div className={styles.empty}>
            <p>No icon matches “{query}”{facet ? ` in ${facet}` : ""}.</p>
            <p className={styles.emptyHint}>
              Missing one? <a href={`https://github.com/${repo}/issues/new?title=${encodeURIComponent(`Icon request: ${query}`)}`} target="_blank" rel="noreferrer">Request it on GitHub</a>
            </p>
            <button type="button" className="btn" onClick={() => filter("", null)}>Clear search</button>
          </div>}
        </div>
      </div>
      <IconDetail icon={active} repo={repo} selected={!!selected} onSelect={open} onClose={() => open(null)}
        onStep={step} variant={variant} setVariant={setVariant} backdrop={surface} setBackdrop={setSurface} />
    </main>
  </div>;
}
