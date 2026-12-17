import type { Manifest } from "@/lib/manifest/schema";
import { formatDate } from "@/lib/format";
import styles from "./footer.module.css";

export function Footer({ m, collection }: { m: Manifest; collection?: "Bloom" | "Glass" }) {
  const bloom = collection === "Bloom";
  const guide = bloom ? "/docs" : "/about#install";
  const updates = m.history.filter(entry => /ember|bloom/i.test(entry.subject) === bloom).slice(0, 3);
  return <footer className={styles.footer} data-collection={collection}>
    <div className="container">
      {collection && <div className={styles.notes}>
        <details>
          <summary>Using {collection}</summary>
          <p>{bloom ? "Choose any icon and adjust the ink and halo. Download one SVG or take the whole set with your settings. Copy React gives you a standalone component." :
            "Choose a surface and a glow. Copy an SVG or use the React package. Download all includes the selected variation for every icon."}</p>
          <a href={guide}>{collection} guide →</a>
        </details>
        <details>
          <summary>What’s new</summary>
          {updates.map(item => <p key={item.hash}><a href={item.url}>{item.subject.replace(/Ember/g, "Bloom")}</a> · {formatDate(item.date)}</p>)}
          <a href="/about#releases">Full history →</a>
        </details>
        <details>
          <summary>License &amp; credits</summary>
          <p>Free for personal and commercial use under the {m.package.license} license. Keep the copyright and license notice with the files.</p>
          <a href={`${m.source.url}/blob/main/LICENSE`}>Read the license ↗</a>
          <p><a href="https://github.com/christianvirgiltorres/knick-icons-site">Website source</a> · <a href={`${m.source.url}/commit/${m.source.commit}`}>Library revision {m.source.commit.slice(0, 7)}</a>
            {!bloom && m.source.galleryUrl && <> · <a href={m.source.galleryUrl}>Offline gallery</a></>}</p>
        </details>
      </div>}
      <div className={styles.inner}>
        <div>
          <p className={styles.word}>knick.</p>
          <p className={styles.small}>By <a href="https://x.com/mindofvirgil" target="_blank" rel="noreferrer">Christian Virgil Torres</a></p>
        </div>
        <nav aria-label="Footer" className={styles.links}>
          <a href="/about">About Knick</a>
          <a href="/docs">Bloom docs</a>
          <a href="/about#install">Glass docs</a>
          <a href="/about#milestones">Milestones</a>
          <a href="/about#releases">Releases</a>
          <a href={m.source.url}>GitHub ↗</a>
          <a href={`${m.source.url}/blob/main/LICENSE`}>{m.package.license} License</a>
          <a href="/lab/glow">Glow lab</a>
        </nav>
      </div>
    </div>
  </footer>;
}
