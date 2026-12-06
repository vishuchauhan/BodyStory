"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, FileText, GitCompareArrows, History, Pencil, Stethoscope, Eye, Lightbulb, Activity, HelpCircle, StickyNote } from "lucide-react";
import type { ConcernBundle, EvidenceRecord } from "@/lib/domain";
import { KIND_LABEL, VERIFICATION_LABEL } from "@/lib/domain";
import type { GapAnalysis } from "@/lib/engine/gaps";
import { api, Button, cx, inputCls, SourceBadge } from "@/components/ui";
import { describe, EDITABLE_FIELD, fmt } from "./describe";

const FILTERS = [
  { id: "all", label: "Everything", kinds: null },
  { id: "observations", label: "What I noticed", kinds: ["observation", "assumption", "context"] },
  { id: "visits", label: "Visits", kinds: ["encounter", "document"] },
  { id: "checkins", label: "Check-ins", kinds: ["checkin"] },
  { id: "questions", label: "Questions & notes", kinds: ["question", "note"] },
] as const;

const CHILD_KINDS = new Set(["assessment", "management", "recovery_expectation", "follow_up", "reassessment"]);
const ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  observation: Eye, assumption: Lightbulb, encounter: Stethoscope, checkin: Activity, document: FileText, question: HelpCircle, note: StickyNote, context: StickyNote,
};

export function Timeline({ bundle, analysis, highlight }: { bundle: ConcernBundle; analysis: GapAnalysis; highlight?: string | null }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [compare, setCompare] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const childIds = useMemo(() => new Set(bundle.evidence.filter((e) => CHILD_KINDS.has(e.kind) && bundle.relations.some((r) => r.fromId === e.id && ["assessed_during", "recommended_during", "expected_after", "follow_up_from"].includes(r.type))).map((e) => e.id)), [bundle]);
  const docIds = useMemo(() => new Set(bundle.evidence.filter((e) => e.kind === "document" && bundle.relations.some((r) => r.fromId === e.id && r.type === "supports")).map((e) => e.id)), [bundle]);
  const items = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter)!;
    return bundle.evidence
      .filter((e) => !childIds.has(e.id) && !docIds.has(e.id))
      .filter((e) => !f.kinds || (f.kinds as readonly string[]).includes(e.kind))
      .sort((a, b) => (b.occurredAt ?? b.recordedAt).localeCompare(a.occurredAt ?? a.recordedAt));
  }, [bundle, filter, childIds, docIds]);
  const comparable = (e: EvidenceRecord) => e.kind === "observation" || e.kind === "checkin";
  const toggleCompare = (id: string) => setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c.slice(-1), id]));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter timeline" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f.id} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id} className={cx("rounded-full px-4 py-1.5 text-sm font-bold ring-1 transition", filter === f.id ? "bg-forest text-ivory ring-forest" : "ring-line hover:bg-mint")}>{f.label}</button>
          ))}
        </div>
        <button onClick={() => { setComparing((c) => !c); setCompare([]); }} aria-pressed={comparing} className={cx("inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ring-1", comparing ? "bg-amber-soft ring-amber" : "ring-line hover:bg-mint")} data-testid="compare-toggle">
          <GitCompareArrows className="h-4 w-4" aria-hidden /> {comparing ? "Choose two updates" : "Compare"}
        </button>
      </div>

      <AnimatePresence>
        {comparing && compare.length === 2 && <Comparison a={bundle.evidence.find((e) => e.id === compare[0])!} b={bundle.evidence.find((e) => e.id === compare[1])!} />}
      </AnimatePresence>

      <ol className="relative space-y-4 before:absolute before:bottom-4 before:left-[1.15rem] before:top-4 before:w-px before:bg-line" aria-label="Story timeline">
        <AnimatePresence initial={false}>
          {items.map((e, i) => (
            <motion.li key={e.id} layout initial={{ opacity: 0, y: -14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: highlight === e.id ? 0.25 : Math.min(i * 0.03, 0.3) }} className="relative pl-12">
              <TimelineDot kind={e.kind} status={e.content.status as string | undefined} />
              <EventCard e={e} bundle={bundle} analysis={analysis} highlight={highlight === e.id}
                compareMode={comparing && comparable(e)} compareSelected={compare.includes(e.id)} onCompare={() => toggleCompare(e.id)} />
            </motion.li>
          ))}
        </AnimatePresence>
        {!items.length && <li className="pl-12 text-ink-faint">Nothing here yet.</li>}
      </ol>
    </div>
  );
}

function TimelineDot({ kind, status }: { kind: string; status?: string }) {
  const Icon = ICON[kind] ?? StickyNote;
  const tone = kind === "encounter" ? "bg-forest text-ivory" : kind === "assumption" ? "bg-terracotta/15 text-terracotta-deep ring-1 ring-terracotta/40" : kind === "checkin" ? (status === "worsening" ? "bg-amber text-white" : status === "improving" ? "bg-sage text-forest" : "bg-ivory-deep text-forest ring-1 ring-line") : "bg-mint text-forest ring-1 ring-sage";
  return <span className={cx("absolute left-0 top-4 grid h-9 w-9 place-items-center rounded-full", tone)} aria-hidden><Icon className="h-4 w-4" /></span>;
}

function EventCard({ e, bundle, analysis, highlight, compareMode, compareSelected, onCompare }: { e: EvidenceRecord; bundle: ConcernBundle; analysis: GapAnalysis; highlight: boolean; compareMode: boolean; compareSelected: boolean; onCompare: () => void }) {
  const [open, setOpen] = useState(highlight);
  const d = describe(e);
  const children = bundle.evidence.filter((x) => bundle.relations.some((r) => r.fromId === x.id && r.toId === e.id && ["assessed_during", "recommended_during", "expected_after", "follow_up_from", "supports"].includes(r.type)));
  const missing = analysis.information.filter((g) => g.encounterId === e.id);
  const conflict = analysis.recovery.conflicts.find((c) => c.evidenceId === e.id);
  const date = e.kind === "encounter" && typeof e.content.date === "string" ? fmt(e.content.date) : fmt(e.occurredAt ?? e.recordedAt);
  return (
    <article className={cx("rounded-[1.25rem] bg-paper ring-1 transition-shadow", highlight ? "ring-2 ring-terracotta shadow-[0_0_0_6px_rgb(199_123_101/0.12)]" : "ring-line", compareSelected && "ring-2 ring-amber")} data-testid={`event-${e.kind}`}>
      <div className="flex items-start gap-3 p-4 md:p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="eyebrow">{KIND_LABEL[e.kind]} · {date}</p>
            <SourceBadge source={e.sourceType} verification={e.verification} />
            {e.revisions > 0 && <span className="text-xs text-ink-faint">Edited</span>}
          </div>
          <h3 className={cx("mt-1.5 text-lg font-bold leading-snug", e.kind === "assumption" && "font-display text-xl italic font-normal text-terracotta-deep")}>{d.title}</h3>
          {d.body && <p className="mt-1 text-ink-soft">{d.body}</p>}
          {conflict && <p className="mt-2 rounded-xl bg-amber-soft px-3 py-2 text-sm text-[#5a4008]"><b>Mixed signals:</b> {conflict.explanation}</p>}

          {e.kind === "encounter" && (
            <div className="mt-3 space-y-1.5">
              {children.filter((c) => c.kind !== "document").map((c) => (
                <div key={c.id} className="flex flex-wrap items-baseline gap-x-2 text-[0.97rem]">
                  <span className="text-ink-faint">{KIND_LABEL[c.kind]}:</span>
                  <span className="font-bold">{String(c.content.text)}</span>
                  <SourceBadge source={c.sourceType} label={c.sourceType === "patient_recollection" ? "as you remember it" : "in document"} />
                </div>
              ))}
              {missing.filter((m) => !["date"].includes(m.field)).map((m) => (
                <div key={m.id} className="flex flex-wrap items-baseline gap-x-2 text-[0.97rem]">
                  <span className="text-ink-faint">{m.label}:</span>
                  <span className="rounded-md border border-dashed border-ink-faint/50 px-2 text-sm text-ink-faint" data-testid="not-available">Not available</span>
                </div>
              ))}
              {children.filter((c) => c.kind === "document").map((c) => (
                <a key={c.id} href={`/api/documents/${c.documentId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-forest link-underline"><FileText className="h-4 w-4" /> {String(c.content.filename)} (original)</a>
              ))}
            </div>
          )}
        </div>
        {compareMode ? (
          <button onClick={onCompare} aria-pressed={compareSelected} className={cx("rounded-full px-3 py-1.5 text-sm font-bold ring-1", compareSelected ? "bg-amber text-white ring-amber" : "ring-line")}>{compareSelected ? "Selected" : "Select"}</button>
        ) : (
          <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Hide details" : "Show details and source"} className="rounded-full p-2 text-ink-faint hover:bg-mint hover:text-forest"><ChevronDown className={cx("h-5 w-5 transition", open && "rotate-180")} /></button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && !compareMode && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <Details e={e} d={d} />
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

function Details({ e, d }: { e: EvidenceRecord; d: ReturnType<typeof describe> }) {
  const router = useRouter();
  const field = EDITABLE_FIELD[e.kind];
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(field ? String(e.content[field] ?? "") : "");
  const [reason, setReason] = useState("");
  const [history, setHistory] = useState<{ revised_at: string; previous_content: string; reason: string | null }[] | null>(null);
  const save = async () => {
    await api(`/api/evidence/${e.id}`, { method: "PATCH", json: { content: { [field!]: value }, reason: reason || null } });
    setEditing(false);
    router.refresh();
  };
  return (
    <div className="space-y-4 border-t border-line/70 px-5 pb-5 pt-4 text-sm">
      {d.details.length > 0 && (
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">{d.details.map(([k, v]) => <div key={k}><dt className="text-ink-faint">{k}</dt><dd className="font-bold capitalize-first">{v}</dd></div>)}</dl>
      )}
      {e.originalText && (
        <div>
          <p className="text-ink-faint">In your own words</p>
          <blockquote className="mt-1 border-l-2 border-sage pl-3 italic text-ink-soft">“{e.originalText.length > 600 ? e.originalText.slice(0, 600) + "…" : e.originalText}”</blockquote>
        </div>
      )}
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-ink-faint">
        <span>Source: <b className="text-charcoal">{e.author}</b></span>
        <span>Status: <b className="text-charcoal">{VERIFICATION_LABEL[e.verification]}</b></span>
        <span>Recorded: <b className="text-charcoal">{fmt(e.recordedAt, true)}</b></span>
        {e.uncertainty && <span>Uncertainty: <b className="text-charcoal">{e.uncertainty}</b></span>}
        {e.synthetic && <span className="font-bold text-terracotta-deep">Synthetic demo</span>}
      </div>
      {field && !editing && (
        <div className="flex flex-wrap gap-3">
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}><Pencil className="h-3.5 w-3.5" /> Correct this</Button>
          {e.revisions > 0 && <Button size="sm" variant="ghost" onClick={async () => setHistory((await api<{ revisions: typeof history }>(`/api/evidence/${e.id}`)).revisions)}><History className="h-3.5 w-3.5" /> Revision history</Button>}
        </div>
      )}
      {editing && (
        <div className="space-y-2 rounded-xl bg-ivory p-3">
          <label className="block font-bold" htmlFor={`edit-${e.id}`}>Corrected wording</label>
          <input id={`edit-${e.id}`} className={inputCls} value={value} onChange={(x) => setValue(x.target.value)} />
          <input aria-label="Reason for the correction (optional)" className={inputCls} value={reason} onChange={(x) => setReason(x.target.value)} placeholder="Why the change? (optional)" />
          <p className="text-xs text-ink-faint">The previous version is kept in the revision history.</p>
          <div className="flex gap-2"><Button size="sm" onClick={save} disabled={!value.trim()}>Save correction</Button><Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button></div>
        </div>
      )}
      {history && (
        <ul className="space-y-1 text-ink-soft">{history.map((h) => <li key={h.revised_at}>{fmt(h.revised_at, true)}: was “{String(JSON.parse(h.previous_content)[field!] ?? "")}”{h.reason ? ` — ${h.reason}` : ""}</li>)}</ul>
      )}
    </div>
  );
}

function Comparison({ a, b }: { a: EvidenceRecord; b: EvidenceRecord }) {
  const [x, y] = [a, b].sort((p, q) => (p.occurredAt ?? p.recordedAt).localeCompare(q.occurredAt ?? q.recordedAt));
  const dx = describe(x), dy = describe(y);
  const days = Math.round((new Date(y.occurredAt ?? y.recordedAt).getTime() - new Date(x.occurredAt ?? x.recordedAt).getTime()) / 864e5);
  const keys = [...new Set([...dx.details.map((d) => d[0]), ...dy.details.map((d) => d[0])])];
  return (
    <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mb-6 overflow-hidden rounded-[1.5rem] bg-amber-soft/60 ring-1 ring-amber/60" aria-label="Comparison" data-testid="comparison">
      <div className="p-5">
        <p className="eyebrow">Side by side · {days} day{days === 1 ? "" : "s"} apart</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {[[x, dx], [y, dy]].map(([e, d]) => {
            const ev = e as EvidenceRecord, de = d as ReturnType<typeof describe>;
            return (
              <div key={ev.id} className="rounded-xl bg-paper p-4">
                <p className="text-xs text-ink-faint">{KIND_LABEL[ev.kind]} · {fmt(ev.occurredAt ?? ev.recordedAt)}</p>
                <p className="mt-1 font-bold">{de.title}</p>
                {de.body && <p className="text-sm text-ink-soft">{de.body}</p>}
              </div>
            );
          })}
        </div>
        {keys.length > 0 && (
          <table className="mt-4 w-full text-sm">
            <tbody>{keys.map((k) => { const v1 = dx.details.find((d) => d[0] === k)?.[1] ?? "—"; const v2 = dy.details.find((d) => d[0] === k)?.[1] ?? "—"; return <tr key={k} className="border-t border-amber/30"><th className="py-1.5 pr-3 text-left font-normal text-ink-faint">{k}</th><td className="py-1.5">{v1}</td><td className={cx("py-1.5", v1 !== v2 && "font-bold")}>{v2}</td></tr>; })}</tbody>
          </table>
        )}
        <p className="mt-3 text-xs text-ink-faint">Both entries are your own reports. Differences are shown as written — BodyStory doesn&apos;t interpret what they mean medically.</p>
      </div>
    </motion.section>
  );
}
