import Link from "next/link";
import { ArrowRight, CalendarCheck2, Compass, Sparkles } from "lucide-react";
import { getSession, nowFor } from "@/lib/server/session";
import { getBundle, listConcerns, listSchedules } from "@/lib/server/repo";
import { analyze, fmtDate } from "@/lib/engine/gaps";
import { SCENARIOS } from "@/lib/server/seed";
import { EDU_TOPICS } from "@/lib/content/education";
import { ScenarioPicker } from "@/components/home/ScenarioPicker";
import { SyntheticBadge } from "@/components/ui";
import { describe, fmt } from "@/components/story/describe";
import { KIND_LABEL } from "@/lib/domain";

export const dynamic = "force-dynamic";
export const metadata = { title: "Today" };

const INSIGHTS = ["bring-your-story", "symptom-not-diagnosis", "know-what-to-expect", "timing-not-cause", "body-checking", "partial-improvement"];

export default async function TodayPage() {
  const s = await getSession();
  const scenarios = Object.entries(SCENARIOS).map(([key, v]) => ({ key, title: v.title, blurb: v.blurb }));
  const now = s ? nowFor(s.user.id) : new Date();
  const insight = EDU_TOPICS[INSIGHTS[Math.floor(now.getTime() / 864e5) % INSIGHTS.length]];
  const hour = now.getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  if (!s) {
    return (
      <div className="mx-auto max-w-5xl px-5 pt-10 md:px-8 md:pt-16">
        <p className="eyebrow">Today</p>
        <h1 className="mt-2 max-w-3xl font-display text-4xl text-forest md:text-6xl">Understand your body. Remember your care. Carry your story forward.</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-soft">You don&apos;t need an account to explore or learn. When you want BodyStory to remember something, you&apos;ll create a private space on this device.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/notice" className="rounded-full bg-terracotta px-6 py-3 font-bold text-white" data-testid="today-notice">Notice something?</Link>
          <Link href="/explore" className="rounded-full px-6 py-3 font-bold text-forest ring-1 ring-line hover:bg-mint">Explore your body</Link>
        </div>
        <section className="mt-16">
          <h2 className="font-display text-2xl text-forest">Or walk through a demo story</h2>
          <div className="mt-4"><ScenarioPicker scenarios={scenarios} signedIn={false} /></div>
        </section>
      </div>
    );
  }

  const concerns = listConcerns(s.profile.id).filter((c) => c.status === "active");
  const bundles = concerns.map((c) => getBundle(s.profile.id, c.id));
  const schedules = listSchedules(s.profile.id).filter((x) => x.status === "scheduled");
  const due = schedules.filter((x) => new Date(x.dueAt) <= now);
  const upcoming = schedules.filter((x) => new Date(x.dueAt) > now).slice(0, 3);
  const recent = bundles
    .flatMap((b) => b.evidence.filter((e) => ["observation", "encounter", "checkin", "document"].includes(e.kind)).map((e) => ({ e, c: b.concern })))
    .sort((a, b) => b.e.recordedAt.localeCompare(a.e.recordedAt))
    .slice(0, 5);
  const attention = bundles.map((b) => ({ c: b.concern, a: analyze(b, now) })).filter((x) => x.a.safety.length);

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-12">
      <p className="eyebrow">{fmtDate(now.toISOString())}</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">{greet}, {s.profile.relationship === "self" ? s.profile.name : `here's ${s.profile.name}'s story`}.</h1>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          {attention.map(({ c, a }) => (
            <Link key={c.id} href={`/story/${c.id}?tab=gaps`} className="block rounded-[1.5rem] bg-amber-soft p-5 ring-1 ring-amber/60" data-testid="today-attention">
              <p className="font-bold text-[#4d3708]">{a.safety[0].title}</p>
              <p className="mt-1 text-sm text-[#4d3708]">{c.title} — {a.safety[0].body}</p>
            </Link>
          ))}
          <section className="rounded-[1.5rem] bg-paper p-6 ring-1 ring-line">
            <h2 className="flex items-center gap-2 font-display text-2xl text-forest"><CalendarCheck2 className="h-5 w-5" /> Check-ins</h2>
            {due.length ? (
              <ul className="mt-4 space-y-2">{due.map((x) => (
                <li key={x.id}><Link href={`/story/${x.concernId}/checkin?schedule=${x.id}`} className="flex items-center justify-between rounded-xl bg-forest px-4 py-3 font-bold text-ivory" data-testid="today-due">{x.concernTitle} — ready now <ArrowRight className="h-4 w-4" /></Link></li>
              ))}</ul>
            ) : <p className="mt-2 text-ink-soft">Nothing due today.</p>}
            {upcoming.length > 0 && <ul className="mt-3 space-y-1 text-sm text-ink-faint">{upcoming.map((x) => <li key={x.id}>{x.concernTitle} · {fmt(x.dueAt)}</li>)}</ul>}
          </section>
          <section>
            <div className="flex items-end justify-between"><h2 className="font-display text-2xl text-forest">Your stories</h2><Link href="/garden" className="text-sm font-bold link-underline">My Health Garden</Link></div>
            {concerns.length ? (
              <ul className="mt-4 space-y-3">{bundles.slice(0, 4).map((b) => (
                <li key={b.concern.id}><Link href={`/story/${b.concern.id}`} className="flex items-center justify-between gap-3 rounded-[1.25rem] bg-paper p-5 ring-1 ring-line hover:ring-forest/40">
                  <span><span className="block font-bold text-forest">{b.concern.title}</span><span className="text-sm text-ink-soft">{analyze(b, now).headline}</span></span>
                  {b.concern.synthetic && <SyntheticBadge />}
                </Link></li>
              ))}</ul>
            ) : (
              <div className="mt-4 rounded-[1.5rem] bg-paper p-6 ring-1 ring-line">
                <p>No stories yet. Start with something you&apos;ve noticed — or load a synthetic demo.</p>
                <div className="mt-4"><ScenarioPicker scenarios={scenarios} signedIn compact /></div>
              </div>
            )}
          </section>
        </div>
        <aside className="space-y-6">
          <Link href="/notice" className="group block overflow-hidden rounded-[1.5rem] bg-forest p-6 text-ivory">
            <p className="font-display text-3xl">Notice something?</p>
            <p className="mt-2 text-ivory/80">Describe it in your own words. We&apos;ll help you separate what you saw from what you assumed.</p>
            <span className="mt-4 inline-flex items-center gap-1 font-bold text-sage">Start <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          </Link>
          <section className="rounded-[1.5rem] bg-mint p-6 ring-1 ring-sage">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest"><Sparkles className="h-4 w-4" /> Worth knowing</p>
            <p className="mt-2 font-display text-xl text-forest">{insight.title}</p>
            <p className="mt-1 text-sm text-forest/85">{insight.body}</p>
          </section>
          {recent.length > 0 && (
            <section className="rounded-[1.5rem] bg-paper p-6 ring-1 ring-line">
              <h2 className="font-bold">Recently recorded</h2>
              <ul className="mt-3 space-y-3 text-sm">{recent.map(({ e, c }) => (
                <li key={e.id}><Link href={`/story/${c.id}?highlight=${e.id}`} className="block hover:text-forest"><span className="text-ink-faint">{KIND_LABEL[e.kind]} · {fmt(e.recordedAt)}</span><br /><b>{describe(e).title}</b> <span className="text-ink-faint">— {c.title}</span></Link></li>
              ))}</ul>
            </section>
          )}
          <Link href="/explore/learn" className="flex items-center gap-3 rounded-[1.5rem] bg-paper p-5 ring-1 ring-line hover:ring-forest/40"><Compass className="h-5 w-5 text-forest" /><span><b>Beyond the Obvious</b><br /><span className="text-sm text-ink-soft">Short stories about noticing, uncertainty and asking good questions.</span></span></Link>
        </aside>
      </div>
    </div>
  );
}
