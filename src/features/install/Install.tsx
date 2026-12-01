import type { Manifest } from "@/lib/manifest/schema";
import { CopyButton } from "@/components/CopyButton";
import { GITHUB_INSTALL } from "@/lib/snippets";
import { formatKB, formatPeerRange } from "@/lib/format";

const SITE_REPO = "https://github.com/christianvirgiltorres/knick-icons-site";

/** Standalone copy of the GlowIcon wrapper, for apps that serve the glow files from /icons-glow. */
export const GLOW_COMPONENT = `// components/GlowIcon.tsx
type Variant = "outer" | "inner" | "both";

export function GlowIcon({ name, variant, surface = "dark", size = 24 }: {
  name: string; variant: Variant; surface?: "dark" | "light"; size?: number;
}) {
  const file = \`/icons-glow/\${variant}/\${name}\${surface === "light" ? ".light" : ""}\`;
  const drawn = (size * 32) / 24; // glow files have 4px of room on each side
  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={\`\${file}.still.svg\`} />
      <img src={\`\${file}.svg\`} width={drawn} height={drawn} alt=""
        style={{ margin: (size - drawn) / 2, maxWidth: "none" }} />
    </picture>
  );
}`;
import styles from "./install.module.css";

export function Install({ m }: { m: Manifest }) {
  const install = GITHUB_INSTALL(m.source.repo);
  const react = `import { Archive, ShieldCheck } from "${m.package.name}";

export function Toolbar() {
  return (
    <>
      <button aria-label="Archive message">
        <Archive size={20} />
      </button>
      <ShieldCheck size={24} title="Verified account" />
    </>
  );
}`;
  const html = `<button aria-label="Archive message">
  <img src="/icons/archive.svg" width="24" height="24" alt="">
</button>`;
  return (
    <section id="install" className="section" aria-labelledby="install-title">
      <div className="container">
        <p className="eyebrow">Install</p>
        <h2 id="install-title" className="section-title">
          Two ways in. <span className="tail">A React component per icon, or the plain SVG file. Glow variants on top.</span>
        </h2>
        <div className={styles.cols}>
          <article className={styles.card}>
            <h3 className={styles.h3}>React</h3>
            <p className={styles.p}>
              {m.package.npmPublished
                ? "Install from npm."
                : "Not on npm yet. Install straight from GitHub; the package ships its built components."}{" "}
              Works with React {formatPeerRange(m.package.reactPeer)}.
            </p>
            <div className={styles.cmd}>
              <pre className="code"><code>{install}</code></pre>
              <CopyButton label="Copy" value={install} className={`btn ${styles.copy}`} />
            </div>
            <pre className="code"><code>{react}</code></pre>
            <p className={styles.note}>
              Set <code>size</code> for both dimensions. Icons are decorative by default; give a standalone icon a{" "}
              <code>title</code> or <code>aria-label</code>. Each instance gets its own mask and gradient ids.
            </p>
          </article>
          <article className={styles.card}>
            <h3 className={styles.h3}>SVG</h3>
            <p className={styles.p}>
              Open any icon above and choose <strong>Download SVG</strong>, or copy files from{" "}
              <a href={`${m.source.url}/tree/main/icons`} target="_blank" rel="noreferrer">icons/</a>. Every file embeds the MIT notice.
            </p>
            <div className={styles.cmd}>
              <pre className="code"><code>{html}</code></pre>
              <CopyButton label="Copy" value={html} className={`btn ${styles.copy}`} />
            </div>
            <p className={styles.note}>
              These are multi-tone glass drawings, not single-color glyphs, so they don&apos;t take <code>currentColor</code>. They read best on dark surfaces; a few frosted ones need a backdrop on white.
            </p>
          </article>
          <article className={`${styles.card} ${styles.wide}`} data-testid="install-glow">
            <h3 className={styles.h3}>Glow variants</h3>
            <p className={styles.p}>
              Every icon also comes in three generated glow variants: <strong>outer</strong> (a halo with a light that glides around it),{" "}
              <strong>inner</strong> (radiance breathing inside the glass) and <strong>both</strong>. Each has a dark-surface and a light-surface
              file, plus a still frame for reduced motion: {m.stats.glowFiles.toLocaleString("en-US")} files, {formatKB(m.stats.glowMedianBytes.outer)} median for outer.
              Pick one in any icon&apos;s detail panel, or take them all from{" "}
              <a href={`${SITE_REPO}/tree/main/public/icons-glow`} target="_blank" rel="noreferrer">public/icons-glow/</a>.
            </p>
            <p className={styles.p}>
              They are not in the <code>{m.package.name}</code> package yet. Copy the files into your <code>public/</code> folder and use this wrapper,
              which swaps to the still frame when the visitor prefers reduced motion:
            </p>
            <div className={styles.cmd}>
              <pre className="code"><code>{GLOW_COMPONENT}</code></pre>
              <CopyButton label="Copy" value={GLOW_COMPONENT} className={`btn ${styles.copy}`} />
            </div>
            <p className={styles.note}>
              Each moving glow repaints its image every frame, so use it for one focal icon (a hovered item, an empty state), not a whole toolbar.
              Below 32px the glow is hard to see. Inner and both look smoky on white; outer is the one for light surfaces.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
