"use client";
import { useState } from "react";
import Link from "next/link";
import { Examples } from "./Examples";
import s from "./gallery.module.css";

type Props = {
  collection: "Bloom" | "Glass";
  license: string;
  count: string;
  src: (name: string) => string;
  select: (name: string) => void;
  children?: React.ReactNode;
};

export function CollectionIntro({ collection, license, count, src, select, children }: Props) {
  const [examples, setExamples] = useState(false);
  const bloom = collection === "Bloom";
  return <>
    <div className={s.intro}>
      <div>
        <h1>{collection} <span aria-live="polite" data-testid="result-count">{count}</span></h1>
        <p>{bloom ? "Sharp ink, soft light. Style the whole set." : "Graphite and frosted glass with a moving glow."}</p>
      </div>
      <div className={s.samples}>
        {(bloom ? ["rocket", "star", "headphones"] : ["diamond", "heart", "camera"]).map(name =>
          <button key={name} aria-label={"Preview " + name} onClick={() => select(name)}>
            <img width="54" height="54" src={src(name)} alt="" />
          </button>)}
      </div>
    </div>
    <div className={s.introLinks}>
      <Link href={bloom ? "/docs" : "/about#install"}>{bloom ? "SVG" : "SVG + React"} · Free under {license}</Link>
      <button aria-expanded={examples} onClick={() => setExamples(!examples)}>{collection} in use {examples ? "−" : "+"}</button>
      {children}
    </div>
    {examples && <Examples src={src} />}
  </>;
}
