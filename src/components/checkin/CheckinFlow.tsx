"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, HelpCircle, Minus } from "lucide-react";
import type { ChangeStatus } from "@/lib/domain";
import type { SafetyGuidance } from "@/lib/content/education";
import { RESPONSIBILITY_NOTE, EDU_TOPICS } from "@/lib/content/education";
import { api, Button, Chip, cx, inputCls, Notice, Spinner } from "@/components/ui";
import { VoiceInput } from "@/components/ui/VoiceInput";

type YN = "yes" | "partly" | "no" | "unsure" | "not-applicable";
interface Result { checkinId: string; safety: SafetyGuidance[]; headline: string; conflicts: { structured: string; freeText: string; explanation: string }[] }

const STATUS: { v: ChangeStatus; label: string; icon: React.ComponentType<{ className?: string }>; cls: string }[] = [
  { v: "improving", label: "Getting better", icon: ArrowDownRight, cls: "data-[on=true]:bg-sage data-[on=true]:text-forest" },
  { v: "unchanged", label: "About the same", icon: Minus, cls: "data-[on=true]:bg-ivory-deep" },
  { v: "worsening", label: "Getting worse", icon: ArrowUpRight, cls: "data-[on=true]:bg-amber data-[on=true]:text-white" },
  { v: "uncertain", label: "Not sure", icon: HelpCircle, cls: "data-[on=true]:bg-ivory-deep" },
];

export function CheckinFlow({ concernId, title, scheduleId, management, isLump, lastUpdate }: { concernId: string; title: string; scheduleId: string | null; management: string[]; isLump: boolean; lastUpdate: string | null }) {
  const router = useRouter();
  const [status, setStatus] = useState<ChangeStatus | null>(null);
  const [followed, setFollowed] = useState<YN>(management.length ? "unsure" : "not-applicable");
  const [helped, setHelped] = useState<YN>(management.length ? "unsure" : "not-applicable");
  const [note, setNote] = useState("");
  const [newObs, setNewObs] = useState("");
  const [size, setSize] = useState("");
  const [unit, setUnit] = useState<"cm" | "mm" | "in">("cm");
  const [remember, setRemember] = useState("");
  const [next, setNext] = useState<number | null>(7);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [started] = useState(() => Date.now());

  const submit = async () => {
    if (!status) return;
    setBusy(true); setError(null);
    try {
      const r = await api<Result>("/api/checkins", {
        method: "POST",
        json: { concernId, scheduleId, nextInDays: next, checkin: { status, followedInstructions: followed, managementHelped: helped, newObservations: newObs.trim() || null, note: note.trim() || null, remember: remember.trim() || null, size: size ? { value: Number(size), unit, measuredBy: "self" } : null } },
      });
      setResult(r);
      window.dispatchEvent(new Event("bodystory:refresh-reminders"));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  if (result) {
    const secs = Math.round((Date.now() - started) / 1000);
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-2xl px-5 pt-10" data-testid="checkin-result">
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 15 }} className="grid h-14 w-14 place-items-center rounded-full bg-forest text-ivory"><Check className="h-7 w-7" /></motion.span>
        <h1 className="mt-4 font-display text-4xl text-forest">Update saved.</h1>
        <p className="mt-1 text-ink-faint">Took about {secs} seconds. Your exact words are kept alongside your answers.</p>
        {result.safety.map((s) => (
          <Notice key={s.id} tone={s.level === "urgent" ? "urgent" : "attention"} title={s.title} className="mt-6">
            <p>{s.body}</p>
            <ul className="mt-2 list-inside list-disc text-sm">{s.actions.map((a) => <li key={a}>{a}</li>)}</ul>
            <p className="mt-2 text-xs">{RESPONSIBILITY_NOTE}</p>
          </Notice>
        ))}
        {result.conflicts.map((c, i) => (
          <Notice key={i} tone="attention" title="Your answers point in different directions" className="mt-4">
            <p>{c.structured}, and you wrote: “{c.freeText}”.</p>
            <p className="mt-1">{c.explanation}</p>
            <p className="mt-2 text-sm font-bold">Could you clarify which part is improving and which isn&apos;t? You can add a note on your story — both statements are kept.</p>
          </Notice>
        ))}
        {!result.safety.length && !result.conflicts.length && status === "improving" && <Notice tone="calm" className="mt-6" title={EDU_TOPICS["ordinary-recovery"].title}>{EDU_TOPICS["ordinary-recovery"].body}</Notice>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => { router.push(`/story/${concernId}?highlight=${result.checkinId}`); router.refresh(); }} data-testid="checkin-view-story">See my updated story <ArrowRight className="h-4 w-4" /></Button>
          <Button variant="secondary" onClick={() => { router.push(`/story/${concernId}?tab=gaps`); router.refresh(); }}>Three-Gap view</Button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-5 pt-8 md:pt-12">
      <p className="eyebrow">Check-in · {title}</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-5xl">Since {lastUpdate ? "your last update" : "you first noticed it"}, how is it?</h1>
      <p className="mt-2 text-ink-soft">Around 30 seconds. “Not sure” is always a fine answer.</p>
      <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="How is it now?">
        {STATUS.map((s) => (
          <button key={s.v} role="radio" aria-checked={status === s.v} data-on={status === s.v} onClick={() => setStatus(s.v)} data-testid={`status-${s.v}`}
            className={cx("flex min-h-24 flex-col items-start justify-between rounded-[1.5rem] bg-paper p-5 text-left ring-1 ring-line transition hover:ring-forest/40 data-[on=true]:ring-2 data-[on=true]:ring-forest", s.cls)}>
            <s.icon className="h-6 w-6" aria-hidden />
            <span className="text-lg font-bold">{s.label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {status && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
            <div className="mt-8 space-y-7">
              {management.length > 0 && (
                <>
                  <Q label={`Have you been following the recommendation${management.length > 1 ? "s" : ""}: “${management.join("; ")}”?`}>
                    {(["yes", "partly", "no", "unsure"] as const).map((v) => <Chip key={v} selected={followed === v} onClick={() => setFollowed(v)} className="min-h-0 py-2">{v === "unsure" ? "Not sure" : v[0].toUpperCase() + v.slice(1)}</Chip>)}
                  </Q>
                  <Q label="Has it helped?">
                    {(["yes", "partly", "no", "unsure"] as const).map((v) => <Chip key={v} selected={helped === v} onClick={() => setHelped(v)} className="min-h-0 py-2">{v === "unsure" ? "Not sure" : v[0].toUpperCase() + v.slice(1)}</Chip>)}
                  </Q>
                </>
              )}
              <div>
                <label htmlFor="ci-note" className="mb-2 block font-bold">In your own words <span className="font-normal text-ink-faint">(optional)</span></label>
                <textarea id="ci-note" rows={3} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={isLump ? "e.g. It seems bigger than last week." : "e.g. Walking is easier now."} data-testid="checkin-note" />
                <VoiceInput className="mt-2" onText={(t) => setNote((p) => (p ? p + " " : "") + t)} />
              </div>
              <div>
                <label htmlFor="ci-new" className="mb-2 block font-bold">Anything new or different? <span className="font-normal text-ink-faint">(optional)</span></label>
                <input id="ci-new" className={inputCls} value={newObs} onChange={(e) => setNewObs(e.target.value)} placeholder="e.g. night sweats, a second lump, bruising" />
              </div>
              {isLump && (
                <div>
                  <p className="mb-2 font-bold">Did you measure it? <span className="font-normal text-ink-faint">(optional)</span></p>
                  <div className="flex max-w-xs gap-2">
                    <input aria-label="Size" inputMode="decimal" className={inputCls} value={size} onChange={(e) => setSize(e.target.value.replace(/[^\d.]/g, ""))} placeholder="e.g. 4" />
                    <select aria-label="Unit" value={unit} onChange={(e) => setUnit(e.target.value as "cm")} className="rounded-2xl bg-white px-3 ring-1 ring-line"><option>cm</option><option>mm</option><option>in</option></select>
                  </div>
                  <p className="mt-1 text-xs text-ink-faint">Only if you already measured. There&apos;s no need to check it repeatedly.</p>
                </div>
              )}
              <div>
                <label htmlFor="ci-rem" className="mb-2 block font-bold">Anything to remember for your next appointment? <span className="font-normal text-ink-faint">(optional)</span></label>
                <input id="ci-rem" className={inputCls} value={remember} onChange={(e) => setRemember(e.target.value)} placeholder="A question or something to mention" />
              </div>
              <Q label="Next check-in">
                {([[3, "In 3 days"], [7, "In a week"], [14, "In 2 weeks"], [null, "No more for now"]] as const).map(([v, l]) => <Chip key={l} selected={next === v} onClick={() => setNext(v)} className="min-h-0 py-2">{l}</Chip>)}
              </Q>
              <p className="text-xs text-ink-faint">{RESPONSIBILITY_NOTE}</p>
              {error && <Notice tone="urgent">{error}</Notice>}
              <Button size="lg" onClick={submit} disabled={busy} data-testid="checkin-submit">{busy ? <><Spinner /> Saving…</> : "Save update"}</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Q({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><p className="mb-2 font-bold">{label}</p><div className="flex flex-wrap gap-2">{children}</div></div>;
}
