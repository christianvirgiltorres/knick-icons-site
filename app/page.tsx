import { manifest as m } from "@/lib/data";
import { SiteNav } from "@/features/nav/SiteNav";
import { Hero } from "@/features/hero/Hero";
import { IconBrowser } from "@/features/icon-grid/IconBrowser";
import { Install } from "@/features/install/Install";
import { Releases } from "@/features/releases/Releases";
import { Milestones } from "@/features/milestones/Milestones";
import { Footer } from "@/features/footer/Footer";

export default function Home() {
  return (
    <>
      <SiteNav repoUrl={m.source.url} version={m.package.version} />
      <main>
        <Hero m={m} />
        <section id="icons" className="section on-stage" aria-labelledby="icons-title">
          <div className="container">
            <p className="eyebrow">The collection</p>
            <h2 id="icons-title" className="section-title">
              {m.stats.iconCount} icons. <span className="tail">Search by name or use, then open one to copy or download it.</span>
            </h2>
            <IconBrowser icons={m.icons} facets={m.facets} repo={m.source.repo} />
          </div>
        </section>
        <Install m={m} />
        <Milestones m={m} />
        <Releases m={m} />
      </main>
      <Footer m={m} />
    </>
  );
}
