import type { Manifest } from "@/lib/manifest/schema";
import { formatDate } from "@/lib/format";
import styles from "./footer.module.css";

export function Footer({ m }: { m: Manifest }) {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          <p className={styles.word}>knick.</p>
          <p className={styles.small}>Bloom and Glass icons. {m.package.license} licensed.</p>
        </div>
        <nav aria-label="Footer" className={styles.links}>
          <a href="/about">About Glass</a>
          <a href="/about#install">Install</a>
          <a href="/about#releases">Releases</a>
          <a href={m.source.url} target="_blank" rel="noreferrer">Library on GitHub</a>
          <a href="https://github.com/christianvirgiltorres/knick-icons-site" target="_blank" rel="noreferrer">This site&apos;s source</a>
          <a href={`${m.source.url}/blob/main/LICENSE`} target="_blank" rel="noreferrer">{m.package.license} License</a>
          <a href="/lab/glow">Glow lab</a>
          {m.source.galleryUrl && <a href={m.source.galleryUrl} target="_blank" rel="noreferrer">Offline gallery</a>}
        </nav>
        <p className={styles.small}>
          Built by <a href="https://x.com/mindofvirgil" target="_blank" rel="noreferrer">Christian Virgil Torres</a>. Data synced from{" "}
          <a href={`${m.source.url}/commit/${m.source.commit}`} target="_blank" rel="noreferrer"><code>{m.source.commit.slice(0, 7)}</code></a>{" "}
          ({formatDate(m.source.commitDate)}).
        </p>
      </div>
    </footer>
  );
}
