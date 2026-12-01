import type { Manifest } from "@/lib/manifest/schema";
import { CopyButton } from "@/components/CopyButton";
import { GITHUB_INSTALL } from "@/lib/snippets";
import { formatPeerRange } from "@/lib/format";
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
          Two ways in. <span className="tail">A React component per icon, or the plain SVG file.</span>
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
        </div>
      </div>
    </section>
  );
}
