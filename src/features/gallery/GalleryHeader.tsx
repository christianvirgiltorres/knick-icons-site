"use client";
import Link from "next/link";
import { useState } from "react";
import s from "./gallery.module.css";

type Props = { count: number; repo: string; version: string } & (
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

  const download = <>Download all<span className={s.total}> · {count}</span></>;
  return <CollectionNav collection={collection} repo={props.repo} version={props.version} error={failed}>
    {props.collection === "Glass"
      ? <a className="btn btn-primary" download href={props.archive}>{download}</a>
      : <button className="btn btn-primary" disabled={!files || busy} onClick={downloadSet}>
          {busy ? "Preparing…" : download}</button>}
  </CollectionNav>;
}

type NavProps = Pick<Props, "version" | "repo"> & {
  collection: "Home" | "Bloom" | "Glass";
  children?: React.ReactNode;
  error?: boolean;
};

export function CollectionNav({ collection, version, repo, children, error }: NavProps) {
  const links = <>
    <Link href="/about">About</Link>
    <Link href={collection === "Glass" ? "/about#install" : "/docs"}>Docs</Link>
    <Link href="/about#releases" aria-label={"Releases, version " + version}>v{version}</Link>
    <a href={repo} target="_blank" rel="noreferrer">GitHub ↗</a>
  </>;
  const menuId = collection.toLowerCase() + "-menu";
  return <header className={s.top} data-page={collection}>
    <nav className="container" aria-label="Knick collections">
      <Link href="/" aria-label="Knick home">knick.</Link><span>/</span>
      <Link href="/" className={s.home} aria-current={collection === "Home" ? "page" : undefined}>Home</Link>
      <Link href="/bloom" aria-current={collection === "Bloom" ? "page" : undefined}>Bloom</Link>
      <Link href="/glass" aria-current={collection === "Glass" ? "page" : undefined}>Glass</Link>
      <div className={s.links}>{links}</div>
      <button className={s.menu} popoverTarget={menuId} aria-label="About, docs and links">•••</button>
      <div className={s.pop} id={menuId} popover="auto">
        {collection !== "Home" && <Link className={s.menuHome} href="/">Home</Link>}
        {links}
      </div>
      {children}
    </nav>
    {error && <p className="container" role="alert">Couldn’t prepare the ZIP. Please try again.</p>}
  </header>;
}
