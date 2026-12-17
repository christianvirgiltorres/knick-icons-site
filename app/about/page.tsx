import { manifest as m } from "@/lib/data";
import { SiteNav } from "@/features/nav/SiteNav";
import { Hero } from "@/features/hero/Hero";
import { FamilyPlates } from "@/features/icon-grid/FamilyPlates";
import { Install } from "@/features/install/Install";
import { Releases } from "@/features/releases/Releases";
import { Milestones } from "@/features/milestones/Milestones";
import { Footer } from "@/features/footer/Footer";

export const metadata = { title: "About Knick — Bloom and Glass" };

export default function About() {
  return (
    <>
      <SiteNav repoUrl={m.source.url} version={m.package.version} />
      <main>
        <Hero m={m} />
        <section id="icons" className="section on-stage" aria-labelledby="icons-title">
          <div className="container">
            <h2 id="icons-title" className="section-title">Glass at actual size</h2>
            <FamilyPlates byName={new Map(m.icons.map(icon => [icon.name, icon]))} />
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
