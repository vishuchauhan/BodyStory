import Link from "next/link";
import type { Metadata } from "next";
import { AnatomyExplorer } from "@/components/anatomy/AnatomyExplorer";
import { REGION_IDS, type RegionId } from "@/lib/anatomy-types";
import { EDU_STORIES } from "@/lib/content/stories";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = { title: "Explore your body" };

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ region?: string }> }) {
  const { region } = await searchParams;
  const initial = REGION_IDS.includes(region as RegionId) ? (region as RegionId) : null;
  return (
    <div className="mx-auto max-w-7xl px-5 pt-8 md:px-8 md:pt-12">
      <header className="mb-8 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <p className="eyebrow">Explore</p>
          <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">Look beneath the surface.</h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-soft">Many different structures sit close together. Explore what lies under the skin, layer by layer — no account needed.</p>
        </div>
        <nav aria-label="Learning" className="flex flex-wrap gap-2">
          <Link href="/explore/learn" className="inline-flex items-center gap-1 rounded-full px-4 py-2 font-bold text-forest ring-1 ring-line hover:bg-mint">Beyond the Obvious <ArrowUpRight className="h-4 w-4" /></Link>
          <Link href="/explore/prepare" className="inline-flex items-center gap-1 rounded-full px-4 py-2 font-bold text-forest ring-1 ring-line hover:bg-mint">Preparing for an appointment <ArrowUpRight className="h-4 w-4" /></Link>
        </nav>
      </header>
      <AnatomyExplorer initialRegion={initial} />
      <section className="mt-16">
        <h2 className="font-display text-3xl text-forest">Beyond the Obvious</h2>
        <p className="mt-1 text-ink-soft">Short interactive stories about noticing, describing and following up on changes.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {EDU_STORIES.slice(0, 3).map((s) => (
            <Link key={s.slug} href={`/explore/learn/${s.slug}`} className="group rounded-[1.5rem] bg-paper p-6 ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-forest/40">
              <p className="eyebrow">{s.tone === "everyday" ? "Everyday" : "Worth checking"} · {s.readMinutes} min</p>
              <p className="mt-2 font-display text-2xl text-forest">{s.title}</p>
              <p className="mt-2 text-ink-soft">{s.teaser}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
