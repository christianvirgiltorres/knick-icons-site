"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gallery from "../gallery/gallery.module.css";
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
  icon: Icon;
  selected: boolean;
  variant: IconVariant;
  setVariant: (value: IconVariant) => void;
  backdrop: "dark" | "light";
  setBackdrop: (value: "dark" | "light") => void;
  repo: string;
  onSelect: (name: string) => void;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
}

const svgCache = new Map<string, Promise<string>>();
const loadSvg = (src: string) => {
  if (!svgCache.has(src)) svgCache.set(src, fetch(src).then(r => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  }).catch(error => {
    svgCache.delete(src);
    throw error;
  }));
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

const mobileQuery = "(max-width: 799px)";
function subscribeToWidth(change: () => void) {
  const media = matchMedia(mobileQuery);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

export function IconDetail({ icon, repo, onSelect, onClose, onStep, selected, variant, setVariant, backdrop, setBackdrop }: Props) {
  const mobile = useSyncExternalStore(subscribeToWidth, () => matchMedia(mobileQuery).matches, () => false);
  const ref = useRef<HTMLDialogElement>(null);
  const [toast, setToast] = useState("");
  const surface = backdrop;
  const pair = findStatePair(icon.name);
  const src = variantSrc(icon.name, variant, surface);
  const sizes = variant !== "original" ? icon.variants.find((v) => v.variant === variant) : undefined;

  useEffect(() => {
    const dialog = ref.current;
    if (mobile && selected && dialog && !dialog.open) dialog.showModal();
    if (mobile && !selected) dialog?.close();
  }, [mobile, selected]);

  useEffect(() => {
    if (!mobile || selected) void loadSvg(src).catch(() => undefined);
  }, [src, mobile, selected]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 1800);
    return () => clearTimeout(t);
  }, [toast]);

  const body = (
    <div className={styles.body}>
      <div className={styles.grabber} aria-hidden="true" />
      <header className={styles.head}>
        <div>
          <h2 id="icon-detail-title" className={styles.title}>{icon.title}</h2>
          <p className={styles.sub}><code>{icon.name}.svg</code> · <code>&lt;{icon.component} /&gt;</code></p>
        </div>
        {mobile && <button type="button" className={styles.close} onClick={() => ref.current?.close()} aria-label="Close details">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M5.3 5.3a1 1 0 0 1 1.4 0L10 8.6l3.3-3.3a1 1 0 1 1 1.4 1.4L11.4 10l3.3 3.3a1 1 0 0 1-1.4 1.4L10 11.4l-3.3 3.3a1 1 0 0 1-1.4-1.4L8.6 10 5.3 6.7a1 1 0 0 1 0-1.4Z" fill="currentColor" /></svg>
        </button>}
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

      <div className={styles.actions} key={src}>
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

      <details className={styles.more}>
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
        <dl className={styles.facts}>
          <div><dt>Keywords</dt><dd>{icon.keywords.join(", ")}</dd></div>
          <div><dt>File size</dt><dd>{formatKB(icon.bytes)}</dd></div>
          <div><dt>Gradients</dt><dd>{icon.gradients}</dd></div>
          <div><dt>Source</dt><dd><a href={`https://github.com/${repo}/blob/main/icons/${icon.name}.svg`} target="_blank" rel="noreferrer">icons/{icon.name}.svg</a></dd></div>
        </dl>
      </details>
      <p className={styles.toast} role="status" aria-live="polite">{toast}</p>
    </div>
  );

  if (!mobile) return <aside className={gallery.panel} aria-label="Icon editor" data-testid="icon-detail">{body}</aside>;
  return <dialog ref={ref} className={gallery.sheet} aria-labelledby="icon-detail-title"
    onClose={onClose} onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }}
    data-testid="icon-detail">
    {selected && body}
  </dialog>;
}
