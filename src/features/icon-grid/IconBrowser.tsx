"use client";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { Icon } from "@/lib/manifest/schema";
import { searchIcons } from "@/lib/search";
import { IconDetail } from "@/features/icon-detail/IconDetail";
import { originalSrc, isLoadingShape } from "@/lib/loading-shapes";
import { FamilyPlates } from "./FamilyPlates";
import { GridGlow } from "./GridGlow";
import styles from "./grid.module.css";

interface Props {
  icons: Icon[];
  facets: { term: string; count: number }[];
  repo: string;
}

const readParam = (k: string) => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(k));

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
  const familyOrder = useRef<string[] | null>(null);
  const canHover = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover)");
    canHover.current = mq.matches;
    const on = () => { canHover.current = mq.matches; };
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  // At most one grid icon glows: the hovered one, else the focused one (docs/decisions/0004).
  // While the detail panel is open it covers the grid, so the grid glows nothing and the panel carries the motion.
  const glowing = selected ? null : hovered ?? focused;
  const input = useRef<HTMLInputElement>(null);
  const deferred = useDeferredValue(query);
  const results = useMemo(() => searchIcons(icons, deferred, facet), [icons, deferred, facet]);
  const byName = useMemo(() => new Map(icons.map((i) => [i.name, i])), [icons]);

  // Restore state from the URL once on mount so links like ?icon=rocket are shareable.
  // The page is prerendered without a URL, so this runs after hydration (deferred one tick).
  useEffect(() => {
    const id = setTimeout(() => {
      const q = readParam("q");
      const icon = readParam("icon");
      if (q) setQuery(q);
      if (icon && byName.has(icon)) setSelected(icon);
    }, 0);
    return () => clearTimeout(id);
  }, [byName]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/INPUT|TEXTAREA/.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const open = useCallback((name: string | null) => {
    if (!name) familyOrder.current = null;
    setSelected(name);
    writeParams({ icon: name });
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      if (!selected) return;
      const family = familyOrder.current;
      if (family?.includes(selected)) {
        open(family[(family.indexOf(selected) + dir + family.length) % family.length]);
        return;
      }
      const list = results.length ? results : icons;
      const idx = list.findIndex((i) => i.name === selected);
      const next = list[(idx + dir + list.length) % list.length];
      if (next) open(next.name);
    },
    [selected, results, icons, open],
  );

  const current = selected ? byName.get(selected) ?? null : null;

  return (
    <div className={styles.browser}>
      <div className={styles.controls}>
        <h2 id="icons-title" className={`section-title ${styles.title}`}>Icon library</h2>
        <label className={styles.search}>
          <span className="sr-only">Search icons</span>
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M8.5 3a5.5 5.5 0 1 0 3.4 9.83l3.63 3.64a.75.75 0 1 0 1.06-1.06l-3.64-3.63A5.5 5.5 0 0 0 8.5 3Zm-4 5.5a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z" fill="currentColor" /></svg>
          <input
            ref={input}
            type="search"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="Search icons"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              writeParams({ q: e.target.value || null });
            }}
            data-testid="icon-search"
          />
          <kbd className={styles.kbd} aria-hidden="true">/</kbd>
        </label>
        <select className={styles.filter} aria-label="Filter by tag" value={facet ?? ""}
          onChange={(event) => setFacet(event.target.value || null)}>
          <option value="">All tags</option>
          {facets.map(({ term, count }) => <option key={term} value={term}>{term} ({count})</option>)}
        </select>
      </div>

      {!query.trim() && !facet && (
        <FamilyPlates byName={byName} onInspect={(name, family) => {
          familyOrder.current = family;
          open(name);
        }} />
      )}
      <p className={styles.count} aria-live="polite" data-testid="result-count">
        {results.length === icons.length ? `${icons.length} icons` : `${results.length} of ${icons.length} icons`}
      </p>

      {results.length > 0 ? (
        <ul className={styles.grid} data-testid="icon-grid">
          {results.map((icon) => (
            <li key={icon.name}>
              <button
                type="button"
                className={styles.cell}
                onClick={() => open(icon.name)}
                onPointerEnter={(e) => { if (e.pointerType === "mouse" && canHover.current) setHovered(icon.name); }}
                onPointerLeave={() => setHovered((h) => (h === icon.name ? null : h))}
                onFocus={() => setFocused(icon.name)}
                onBlur={() => setFocused((f) => (f === icon.name ? null : f))}
                aria-label={`${icon.title} icon, open details`}
                data-icon={icon.name}
              >
                <span className={styles.art} data-moving={isLoadingShape(icon.name) || undefined}>
                  <img className={styles.original} src={originalSrc(icon.name, true)} alt="" width={40} height={40} loading="lazy" decoding="async" />
                  {glowing === icon.name && <GridGlow name={icon.name} />}
                </span>
                <span className={styles.name}>{icon.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          <p>No icon matches “{query}”{facet ? ` in ${facet}` : ""}.</p>
          <p className={styles.emptyHint}>
            Missing one?{" "}
            <a href={`https://github.com/${repo}/issues/new?title=${encodeURIComponent(`Icon request: ${query}`)}`} target="_blank" rel="noreferrer">Request it on GitHub</a>
          </p>
          <button type="button" className="btn" onClick={() => { setQuery(""); setFacet(null); writeParams({ q: null }); }}>Clear search</button>
        </div>
      )}

      <IconDetail icon={current} repo={repo} onSelect={open} onClose={() => open(null)} onStep={step} />
    </div>
  );
}
