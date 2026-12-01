"use client";
import { useState } from "react";
import { GlowIcon } from "@/components/GlowIcon";
import styles from "./grid.module.css";

/**
 * The outer glow for the one active grid cell. Mounted on demand, so a variant file is only fetched
 * for icons someone actually points at, and it fades in (opacity only) once decoded.
 */
export function GridGlow({ name }: { name: string }) {
  const [ready, setReady] = useState(false);
  return (
    <GlowIcon
      name={name}
      variant="outer"
      surface="dark"
      size={40}
      className={`${styles.glow} ${ready ? styles.glowReady : ""}`}
      onLoad={() => setReady(true)}
    />
  );
}
