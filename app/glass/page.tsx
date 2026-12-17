import { manifest } from "@/lib/data";
import { IconBrowser } from "@/features/icon-grid/IconBrowser";
import { Footer } from "@/features/footer/Footer";

const title = "Glass — Knick icons";
const description = `Explore ${manifest.icons.length} graphite and frosted glass icons for React and the web.`;
export const metadata = { title, description, openGraph: { title, description }, twitter: { title, description } };
export const viewport = { themeColor: "#000000" };

export default function Glass() {
  return <>
    <IconBrowser version={manifest.package.version} license={manifest.package.license} icons={manifest.icons} facets={manifest.facets} repo={manifest.source.repo} />
    <Footer m={manifest} collection="Glass" />
  </>;
}
