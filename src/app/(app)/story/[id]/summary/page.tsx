import { notFound, redirect } from "next/navigation";
import { getSession, HttpError, nowFor } from "@/lib/server/session";
import { getBundle } from "@/lib/server/repo";
import { buildHealthStory } from "@/lib/engine/summary";
import { db } from "@/lib/server/db";
import { SummaryStudio, type ShareRow } from "@/components/summary/SummaryStudio";

export const dynamic = "force-dynamic";
export const metadata = { title: "My 60-Second Health Story" };

export default async function SummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getSession();
  if (!s) redirect("/today");
  let b;
  try { b = getBundle(s.profile.id, id); } catch (e) { if (e instanceof HttpError) notFound(); throw e; }
  const story = buildHealthStory(b, {}, nowFor(s.user.id));
  const shares = db().prepare(`SELECT id, created_at as createdAt, expires_at as expiresAt, revoked_at as revokedAt, view_count as viewCount FROM share_links WHERE concern_id = ? AND profile_id = ? ORDER BY created_at DESC`).all(id, s.profile.id).map((r) => ({ ...r })) as unknown as ShareRow[];
  return <SummaryStudio concernId={id} story={story} defaultName={s.profile.name} shares={shares} />;
}
