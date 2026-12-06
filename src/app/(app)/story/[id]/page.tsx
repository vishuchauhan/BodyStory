import { notFound, redirect } from "next/navigation";
import { getSession, HttpError, nowFor } from "@/lib/server/session";
import { getBundle, linkedConcerns, listConcerns } from "@/lib/server/repo";
import { analyze } from "@/lib/engine/gaps";
import { StoryWorkspace } from "@/components/story/StoryWorkspace";
import { suggestPhysicianQuestions } from "@/lib/content/physician-questions";

export const dynamic = "force-dynamic";

export default async function StoryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; highlight?: string; tab?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const s = await getSession();
  if (!s) redirect("/today");
  let bundle;
  try { bundle = getBundle(s.profile.id, id); } catch (e) { if (e instanceof HttpError) notFound(); throw e; }
  const now = nowFor(s.user.id);
  const tab = sp.tab === "gaps" || sp.tab === "map" || sp.tab === "questions" ? sp.tab : "timeline";
  const analysis = analyze(bundle, now);
  return <StoryWorkspace bundle={bundle} analysis={analysis} suggestions={suggestPhysicianQuestions(bundle, analysis)} links={linkedConcerns(s.profile.id, id)} others={listConcerns(s.profile.id).map((c) => ({ id: c.id, title: c.title }))} isNew={sp.new === "1"} highlight={sp.highlight ?? null} initialTab={tab} now={now.toISOString()} />;
}
