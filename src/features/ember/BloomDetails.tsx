import Link from "next/link";
import { CopyButton } from "@/components/CopyButton";
import { bloomComponent, bloomReact, type BloomIcon } from "@/lib/bloom";
import { bloomKeywords } from "@/lib/ember";
import { formatKB } from "@/lib/format";
import { imgTag } from "@/lib/snippets";
import s from "../gallery/gallery.module.css";

export function BloomDetails({ icon, svg, size, repo, onNavigate }: {icon: BloomIcon; svg: string; size: number; repo: string; onNavigate: () => void}) {
  const component = bloomComponent(icon.name);
  const html = imgTag(icon, size, "/" + icon.name + ".svg");
  return <div className={s.usage}>
    <div className={s.actions}>
      <CopyButton label="Copy name" value={icon.name} />
      <CopyButton label="Copy React" value={() => bloomReact(icon.name, svg, size)} />
    </div>
    <p>Save <code>{icon.name}.svg</code> in your public folder.</p>
    <pre className="code">{html}</pre>
    <p>Or paste the copied React component into <code>{component}.jsx</code>. It includes your colors and size.</p>
    <pre className="code">{`<${component} size={${size}} />`}</pre>
    <dl>
      <dt>Family</dt><dd>{icon.family}</dd>
      <dt>File</dt><dd>{formatKB(new TextEncoder().encode(svg).length)} · {size} px</dd>
      <dt>Keywords</dt><dd>{bloomKeywords(icon).join(", ") || icon.title}</dd>
      <dt>Source</dt><dd><a href={`${repo}/blob/main/ember/${icon.name}.svg`} target="_blank" rel="noreferrer">Original SVG ↗</a></dd>
    </dl>
    <Link href="/docs" onNavigate={onNavigate}>Read the Bloom guide →</Link>
  </div>;
}
