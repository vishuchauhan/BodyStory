import { getSession, nowFor } from "@/lib/server/session";
import { allEvidenceRegions, getBundle, listArchivedConcerns, listConcerns } from "@/lib/server/repo";
import { plantFor } from "@/lib/engine/garden";
import { SCENARIOS } from "@/lib/server/seed";
import { SpaceInvite } from "@/components/shell/SpaceInvite";
import { PersonalBodyMap } from "@/components/home/PersonalBodyMap";
import { ScenarioPicker } from "@/components/home/ScenarioPicker";
import { Garden } from "@/components/garden/Garden";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Health Garden" };

export default async function GardenPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  const s = await getSession();
  if (!s) return <SpaceInvite title="Your garden starts with one story." />;
  const now = nowFor(s.user.id);
  const plants = listConcerns(s.profile.id).map((c) => plantFor(getBundle(s.profile.id, c.id), now));
  const archived = listArchivedConcerns(s.profile.id).map((c) => plantFor(getBundle(s.profile.id, c.id), now));
  const regions = allEvidenceRegions(s.profile.id);
  const scenarios = Object.entries(SCENARIOS).map(([key, v]) => ({ key, title: v.title, blurb: v.blurb }));
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-12">
      <p className="eyebrow">My Health Garden{s.profile.relationship !== "self" ? ` · ${s.profile.name}` : ""}</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">Every story, growing in one place.</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">Each plant is one health story. It grows a little each time you save an observation, a visit, a check-in or a document.</p>
      <Garden plants={plants} archived={archived} initialView={view === "list" ? "list" : "garden"} />
      {regions.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-3xl text-forest">Your body map</h2>
          <div className="mt-5"><PersonalBodyMap items={regions} /></div>
        </section>
      )}
      <section className="mt-14">
        <h2 className="font-display text-2xl text-forest">Explore a demo story</h2>
        <div className="mt-3"><ScenarioPicker scenarios={scenarios} signedIn /></div>
      </section>
    </div>
  );
}
