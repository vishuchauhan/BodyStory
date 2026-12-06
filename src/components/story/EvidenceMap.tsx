"use client";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import type { ConcernBundle, EvidenceRecord } from "@/lib/domain";
import { KIND_LABEL, SOURCE_LABEL, VERIFICATION_LABEL } from "@/lib/domain";
import type { GapAnalysis } from "@/lib/engine/gaps";
import { cx, SourceBadge } from "@/components/ui";
import { describe, fmt } from "./describe";

const LANES = [
  { id: "noticed", label: "What you noticed", kinds: ["observation", "assumption", "context"] },
  { id: "visits", label: "Visits & documents", kinds: ["encounter", "document"] },
  { id: "advice", label: "What was recommended", kinds: ["assessment", "management", "recovery_expectation", "follow_up", "reassessment"] },
  { id: "updates", label: "Your updates", kinds: ["checkin", "note"] },
  { id: "open", label: "Questions & missing", kinds: ["question"] },
] as const;
const REL_LABEL: Record<string, string> = {
  discusses: "discussed", assessed_during: "assessed during", recommended_during: "recommended during", expected_after: "expected after",
  follow_up_from: "follow-up from", follows: "follows", differs_from: "differs from", supports: "supports", about: "about", interprets: "interprets",
};

interface Node { id: string; lane: number; col: number; row: number; label: string; e?: EvidenceRecord; missing?: { label: string; detail: string; encounterId?: string } }

export function EvidenceMap({ bundle, analysis }: { bundle: ConcernBundle; analysis: GapAnalysis }) {
  const [sel, setSel] = useState<string | null>(null);
  const { nodes, cols } = useMemo(() => {
    const ev = [...bundle.evidence].sort((a, b) => (a.occurredAt ?? a.recordedAt).localeCompare(b.occurredAt ?? b.recordedAt));
    const parentOf = new Map<string, string>();
    for (const r of bundle.relations) if (["assessed_during", "recommended_during", "expected_after", "follow_up_from", "supports"].includes(r.type)) parentOf.set(r.fromId, r.toId);
    const colOf = new Map<string, number>();
    let col = -1;
    let lastKey = "";
    for (const e of ev) {
      if (parentOf.has(e.id)) continue;
      const key = (e.occurredAt ?? e.recordedAt).slice(0, 10) + (e.kind === "encounter" ? e.id : "");
      if (key !== lastKey || e.kind === "encounter") { col++; lastKey = key; }
      colOf.set(e.id, col);
    }
    for (const e of ev) if (parentOf.has(e.id)) colOf.set(e.id, colOf.get(parentOf.get(e.id)!) ?? 0);
    const rows = new Map<string, number>();
    const out: Node[] = ev.map((e) => {
      const lane = LANES.findIndex((l) => (l.kinds as readonly string[]).includes(e.kind));
      const c = colOf.get(e.id) ?? 0;
      const k = `${lane}:${c}`;
      const row = rows.get(k) ?? 0;
      rows.set(k, row + 1);
      const d = describe(e);
      return { id: e.id, lane: Math.max(0, lane), col: c, row, label: d.title.length > 34 ? d.title.slice(0, 32) + "…" : d.title, e };
    });
    for (const g of analysis.information.filter((x) => x.encounterId && x.importance === "important").slice(0, 8)) {
      const c = colOf.get(g.encounterId!) ?? 0;
      const k = `4:${c}`;
      const row = rows.get(k) ?? 0;
      rows.set(k, row + 1);
      out.push({ id: `gap:${g.id}`, lane: 4, col: c, row, label: `${g.label}: not available`, missing: { label: g.label, detail: g.detail, encounterId: g.encounterId } });
    }
    return { nodes: out, cols: col + 1 };
  }, [bundle, analysis]);

  const COLW = 210, LANEH = 118, ROWH = 34, LEFT = 150;
  const pos = (n: Node) => ({ x: LEFT + n.col * COLW + 20, y: 30 + n.lane * LANEH + n.row * ROWH });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = [
    ...bundle.relations.filter((r) => byId.has(r.fromId) && byId.has(r.toId)).map((r) => ({ from: r.fromId, to: r.toId, type: r.type })),
    ...nodes.filter((n) => n.missing?.encounterId).map((n) => ({ from: n.id, to: n.missing!.encounterId!, type: "missing" })),
  ];
  const W = LEFT + Math.max(1, cols) * COLW + 40, H = 30 + LANES.length * LANEH;
  const active = sel ? byId.get(sel) : null;
  const linked = new Set(sel ? edges.filter((e) => e.from === sel || e.to === sel).flatMap((e) => [e.from, e.to]) : []);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]" data-testid="evidence-map">
      <div className="overflow-x-auto rounded-[1.5rem] bg-paper ring-1 ring-line">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block" role="group" aria-label="Evidence map: where each piece of information came from and how it connects">
          {LANES.map((l, i) => (
            <g key={l.id}>
              <rect x={0} y={i * LANEH + 14} width={W} height={LANEH} fill={i % 2 ? "#FBFAF5" : "#F4F3EA"} />
              <text x={16} y={i * LANEH + 40} fontSize="12" fontWeight="700" fill="#6B7773" style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}>{l.label}</text>
            </g>
          ))}
          {edges.map((e, i) => {
            const a = pos(byId.get(e.from)!), b = pos(byId.get(e.to)!);
            const on = sel && (e.from === sel || e.to === sel);
            const ax = a.x + 80, ay = a.y + 12, bx = b.x + 80, by = b.y + 12;
            return <path key={i} d={`M${ax},${ay} C${ax},${(ay + by) / 2} ${bx},${(ay + by) / 2} ${bx},${by}`} fill="none" stroke={e.type === "missing" ? "#D9A441" : on ? "#173B34" : "#A9C3AF"} strokeWidth={on ? 2 : 1.2} strokeDasharray={e.type === "missing" ? "4 4" : undefined} opacity={sel && !on ? 0.25 : 0.9} />;
          })}
          {nodes.map((n, i) => {
            const p = pos(n);
            const isSel = sel === n.id, dim = sel && !isSel && !linked.has(n.id);
            const fill = n.missing ? "#FBFAF5" : n.e?.sourceType === "clinical_document" ? "#FFFFFF" : n.e?.sourceType === "patient_recollection" ? "#F6EAD0" : "#E4EFE7";
            return (
              <motion.g key={n.id} initial={{ opacity: 0 }} animate={{ opacity: dim ? 0.35 : 1 }} transition={{ delay: i * 0.02 }} role="button" tabIndex={0} aria-pressed={isSel} aria-label={`${n.missing ? "Missing" : KIND_LABEL[n.e!.kind]}: ${n.label}`}
                onClick={() => setSel(isSel ? null : n.id)} onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); setSel(isSel ? null : n.id); } }} style={{ cursor: "pointer", outline: "none" }}>
                <rect x={p.x} y={p.y} width={170} height={26} rx={13} fill={fill} stroke={isSel ? "#173B34" : n.missing ? "#D9A441" : "#C9D6CC"} strokeWidth={isSel ? 2 : 1} strokeDasharray={n.missing ? "4 3" : undefined} />
                <text x={p.x + 12} y={p.y + 17} fontSize="11.5" fill={n.missing ? "#8a6a2a" : "#202B28"}>{n.label}</text>
              </motion.g>
            );
          })}
        </svg>
      </div>
      <aside className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-line lg:sticky lg:top-24 lg:self-start" aria-live="polite">
        {!active ? (
          <>
            <p className="font-display text-xl text-forest">Where did this come from?</p>
            <p className="mt-2 text-sm text-ink-soft">Select any item to see its source, whether it&apos;s patient-reported or documented, what it connects to, and what information is missing.</p>
            <ul className="mt-4 space-y-2 text-sm">
              <li className="flex items-center gap-2"><span className="h-4 w-6 rounded-full bg-mint ring-1 ring-sage" /> Your observation</li>
              <li className="flex items-center gap-2"><span className="h-4 w-6 rounded-full bg-amber-soft ring-1 ring-amber/50" /> Your recollection of a visit</li>
              <li className="flex items-center gap-2"><span className="h-4 w-6 rounded-full bg-white ring-1 ring-forest/40" /> From a document you added</li>
              <li className="flex items-center gap-2"><span className="h-4 w-6 rounded-full border border-dashed border-amber" /> Missing information</li>
            </ul>
          </>
        ) : active.missing ? (
          <>
            <p className="eyebrow">Missing information</p>
            <p className="mt-1 font-display text-xl text-forest">{active.missing.label}</p>
            <p className="mt-2 text-sm text-ink-soft">{active.missing.detail}</p>
          </>
        ) : (
          <MapDetail e={active.e!} bundle={bundle} analysis={analysis} />
        )}
      </aside>
    </div>
  );
}

function MapDetail({ e, bundle, analysis }: { e: EvidenceRecord; bundle: ConcernBundle; analysis: GapAnalysis }) {
  const d = describe(e);
  const out = bundle.relations.filter((r) => r.fromId === e.id).map((r) => ({ r, other: bundle.evidence.find((x) => x.id === r.toId) }));
  const inc = bundle.relations.filter((r) => r.toId === e.id).map((r) => ({ r, other: bundle.evidence.find((x) => x.id === r.fromId) }));
  const missing = analysis.information.filter((g) => g.encounterId === e.id);
  return (
    <div className="space-y-3 text-sm">
      <p className="eyebrow">{KIND_LABEL[e.kind]}</p>
      <p className="font-display text-xl text-forest">{d.title}</p>
      <SourceBadge source={e.sourceType} />
      <dl className="space-y-1.5">
        <div><dt className="inline text-ink-faint">Came from: </dt><dd className="inline font-bold">{SOURCE_LABEL[e.sourceType]}{e.documentId ? " (original document kept)" : ""}</dd></div>
        <div><dt className="inline text-ink-faint">Status: </dt><dd className="inline font-bold">{VERIFICATION_LABEL[e.verification]}</dd></div>
        <div><dt className="inline text-ink-faint">Date: </dt><dd className="inline font-bold">{fmt(e.occurredAt ?? e.recordedAt)}</dd></div>
      </dl>
      {[...out, ...inc].length > 0 && (
        <div>
          <p className="font-bold">Connections</p>
          <ul className="mt-1 space-y-1 text-ink-soft">
            {out.map(({ r, other }) => other && <li key={r.id}>This {REL_LABEL[r.type]} <b>{describe(other).title}</b></li>)}
            {inc.map(({ r, other }) => other && <li key={r.id}><b>{describe(other).title}</b> {REL_LABEL[r.type]} this</li>)}
          </ul>
        </div>
      )}
      {missing.length > 0 && (
        <div className={cx("rounded-xl bg-amber-soft/70 p-3")}>
          <p className="font-bold">Not available from this visit</p>
          <ul className="mt-1 list-inside list-disc">{missing.map((m) => <li key={m.id}>{m.label}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
