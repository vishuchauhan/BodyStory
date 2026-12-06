import { notFound } from "next/navigation";
import { devToolsEnabled, getSession, nowFor } from "@/lib/server/session";
import { getBundle, listConcerns } from "@/lib/server/repo";
import { plantFor } from "@/lib/engine/garden";
import { GardenDemo } from "@/components/garden/GardenDemo";
import { SpaceInvite } from "@/components/shell/SpaceInvite";

export const dynamic = "force-dynamic";
export const metadata = { title: "Garden demo (development)" };

// DEVELOPMENT-ONLY: seed the synthetic demo patients and advance their stories to watch plants grow.
export default async function GardenDemoPage() {
  if (!devToolsEnabled()) notFound();
  const s = await getSession();
  if (!s) return <SpaceInvite title="Create a private space to try the garden demo." />;
  const now = nowFor(s.user.id);
  const demos = s.profiles.filter((p) => p.relationship === "demo").map((p) => {
    const c = listConcerns(p.id).find((x) => x.scenario?.startsWith("demo:"));
    return { profileId: p.id, name: p.name, active: p.id === s.profile.id, plant: c ? plantFor(getBundle(p.id, c.id), now) : null };
  });
  return <GardenDemo demos={demos} />;
}
