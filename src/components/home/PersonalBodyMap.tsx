"use client";
import { useState } from "react";
import Link from "next/link";
import { BodyFigure } from "@/components/anatomy/BodyFigure";
import type { LayerId, RegionId, View } from "@/lib/anatomy-types";
import { REGIONS } from "@/lib/content/regions";
import { cx } from "@/components/ui";

const SKIN: Record<LayerId, boolean> = { skin: true, muscles: false, skeleton: false, lymphatic: false, vessels: false, organs: false };

/** A neutral map of where the person has recorded changes. Markers are never coloured by severity. */
export function PersonalBodyMap({ items }: { items: { id: string; title: string; region: RegionId }[] }) {
  const backOnly = (r: RegionId) => !REGIONS[r]?.views.includes("front");
  const [view, setView] = useState<View>(items.length && items.every((i) => backOnly(i.region)) ? "back" : "front");
  const [sel, setSel] = useState<RegionId | null>(null);
  const visible = items.filter((i) => REGIONS[i.region]?.views.includes(view));
  const listed = sel ? items.filter((i) => i.region === sel) : items;
  return (
    <div className="grid items-start gap-6 sm:grid-cols-[220px_1fr]" data-testid="body-map">
      <div className="rounded-[1.5rem] bg-paper p-3 ring-1 ring-line">
        <div className="mb-2 flex justify-center gap-1 text-sm" role="group" aria-label="View">
          {(["front", "back"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={cx("rounded-full px-3 py-1 font-bold capitalize", view === v ? "bg-forest text-ivory" : "text-ink-soft hover:bg-mint")}>{v}</button>
          ))}
        </div>
        <BodyFigure view={view} layers={SKIN} markers={visible.map((i) => ({ region: i.region, label: i.title }))} selected={sel} onSelect={(r) => setSel(sel === r ? null : r)} className="mx-auto h-[360px] w-auto" title={`Your body map, ${view} view, with ${visible.length} marked area${visible.length === 1 ? "" : "s"}`} />
      </div>
      <div>
        <p className="text-sm text-ink-faint">{sel ? <>Showing {REGIONS[sel]?.shortName}. <button className="font-bold link-underline" onClick={() => setSel(null)}>Show all</button></> : "Markers show where you've recorded something — they don't indicate seriousness."}</p>
        <ul className="mt-3 space-y-2">
          {listed.map((i) => (
            <li key={i.id}><Link href={`/story/${i.id}`} className="flex items-center justify-between rounded-xl bg-paper px-4 py-3 ring-1 ring-line hover:ring-forest/40"><span className="font-bold">{i.title}</span><span className="text-sm text-ink-faint">{REGIONS[i.region]?.shortName}</span></Link></li>
          ))}
          {!listed.length && <li className="text-ink-faint">Nothing recorded here.</li>}
        </ul>
      </div>
    </div>
  );
}
