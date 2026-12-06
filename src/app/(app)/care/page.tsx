import type { Metadata } from "next";
import { getSession, HttpError, nowFor } from "@/lib/server/session";
import { getBundle } from "@/lib/server/repo";
import { analyze } from "@/lib/engine/gaps";
import { CareFinder } from "@/components/care/CareFinder";
import type { CareLevel, SafetyGuidance } from "@/lib/content/education";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Find appropriate care" };
const LEVELS = ["emergency", "prompt", "scheduled", "follow-up"] as const;

export default async function CarePage({ searchParams }: { searchParams: Promise<{ level?: string; story?: string }> }) {
  const sp = await searchParams;
  const s = await getSession();
  let story: { id: string; title: string } | null = null;
  let guidance: SafetyGuidance[] = [];
  let priorVisits: { facilityName: string | null; facilityAddress: string | null; providerType: string | null; followUpContact: string | null; date: string | null }[] = [];
  if (s && sp.story) {
    try {
      const b = getBundle(s.profile.id, sp.story);
      story = { id: b.concern.id, title: b.concern.title };
      guidance = analyze(b, nowFor(s.user.id)).safety;
      priorVisits = b.evidence.filter((e) => e.kind === "encounter").reverse().map((e) => {
        const c = e.content as Record<string, string | null>;
        return { facilityName: c.facilityName ?? null, facilityAddress: c.facilityAddress ?? null, providerType: c.providerType ?? null, followUpContact: c.followUpContact ?? null, date: c.date ?? null };
      });
    } catch (e) { if (!(e instanceof HttpError)) throw e; }
  }
  const level = (LEVELS as readonly string[]).includes(sp.level ?? "") ? (sp.level as CareLevel) : null;
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-12">
      <p className="eyebrow">Find appropriate care{story ? ` · ${story.title}` : ""}</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">Where should I go?</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">Choose the kind of care that fits, then find somewhere nearby. BodyStory can&apos;t tell you what&apos;s wrong — if in doubt, pick the more urgent option.</p>
      <CareFinder initialLevel={level} story={story} guidance={guidance} priorVisits={priorVisits} placesEnabled={!!process.env.GOOGLE_PLACES_API_KEY} />
    </div>
  );
}
