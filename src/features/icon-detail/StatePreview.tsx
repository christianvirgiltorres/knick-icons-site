"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { morphPath } from "./morph-path";
import type { StatePair } from "./state-pairs";
import { motionPreference, subscribeToMotion } from "./motion-preference";

interface Layer {
  d: string;
  angle: number;
  scale: number;
  paint: { x1: string; y1: string; x2: string; y2: string; stops: { offset: string; color: string }[] };
}
type Pose = Pick<Layer, "d" | "angle" | "scale">[];

function readLayers(source: string, name: string): Layer[] {
  const document = new DOMParser().parseFromString(source, "image/svg+xml");
  const rear = document.getElementById(`knick-${name}-rear`);
  const layers = Array.from(rear?.children ?? [], (shape) => {
    const d = shape.getAttribute("d");
    const paintID = shape.getAttribute("fill")?.match(/^url\(#([a-z0-9-]+)\)$/)?.[1];
    const gradient = paintID ? document.getElementById(paintID) : null;
    if (shape.localName !== "path" || !d || gradient?.localName !== "linearGradient") {
      throw new Error(`Unsupported transition layer in ${name}`);
    }
    const angle = Number(shape.getAttribute("transform")?.match(/^rotate\(([-\d.]+) 12 12\)$/)?.[1] ?? 0);
    const axis = (attribute: string) => gradient.getAttribute(attribute) ?? "0";
    const stops = Array.from(gradient.querySelectorAll("stop"), (stop) => ({
      offset: stop.getAttribute("offset") ?? "0",
      color: stop.getAttribute("stop-color") ?? "#888",
    }));
    return { d, angle, scale: 1, paint: { x1: axis("x1"), y1: axis("y1"), x2: axis("x2"), y2: axis("y2"), stops } };
  });
  if (!layers.length) throw new Error(`Missing transition layers in ${name}`);
  return layers;
}

interface Props {
  pair: StatePair;
  name: string;
  title: string;
  loadSvg: (url: string) => Promise<string>;
  fallback: ReactNode;
}

export function StatePreview({ pair, name, title, loadSvg, fallback }: Props) {
  const reduced = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(motionPreference).matches, () => true);
  const [art, setArt] = useState<Layer[][] | null>(null);
  const target = art?.[pair.states.findIndex((state) => state.name === name)];

  useEffect(() => {
    let active = true;
    void Promise.all(pair.states.map(async ({ name }) => readLayers(await loadSvg(`/icons/${name}.svg`), name)))
      .then((layers) => { if (active) setArt(layers); }, () => {});
    return () => { active = false; };
  }, [pair, loadSvg]);

  if (reduced || !target) return fallback;
  return <MovingArtwork target={target} title={title} collapse={pair.collapse} />;
}

function MovingArtwork({ target, title, collapse }: { target: Layer[]; title: string; collapse: StatePair["collapse"] }) {
  const id = useId();
  const [frame, setFrame] = useState<Pose>(target);
  const pose = useRef<Pose>(target);

  useEffect(() => {
    const start = pose.current;
    if (start === target) return;

    const paths = target.map((layer, i) => morphPath(start[i].d, layer.d));
    const began = performance.now();
    let job: number;
    const step = (now: number) => {
      const t = Math.min(Math.max((now - began) / 280, 0), 1);
      const progress = 1 - (1 - t) ** 3;
      const next = target.map((layer, i) => {
        // The waves and the X have different topology. Shrink the state mark to
        // a point so their intersecting outlines never produce a merged blob.
        if (collapse?.layer === i) {
          const sameMark = start[i].d === layer.d;
          const entering = sameMark || t >= 0.38;
          const local = sameMark ? progress : entering ? (t - 0.38) / 0.62 : t / 0.38;
          const eased = 1 - (1 - local) ** 2;
          const small = 0.08;
          const scale = sameMark ? start[i].scale + (1 - start[i].scale) * local
            : entering ? small + (1 - small) * eased : start[i].scale + (small - start[i].scale) * eased;
          return { d: entering ? layer.d : start[i].d, angle: 0, scale };
        }
        return { d: paths[i](progress), angle: start[i].angle + (layer.angle - start[i].angle) * progress, scale: 1 };
      });
      pose.current = next;
      setFrame(next);
      if (t < 1) job = requestAnimationFrame(step);
    };
    job = requestAnimationFrame(step);
    return () => cancelAnimationFrame(job);
  }, [target, collapse]);
  return (
    <svg width="144" height="144" viewBox="0 0 24 24" role="img" aria-label={`${title} icon preview, original`}>
      <defs>
        {target.map(({ paint: { stops, ...axis } }, i) => (
          <linearGradient key={i} id={`${id}-${i}`} gradientUnits="userSpaceOnUse" {...axis}>
            {stops.map(({ offset, color }) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        ))}
      </defs>
      {frame.map(({ d, angle, scale }, i) => {
        const transform = collapse?.layer === i && scale !== 1
          ? `translate(${collapse.x} ${collapse.y}) scale(${scale}) translate(${-collapse.x} ${-collapse.y})`
          : angle ? `rotate(${angle} 12 12)` : undefined;
        return <path key={i} d={d} fill={`url(#${id}-${i})`} transform={transform} />;
      })}
    </svg>
  );
}
