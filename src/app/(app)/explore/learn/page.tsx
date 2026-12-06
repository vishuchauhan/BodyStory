import Link from "next/link";
import { EDU_STORIES } from "@/lib/content/stories";
import { EDU_TOPICS, DEMO_CONTENT_NOTE } from "@/lib/content/education";
import { REGIONS } from "@/lib/content/regions";

export const metadata = { title: "Learn" };

export default function LearnPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-12">
      <Link href="/explore" className="text-sm font-bold text-ink-soft link-underline">← Explore</Link>
      <p className="eyebrow mt-4">Beyond the Obvious</p>
      <h1 className="mt-2 max-w-3xl font-display text-4xl text-forest md:text-6xl">Short stories about noticing, uncertainty, and asking good questions.</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">Fictional people, real-feeling decisions. There are no scores and no wrong turns — every path ends with something useful to know.</p>
      <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3" data-testid="story-cards">
        {EDU_STORIES.map((s) => (
          <li key={s.slug}>
            <Link href={`/explore/learn/${s.slug}`} className="group flex h-full flex-col rounded-[1.5rem] bg-paper p-6 ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-forest/40">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-faint">{REGIONS[s.region]?.shortName} · {s.readMinutes} min</span>
              <span className="mt-2 font-display text-2xl text-forest">{s.title}</span>
              <span className="mt-2 flex-1 text-ink-soft">{s.teaser}</span>
              <span className="mt-4 font-bold text-forest">Begin →</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="mt-16">
        <h2 className="font-display text-3xl text-forest">Quick ideas</h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {Object.values(EDU_TOPICS).map((t) => (
            <li key={t.id} className="rounded-[1.25rem] bg-mint/60 p-5 ring-1 ring-sage/60"><p className="font-bold text-forest">{t.title}</p><p className="mt-1 text-sm text-forest/85">{t.body}</p></li>
          ))}
        </ul>
      </section>
      <p className="mt-10 text-sm text-ink-faint">{DEMO_CONTENT_NOTE}</p>
    </div>
  );
}
