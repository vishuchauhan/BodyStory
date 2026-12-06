"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Activity, BellPlus, ClipboardList, FileText, Network, NotebookPen, Plus, Share2, Sparkles, Stethoscope, Trash2, Waypoints } from "lucide-react";
import type { ConcernBundle } from "@/lib/domain";
import type { GapAnalysis } from "@/lib/engine/gaps";
import { REGIONS } from "@/lib/content/regions";
import { api, Button, Chip, cx, inputCls, SyntheticBadge } from "@/components/ui";
import { Timeline } from "./Timeline";
import { GapExplorer, SafetyBanner } from "./GapExplorer";
import { EvidenceMap } from "./EvidenceMap";
import { fmt } from "./describe";
import { QuestionsPanel } from "./QuestionsPanel";
import type { SuggestedQuestion } from "@/lib/content/physician-questions";

const TABS = [
  { id: "timeline", label: "Timeline", icon: Waypoints },
  { id: "gaps", label: "Three-Gap view", icon: Sparkles },
  { id: "map", label: "Evidence map", icon: Network },
  { id: "questions", label: "Questions", icon: ClipboardList },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function StoryWorkspace({ bundle, analysis, isNew, highlight, initialTab, now, suggestions, links = [], others = [] }: { bundle: ConcernBundle; analysis: GapAnalysis; isNew: boolean; highlight: string | null; initialTab: Tab; now: string; suggestions: SuggestedQuestion[]; links?: { id: string; title: string }[]; others?: { id: string; title: string }[] }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [welcome, setWelcome] = useState(isNew);
  const [panel, setPanel] = useState<null | "observe" | "schedule">(null);
  const router = useRouter();
  const c = bundle.concern;
  useEffect(() => { if (isNew) { const t = setTimeout(() => setWelcome(false), 6000); return () => clearTimeout(t); } }, [isNew]);
  const upcoming = bundle.schedules.filter((s) => s.status === "scheduled");
  const remove = async () => {
    if (!window.confirm(`Permanently delete "${c.title}" and everything in it (visits, documents, check-ins, share links)? This can't be undone.`)) return;
    await api(`/api/concerns/${c.id}`, { method: "DELETE" });
    router.push("/garden");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-10">
      <AnimatePresence>
        {welcome && (
          <motion.div initial={{ opacity: 0, y: -10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} className="mb-6 flex items-center gap-4 rounded-[1.5rem] bg-forest p-5 text-ivory" role="status" data-testid="story-created">
            <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.15 }} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sage text-forest"><NotebookPen className="h-6 w-6" /></motion.span>
            <div>
              <p className="font-display text-2xl">Your story has begun.</p>
              <p className="text-ivory/80">Add visits and updates as they happen. Everything stays private unless you choose to share it.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/garden" className="eyebrow hover:text-forest">Health Garden</Link>
            <span className="eyebrow">/</span>
            <span className="eyebrow">{c.region ? REGIONS[c.region]?.shortName : "General"}</span>
            {c.synthetic && <SyntheticBadge />}
            {c.status === "resolved" && <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-bold text-forest">Resolved</span>}
          </div>
          <h1 className="mt-2 font-display text-4xl text-forest md:text-[3.4rem]" data-testid="story-title">{c.title}</h1>
          <p className="mt-2 text-ink-faint">Started {fmt(c.createdAt)} · Last updated {fmt(c.updatedAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button href={`/story/${c.id}/visit`} data-testid="capture-visit"><Stethoscope className="h-4 w-4" /> Capture a visit</Button>
          <Button href={`/story/${c.id}/checkin`} variant="secondary"><Activity className="h-4 w-4" /> Add an update</Button>
          <Button href={`/story/${c.id}/summary`} variant="secondary" data-testid="open-summary"><Share2 className="h-4 w-4" /> 60-Second Story</Button>
        </div>
      </header>

      <div className="mt-6"><SafetyBanner analysis={analysis} concernId={bundle.concern.id} /></div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          <div role="tablist" aria-label="Story views" className="mb-6 flex gap-1 overflow-x-auto rounded-full bg-ivory-deep/70 p-1 ring-1 ring-line">
            {TABS.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={cx("relative inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold transition-colors", tab === t.id ? "text-ivory" : "text-ink-soft hover:text-forest")} data-testid={`tab-${t.id}`}>
                {tab === t.id && <motion.span layoutId="story-tab" className="absolute inset-0 -z-10 rounded-full bg-forest" />}
                <t.icon className="h-4 w-4" aria-hidden /> {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel">
            {tab === "timeline" && <Timeline bundle={bundle} analysis={analysis} highlight={highlight} />}
            {tab === "gaps" && <GapExplorer concernId={c.id} analysis={analysis} />}
            {tab === "map" && <EvidenceMap bundle={bundle} analysis={analysis} />}
            {tab === "questions" && <QuestionsPanel bundle={bundle} suggestions={suggestions} />}
          </div>
        </div>

        <aside className="space-y-5">
          <section className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-line">
            <p className="font-bold">Check-ins</p>
            {upcoming.length ? (
              <ul className="mt-2 space-y-2 text-sm">{upcoming.map((s) => (
                <li key={s.id} className="rounded-xl bg-ivory p-3">
                  <p className="font-bold">{fmt(s.dueAt)}{new Date(s.dueAt) <= new Date(now) && <span className="ml-2 rounded-full bg-terracotta px-2 py-0.5 text-xs text-white">Due</span>}</p>
                  <p className="text-ink-faint">{s.basis === "clinician_instruction" ? "Based on your recorded follow-up instruction" : "A reminder you chose — not a clinician instruction"}</p>
                  {new Date(s.dueAt) <= new Date(now) && <Link href={`/story/${c.id}/checkin?schedule=${s.id}`} className="mt-1 inline-block font-bold text-forest link-underline">Start check-in</Link>}
                </li>
              ))}</ul>
            ) : <p className="mt-1 text-sm text-ink-faint">No check-ins scheduled.</p>}
            <button onClick={() => setPanel(panel === "schedule" ? null : "schedule")} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-forest link-underline" data-testid="schedule-open"><BellPlus className="h-4 w-4" /> Schedule a check-in</button>
            <AnimatePresence>{panel === "schedule" && <SchedulePanel bundle={bundle} onDone={() => { setPanel(null); router.refresh(); window.dispatchEvent(new Event("bodystory:refresh-reminders")); }} />}</AnimatePresence>
          </section>
          <section className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-line">
            <p className="font-bold">Noticed something new?</p>
            <p className="mt-1 text-sm text-ink-faint">Record a new or different observation for this concern.</p>
            <button onClick={() => setPanel(panel === "observe" ? null : "observe")} className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-forest link-underline"><Plus className="h-4 w-4" /> Add an observation</button>
            <AnimatePresence>{panel === "observe" && <ObservePanel concernId={c.id} onDone={() => { setPanel(null); router.refresh(); }} />}</AnimatePresence>
          </section>
          {bundle.documents.length > 0 && (
            <section className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-line">
              <p className="font-bold">Documents</p>
              <ul className="mt-2 space-y-1.5 text-sm">{bundle.documents.map((d) => <li key={d.id}><a href={`/api/documents/${d.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-forest link-underline"><FileText className="h-4 w-4" /> {d.filename}</a></li>)}</ul>
            </section>
          )}
          <LinkedStories concernId={c.id} links={links} others={others} />
          <section className="flex flex-wrap gap-3 px-1 text-sm">
            {c.status === "archived" ? (
              <button onClick={async () => { await api(`/api/concerns/${c.id}`, { method: "PATCH", json: { status: "active" } }); router.refresh(); }} className="font-bold text-ink-soft link-underline">Reopen from archive</button>
            ) : (
              <button onClick={async () => { await api(`/api/concerns/${c.id}`, { method: "PATCH", json: { status: "archived" } }); router.push("/garden"); router.refresh(); }} className="font-bold text-ink-soft link-underline">Archive</button>
            )}
            {c.status !== "resolved" ? (
              <button onClick={async () => { await api(`/api/concerns/${c.id}`, { method: "PATCH", json: { status: "resolved" } }); router.refresh(); }} className="font-bold text-ink-soft link-underline">Mark as resolved</button>
            ) : (
              <button onClick={async () => { await api(`/api/concerns/${c.id}`, { method: "PATCH", json: { status: "active" } }); router.refresh(); }} className="font-bold text-ink-soft link-underline">Reopen</button>
            )}
            <button onClick={remove} className="inline-flex items-center gap-1 font-bold text-alert link-underline"><Trash2 className="h-3.5 w-3.5" /> Delete story</button>
          </section>
        </aside>
      </div>
    </div>
  );
}

function SchedulePanel({ bundle, onDone }: { bundle: ConcernBundle; onDone: () => void }) {
  const followUps = bundle.evidence.filter((e) => e.kind === "follow_up");
  const [days, setDays] = useState(7);
  const [basis, setBasis] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    await api(`/api/concerns/${bundle.concern.id}/schedules`, { method: "POST", json: { inDays: days, label: `Check in: ${bundle.concern.title}`, basis: basis ? "clinician_instruction" : "user_selected", basisEvidenceId: basis } });
    onDone();
  };
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
      <div className="mt-3 space-y-3 border-t border-line pt-3">
        <div className="flex flex-wrap gap-2">{[1, 3, 7, 14].map((d) => <Chip key={d} selected={days === d} onClick={() => setDays(d)} className="px-3 py-1.5 text-sm min-h-0">{d === 1 ? "Tomorrow" : `${d} days`}</Chip>)}</div>
        {followUps.length > 0 && (
          <div className="space-y-1.5 text-sm">
            <p className="font-bold">Based on</p>
            <label className="flex items-start gap-2"><input type="radio" name="basis" checked={basis === null} onChange={() => setBasis(null)} className="mt-1" /> My own choice</label>
            {followUps.map((f) => <label key={f.id} className="flex items-start gap-2"><input type="radio" name="basis" checked={basis === f.id} onChange={() => setBasis(f.id)} className="mt-1" /> Recorded follow-up: “{String(f.content.text)}”</label>)}
          </div>
        )}
        <p className="text-xs text-ink-faint">Reminders are delivered in the app{typeof Notification !== "undefined" && Notification.permission === "granted" ? " and as browser notifications" : ""}. Don&apos;t wait for a check-in if you&apos;re worried.</p>
        <Button size="sm" onClick={save} disabled={busy} data-testid="schedule-save">Schedule</Button>
      </div>
    </motion.div>
  );
}

function ObservePanel({ concernId, onDone }: { concernId: string; onDone: () => void }) {
  const [what, setWhat] = useState("");
  const [changing, setChanging] = useState<string | null>(null);
  const [size, setSize] = useState("");
  const [unit, setUnit] = useState<"cm" | "mm" | "in">("cm");
  const save = async () => {
    await api(`/api/concerns/${concernId}/evidence`, { method: "POST", json: { kind: "observation", content: { what, region: null, side: null, noticedWhen: null, activity: null, changing, pain: null, dailyImpact: null, soughtCare: null, size: size ? { value: Number(size), unit, measuredBy: "self" } : null, notes: null }, originalText: null } });
    onDone();
  };
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
      <div className="mt-3 space-y-3 border-t border-line pt-3">
        <input aria-label="What you noticed" className={inputCls} value={what} onChange={(e) => setWhat(e.target.value)} placeholder="What did you notice?" />
        <div className="flex flex-wrap gap-1.5">{[["growing", "Bigger/worse"], ["shrinking", "Smaller/better"], ["same", "Same"], ["unsure", "Not sure"]].map(([v, l]) => <Chip key={v} selected={changing === v} onClick={() => setChanging(v)} className="min-h-0 px-3 py-1.5 text-sm">{l}</Chip>)}</div>
        <div className="flex gap-2">
          <input aria-label="Size (optional)" inputMode="decimal" className={inputCls} value={size} onChange={(e) => setSize(e.target.value.replace(/[^\d.]/g, ""))} placeholder="Size, if measured (optional)" />
          <select aria-label="Unit" value={unit} onChange={(e) => setUnit(e.target.value as "cm")} className="rounded-2xl bg-white px-3 ring-1 ring-line"><option>cm</option><option>mm</option><option>in</option></select>
        </div>
        <p className="text-xs text-ink-faint">Only add a measurement if you actually measured it. There&apos;s no need to check repeatedly.</p>
        <Button size="sm" onClick={save} disabled={!what.trim()}>Add observation</Button>
      </div>
    </motion.div>
  );
}

function LinkedStories({ concernId, links, others }: { concernId: string; links: { id: string; title: string }[]; others: { id: string; title: string }[] }) {
  const router = useRouter();
  const [pick, setPick] = useState("");
  const candidates = others.filter((o) => o.id !== concernId && !links.some((l) => l.id === o.id));
  if (!links.length && !candidates.length) return null;
  const link = async () => { if (!pick) return; await api(`/api/concerns/${concernId}/links`, { method: "POST", json: { otherId: pick } }); setPick(""); router.refresh(); };
  const unlink = async (otherId: string) => { await api(`/api/concerns/${concernId}/links`, { method: "DELETE", json: { otherId } }); router.refresh(); };
  return (
    <section className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-line" data-testid="linked-stories">
      <p className="font-bold">Linked stories</p>
      <p className="mt-0.5 text-xs text-ink-faint">Only you decide whether two stories are related — BodyStory never assumes it.</p>
      {links.length > 0 && <ul className="mt-2 space-y-1 text-sm">{links.map((l) => <li key={l.id} className="flex items-center justify-between gap-2"><Link href={`/story/${l.id}`} className="text-forest link-underline">{l.title}</Link><button onClick={() => unlink(l.id)} className="text-xs font-bold text-ink-faint hover:text-alert">Unlink</button></li>)}</ul>}
      {candidates.length > 0 && (
        <div className="mt-3 flex gap-2">
          <label htmlFor="link-pick" className="sr-only">Link another story</label>
          <select id="link-pick" value={pick} onChange={(e) => setPick(e.target.value)} className="min-w-0 flex-1 rounded-full bg-ivory px-3 py-1.5 text-sm ring-1 ring-line">
            <option value="">Link another story…</option>
            {candidates.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
          </select>
          <Button size="sm" variant="secondary" onClick={link} disabled={!pick}>Link</Button>
        </div>
      )}
    </section>
  );
}
