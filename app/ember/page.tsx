import { manifest } from "@/lib/data";
import { EmberGallery } from "@/features/ember/EmberGallery";

const title = "Ember — Knick icons";
const description = `Customize and download ${manifest.ember.length} soft-edged SVG icons with adjustable ink and bloom.`;
export const metadata = { title, description, openGraph: { title, description }, twitter: { title, description } };

export default function Ember() {
  return <EmberGallery icons={manifest.ember} revision={manifest.source.commit} />;
}
