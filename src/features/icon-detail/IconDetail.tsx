"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Icon } from "@/lib/manifest/schema";
import { CopyButton } from "@/components/CopyButton";
import { glowUsage, imgTag, reactImport, reactUsage } from "@/lib/snippets";
import { GlowIcon, ICON_VARIANTS, variantFileName, variantSrc, type IconVariant } from "@/components/GlowIcon";
import { isLoadingShape, loadingShapes } from "@/lib/loading-shapes";
import { formatKB } from "@/lib/format";
import { findStatePair } from "./state-pairs";
import { StatePreview } from "./StatePreview";
import { motionPreference, subscribeToMotion } from "./motion-preference";
import styles from "./detail.module.css";

interface Props {
  icon: Icon | null;
  repo: string;
  onSelect: (name: string) => void;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
}

const svgCache = new Map<string, Promise<string>>();
const loadSvg = (src: string) => {
  if (!svgCache.has(src)) svgCache.set(src, fetch(src).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); }));
  return svgCache.get(src)!;
};

const VARIANT_LABEL: Record<IconVariant, string> = { original: "Original", outer: "Outer", inner: "Inner", both: "Both" };

function LoadingPreview({ name, variant, surface, label }: { name: string; variant: IconVariant; surface: "dark" | "light"; label: string }) {
  const reduced = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(motionPreference).matches, () => true);
  if (reduced) return <GlowIcon name={name} variant={variant} surface={surface} size={144} alt={label} still />;

  // WebKit can freeze an animated image when its dialog first opens. Give the
  // live specimen its own SVG document and keep the surrounding controls in HTML.
  const size = variant === "original" ? 144 : 192;
  return <object className={styles.movingPreview} data={variantSrc(name, variant, surface)} type="image/svg+xml"
    width={size} height={size} style={{ margin: (144 - size) / 2 }} role="img" aria-label={label} tabIndex={-1} />;
}

export function IconDetail({ icon, repo, onSelect, onClose, onStep }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [backdrop, setBackdrop] = useState<"dark" | "light">("dark");
  const [variant, setVariant] = useState<IconVariant>("original");
  const [toast, setToast] = useState("");
  const surface = backdrop;
  const pair = icon && findStatePair(icon.name);
  const src = icon ? variantSrc(icon.name, variant, surface) : "";
  const sizes = icon && variant !== "original" ? icon.variants.find((v) => v.variant === variant) : undefined;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (icon && !d.open) d.showModal();
    if (!icon && d.open) d.close();
    if (icon) void loadSvg(variantSrc(icon.name, "original")).catch(() => undefined);
  }, [icon]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  // Portal to <body> so the sheet never inherits the dark stage styles of the section it opens from.
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  if (!mounted) return null;
  return createPortal(
    <dialog
      ref={ref}
      className={styles.sheet}
      aria-labelledby="icon-detail-title"
      onClose={onClose}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).tagName === "INPUT") return;
        if (e.key === "ArrowRight") onStep(1);
        if (e.key === "ArrowLeft") onStep(-1);
      }}
      data-testid="icon-detail"
    >
      {icon && (
        <div className={styles.body}>
          <div className={styles.grabber} aria-hidden="true" />
          <header className={styles.head}>
            <div>
              <h2 id="icon-detail-title" className={styles.title}>{icon.title}</h2>
              <p className={styles.sub}><code>{icon.name}.svg</code> · <code>&lt;{icon.component} /&gt;</code></p>
            </div>
            <button type="button" className={styles.close} onClick={onClose} aria-label="Close details">
              <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5.3 5.3a1 1 0 0 1 1.4 0L10 8.6l3.3-3.3a1 1 0 1 1 1.4 1.4L11.4 10l3.3 3.3a1 1 0 0 1-1.4 1.4L10 11.4l-3.3 3.3a1 1 0 0 1-1.4-1.4L8.6 10 5.3 6.7a1 1 0 0 1 0-1.4Z" fill="currentColor" /></svg>
            </button>
          </header>

          <div className={styles.preview} data-backdrop={backdrop}>
            {isLoadingShape(icon.name) ? (
              <LoadingPreview key={src} name={icon.name} variant={variant} surface={surface} label={`${icon.title} icon preview`} />
            ) : pair && variant === "original" ? (
              <StatePreview key={pair.label} pair={pair} name={icon.name} title={icon.title} loadSvg={loadSvg}
                fallback={<GlowIcon name={icon.name} size={144} alt={`${icon.title} icon preview, original`} />} />
            ) : (
              <GlowIcon key={`${icon.name}-${variant}-${surface}`} name={icon.name} variant={variant} surface={surface} size={144} alt={`${icon.title} icon preview, ${VARIANT_LABEL[variant].toLowerCase()}${variant === "original" ? "" : " glow"}`} />
            )}
            <div className={styles.toggle} role="group" aria-label="Preview backdrop">
              <button type="button" aria-pressed={backdrop === "dark"} onClick={() => setBackdrop("dark")}>Dark</button>
              <button type="button" aria-pressed={backdrop === "light"} onClick={() => setBackdrop("light")}>Light</button>
            </div>
            <div className={styles.sizes} aria-hidden="true">
              {[16, 20, 24, 32].map((s) => <GlowIcon key={s} name={icon.name} variant={variant} surface={surface} size={s} still />)}
            </div>
            <button type="button" className={`${styles.nav} ${styles.prev}`} onClick={() => onStep(-1)} aria-label="Previous icon">‹</button>
            <button type="button" className={`${styles.nav} ${styles.next}`} onClick={() => onStep(1)} aria-label="Next icon">›</button>
          </div>

          {pair && (
            <div className={`${styles.variants} ${styles.pair}`} role="group" aria-label={pair.label}>
              {pair.states.map((state) => (
                <button type="button" key={state.name} aria-pressed={icon.name === state.name} onClick={() => onSelect(state.name)}>
                  {state.label}
                </button>
              ))}
            </div>
          )}
          {isLoadingShape(icon.name) && (
            <div className={styles.variants} role="group" aria-label="Loading shape">
              {loadingShapes.map((shape) => (
                <button type="button" key={shape.name} aria-pressed={icon.name === shape.name} onClick={() => onSelect(shape.name)}>
                  {shape.label}
                </button>
              ))}
            </div>
          )}
          <div className={styles.variants} role="group" aria-label="Variant" data-testid="variant-switcher">
            {ICON_VARIANTS.map((v) => (
              <button key={v} type="button" aria-pressed={variant === v} onClick={() => setVariant(v)}>{VARIANT_LABEL[v]}</button>
            ))}
          </div>
          {variant !== "original" && (
            <p className={styles.variantNote} data-testid="variant-note">
              {surface === "light" && variant !== "outer"
                ? "Inner glow reads as grey smoke on light surfaces. Outer is the better pick here."
                : `Generated ${variant} glow for ${surface} surfaces · ${formatKB(surface === "light" ? sizes!.light : sizes!.dark)}, still frame ${formatKB(surface === "light" ? sizes!.lightStill : sizes!.darkStill)}.`}
            </p>
          )}

          <div className={styles.actions}>
            <CopyButton label="Copy SVG" value={() => loadSvg(src)} className={`btn btn-primary ${styles.action}`} onCopied={() => setToast("SVG copied")} />
            <a
              className={`btn ${styles.action}`}
              href={src}
              download={variantFileName(icon.name, variant, surface)}
              onClick={(e) => {
                // The CDN sends Content-Disposition with the file's own name (heart.svg), which beats the download
                // attribute. Save from a blob URL so the name says which variant it is.
                e.preventDefault();
                const name = variantFileName(icon.name, variant, surface);
                void loadSvg(src).then((text) => {
                  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
                  const a = Object.assign(document.createElement("a"), { href: url, download: name });
                  document.body.append(a);
                  a.click();
                  a.remove();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                  setToast(`Saved ${name}`);
                }, () => { window.location.href = src; });
              }}
              data-testid="download-svg"
            >
              Download SVG
            </a>
            <CopyButton label="Copy React" value={variant === "original" ? reactImport(icon) : glowUsage(icon, variant, surface)} className={`btn ${styles.action}`} onCopied={() => setToast(variant === "original" ? "Import copied" : "JSX copied")} />
            <CopyButton label="Copy name" value={icon.name} className={`btn ${styles.action}`} onCopied={() => setToast("Name copied")} />
          </div>

          <details className={styles.more} open>
            <summary>Usage</summary>
            {variant === "original" ? (
              <>
                <pre className="code"><code>{`${reactImport(icon)}\n\n${reactUsage(icon)}`}</code></pre>
                <pre className="code"><code>{imgTag(icon)}</code></pre>
              </>
            ) : (
              <>
                <pre className="code"><code>{`import { GlowIcon } from "knick-icons/glow";\n${glowUsage(icon, variant, surface)}`}</code></pre>
                <pre className="code"><code>{imgTag(icon, 24, src)}</code></pre>
              </>
            )}
          </details>

          <dl className={styles.facts}>
            <div><dt>Keywords</dt><dd>{icon.keywords.join(", ")}</dd></div>
            <div><dt>File size</dt><dd>{formatKB(icon.bytes)}</dd></div>
            <div><dt>Gradients</dt><dd>{icon.gradients}</dd></div>
            <div><dt>Source</dt><dd><a href={`https://github.com/${repo}/blob/main/icons/${icon.name}.svg`} target="_blank" rel="noreferrer">icons/{icon.name}.svg</a></dd></div>
          </dl>
          <p className={styles.toast} role="status" aria-live="polite">{toast}</p>
        </div>
      )}
    </dialog>,
    document.body,
  );
}
