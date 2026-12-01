"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Icon } from "@/lib/manifest/schema";
import { CopyButton } from "@/components/CopyButton";
import { imgTag, reactImport, reactUsage, svgPath } from "@/lib/snippets";
import { formatKB } from "@/lib/format";
import styles from "./detail.module.css";

interface Props {
  icon: Icon | null;
  repo: string;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
}

const svgCache = new Map<string, Promise<string>>();
const loadSvg = (name: string) => {
  if (!svgCache.has(name)) svgCache.set(name, fetch(svgPath(name)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); }));
  return svgCache.get(name)!;
};

export function IconDetail({ icon, repo, onClose, onStep }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [backdrop, setBackdrop] = useState<"dark" | "light">("dark");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (icon && !d.open) d.showModal();
    if (!icon && d.open) d.close();
    if (icon) void loadSvg(icon.name).catch(() => undefined);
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
            <img key={icon.name} src={svgPath(icon.name)} alt={`${icon.title} icon preview`} width={144} height={144} />
            <div className={styles.toggle} role="group" aria-label="Preview backdrop">
              <button type="button" aria-pressed={backdrop === "dark"} onClick={() => setBackdrop("dark")}>Dark</button>
              <button type="button" aria-pressed={backdrop === "light"} onClick={() => setBackdrop("light")}>Light</button>
            </div>
            <div className={styles.sizes} aria-hidden="true">
              {[16, 20, 24, 32].map((s) => <img key={s} src={svgPath(icon.name)} alt="" width={s} height={s} />)}
            </div>
            <button type="button" className={`${styles.nav} ${styles.prev}`} onClick={() => onStep(-1)} aria-label="Previous icon">‹</button>
            <button type="button" className={`${styles.nav} ${styles.next}`} onClick={() => onStep(1)} aria-label="Next icon">›</button>
          </div>

          <div className={styles.actions}>
            <CopyButton label="Copy SVG" value={() => loadSvg(icon.name)} className={`btn btn-primary ${styles.action}`} onCopied={() => setToast("SVG copied")} />
            <a className={`btn ${styles.action}`} href={svgPath(icon.name)} download={`${icon.name}.svg`} data-testid="download-svg">Download SVG</a>
            <CopyButton label="Copy import" value={reactImport(icon)} className={`btn ${styles.action}`} onCopied={() => setToast("Import copied")} />
            <CopyButton label="Copy name" value={icon.name} className={`btn ${styles.action}`} onCopied={() => setToast("Name copied")} />
          </div>

          <details className={styles.more} open>
            <summary>Usage</summary>
            <pre className="code"><code>{`${reactImport(icon)}\n\n${reactUsage(icon)}`}</code></pre>
            <pre className="code"><code>{imgTag(icon)}</code></pre>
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
