import { manifest } from "@/lib/data";
import { EmberGallery } from "@/features/ember/EmberGallery";
import { bloomCatalog } from "@/lib/bloom";
import { Footer } from "@/features/footer/Footer";

const title = "Bloom — Knick icons";
const description = `Customize ink, halo and size for all ${manifest.ember.length} Bloom SVG icons.`;
export const metadata = { title, description, alternates: { canonical: "/bloom" }, openGraph: { title, description }, twitter: { title, description } };

export default function Bloom() {
  return <>
    <EmberGallery icons={bloomCatalog(manifest.ember, manifest.icons)} repo={manifest.source.url} version={manifest.package.version} license={manifest.package.license} revision={manifest.source.commit} />
    <Footer m={manifest} collection="Bloom" />
  </>;
}
