import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { getSession, HttpError, nowFor } from "@/lib/server/session";
import { getBundle } from "@/lib/server/repo";
import { buildHealthStory, parseExclude } from "@/lib/engine/summary";
import { HealthStoryView } from "@/components/summary/HealthStoryView";
import { PrintButton } from "@/components/summary/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reading mode", robots: { index: false } };

/** Physician reading mode: the patient hands over their device. Large type, no app chrome. */
export default async function ReadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ name?: string; birthYear?: string; questions?: string; exclude?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const s = await getSession();
  if (!s) redirect("/today");
  let b;
  try { b = getBundle(s.profile.id, id); } catch (e) { if (e instanceof HttpError) notFound(); throw e; }
  const story = buildHealthStory(b, { name: sp.name?.slice(0, 80) || null, birthYear: sp.birthYear?.slice(0, 4) || null, includeQuestions: sp.questions !== "0", exclude: parseExclude(sp.exclude) }, nowFor(s.user.id));
  return (
    <main id="main" className="mx-auto max-w-3xl px-6 py-8 md:py-14" data-testid="reader-mode">
      <div className="no-print mb-8 flex items-center justify-between gap-3 text-sm">
        <Link href={`/story/${id}/summary`} className="font-bold text-ink-soft link-underline">← Back to BodyStory</Link>
        <PrintButton />
      </div>
      <HealthStoryView story={story} reader />
    </main>
  );
}
