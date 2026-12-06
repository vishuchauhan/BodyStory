import { notFound, redirect } from "next/navigation";
import { getSession, HttpError, nowFor } from "@/lib/server/session";
import { getConcern, listKnownFacilities } from "@/lib/server/repo";
import { VisitCapture } from "@/components/visit/VisitCapture";

export const dynamic = "force-dynamic";
export const metadata = { title: "Capture my visit" };

export default async function VisitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getSession();
  if (!s) redirect("/today");
  let c;
  try { c = getConcern(s.profile.id, id); } catch (e) { if (e instanceof HttpError) notFound(); throw e; }
  return <VisitCapture concernId={c.id} concernTitle={c.title} today={nowFor(s.user.id).toISOString().slice(0, 10)} knownClinics={listKnownFacilities(s.profile.id)} />;
}
