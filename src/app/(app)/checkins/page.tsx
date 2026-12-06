import Link from "next/link";
import { getSession, nowFor } from "@/lib/server/session";
import { listSchedules } from "@/lib/server/repo";
import { SpaceInvite } from "@/components/shell/SpaceInvite";
import { NotificationOptIn } from "@/components/shell/NotificationOptIn";
import { ScheduleActions } from "@/components/checkin/ScheduleActions";
import { fmt } from "@/components/story/describe";
import { RESPONSIBILITY_NOTE } from "@/lib/content/education";

export const dynamic = "force-dynamic";
export const metadata = { title: "Check-ins" };

export default async function CheckinsPage() {
  const s = await getSession();
  if (!s) return <SpaceInvite title="Check-ins keep track of how things change." />;
  const now = nowFor(s.user.id);
  const all = listSchedules(s.profile.id);
  const due = all.filter((x) => x.status === "scheduled" && new Date(x.dueAt) <= now);
  const upcoming = all.filter((x) => x.status === "scheduled" && new Date(x.dueAt) > now);
  const done = all.filter((x) => x.status !== "scheduled").sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? "")).slice(0, 8);
  return (
    <div className="mx-auto max-w-4xl px-5 pt-8 md:px-8 md:pt-12">
      <p className="eyebrow">Check-ins</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">How are things going?</h1>
      <p className="mt-3 max-w-2xl text-lg text-ink-soft">Quick updates that build a clear picture over time. {RESPONSIBILITY_NOTE}</p>
      <div className="mt-6"><NotificationOptIn /></div>
      <section className="mt-10">
        <h2 className="font-display text-2xl text-forest">Ready now</h2>
        {due.length ? (
          <ul className="mt-4 space-y-3">{due.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] bg-paper p-5 ring-2 ring-terracotta/50" data-testid="due-checkin">
              <div>
                <p className="text-lg font-bold">{x.concernTitle}</p>
                <p className="text-sm text-ink-faint">Due {fmt(x.dueAt)} · {x.basis === "clinician_instruction" ? "based on your recorded follow-up instruction" : "a reminder you chose"}</p>
              </div>
              <div className="flex items-center gap-3"><ScheduleActions id={x.id} /><Link href={`/story/${x.concernId}/checkin?schedule=${x.id}`} className="rounded-full bg-forest px-5 py-2.5 font-bold text-ivory" data-testid="start-checkin">Start check-in</Link></div>
            </li>
          ))}</ul>
        ) : <p className="mt-3 text-ink-faint">Nothing due right now.</p>}
      </section>
      <section className="mt-10">
        <h2 className="font-display text-2xl text-forest">Coming up</h2>
        {upcoming.length ? (
          <ul className="mt-4 divide-y divide-line rounded-[1.5rem] bg-paper ring-1 ring-line">{upcoming.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div><p className="font-bold">{x.concernTitle}</p><p className="text-sm text-ink-faint">{x.basis === "clinician_instruction" ? "Based on your recorded follow-up instruction" : "Your own reminder"}</p></div>
              <p className="text-sm font-bold">{fmt(x.dueAt)}</p>
            </li>
          ))}</ul>
        ) : <p className="mt-3 text-ink-faint">No check-ins scheduled. You can add one from any story.</p>}
      </section>
      {done.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl text-forest">Recently completed</h2>
          <ul className="mt-3 space-y-1 text-sm text-ink-soft">{done.map((x) => <li key={x.id}>{x.concernTitle} — {x.status === "dismissed" ? "dismissed" : "completed"} {fmt(x.completedAt)}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
