import { notFound, redirect } from "next/navigation";
import { getSession, HttpError } from "@/lib/server/session";
import { getBundle, getSchedule } from "@/lib/server/repo";
import { CheckinFlow } from "@/components/checkin/CheckinFlow";

export const dynamic = "force-dynamic";
export const metadata = { title: "Check-in" };

export default async function CheckinPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ schedule?: string }> }) {
  const { id } = await params;
  const { schedule } = await searchParams;
  const s = await getSession();
  if (!s) redirect("/today");
  let b;
  try {
    b = getBundle(s.profile.id, id);
    if (schedule) { const sch = getSchedule(s.profile.id, schedule); if (sch.concernId !== id) notFound(); }
  } catch (e) { if (e instanceof HttpError) notFound(); throw e; }
  const mgmt = b.evidence.filter((e) => e.kind === "management");
  const lastEnc = [...b.evidence].reverse().find((e) => e.kind === "encounter");
  const latestMgmt = lastEnc ? mgmt.filter((m) => b.relations.some((r) => r.fromId === m.id && r.toId === lastEnc.id)) : mgmt;
  const last = [...b.evidence].reverse().find((e) => e.kind === "checkin");
  return <CheckinFlow concernId={id} title={b.concern.title} scheduleId={schedule ?? null} management={(latestMgmt.length ? latestMgmt : mgmt).map((m) => String(m.content.text))} isLump={b.concern.template === "lump-swelling"} lastUpdate={last?.recordedAt ?? null} />;
}
