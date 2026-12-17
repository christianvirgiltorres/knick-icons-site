import Link from "next/link";
import { manifest as m } from "@/lib/data";
import { SiteNav } from "@/features/nav/SiteNav";
import { Footer } from "@/features/footer/Footer";
import { CopyButton } from "@/components/CopyButton";
import { GITHUB_INSTALL } from "@/lib/snippets";
import s from "./docs.module.css";

const title = "Using Bloom — Knick";
const description = "Customize Bloom, save your palette and use your icons as SVGs or React components.";
export const metadata = { title, description, openGraph: { title, description }, twitter: { title, description } };

function Sample({ code }: { code: string }) {
  return <div className={s.sample}><pre>{code}</pre><CopyButton label="Copy" value={code} /></div>;
}

export default function Docs() {
  return <div className={s.page}>
    <SiteNav repoUrl={m.source.url} version={m.package.version} />
    <main className={`narrow ${s.guide}`} id="icons">
      <p className="eyebrow">Knick / Bloom</p>
      <h1>Using Bloom</h1>
      <p>Choose a shape. Pick your ink and halo. The entire set follows your choices.</p>
      <div className={s.actions}>
        <Link className="btn btn-primary" href="/bloom?icon=star">Try Star</Link>
        <Link className="btn" href="/about#install">Glass guide →</Link>
      </div>
      <section id="install">
        <h2>Start with an SVG</h2>
        <p>Pick <strong>Download</strong> to save one icon, or <strong>Download all</strong> for all {m.ember.length} SVGs in a ZIP. Put <code>star.svg</code> in your public folder and use it like this.</p>
        <Sample code={'<img src="/star.svg" width="24" height="24" alt="Favorite" />'} />
        <p>Use an empty <code>{'alt=""'}</code> when a button already has a label. For a design file, drag in the SVG or use <strong>Copy SVG</strong> in an editor that accepts SVG markup.</p>
      </section>
      <details>
        <summary>React with your custom colors</summary>
        <p>In the icon editor, choose <strong>Usage → Copy React</strong>. Paste the component into <code>BloomStar.jsx</code>. The SVG is embedded, so it works without a package or a separate file.</p>
        <Sample code={'import BloomStar from "./BloomStar";\n\nexport default function Favorite() {\n  return <BloomStar size={24} alt="Favorite" />;\n}'} />
      </details>
      <details>
        <summary>Original SVGs from GitHub</summary>
        <p>The package keeps Bloom under its original folder name, <code>ember</code>. The named React imports in the package are Glass icons. For unedited Bloom files, install the library and use an SVG URL with a compatible bundler.</p>
        <Sample code={GITHUB_INSTALL(m.source.repo)} />
        <Sample code={'import star from "knick-icons/ember/star.svg";\n\nexport default function Favorite() {\n  return <img src={star} width={24} alt="Favorite" />;\n}'} />
        <a href={`${m.source.url}/tree/main/ember`}>Browse the original files ↗</a>
      </details>
      <details>
        <summary>Ink, Duo and bloom strength</summary>
        <p>Each icon has a sharp ink layer on a 24 × 24 grid. Only the color along the edge is blurred. Duo gives secondary shapes a lighter ink where the drawing supports it.</p>
        <p>100% matches the first release. 130% gives the edge a stronger glow. Set strength to 0% to remove the SVG filters. Preview backgrounds stay out of the file.</p>
      </details>
      <details>
        <summary>Palettes and sharing</summary>
        <p>Your last edits stay in this browser. Save a palette to keep a combination of colors, tone, strength and size. Select its swatch to reapply it. Reset leaves saved palettes intact.</p>
        <p>Copy link shares the selected icon and its current styling. Anyone with the link can open that version without an account.</p>
      </details>
      <details>
        <summary>License and credit</summary>
        <p>Each SVG includes its {m.package.license} notice. Keep it with the artwork when you redistribute it.</p>
        <a href={`${m.source.url}/blob/main/LICENSE`}>Read the license ↗</a>
      </details>
    </main>
    <Footer m={m} />
  </div>;
}
