import { manifest } from "@/lib/data";
import { EmberGallery } from "@/features/ember/EmberGallery";
import { Footer } from "@/features/footer/Footer";

export default function Home() {
  return <>
    <EmberGallery icons={manifest.ember} revision={manifest.source.commit} />
    <Footer m={manifest} />
  </>;
}
