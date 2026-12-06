"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Eye, Lightbulb, Sparkles } from "lucide-react";
import { BodyFigure } from "@/components/anatomy/BodyFigure";
import { REGIONS } from "@/lib/content/regions";
import { EDU_TOPICS, RESPONSIBILITY_NOTE } from "@/lib/content/education";
import { REGION_IDS, type RegionId } from "@/lib/anatomy-types";
import { inferTemplate, titleFor } from "@/lib/engine/template";
import { selectEducation } from "@/lib/engine/education-select";
import type { ObservationDraft } from "@/lib/ai/types";
import { api, Button, Chip, cx, inputCls, Notice, Spinner } from "@/components/ui";
import { VoiceInput } from "@/components/ui/VoiceInput";
import { KnowledgeCheck } from "@/components/notice/KnowledgeCheck";
import { ConsentPanel } from "@/components/notice/ConsentPanel";

type Pain = "none" | "mild" | "moderate" | "severe" | "unsure";
type Changing = "growing" | "shrinking" | "same" | "comes-and-goes" | "unsure";
interface Answers {
  region: RegionId | null;
  side: "left" | "right" | "both" | "middle" | "unsure" | null;
  what: string;
  noticedWhen: string | null;
  activity: string | null;
  changing: Changing | null;
  pain: Pain | null;
  dailyImpact: "none" | "some" | "a-lot" | "unsure" | null;
  assumption: string | null;
  soughtCare: "no" | "yes" | "planning" | "unsure" | null;
}

const STEPS = ["words", "where", "what", "when", "activity", "changing", "pain", "impact", "assumption", "care", "reveal", "save"] as const;
type Step = (typeof STEPS)[number];

const WHAT_OPTIONS = ["A lump or swelling", "Pain or aching", "A skin change", "Stiffness", "Tiredness", "Something else"];
const WHEN_OPTIONS = ["Today", "In the last week", "A few weeks ago", "Months ago", "Not sure"];
const ACTIVITY_OPTIONS = ["Exercising", "Working", "Washing or dressing", "Resting", "Nothing in particular", "Don't remember"];

export function NoticeFlow({ signedIn, initialRegion }: { signedIn: boolean; initialRegion: RegionId | null }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("words");
  const [dir, setDir] = useState(1);
  const [freeText, setFreeText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseInfo, setParseInfo] = useState<{ notice: string; found: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [a, setA] = useState<Answers>({ region: initialRegion, side: null, what: "", noticedWhen: null, activity: null, changing: null, pain: null, dailyImpact: null, assumption: null, soughtCare: null });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [authed, setAuthed] = useState(signedIn);
  const [reminder, setReminder] = useState<number | null>(7);
  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setA((p) => ({ ...p, [k]: v }));

  const template = useMemo(() => inferTemplate(a.what, a.region), [a.what, a.region]);
  const edu = useMemo(() => selectEducation({ what: a.what, activity: a.activity, changing: a.changing, pain: a.pain, assumption: a.assumption, freeText, template }), [a, freeText, template]);
  const idx = STEPS.indexOf(step);
  const go = (s: Step) => { setDir(STEPS.indexOf(s) > idx ? 1 : -1); setStep(s); setError(null); };
  const next = () => {
    // skip questions already answered from the person's own words
    let i = idx + 1;
    while (i < STEPS.length && parseInfo && isPrefilled(STEPS[i])) i++;
    go(STEPS[i]);
  };
  const back = () => go(STEPS[Math.max(0, idx - 1)]);
  const isPrefilled = (s: Step) => (s === "where" && !!a.region) || (s === "what" && !!a.what) || (s === "pain" && !!a.pain) || (s === "activity" && !!a.activity) || (s === "assumption" && !!a.assumption) || (s === "when" && !!a.noticedWhen);

  async function understand() {
    if (freeText.trim().length < 4) { go("where"); return; }
    setParsing(true); setError(null);
    try {
      const r = await api<{ data: ObservationDraft; engine: string; notice: string }>("/api/ai/observation", { method: "POST", json: { text: freeText } });
      const d = r.data;
      // Build the "picked up" list outside the state updater: React may run updaters twice
      // in development, which previously duplicated entries (and their keys).
      const found: string[] = [];
      const regionOk = !!d.region && REGION_IDS.includes(d.region as RegionId);
      if (regionOk && !a.region) found.push(`Where: ${REGIONS[d.region as RegionId].shortName}`);
      if (d.what.value) found.push(`What: ${d.what.value}`);
      if (d.noticedWhen.value) found.push(`When: ${d.noticedWhen.value}`);
      if (d.activity.value) found.push(`Doing: ${d.activity.value}`);
      if (d.pain) found.push(`Pain: ${d.pain === "none" ? "none" : d.pain}`);
      if (d.assumption.value) found.push(`You think: ${d.assumption.value}`);
      setA((p) => {
        const n = { ...p };
        if (regionOk && !p.region) n.region = d.region as RegionId;
        if (d.side) n.side = d.side;
        if (d.what.value) n.what = d.what.value;
        if (d.noticedWhen.value) n.noticedWhen = d.noticedWhen.value;
        if (d.activity.value) n.activity = d.activity.value;
        if (d.pain) n.pain = d.pain;
        if (d.changing) n.changing = d.changing;
        if (d.assumption.value) n.assumption = d.assumption.value;
        return n;
      });
      setParseInfo({ notice: r.notice, found });
      setDir(1);
      setStep("where");
    } catch (e) {
      setError((e as Error).message + " You can continue by answering a few questions.");
    } finally { setParsing(false); }
  }

  async function save() {
    setSaving(true); setError(null);
    try {
      const regionLabel = a.region ? REGIONS[a.region].shortName : null;
      const r = await api<{ concernId: string }>("/api/concerns", {
        method: "POST",
        json: {
          title: titleFor(a.what || "A change I noticed", regionLabel),
          region: a.region, template,
          observation: { what: a.what || "A change I noticed", region: a.region, side: a.side, noticedWhen: a.noticedWhen, activity: a.activity, changing: a.changing, pain: a.pain, dailyImpact: a.dailyImpact, soughtCare: a.soughtCare, size: null, notes: null },
          originalText: freeText.trim() || null,
          assumption: a.assumption?.trim() || null,
          context: null,
          reminderInDays: reminder,
        },
      });
      setSaved(true);
      setTimeout(() => router.push(`/story/${r.concernId}?new=1`), 900);
    } catch (e) { setError((e as Error).message); setSaving(false); }
  }

  const q = (title: string, sub?: string) => (
    <div className="mb-6">
      <h2 className="font-display text-3xl leading-tight text-forest md:text-[2.4rem]">{title}</h2>
      {sub && <p className="mt-2 text-ink-soft">{sub}</p>}
    </div>
  );
  const skip = <button onClick={next} className="text-sm font-bold text-ink-faint underline-offset-4 hover:text-forest hover:underline">I&apos;m not sure — skip</button>;
  const nav = (canNext = true, label = "Continue") => (
    <div className="mt-8 flex items-center justify-between gap-4">
      <Button variant="ghost" onClick={back} disabled={idx === 0}><ArrowLeft className="h-4 w-4" /> Back</Button>
      <div className="flex items-center gap-4">{step !== "reveal" && step !== "save" && skip}<Button onClick={next} disabled={!canNext} data-testid="notice-next">{label} <ArrowRight className="h-4 w-4" /></Button></div>
    </div>
  );

  const body = () => {
    switch (step) {
      case "words":
        return (
          <div>
            {q("What have you noticed?", "Say it however it comes to you. We'll help separate what you noticed from what you think it means. Nothing is saved unless you choose to.")}
            <label htmlFor="free" className="sr-only">Describe what you noticed</label>
            <textarea id="free" value={freeText} onChange={(e) => setFreeText(e.target.value)} rows={4} className={cx(inputCls, "text-lg leading-relaxed")} placeholder="e.g. I found a lump under my arm while doing push-ups. It doesn't hurt. I think I pulled a muscle." data-testid="notice-freetext" />
            <VoiceInput className="mt-3" onText={(t) => setFreeText((p) => (p ? p + " " : "") + t)} />
            {error && <Notice tone="attention" className="mt-4">{error}</Notice>}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <button onClick={() => go("where")} className="text-sm font-bold text-ink-soft underline-offset-4 hover:text-forest hover:underline">I&apos;d rather answer a few questions</button>
              <Button onClick={understand} disabled={parsing} data-testid="notice-understand">{parsing ? <><Spinner /> Reading your words…</> : <>Continue <ArrowRight className="h-4 w-4" /></>}</Button>
            </div>
          </div>
        );
      case "where":
        return (
          <div>
            {parseInfo && parseInfo.found.length > 0 && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mb-6 rounded-2xl bg-mint p-4 ring-1 ring-sage" data-testid="parse-result">
                <p className="flex items-center gap-2 text-sm font-bold text-forest"><Sparkles className="h-4 w-4" aria-hidden /> From your words, we picked up:</p>
                <ul className="mt-2 flex flex-wrap gap-2">{parseInfo.found.map((f) => <li key={f} className="rounded-full bg-paper px-3 py-1 text-sm ring-1 ring-sage">{f}</li>)}</ul>
                <p className="mt-2 text-xs text-ink-soft">{parseInfo.notice} You can change anything as we go.</p>
              </motion.div>
            )}
            {q("Where on your body?", "Choose the closest area.")}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {REGION_IDS.map((id) => <Chip key={id} selected={a.region === id} onClick={() => set("region", id)}>{REGIONS[id].shortName}</Chip>)}
              <Chip selected={a.region === null && a.side === "unsure"} onClick={() => { set("region", null); set("side", "unsure"); }}>Not one place</Chip>
            </div>
            {a.region && !["chest", "abdomen", "back"].includes(a.region) && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-bold">Which side?</p>
                <div className="flex flex-wrap gap-2">{(["left", "right", "both", "unsure"] as const).map((s) => <Chip key={s} selected={a.side === s} onClick={() => set("side", s)} className="py-2">{s === "unsure" ? "Not sure" : s[0].toUpperCase() + s.slice(1)}</Chip>)}</div>
              </div>
            )}
            {nav()}
          </div>
        );
      case "what":
        return (
          <div>
            {q("What did you notice?", "Describe what you can see or feel — not what you think caused it.")}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {WHAT_OPTIONS.map((o) => <Chip key={o} selected={a.what === o} onClick={() => set("what", o === "Something else" ? "" : o)}>{o}</Chip>)}
            </div>
            <label htmlFor="what-detail" className="mt-5 block text-sm font-bold">In your own words <span className="font-normal text-ink-faint">(optional)</span></label>
            <input id="what-detail" className={cx(inputCls, "mt-1.5")} value={a.what} onChange={(e) => set("what", e.target.value)} placeholder="e.g. an egg-shaped lump" data-testid="notice-what" />
            {nav(!!a.what.trim())}
          </div>
        );
      case "when":
        return (
          <div>
            {q("When did you first notice it?")}
            <div className="grid gap-2.5 sm:grid-cols-2">{WHEN_OPTIONS.map((o) => <Chip key={o} selected={a.noticedWhen === o} onClick={() => set("noticedWhen", o)}>{o}</Chip>)}</div>
            {nav()}
          </div>
        );
      case "activity":
        return (
          <div>
            {q("What were you doing when you noticed it?", "This is context — it doesn't have to explain anything.")}
            <div className="grid gap-2.5 sm:grid-cols-3">{ACTIVITY_OPTIONS.map((o) => <Chip key={o} selected={a.activity === o.toLowerCase()} onClick={() => set("activity", o === "Nothing in particular" || o === "Don't remember" ? null : o.toLowerCase())}>{o}</Chip>)}</div>
            <input aria-label="What you were doing, in your own words" className={cx(inputCls, "mt-4")} value={a.activity ?? ""} onChange={(e) => set("activity", e.target.value || null)} placeholder="e.g. doing push-ups" />
            {nav()}
          </div>
        );
      case "changing":
        return (
          <div>
            {q("Has it changed since you first noticed it?")}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {([["growing", "Getting bigger or worse"], ["shrinking", "Getting smaller or better"], ["same", "About the same"], ["comes-and-goes", "Comes and goes"], ["unsure", "Not sure"]] as const).map(([v, l]) => <Chip key={v} selected={a.changing === v} onClick={() => set("changing", v)}>{l}</Chip>)}
            </div>
            {nav()}
          </div>
        );
      case "pain":
        return (
          <div>
            {q("Is there any pain?")}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">{(["none", "mild", "moderate", "severe", "unsure"] as const).map((v) => <Chip key={v} selected={a.pain === v} onClick={() => set("pain", v)}>{v === "none" ? "No pain" : v === "unsure" ? "Not sure" : v[0].toUpperCase() + v.slice(1)}</Chip>)}</div>
            {nav()}
          </div>
        );
      case "impact":
        return (
          <div>
            {q("Is it getting in the way of everyday things?")}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">{([["none", "Not at all"], ["some", "A little"], ["a-lot", "A lot"], ["unsure", "Not sure"]] as const).map(([v, l]) => <Chip key={v} selected={a.dailyImpact === v} onClick={() => set("dailyImpact", v)}>{l}</Chip>)}</div>
            {nav()}
          </div>
        );
      case "assumption":
        return (
          <div>
            {q("What do you think it might be?", "Everyone has a guess — it's useful to write yours down, separately from what you noticed.")}
            <input aria-label="What you think it might be" className={cx(inputCls, "text-lg")} value={a.assumption ?? ""} onChange={(e) => set("assumption", e.target.value || null)} placeholder="e.g. a pulled muscle" data-testid="notice-assumption" />
            <div className="mt-3 flex flex-wrap gap-2">
              {["A pulled muscle", "Something I ate", "Stress", "Getting older"].map((s) => <button key={s} onClick={() => set("assumption", s)} className="rounded-full bg-ivory-deep px-3 py-1.5 text-sm hover:bg-mint">{s}</button>)}
              <button onClick={() => set("assumption", null)} className="rounded-full px-3 py-1.5 text-sm text-ink-faint ring-1 ring-line hover:bg-mint">I have no idea</button>
            </div>
            {nav()}
          </div>
        );
      case "care":
        return (
          <div>
            {q("Have you seen anyone about it yet?")}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">{([["no", "Not yet"], ["yes", "Yes"], ["planning", "Planning to"], ["unsure", "Not sure"]] as const).map(([v, l]) => <Chip key={v} selected={a.soughtCare === v} onClick={() => set("soughtCare", v)}>{l}</Chip>)}</div>
            {nav(true, "See what you've described")}
          </div>
        );
      case "reveal":
        return <Reveal a={a} topics={edu.topics} safety={edu.safety} onSave={() => go("save")} onBack={back} />;
      case "save":
        return (
          <div>
            {q("Would you like to remember this change and see how it develops?", "Saving creates a personal story for this concern. You can add visits, documents and updates later — and share a clear summary with any clinician.")}
            {!authed ? (
              <ConsentPanel onCreated={() => setAuthed(true)} />
            ) : (
              <div className="space-y-6">
                <div>
                  <p className="mb-2 font-bold">Would you like a gentle reminder to check in?</p>
                  <div className="flex flex-wrap gap-2">{([[3, "In 3 days"], [7, "In a week"], [14, "In 2 weeks"], [null, "No reminder"]] as const).map(([v, l]) => <Chip key={l} selected={reminder === v} onClick={() => setReminder(v)} className="py-2">{l}</Chip>)}</div>
                  <p className="mt-2 text-sm text-ink-faint">This is your own reminder, not a clinician&apos;s instruction. {RESPONSIBILITY_NOTE}</p>
                </div>
                {error && <Notice tone="urgent">{error}</Notice>}
                <div className="flex items-center justify-between">
                  <Button variant="ghost" onClick={back}><ArrowLeft className="h-4 w-4" /> Back</Button>
                  <Button size="lg" onClick={save} disabled={saving || saved} data-testid="notice-save">
                    {saved ? <><Check className="h-5 w-5" /> Saved</> : saving ? <><Spinner /> Saving…</> : "Start my story"}
                  </Button>
                </div>
              </div>
            )}
            {!authed && <div className="mt-6"><Button variant="ghost" onClick={back}><ArrowLeft className="h-4 w-4" /> Back</Button></div>}
          </div>
        );
    }
  };

  const progress = Math.min(1, idx / (STEPS.length - 2));
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-8 md:px-8 md:pt-12 lg:grid-cols-[320px_1fr]">
      {/* Living summary */}
      <aside className="order-2 lg:order-1" aria-label="Your observation so far">
        <div className="lg:sticky lg:top-24">
          <div className="plate-grid relative mx-auto h-64 w-full max-w-[280px] overflow-hidden rounded-[1.75rem] bg-mint/60 ring-1 ring-sage/50 lg:h-80">
            <BodyFigure view={a.region === "back" ? "back" : "front"} layers={{ skin: true, muscles: false, skeleton: false, lymphatic: false, vessels: false, organs: false }} interactive={false} markers={a.region ? [{ region: a.region, label: "Where you noticed it" }] : []} className="h-full w-full" title="Where you noticed it" />
          </div>
          <dl className="mt-5 space-y-3 text-sm">
            <SummaryRow label="Noticed" value={a.what || null} />
            <SummaryRow label="Where" value={a.region ? `${REGIONS[a.region].shortName}${a.side && a.side !== "unsure" ? `, ${a.side}` : ""}` : null} />
            <SummaryRow label="When" value={a.noticedWhen} />
            <SummaryRow label="Doing" value={a.activity} />
            <SummaryRow label="Pain" value={a.pain === "none" ? "None" : a.pain} />
            <SummaryRow label="You think" value={a.assumption} assumption />
          </dl>
        </div>
      </aside>

      <section className="order-1 min-h-[32rem] overflow-x-clip lg:order-2">
        <div className="mb-8 flex items-center gap-4">
          <p className="eyebrow whitespace-nowrap">What changed?</p>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-line/70" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
            <motion.div className="h-full rounded-full bg-forest" animate={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={step} custom={dir} initial={{ opacity: 0, x: 24 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 * dir }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            {body()}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}

function SummaryRow({ label, value, assumption }: { label: string; value: string | null; assumption?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line/70 pb-2">
      <dt className="text-ink-faint">{label}</dt>
      <AnimatePresence mode="wait">
        <motion.dd key={value ?? "none"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className={cx("text-right font-bold", !value && "font-normal text-ink-faint", assumption && value && "italic text-terracotta-deep")}>
          {value ?? "—"}
        </motion.dd>
      </AnimatePresence>
    </div>
  );
}

function Reveal({ a, topics, safety, onSave, onBack }: { a: Answers; topics: string[]; safety: ReturnType<typeof selectEducation>["safety"]; onSave: () => void; onBack: () => void }) {
  const observed: [string, string | null][] = [
    ["What", a.what || null],
    ["Where", a.region ? REGIONS[a.region].shortName + (a.side && a.side !== "unsure" ? ` (${a.side})` : "") : null],
    ["Context", a.activity ? `Noticed while ${a.activity}` : null],
    ["Pain", a.pain === "none" ? "None reported" : a.pain],
    ["Changing", a.changing === "growing" ? "Getting bigger" : a.changing === "shrinking" ? "Getting smaller" : a.changing === "same" ? "About the same" : a.changing === "comes-and-goes" ? "Comes and goes" : null],
    ["First noticed", a.noticedWhen],
  ];
  const hasCheck = topics.includes("timing-not-cause");
  return (
    <div data-testid="reveal">
      <p className="eyebrow">Observation vs. assumption</p>
      <h2 className="mt-2 font-display text-3xl text-forest md:text-[2.4rem]">Two different kinds of information.</h2>
      <p className="mt-2 max-w-2xl text-ink-soft">What you noticed is solid information. What you think it means is a reasonable idea — but it hasn&apos;t been confirmed. Keeping them apart helps you and any clinician think clearly.</p>

      <div className="relative mt-8 grid gap-4 md:grid-cols-2">
        <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1, duration: 0.6 }} className="rounded-[1.5rem] bg-paper p-6 ring-1 ring-forest/30" data-testid="observed-col">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-forest"><Eye className="h-4 w-4" aria-hidden /> What you observed</p>
          <dl className="mt-4 space-y-3">
            {observed.filter(([, v]) => v).map(([k, v], i) => (
              <motion.div key={k} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.08 }}>
                <dt className="text-xs text-ink-faint">{k}</dt><dd className="text-lg font-bold">{v}</dd>
              </motion.div>
            ))}
          </dl>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25, duration: 0.6 }} className="rounded-[1.5rem] border-2 border-dashed border-terracotta/50 bg-terracotta/5 p-6" data-testid="assumption-col">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-terracotta-deep"><Lightbulb className="h-4 w-4" aria-hidden /> What you think it means</p>
          <p className="mt-4 font-display text-3xl italic text-terracotta-deep">{a.assumption ? `“${a.assumption}”` : "No guess yet"}</p>
          <p className="mt-3 text-sm text-ink-soft">{a.assumption ? "Your interpretation. It may be right — it just isn't confirmed by anything else yet." : "That's completely fine — not knowing is a legitimate answer."}</p>
          <div className="mt-4 rounded-xl bg-paper/80 px-3 py-2 text-sm"><span className="font-bold">Confirmed by:</span> <span className="text-ink-faint">nothing documented yet</span></div>
        </motion.div>
      </div>

      {safety.map((s) => (
        <Notice key={s.id} tone={s.level === "urgent" ? "urgent" : "attention"} title={s.title} className="mt-6">
          <p>{s.body}</p>
          <ul className="mt-2 list-inside list-disc text-sm">{s.actions.map((x) => <li key={x}>{x}</li>)}</ul>
        </Notice>
      ))}

      <div className="mt-8 space-y-4">
        <p className="eyebrow">Worth knowing</p>
        {topics.map((t, i) => {
          const topic = EDU_TOPICS[t];
          return (
            <motion.div key={t} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.1 }} className="rounded-2xl bg-ivory-deep/70 p-5" data-testid={`edu-${t}`}>
              <h3 className="font-display text-xl text-forest">{topic.title}</h3>
              <p className="mt-1.5 leading-relaxed text-ink-soft">{topic.body}</p>
            </motion.div>
          );
        })}
        {hasCheck && EDU_TOPICS["timing-not-cause"].check && <KnowledgeCheck check={EDU_TOPICS["timing-not-cause"].check} />}
        {a.region && (
          <a href={`/explore?region=${a.region}`} className="inline-block text-sm font-bold text-forest link-underline">See what lies beneath the {REGIONS[a.region].shortName.toLowerCase()} →</a>
        )}
        <p className="text-xs text-ink-faint">Educational content from BodyStory&apos;s demonstration library — not yet clinically reviewed, and not a diagnosis.</p>
      </div>

      <div className="mt-10 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="h-4 w-4" /> Back</Button>
        <Button size="lg" onClick={onSave} data-testid="reveal-continue">Remember this change <ArrowRight className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}
