"use client";
import Link from "next/link";
import { useState } from "react";
import s from "./gallery.module.css";

type Props = { count: number } & (
  | { collection: "Bloom"; files: (() => Record<string, string>) | null }
  | { collection: "Glass"; archive: string }
);

export function GalleryHeader(props: Props) {
  const { collection, count } = props;
  const files = props.collection === "Bloom" ? props.files : null;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function downloadSet() {
    if (!files) return;
    setBusy(true);
    setFailed(false);
    try {
      const { strToU8, zipSync } = await import("fflate");
      const entries = Object.entries(files()).map(([path, svg]) => [path, strToU8(svg)]);
      const bytes = zipSync(Object.fromEntries(entries), { level: 3 });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/zip" }));
      a.download = "knick-" + collection.toLowerCase() + ".zip";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }

  return <header className={s.top}>
    <nav className="container" aria-label="Knick collections">
      <Link href="/" aria-label="Knick home">knick.</Link><span>/</span>
      <Link href="/" aria-current={collection === "Bloom" ? "page" : undefined}>Bloom</Link>
      <Link href="/glass" aria-current={collection === "Glass" ? "page" : undefined}>Glass</Link>
      {props.collection === "Glass"
        ? <a className="btn btn-primary" download href={props.archive}>Download all · {count}</a>
        : <button className="btn btn-primary" disabled={!files || busy} onClick={downloadSet}>
            {busy ? "Preparing…" : `Download all · ${count}`}</button>}
    </nav>
    {failed && <p className="container" role="alert">Couldn’t prepare the ZIP. Please try again.</p>}
  </header>;
}
