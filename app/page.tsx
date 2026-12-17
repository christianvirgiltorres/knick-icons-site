import Link from "next/link";
import artwork from "../public/ember/catalog.json";
import { manifest as m } from "@/lib/data";
import { CollectionNav } from "@/features/gallery/GalleryHeader";
import { BloomShowcase } from "@/features/home/BloomShowcase";
import { Footer } from "@/features/footer/Footer";
import gallery from "@/features/gallery/gallery.module.css";
import s from "@/features/home/home.module.css";

const featured = [
  "rocket", "star", "headphones", "heart",
  "fan", "camera", "wi-fi", "flash",
  "bell", "umbrella", "leaf", "send",
] as const;

const examples = [
  "previous-track", "play", "pause", "next-track", "cloud", "moon", "chevron-left", "chevron-right",
  "home", "search", "settings", "image", "paperclip", "microphone", "zoom-out", "zoom-in",
  "folder", "folder-open", "file-text",
] as const;

// Send editable layers only for the icons used by the preview and examples.
const samples = featured.map(name => ({ name, title: m.ember.find(icon => icon.name === name)!.title }));
const drawings = Object.fromEntries([...featured, ...examples].map(name => [name, artwork[name]]));

export default function Home() {
  return <div className={gallery.page}>
    <CollectionNav collection="Home" repo={m.source.url} version={m.package.version} />
    <main id="icons" className="container">
      <BloomShowcase samples={samples} drawings={drawings} count={m.ember.length} license={m.package.license} />
      <Link className={`on-stage ${s.glass}`} href="/glass">
        <div>
          <h2>Glass <span>{m.icons.length} icons</span></h2>
          <p>Graphite and frosted glass with a moving glow.</p>
        </div>
        <div className={s.glassIcons}>
          {["diamond", "heart", "headphones", "camera", "rocket"].map(name =>
            <img key={name} alt="" width="64" height="64" src={`/icons/${name}.svg`} />)}
        </div>
        <span className={s.action}>Explore Glass <span aria-hidden="true">→</span></span>
      </Link>
    </main>
    <Footer m={m} />
  </div>;
}
