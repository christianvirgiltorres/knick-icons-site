"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Examples } from "@/features/gallery/Examples";
import { encodeSettings } from "@/lib/bloom";
import { blooms, customize, defaults, inks, svgUrl } from "@/lib/ember";
import s from "./home.module.css";

const colors = [
  ["Carbon", "Ember"], ["Cacao", "Apricot"], ["Pine", "Jade"],
  ["Navy", "Iris"], ["Plum", "Orchid"],
] as const;

type Props = {
  samples: { name: string; title: string }[];
  drawings: Record<string, string>;
  count: number;
  license: string;
};

export function BloomShowcase({ samples, drawings, count, license }: Props) {
  const [palette, setPalette] = useState<number | null>(null);
  const [ink, bloom] = colors[palette ?? 0];
  const settings = { ...defaults, ink: inks[ink], bloom: blooms[bloom] };
  // Leave a returning visitor's editor settings intact unless they picked a color here.
  const style = palette === null ? "" : "style=" + encodeSettings(settings);

  function src(name: string) {
    return palette === null || !drawings[name] ? `/ember/${name}.svg` : svgUrl(customize(drawings[name], settings));
  }

  useEffect(() => {
    if (["#install", "#milestones", "#releases"].includes(location.hash)) {
      location.replace(location.hash === "#install" ? "/docs#install" : "/about" + location.hash);
    }
  }, []);

  return <>
    <section className={s.hero} aria-labelledby="featured">
      <div className={s.intro}>
        <h1 id="featured">Bloom</h1>
        <p>Knick’s signature set of {count} icons. Try a palette or open an icon to adjust its ink and glow.</p>
        <div className={s.actions}>
          <Link className="btn btn-primary" href={style ? "/bloom?" + style : "/bloom"}>
            Explore Bloom <span aria-hidden="true">→</span>
          </Link>
          <span>SVG · Free under {license}</span>
        </div>
      </div>
      <div className={s.preview}>
        <div className={s.art}>
          {samples.map(({ name, title }) =>
            <Link key={name} href={`/bloom?icon=${name}${style ? "&" + style : ""}`} prefetch={false}
              aria-label={"Edit " + title} title={"Edit " + title}>
              <img width="76" height="76" alt="" src={src(name)} />
            </Link>)}
        </div>
        <div className={s.colors} role="group" aria-label="Try a palette">
          {colors.map(([base, light], index) =>
            <button key={base} aria-label={base + " and " + light} title={base + " and " + light}
              aria-pressed={base === ink} onClick={() => setPalette(index)}>
              <span style={{ background: `linear-gradient(135deg, ${inks[base]} 50%, ${blooms[light]} 50%)` }} />
            </button>)}
        </div>
      </div>
    </section>
    <section className={s.demo} aria-labelledby="demo-title">
      <div>
        <h2 id="demo-title">Bloom in use</h2>
        <p>The edges stay sharp at small sizes. Only the light around them softens.</p>
        <Link href="/docs">Read the guide <span aria-hidden="true">→</span></Link>
      </div>
      <Examples src={src} />
    </section>
  </>;
}
