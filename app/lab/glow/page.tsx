import type { Metadata } from "next";
import { statSync } from "node:fs";
import { join } from "node:path";
import { GlowIcon, type IconVariant } from "@/components/GlowIcon";
import styles from "./lab.module.css";

export const metadata: Metadata = {
  title: "Lab: glow variants side by side — Knick",
  robots: { index: false, follow: false },
};

const ICONS = ["search", "heart"] as const;
const OPTIONS: { key: IconVariant; label: string; blurb: string }[] = [
  { key: "original", label: "Original", blurb: "The library icon as it ships today, for reference." },
  { key: "outer", label: "A · Outer glow", blurb: "A soft halo just outside the silhouette, with a light that glides around the icon every 6s." },
  { key: "inner", label: "B · Inner glow", blurb: "Radiance breathing inside the frosted glass every 3.6s, against a counter-pulsing dark rim." },
  { key: "both", label: "C · Outer + inner", blurb: "Both at once." },
];

const kb = (path: string) => `${(statSync(join(process.cwd(), "public", path)).size / 1024).toFixed(1)} KB`;

export default function GlowLab() {
  return (
    <main className={styles.page}>
      <header className={`container ${styles.head}`}>
        <p className="eyebrow">Knick lab · side-by-side comparison of the glow variants</p>
        <h1 className={styles.title}>
          Glow variant. <span className={styles.tail}>Generated from the real SVGs by the library&apos;s <code>scripts/glow.py</code> and copied here by <code>npm run kn -- sync</code>. The shipped variants live in each icon&apos;s detail panel. Compare each option on a dark and a light stage at 160, 48 and 24px.</span>
        </h1>
      </header>

      {OPTIONS.map((o) => (
        <section key={o.key} className={`container ${styles.option}`} aria-labelledby={`opt-${o.key}`} data-option={o.key}>
          <div className={styles.optionHead}>
            <h2 id={`opt-${o.key}`} className={styles.h2}>{o.label}</h2>
            <p className={styles.blurb}>{o.blurb}</p>
          </div>
          <div className={styles.stages}>
            {(["dark", "light"] as const).map((tone) => (
              <div key={tone} className={styles.stage} data-tone={tone}>
                <p className={styles.stageLabel}>{tone === "dark" ? "Dark stage" : "Light stage"}</p>
                <div className={styles.icons}>
                  {ICONS.map((name) => (
                    <figure key={name} className={styles.figure}>
                      <div className={styles.big}><GlowIcon name={name} variant={o.key} surface={tone} size={160} alt={`${name}, ${o.label}, ${tone} stage`} /></div>
                      <div className={styles.small}>
                        <GlowIcon name={name} variant={o.key} surface={tone} size={48} />
                        <GlowIcon name={name} variant={o.key} surface={tone} size={24} />
                      </div>
                      <figcaption className={styles.caption}>
                        {name} · {o.key === "original" ? kb(`icons/${name}.svg`) : kb(`icons-glow/${o.key}/${tone === "dark" ? name : `${name}.light`}.svg`)}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      <footer className={`container ${styles.foot}`}>
        <p>
          Each variant is one self-contained SVG (CSS animation inside, transform and opacity only, still under reduced motion,
          4px of padding so the halo never clips). Light-stage files swap white light for graphite.
        </p>
      </footer>
    </main>
  );
}
