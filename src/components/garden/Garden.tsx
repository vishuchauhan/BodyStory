"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck2, Info, LayoutGrid, List, Plus } from "lucide-react";
import { GARDEN_NOTE, STAGE_LABEL, type GardenPlant } from "@/lib/engine/garden";
import { api, cx, SyntheticBadge } from "@/components/ui";
import { fmt } from "@/components/story/describe";
import { Plant } from "./Plant";

export function Garden({ plants, archived, initialView }: { plants: GardenPlant[]; archived: GardenPlant[]; initialView: "garden" | "list" }) {
  const [view, setView] = useState(initialView);
  const router = useRouter();
  const reopen = async (id: string) => { await api(`/api/concerns/${id}`, { method: "PATCH", json: { status: "active" } }); router.refresh(); };
  return (
    <div data-testid="health-garden">
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-start gap-2 rounded-2xl bg-mint/70 px-4 py-2.5 text-sm text-forest ring-1 ring-sage/60" data-testid="garden-note"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{GARDEN_NOTE}</p>
        <div role="group" aria-label="View" className="inline-flex rounded-full bg-paper p-1 ring-1 ring-line">
          {(["garden", "list"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cx("inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold", view === v ? "bg-forest text-ivory" : "text-ink-soft hover:text-forest")}>
              {v === "garden" ? <LayoutGrid className="h-4 w-4" aria-hidden /> : <List className="h-4 w-4" aria-hidden />}{v === "garden" ? "Garden" : "List"}
            </button>
          ))}
        </div>
      </div>

      {plants.length === 0 ? (
        <div className="mt-8 rounded-[1.75rem] bg-paper p-8 text-center ring-1 ring-line">
          <Plant variant="leafy" stage={1} className="mx-auto h-40 w-36" />
          <p className="mt-3 font-display text-2xl text-forest">Your garden is ready for its first story.</p>
          <p className="mt-1 text-ink-soft">When you save something you&apos;ve noticed, a sprout appears here.</p>
          <Link href="/notice" className="mt-5 inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 font-bold text-white"><Plus className="h-4 w-4" />Tell me what&apos;s happening</Link>
        </div>
      ) : view === "garden" ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="garden-grid">
          {plants.map((p) => <PlantCard key={p.id} p={p} />)}
        </ul>
      ) : (
        <ListView plants={plants} />
      )}

      {archived.length > 0 && (
        <section className="mt-14" aria-labelledby="archived-h">
          <h2 id="archived-h" className="font-display text-2xl text-forest">Archived stories</h2>
          <p className="mt-1 text-sm text-ink-soft">Archived plants rest here. Nothing is deleted — reopen any story whenever you need it.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {archived.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-paper p-3 ring-1 ring-line">
                <Plant variant={p.variant} stage={p.stage} className="h-16 w-14 shrink-0 opacity-70" />
                <div className="min-w-0 flex-1">
                  <Link href={`/story/${p.id}`} className="font-bold text-forest link-underline">{p.title}</Link>
                  <p className="text-xs text-ink-faint">{p.events} saved event{p.events === 1 ? "" : "s"}</p>
                </div>
                <button type="button" onClick={() => reopen(p.id)} className="rounded-full px-3 py-1.5 text-sm font-bold text-forest ring-1 ring-line hover:bg-mint">Reopen</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function nextLabel(p: GardenPlant) {
  if (!p.nextCheckin) return "No check-in scheduled";
  return `${p.nextCheckin.due ? "Check-in due" : `Next check-in ${fmt(p.nextCheckin.dueAt)}`}${p.nextCheckin.clinician ? " (from your clinician's instruction)" : ""}`;
}

function PlantCard({ p }: { p: GardenPlant }) {
  const action = p.nextCheckin?.due
    ? { href: `/story/${p.id}/checkin?schedule=${p.nextCheckin.id}`, label: "Check in" }
    : { href: `/notice?story=${p.id}`, label: "Add an update" };
  return (
    <li className="flex flex-col rounded-[1.75rem] bg-paper p-5 ring-1 ring-line" data-testid="garden-plant" data-stage={p.stage}>
      <div className="flex items-start justify-between gap-2">
        <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-bold text-forest ring-1 ring-sage">{STAGE_LABEL[p.stage]}</span>
        <span className="flex gap-1.5">{p.synthetic && <SyntheticBadge />}{p.status === "resolved" && <span className="rounded-full bg-ivory-deep px-2.5 py-0.5 text-xs font-bold text-ink-soft">Resolved</span>}</span>
      </div>
      <Link href={`/story/${p.id}`} className="group mt-1 block rounded-2xl bg-gradient-to-b from-ivory to-mint/50">
        <Plant variant={p.variant} stage={p.stage} className="mx-auto h-48 w-40 transition-transform duration-500 motion-safe:group-hover:-translate-y-1" label={`${p.title}: ${STAGE_LABEL[p.stage].toLowerCase()} plant, ${p.events} saved events`} />
      </Link>
      <h2 className="mt-3 font-display text-2xl leading-tight text-forest"><Link href={`/story/${p.id}`} className="hover:underline">{p.title}</Link></h2>
      <dl className="mt-2 space-y-1 text-sm text-ink-soft">
        <div className="flex gap-1.5"><dt className="sr-only">Latest event</dt><dd>{p.latest ? `${p.latest.label} · ${fmt(p.latest.at)}` : "Nothing saved yet"}</dd></div>
        <div className="flex gap-1.5"><dt className="sr-only">Next check-in</dt><dd className={cx(p.nextCheckin?.due && "font-bold text-terracotta-deep")}><CalendarCheck2 className="mr-1 inline h-3.5 w-3.5" aria-hidden />{nextLabel(p)}</dd></div>
        <div><dt className="sr-only">Saved events</dt><dd>{p.events} saved event{p.events === 1 ? "" : "s"}</dd></div>
      </dl>
      <Link href={action.href} className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-sm font-bold text-ivory hover:bg-forest-soft">{action.label}</Link>
    </li>
  );
}

function ListView({ plants }: { plants: GardenPlant[] }) {
  return (
    <div className="mt-8 overflow-x-auto rounded-[1.5rem] bg-paper ring-1 ring-line">
      <table className="w-full text-left text-sm" data-testid="garden-list">
        <caption className="sr-only">Your health stories</caption>
        <thead className="border-b border-line text-xs uppercase tracking-wide text-ink-faint">
          <tr><th scope="col" className="px-4 py-3">Story</th><th scope="col" className="px-4 py-3">Growth</th><th scope="col" className="px-4 py-3">Latest</th><th scope="col" className="px-4 py-3">Next check-in</th><th scope="col" className="px-4 py-3">Events</th></tr>
        </thead>
        <tbody>
          {plants.map((p) => (
            <tr key={p.id} className="border-b border-line/60 last:border-0">
              <th scope="row" className="px-4 py-3 font-bold"><Link href={`/story/${p.id}`} className="text-forest link-underline">{p.title}</Link></th>
              <td className="px-4 py-3">{STAGE_LABEL[p.stage]}</td>
              <td className="px-4 py-3">{p.latest ? `${p.latest.label}, ${fmt(p.latest.at)}` : "—"}</td>
              <td className="px-4 py-3">{nextLabel(p)}</td>
              <td className="px-4 py-3">{p.events}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
