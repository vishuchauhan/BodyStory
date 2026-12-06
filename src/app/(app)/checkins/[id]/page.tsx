import { notFound, redirect } from "next/navigation";
import { getSession, HttpError } from "@/lib/server/session";
import { getSchedule } from "@/lib/server/repo";

export const dynamic = "force-dynamic";

export default async function ScheduleRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getSession();
  if (!s) redirect("/today");
  let sch;
  try { sch = getSchedule(s.profile.id, id); } catch (e) { if (e instanceof HttpError) notFound(); throw e; }
  redirect(`/story/${sch.concernId}/checkin?schedule=${sch.id}`);
}
