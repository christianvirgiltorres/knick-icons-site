import type { Manifest } from "@/lib/manifest/schema";
import { deriveMilestones } from "./derive";
import styles from "./milestones.module.css";

export function Milestones({ m }: { m: Manifest }) {
  const items = deriveMilestones(m);
  return (
    <section id="milestones" className="section on-stage" aria-labelledby="milestones-title">
      <div className="container">
        <p className="eyebrow">Milestones</p>
        <h2 id="milestones-title" className="section-title">
          Knick in numbers <span className="tail"> · {m.ember.length} Bloom and {m.icons.length} Glass icons</span>
        </h2>
        <p className={styles.npm}>Bloom includes standalone SVGs with adjustable ink and glow. The figures below cover the Glass package and shared repository.</p>
        <ul className={styles.grid} data-testid="milestones">
          {items.map((it) => (
            <li key={it.label} className={styles.card}>
              <p className={styles.value}>{it.value}</p>
              <p className={styles.label}>{it.label}</p>
              <p className={styles.source}>{it.source}</p>
            </li>
          ))}
        </ul>
        <p className={styles.npm}>
          npm: {m.package.npmPublished ? <>published as <code>{m.package.name}</code></> : <>not published yet (checked against the npm registry on sync)</>}.
        </p>
      </div>
    </section>
  );
}
