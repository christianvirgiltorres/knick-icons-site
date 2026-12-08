"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { morphPath } from "./morph-path";
import type { StatePair } from "./state-pairs";
import { motionPreference, subscribeToMotion } from "./motion-preference";
import { readStateArtwork, type StateArtwork, type PoseLayer } from "./state-artwork";

interface Props {
  pair: StatePair;
  name: string;
  title: string;
  loadSvg: (url: string) => Promise<string>;
  fallback: ReactNode;
}

export function StatePreview({ pair, name, title, loadSvg, fallback }: Props) {
  const reduced = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(motionPreference).matches, () => true);
  const instance = useId();
  const [art, setArt] = useState<StateArtwork[] | null>(null);
  const target = art?.[pair.states.findIndex((state) => state.name === name)];

  useEffect(() => {
    let active = true;
    void Promise.all(pair.states.map(async ({ name }) => readStateArtwork(await loadSvg(`/icons/${name}.svg`), name, instance)))
      .then((layers) => { if (active) setArt(layers); }, () => {});
    return () => { active = false; };
  }, [pair, loadSvg, instance]);

  if (reduced || !target) return fallback;
  return <MovingArtwork target={target} title={title} collapse={pair.collapse} />;
}

function MovingArtwork({ target: artwork, title, collapse }: { target: StateArtwork; title: string; collapse: StatePair["collapse"] }) {
  const target = artwork.pose;
  const [frame, setFrame] = useState<PoseLayer[]>(target);
  const pose = useRef<PoseLayer[]>(target);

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
  const transforms = frame.map(({ angle, scale }, i) => {
    if (collapse?.layer === i && scale !== 1) {
      return `translate(${collapse.x} ${collapse.y}) scale(${scale}) translate(${-collapse.x} ${-collapse.y})`;
    }
    return angle ? `rotate(${angle} 12 12)` : undefined;
  });
  return (
    <svg width="144" height="144" viewBox="0 0 24 24" role="img" aria-label={`${title} icon preview, original`}>
      {artwork.render(frame, transforms)}
    </svg>
  );
}
