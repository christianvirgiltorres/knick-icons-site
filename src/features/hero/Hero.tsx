import Link from "next/link";
import type { Manifest } from "@/lib/manifest/schema";
import { formatPeerRange } from "@/lib/format";
import styles from "./hero.module.css";

/** Icons shown on the hero stage, picked for silhouette variety. Missing names are skipped. */
const SHOWCASE = ["diamond", "rocket", "camera", "headphones", "lightbulb", "palette", "trophy", "earth", "shield-check", "music-note-2", "key", "umbrella"];

export function Hero({ m }: { m: Manifest }) {
  const names = new Set(m.icons.map((i) => i.name));
  const showcase = SHOWCASE.filter((n) => names.has(n));
  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-title">
      <div className="container">
        <h1 id="hero-title" className={styles.title}>
          Glass icons, drawn by hand.{" "}
          <span className={styles.tail}>
            {m.stats.iconCount} graphite-and-frost SVGs on a 24&nbsp;×&nbsp;24 grid, each with a React component.
          </span>
        </h1>
        <div className={styles.actions}>
          <a className="btn btn-primary" href="/glass">Browse {m.stats.iconCount} icons</a>
          <Link className="btn" href="/">
            <img src="/ember/star.svg" width="22" height="22" alt="" />
            Bloom · {m.ember.length}
          </Link>
          <a className="btn" href="#install">Install</a>
        </div>
        <p className={styles.meta}>
          v{m.package.version} · {m.package.license} license · {m.package.npmPublished ? "on npm" : "not on npm yet"} · React {formatPeerRange(m.package.reactPeer)}
        </p>
        <div className={`${styles.stage} on-stage`} aria-hidden="true">
          <ul className={styles.strip}>
            {showcase.map((n, i) => (
              <li key={n} style={{ "--i": i } as React.CSSProperties}>
                <img src={`/icons/${n}.svg`} alt="" width={64} height={64} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
