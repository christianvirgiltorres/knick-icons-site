import Link from "next/link";
import type { Manifest } from "@/lib/manifest/schema";
import { formatPeerRange } from "@/lib/format";
import styles from "./hero.module.css";

export function Hero({ m }: { m: Manifest }) {
  return (
    <section id="top" className={styles.hero} aria-label="About Knick">
      <div className="container">
        <h1 className={styles.title}>About Knick</h1>
        <p className={styles.story}>Christian Virgil Torres created Knick, two collections of icons drawn on a 24 × 24 grid. Look at the same shapes in each set to see how light changes them.</p>
        <div className={styles.pair}>
          {["Bloom", "Glass"].map(collection => {
            const bloom = collection === "Bloom";
            return <Link key={collection} href={bloom ? "/bloom" : "/glass"} className={bloom ? styles.bloom : "on-stage"}>
              <strong>{collection} ↗</strong>
              <div>{["star", "heart", "headphones", "camera"].map(name =>
                <img key={name} alt="" width="52" height="52" src={`/${bloom ? "ember" : "icons"}/${name}.svg`} />)}</div>
            </Link>;
          })}
        </div>
        <p className={styles.story}>Bloom keeps the ink sharp and softens only the color at the edge. The {m.ember.length} drawings share one palette, so a single change carries through the whole set.</p>
        <div className={styles.actions}>
          <Link className="btn btn-primary" href="/docs">Using Bloom</Link>
          <a className="btn" href="#install">Using Glass</a>
          <a className="btn" href="#milestones">Milestones</a>
          <a className="btn" href="#releases">Releases</a>
        </div>
        <h2 id="hero-title" className="section-title">Glass <span className="tail">{m.stats.iconCount} graphite-and-frost SVGs, each with a React component.</span></h2>
        <p className={styles.meta}>
          v{m.package.version} · {m.package.license} license · {m.package.npmPublished ? "on npm" : "not on npm yet"} · React {formatPeerRange(m.package.reactPeer)}
        </p>
      </div>
    </section>
  );
}
