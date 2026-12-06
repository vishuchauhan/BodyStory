import { getSession, devToolsEnabled, timeOffset } from "@/lib/server/session";
import { aiEngine } from "@/lib/ai/service";
import { SCENARIOS } from "@/lib/server/seed";
import { ProfileSettings } from "@/components/profile/ProfileSettings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const s = await getSession();
  return (
    <ProfileSettings
      session={s ? { userName: s.user.displayName, activeId: s.profile.id, profiles: s.profiles.map((p) => ({ id: p.id, name: p.name, relationship: p.relationship, authority: p.authority })) } : null}
      engine={aiEngine()}
      devTools={devToolsEnabled()}
      offsetDays={s ? timeOffset(s.user.id) / 864e5 : 0}
      scenarios={Object.entries(SCENARIOS).map(([key, v]) => ({ key, title: v.title, blurb: v.blurb }))}
    />
  );
}
