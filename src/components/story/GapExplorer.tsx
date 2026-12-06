"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { AlertTriangle, ArrowRight, CheckCircle2, CircleDashed, HelpCircle, Lightbulb, MessageSquareText, Plus, TrendingUp } from "lucide-react";
import type { GapAnalysis } from "@/lib/engine/gaps";
import { fmtDate } from "@/lib/engine/gaps";
import { EDU_TOPICS, RESPONSIBILITY_NOTE } from "@/lib/content/education";
import { CHANGE_LABEL, type ChangeStatus } from "@/lib/domain";
import { api, Button, cx, inputCls, Notice } from "@/components/ui";

const STATUS_COLOR: Record<ChangeStatus, string> = { improving: "#7FA08A", unchanged: "#A9B3AE", worsening: "#D9A441", uncertain: "#DCDACD" };

export function SafetyBanner({ analysis }: { analysis: GapAnalysis }) {
  if (!analysis.safety.length) return null;
  return (
    <div className="space-y-3" data-testid="safety-banner">
      {analysis.safety.map((s) => (
        <Notice key={s.id} tone={s.level === "urgent" ? "urgent" : "attention"} title={s.title}>
          <p>{s.body}</p>
          <ul className="mt-2 flex flex-wrap gap-2">{s.actions.map((a) => <li key={a} className="rounded-full bg-white/70 px-3 py-1 text-sm font-bold">{a}</li>)}</ul>
          <p className="mt-2 text-xs opacity-80">{RESPONSIBILITY_NOTE}</p>
        </Notice>
      ))}
    </div>
  );
}

export function GapExplorer({ concernId, analysis }: { concernId: string; analysis: GapAnalysis }) {
  const router = useRouter();
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const addQuestion = async (text: string) => {
    await api(`/api/concerns/${concernId}/evidence`, { method: "POST", json: { kind: "question", text } });
    setAdded((s) => new Set(s).add(text));
    router.refresh();
  };
  const r = analysis.recovery;
  const pct = analysis.availability.expected ? Math.round((analysis.availability.available / analysis.availability.expected) * 100) : null;

  return (
    <div className="space-y-10" data-testid="gap-explorer">
      <div>
        <p className="eyebrow">The Three-Gap view</p>
        <h2 className="mt-2 max-w-3xl font-display text-3xl text-forest md:text-4xl">{analysis.headline}</h2>
      </div>

      {/* Four quadrants */}
      <div className="grid gap-4 md:grid-cols-2">
        <Quadrant icon={<CheckCircle2 className="h-5 w-5" />} title="What you know" tone="forest" items={analysis.known.map((k) => k.text)} empty="Nothing recorded yet." testid="q-known" />
        <Quadrant icon={<CircleDashed className="h-5 w-5" />} title="What remains uncertain" tone="dashed" items={analysis.uncertain} empty="No major open questions recorded." testid="q-uncertain" />
        <Quadrant icon={<TrendingUp className="h-5 w-5" />} title="What has changed" tone="amber" items={analysis.changed} empty="No changes reported yet." testid="q-changed" />
        <Quadrant icon={<MessageSquareText className="h-5 w-5" />} title="What you may want to communicate" tone="mint" items={analysis.communicate} empty="Add updates to build this up." testid="q-communicate" />
      </div>

      {/* Gap 1 */}
      <GapSection n={1} title="Understanding" subtitle="Your observations, your interpretation, and what available records establish." testid="gap-understanding">
        {analysis.understanding.length === 0 && <p className="text-ink-soft">You haven&apos;t recorded an interpretation for this concern. That&apos;s fine — not knowing is a legitimate answer.</p>}
        {analysis.understanding.map((u) => (
          <div key={u.interpretationId} className="grid gap-3 md:grid-cols-3">
            <Col label="You observed" tone="obs">{u.observation}</Col>
            <Col label="You interpreted" tone="assume"><span className="font-display text-xl italic">“{u.interpretation}”</span></Col>
            <Col label="Records establish" tone="est">
              <ul className="space-y-1">{u.established.map((x, i) => <li key={i}>{x.source === "none" ? <span className="text-ink-faint">No documented confirmation</span> : <>{x.text} <span className="text-xs text-ink-faint">({x.source === "document" ? "in a document" : "as you remember it"})</span></>}</li>)}</ul>
            </Col>
            <p className="md:col-span-3 text-ink-soft">{u.explanation}</p>
          </div>
        ))}
        {analysis.understandingEducation.length > 0 && (
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {analysis.understandingEducation.map((id) => EDU_TOPICS[id] && (
              <div key={id} className="rounded-2xl bg-ivory-deep/70 p-4">
                <p className="flex items-center gap-2 font-bold text-forest"><Lightbulb className="h-4 w-4" aria-hidden /> {EDU_TOPICS[id].title}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{EDU_TOPICS[id].body}</p>
              </div>
            ))}
          </div>
        )}
      </GapSection>

      {/* Gap 2 */}
      <GapSection n={2} title="Information" subtitle="What isn't available, incomplete or inconsistent — shown as missing, never guessed." testid="gap-information">
        {pct !== null && (
          <div className="mb-5">
            <div className="flex items-baseline justify-between text-sm"><span className="font-bold">Information available from visits</span><span>{analysis.availability.available} of {analysis.availability.expected} items</span></div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line/70"><motion.div className="h-full rounded-full bg-sage-deep" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} /></div>
            <p className="mt-1 text-xs text-ink-faint">{analysis.availability.label}. Incomplete documentation doesn&apos;t mean anyone did anything wrong.</p>
          </div>
        )}
        {analysis.information.length === 0 ? <p className="text-ink-soft">No important gaps found in what you&apos;ve recorded.</p> : (
          <ul className="space-y-3">
            {analysis.information.map((g) => (
              <li key={g.id} className={cx("rounded-2xl p-4 ring-1", g.importance === "important" ? "bg-paper ring-amber/60" : "bg-paper ring-line")} data-testid="info-gap">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold">{g.label}</p>
                  <span className={cx("rounded-full px-2 py-0.5 text-xs font-bold", g.importance === "important" ? "bg-amber-soft text-[#6b4b12]" : "bg-ivory-deep text-ink-soft")}>{g.importance === "important" ? "Worth clarifying" : "Useful to know"}</span>
                </div>
                <p className="mt-1 text-sm text-ink-soft">{g.detail}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-mint/60 px-3 py-2">
                  <p className="text-sm"><HelpCircle className="mr-1 inline h-4 w-4 text-forest" aria-hidden />“{g.question}”</p>
                  <button onClick={() => addQuestion(g.question)} disabled={added.has(g.question)} className="inline-flex items-center gap-1 rounded-full bg-paper px-3 py-1 text-xs font-bold text-forest ring-1 ring-sage disabled:opacity-60">
                    {added.has(g.question) ? "Added" : <><Plus className="h-3 w-3" /> Add to my questions</>}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </GapSection>

      {/* Gap 3 */}
      <GapSection n={3} title="Recovery" subtitle="How your reported changes compare with documented care and expectations." testid="gap-recovery">
        <Progression points={r.points} />
        {r.sizes.length >= 2 && <SizeChart sizes={r.sizes} />}
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl bg-paper p-4 ring-1 ring-line">
            <p className="text-xs font-bold uppercase tracking-widest text-ink-faint">Expected recovery</p>
            <p className="mt-1">{r.expectation ? <>“{r.expectation.text}”{r.expectation.dueBy && <span className="text-ink-faint"> — about {fmtDate(r.expectation.dueBy)}</span>}</> : <span className="text-ink-faint">Not available</span>}</p>
            <p className="mt-2 text-sm text-ink-soft" data-testid="recovery-comparison">{r.comparison}</p>
          </div>
          <div className="rounded-2xl bg-paper p-4 ring-1 ring-line">
            <p className="text-xs font-bold uppercase tracking-widest text-ink-faint">Recommended management</p>
            <p className="mt-1">{r.adherenceNote ?? (r.latest ? `Latest update: ${CHANGE_LABEL[r.latest].toLowerCase()}.` : "No check-ins yet.")}</p>
          </div>
        </div>
        {r.conflicts.map((c) => (
          <div key={c.evidenceId} className="mt-4 rounded-2xl bg-amber-soft p-4 ring-1 ring-amber/60" data-testid="conflict">
            <p className="flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4" aria-hidden /> Your answers point in different directions</p>
            <div className="mt-2 grid gap-2 md:grid-cols-2 text-sm">
              <p className="rounded-xl bg-paper p-3"><span className="text-ink-faint">Selected:</span> {c.structured.replace(/^You selected /, "")}</p>
              <p className="rounded-xl bg-paper p-3"><span className="text-ink-faint">In your words:</span> “{c.freeText}”</p>
            </div>
            <p className="mt-2 text-sm">{c.explanation}</p>
          </div>
        ))}
      </GapSection>

      {/* Questions */}
      <section className="rounded-[1.75rem] bg-forest p-6 text-ivory md:p-8" data-testid="prep-questions">
        <p className="text-xs font-bold uppercase tracking-widest text-sage">For your next appointment</p>
        <h3 className="mt-2 font-display text-3xl">Questions you may want to ask</h3>
        <ol className="mt-4 space-y-2.5">{analysis.questions.map((x, i) => <li key={x} className="flex gap-3"><span className="font-display text-xl text-sage">{i + 1}</span><span className="pt-0.5">{x}</span></li>)}</ol>
        <form className="mt-5 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { addQuestion(q.trim()); setQ(""); } }}>
          <input aria-label="Add your own question" value={q} onChange={(e) => setQ(e.target.value)} className={cx(inputCls, "bg-ivory")} placeholder="Add your own question…" />
          <Button type="submit" variant="secondary">Add</Button>
        </form>
        <a href={`/story/${concernId}/summary`} className="mt-5 inline-flex items-center gap-1.5 font-bold text-sage underline-offset-4 hover:underline">Prepare my 60-Second Health Story <ArrowRight className="h-4 w-4" /></a>
      </section>
    </div>
  );
}

function Quadrant({ icon, title, items, empty, tone, testid }: { icon: React.ReactNode; title: string; items: string[]; empty: string; tone: "forest" | "dashed" | "amber" | "mint"; testid: string }) {
  const cls = { forest: "bg-paper ring-1 ring-forest/25", dashed: "border-2 border-dashed border-line bg-transparent", amber: "bg-amber-soft/50 ring-1 ring-amber/40", mint: "bg-mint/70 ring-1 ring-sage" }[tone];
  return (
    <div className={cx("rounded-[1.5rem] p-5", cls)} data-testid={testid}>
      <p className="flex items-center gap-2 font-display text-xl text-forest">{icon}{title}</p>
      {items.length ? <ul className="mt-3 space-y-2">{items.map((t) => <li key={t} className="text-[0.97rem] leading-snug">{t}</li>)}</ul> : <p className="mt-3 text-ink-faint">{empty}</p>}
    </div>
  );
}

function GapSection({ n, title, subtitle, children, testid }: { n: number; title: string; subtitle: string; children: React.ReactNode; testid: string }) {
  return (
    <section className="grid gap-6 border-t border-line pt-8 md:grid-cols-[220px_1fr]" data-testid={testid}>
      <div>
        <p className="font-display text-6xl leading-none text-sage">{n}</p>
        <h3 className="mt-2 font-display text-2xl text-forest">{title} gap</h3>
        <p className="mt-1 text-sm text-ink-faint">{subtitle}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

function Col({ label, tone, children }: { label: string; tone: "obs" | "assume" | "est"; children: React.ReactNode }) {
  const cls = { obs: "bg-paper ring-1 ring-forest/25", assume: "border-2 border-dashed border-terracotta/50 bg-terracotta/5 text-terracotta-deep", est: "bg-ivory-deep/70" }[tone];
  return <div className={cx("rounded-2xl p-4", cls)}><p className="mb-1.5 text-xs font-bold uppercase tracking-widest text-ink-faint">{label}</p>{children}</div>;
}

function Progression({ points }: { points: GapAnalysis["recovery"]["points"] }) {
  if (!points.length) return <p className="text-ink-faint">No updates yet.</p>;
  return (
    <div aria-label="How it has changed over time" className="overflow-x-auto pb-2">
      <ol className="flex min-w-fit items-start gap-0">
        {points.map((p, i) => (
          <li key={p.evidenceId} className="flex items-start">
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12 }} className="flex w-36 flex-col items-center text-center">
              <span className="grid h-10 w-10 place-items-center rounded-full ring-4 ring-paper" style={{ background: p.status ? STATUS_COLOR[p.status] : "#E4EFE7" }} aria-hidden>
                <span className="h-2 w-2 rounded-full bg-white" />
              </span>
              <p className="mt-2 text-xs text-ink-faint">{fmtDate(p.at)}</p>
              <p className="text-sm font-bold">{p.label}</p>
              <p className="text-sm text-ink-soft">{p.status ? CHANGE_LABEL[p.status] : "Change not recorded"}</p>
            </motion.div>
            {i < points.length - 1 && <span className="mt-5 h-px w-10 bg-line" aria-hidden />}
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-ink-faint">Self-reported changes, shown in order. No severity score is calculated.</p>
    </div>
  );
}

function SizeChart({ sizes }: { sizes: GapAnalysis["recovery"]["sizes"] }) {
  const unit = sizes[0].size.unit;
  const same = sizes.filter((s) => s.size.unit === unit);
  if (same.length < 2) return null;
  const max = Math.max(...same.map((s) => s.size.value)) * 1.2;
  const W = 520, H = 160, pad = 30;
  const x = (i: number) => pad + (i * (W - pad * 2)) / (same.length - 1);
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);
  return (
    <figure className="mt-5 rounded-2xl bg-paper p-4 ring-1 ring-line">
      <figcaption className="text-sm font-bold">Reported size ({unit})</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={`Reported sizes: ${same.map((s) => `${s.size.value} ${unit}`).join(", ")}`}>
        <polyline fill="none" stroke="#173B34" strokeWidth="2" points={same.map((s, i) => `${x(i)},${y(s.size.value)}`).join(" ")} />
        {same.map((s, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(s.size.value)} r={5} fill={s.size.measuredBy === "clinician" ? "#173B34" : "#F7F6EF"} stroke="#173B34" strokeWidth="2" />
            <text x={x(i)} y={y(s.size.value) - 10} textAnchor="middle" fontSize="12" fill="#202B28">{s.size.value}</text>
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="#6B7773">{fmtDate(s.at)}</text>
          </g>
        ))}
      </svg>
      <p className="text-xs text-ink-faint">Hollow points: self-measured. Filled: clinician-measured.</p>
    </figure>
  );
}
