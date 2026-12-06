import { AppShell } from "@/components/shell/AppShell";
import { devToolsEnabled, getSession, nowFor, timeOffset } from "@/lib/server/session";
import { listSchedules } from "@/lib/server/repo";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  const due = s ? listSchedules(s.profile.id).filter((x) => x.status === "scheduled" && new Date(x.dueAt) <= nowFor(s.user.id)).length : 0;
  return (
    <AppShell info={{ signedIn: !!s, profileName: s?.profile.name ?? null, isSelf: s?.profile.relationship === "self", devTools: devToolsEnabled(), simulatedOffsetDays: s ? timeOffset(s.user.id) / 864e5 : 0, dueCount: due }}>
      {children}
    </AppShell>
  );
}
