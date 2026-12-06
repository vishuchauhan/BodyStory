import Link from "next/link";
import { getSession, nowFor } from "@/lib/server/session";
import { allEvidenceRegions, getBundle, listConcerns } from "@/lib/server/repo";
import { analyze } from "@/lib/engine/gaps";
import { SCENARIOS } from "@/lib/server/seed";
import { SpaceInvite } from "@/components/shell/SpaceInvite";
import { PersonalBodyMap } from "@/components/home/PersonalBodyMap";
import { ScenarioPicker } from "@/components/home/ScenarioPicker";
import { SyntheticBadge } from "@/components/ui";
import { fmt } from "@/components/story/describe";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Story" };

export default async function StoryList() {
  const s = await getSession();
  if (!s) return <SpaceInvite title="Your story starts with one change." />;
  const now = nowFor(s.user.id);
  const concerns = listConcerns(s.profile.id);
  const rows = concerns.map((c) => {
    const b = getBundle(s.profile.id, c.id);
    return { c, a: analyze(b, now), count: b.evidence.length };
  });
  const active = rows.filter((r) => r.c.status === "active");
  const resolved = rows.filter((r) => r.c.status === "resolved");
  const scenarios = Object.entries(SCENARIOS).map(([key, v]) => ({ key, title: v.title, blurb: v.blurb }));
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-12">
      <p className="eyebrow">My Story{s.profile.relationship !== "self" ? ` · ${s.profile.name}` : ""}</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">Every change, in one place.</h1>
      {active.length ? (
        <ul className="mt-8 grid gap-4 md:grid-cols-2" data-testid="story-list">
          {active.map(({ c, a, count }) => (
            <li key={c.id}>
              <Link href={`/story/${c.id}`} className="group block h-full rounded-[1.5rem] bg-paper p-6 ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-forest/40 hover:shadow-[0_20px_40px_-30px_rgb(23_59_52/0.6)]">
                <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold uppercase tracking-wider text-ink-faint">Updated {fmt(c.updatedAt)}</span>{c.synthetic && <SyntheticBadge />}</div>
                <p className="mt-2 font-display text-2xl text-forest">{c.title}</p>
                <p className="mt-2 text-ink-soft">{a.headline}</p>
                <p className="mt-3 text-sm text-ink-faint">{count} recorded item{count === 1 ? "" : "s"}{a.information.length ? ` · ${a.information.length} piece${a.information.length === 1 ? "" : "s"} of information not available` : ""}</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-[1.5rem] bg-paper p-6 ring-1 ring-line">
          <p className="text-lg">No active stories. When you notice something, save it and it&apos;ll appear here.</p>
          <Link href="/notice" className="mt-4 inline-flex rounded-full bg-terracotta px-5 py-2.5 font-bold text-white">Notice something?</Link>
        </div>
      )}
      {allEvidenceRegions(s.profile.id).length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl text-forest">Your body map</h2>
          <div className="mt-5"><PersonalBodyMap items={allEvidenceRegions(s.profile.id)} /></div>
        </section>
      )}
      {resolved.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl text-forest">Resolved</h2>
          <ul className="mt-3 space-y-2">{resolved.map(({ c }) => <li key={c.id}><Link href={`/story/${c.id}`} className="link-underline">{c.title}</Link> <span className="text-sm text-ink-faint">· {fmt(c.updatedAt)}</span></li>)}</ul>
        </section>
      )}
      <section className="mt-14">
        <h2 className="font-display text-2xl text-forest">Explore a demo story</h2>
        <div className="mt-3"><ScenarioPicker scenarios={scenarios} signedIn /></div>
      </section>
    </div>
  );
}
