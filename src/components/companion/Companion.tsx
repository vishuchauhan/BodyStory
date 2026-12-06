"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, BookOpen, Check, ChevronDown, ListChecks, Pencil, RotateCcw, X } from "lucide-react";
import { api, Button, Chip, cx, inputCls, Notice } from "@/components/ui";
import { VoiceInput } from "@/components/ui/VoiceInput";
import { CareAlert } from "@/components/ui/CareAlert";
import { LogoMark, SproutLoader } from "@/components/shell/Logo";
import { ConsentPanel } from "@/components/notice/ConsentPanel";
import { EDU_TOPICS, type SafetyGuidance } from "@/lib/content/education";
import { REGIONS } from "@/lib/content/regions";
import type { RegionId } from "@/lib/anatomy-types";
import { emptyDraft, type CompanionAction, type Draft, type Question, type Slot } from "@/lib/companion/types";

export interface StoryOption { id: string; title: string; region: string | null }
interface TurnResponse {
  draft: Draft; intent: Draft["intent"]; reply: string; questions: Question[]; safety: SafetyGuidance[]; education: string[];
  actions: CompanionAction[]; captured: string[]; newStoryHint: string | null; engine: "claude" | "rules"; memory: string[]; storyTitle: string | null;
}
type Msg =
  | { id: number; role: "user"; text: string; via: "typed" | "chip" | "voice" }
  | { id: number; role: "companion"; text: string; edu?: string[] };

// Labels + editors for the captured-information panel.
type FieldDef = { key: string; label: string; options?: { v: string; l: string }[] };
const CHANGE = [{ v: "growing", l: "Getting bigger / worse" }, { v: "same", l: "About the same" }, { v: "shrinking", l: "Getting smaller / better" }, { v: "comes-and-goes", l: "Comes and goes" }, { v: "unsure", l: "Not sure" }];
const PAIN = [{ v: "none", l: "No pain" }, { v: "mild", l: "A little" }, { v: "moderate", l: "Quite a bit" }, { v: "severe", l: "A lot" }, { v: "unsure", l: "Not sure" }];
const CARE = [{ v: "no", l: "Not yet" }, { v: "yes", l: "Yes" }, { v: "planning", l: "Planning to" }, { v: "unsure", l: "Not sure" }];
const YN = [{ v: "yes", l: "Yes" }, { v: "no", l: "No" }, { v: "unsure", l: "Not sure" }];
const STATUS = [{ v: "improving", l: "Getting better" }, { v: "unchanged", l: "About the same" }, { v: "worsening", l: "Getting worse" }, { v: "uncertain", l: "Not sure" }];
const FIELDS: Record<"obs" | "enc" | "chk", FieldDef[]> = {
  obs: [
    { key: "what", label: "What you noticed" }, { key: "noticedWhen", label: "When" }, { key: "activity", label: "What you were doing" },
    { key: "changing", label: "Change since", options: CHANGE }, { key: "pain", label: "Pain", options: PAIN }, { key: "appearance", label: "Appearance" },
    { key: "impact", label: "Effect on daily life" }, { key: "associated", label: "Other changes" }, { key: "repeat", label: "More than once", options: YN },
    { key: "clarify", label: "Where it was seen" }, { key: "assumption", label: "What you think it might be" }, { key: "care", label: "Seen anyone yet", options: CARE },
  ],
  enc: [
    { key: "date", label: "Visit date" }, { key: "facilityName", label: "Clinic" }, { key: "facilityType", label: "Type of place" }, { key: "providerRole", label: "Who you saw" },
    { key: "providerName", label: "Provider name" }, { key: "reason", label: "Reason" }, { key: "assessment", label: "What they said" }, { key: "management", label: "What was recommended" },
    { key: "recoveryExpectation", label: "Expected recovery" }, { key: "followUp", label: "Follow-up" }, { key: "followUpContact", label: "Who to contact" }, { key: "visitSummary", label: "Written notes received", options: YN },
  ],
  chk: [
    { key: "status", label: "How it's going", options: STATUS }, { key: "managementHelped", label: "Has management helped", options: [...YN.slice(0, 2), { v: "partly", l: "Partly" }, YN[2]] },
    { key: "newObservations", label: "Anything new" }, { key: "evaluated", label: "Further evaluation", options: YN },
  ],
};
const SECTION_TITLE = { obs: "Your observation", enc: "Your visit (as you remember it)", chk: "Your update" } as const;
const sectionOf = (intent: Draft["intent"]) => (intent === "encounter" ? "enc" : intent === "recovery_update" ? "chk" : "obs") as "obs" | "enc" | "chk";
const STARTERS = ["I found a lump under my arm", "My knee has been hurting since a game", "I saw blood when I went to the bathroom", "I've been really tired for weeks", "I saw a doctor and want to record it"];

export function Companion({ signedIn, stories, initialStory, initialMemory, initialText }: { signedIn: boolean; stories: StoryOption[]; initialStory: string | null; initialMemory: string[]; initialText: string | null }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [msgs, setMsgs] = useState<Msg[]>(() => [{ id: 0, role: "companion", text: initialStory ? "What's changed since last time? You can tell me about an update, a visit, or something new." : "Tell me what's happening." }]);
  const [q, setQ] = useState<Question | null>(null);
  const [safety, setSafety] = useState<SafetyGuidance[]>([]);
  const [actions, setActions] = useState<CompanionAction[]>([]);
  const [memory, setMemory] = useState<string[]>(initialMemory);
  const [storyId, setStoryId] = useState<string | null>(initialStory);
  const [engine, setEngine] = useState<"claude" | "rules" | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [review, setReview] = useState<CompanionAction | null>(null);
  const idRef = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const storyTitle = stories.find((s) => s.id === storyId)?.title ?? null;

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "end" }); }, [msgs, q, safety, reduce]);

  async function send(input: { text?: string; answering?: { questionId: string; value: string; via: "chip" | "said" }; skip?: string; label?: string; via?: "typed" | "chip" | "voice" }) {
    if (busy) return;
    const shown = input.label ?? input.text;
    if (shown) setMsgs((m) => [...m, { id: idRef.current++, role: "user", text: shown, via: input.via ?? "typed" }]);
    setBusy(true); setError(null);
    try {
      const r = await api<TurnResponse>("/api/companion/turn", { method: "POST", json: { draft, text: input.text ?? null, answering: input.answering ?? null, skip: input.skip ?? null, concernId: storyId } });
      setDraft(r.draft);
      setQ(r.questions[0] ?? null);
      setSafety(r.safety);
      setActions(r.actions);
      setEngine(r.engine);
      if (r.memory.length) setMemory(r.memory);
      const reply = [r.reply, r.questions[0] && !r.newStoryHint ? r.questions[0].ask : null].filter(Boolean).join(" ");
      setMsgs((m) => [...m, { id: idRef.current++, role: "companion", text: reply, edu: r.education }]);
    } catch (e) {
      setError((e as Error).message || "That didn't go through. Nothing was lost — please try again.");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (initialText && !started.current) { started.current = true; void send({ text: initialText }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (via: "typed" | "voice" = "typed") => {
    const t = text.trim();
    if (!t) return;
    setText("");
    void send({ text: t, via, answering: q ? { questionId: q.id, value: t, via: "said" } : undefined });
  };

  const editSlot = (section: "obs" | "enc" | "chk", key: string, value: string | null) => {
    setDraft((d) => ({ ...d, [section]: { ...d[section], [key]: { value, quote: null, via: value ? "edited" : null } satisfies Slot } }));
  };

  const reset = (keepStory = true) => {
    setDraft(emptyDraft()); setQ(null); setSafety([]); setActions([]); setError(null);
    if (!keepStory) { setStoryId(null); setMemory([]); }
    setMsgs([{ id: idRef.current++, role: "companion", text: "Tell me what's happening." }]);
  };

  const runAction = (a: CompanionAction) => {
    switch (a.type) {
      case "save_story": case "save_encounter": case "save_checkin": case "save_observation": setReview(a); return;
      case "new_story": {
        const last = draft.statements[draft.statements.length - 1] ?? "";
        setStoryId(null); setMemory([]); setDraft(emptyDraft()); setQ(null);
        setMsgs((m) => [...m, { id: idRef.current++, role: "companion", text: "Okay — starting a separate story. I won't assume the two are connected." }]);
        if (last) setTimeout(() => void send({ text: last, label: undefined }), 0);
        return;
      }
      case "open_region": router.push(`/explore?region=${a.region}`); return;
      case "find_care": router.push(`/care${a.level ? `?level=${a.level}` : ""}${storyId ? `${a.level ? "&" : "?"}story=${storyId}` : ""}`); return;
      case "open_story": router.push(`/story/${a.concernId}${a.tab ? `?tab=${a.tab}` : ""}`); return;
      case "open_summary": router.push(`/story/${a.concernId}/summary`); return;
      case "open_questions": router.push(`/story/${a.concernId}?tab=questions`); return;
    }
  };

  const section = sectionOf(draft.intent);
  const filled = useMemo(() => FIELDS[section].filter((f) => (draft[section] as Record<string, Slot>)[f.key]?.value).length + (draft.region ? 1 : 0), [draft, section]);
  const showPanel = draft.statements.length > 0 && ["new_observation", "update_existing", "encounter", "recovery_update"].includes(draft.intent);
  const urgent = safety[0];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-40 pt-6 md:px-8 md:pt-10" data-testid="companion">
      <div className={cx("grid gap-6", showPanel && "lg:grid-cols-[minmax(0,1fr)_380px]")}>
        <div className="min-w-0">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <LogoMark className="h-11 w-11" title="BodyStory Companion" />
              <div>
                <p className="eyebrow">BodyStory Companion</p>
                <h1 className="font-display text-3xl text-forest md:text-4xl">Tell me what&apos;s happening.</h1>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {signedIn && stories.length > 0 && (
                <label className="inline-flex items-center gap-2">
                  <span className="text-ink-soft">Talking about</span>
                  <select aria-label="Which health story" className="rounded-full bg-paper px-3 py-1.5 font-bold text-forest ring-1 ring-line" value={storyId ?? ""} onChange={(e) => { setStoryId(e.target.value || null); setMemory([]); reset(true); }}>
                    <option value="">Something new</option>
                    {stories.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </label>
              )}
              <Link href="/notice?mode=manual" className="rounded-full px-3 py-1.5 font-bold text-ink-soft ring-1 ring-line hover:text-forest">Use the step-by-step form</Link>
            </div>
          </header>

          {memory.length > 0 && (
            <details className="mt-4 rounded-2xl bg-mint/60 px-4 py-3 text-sm ring-1 ring-sage/60" open>
              <summary className="cursor-pointer font-bold text-forest">What I remember about “{storyTitle}”</summary>
              <ul className="mt-2 space-y-1 text-ink-soft">{memory.map((m) => <li key={m}>• {m}</li>)}</ul>
            </details>
          )}

          {urgent && <div className="mt-5 space-y-3" aria-live="assertive">{safety.map((g) => <CareAlert key={g.id} g={g} concernId={storyId} />)}</div>}

          {showPanel && (
            <div className="mt-4 lg:hidden">
              <button type="button" onClick={() => setPanelOpen((o) => !o)} aria-expanded={panelOpen} className="flex w-full items-center justify-between rounded-2xl bg-paper px-4 py-3 font-bold text-forest ring-1 ring-line" data-testid="captured-toggle">
                <span className="inline-flex items-center gap-2"><ListChecks className="h-4 w-4" aria-hidden /> What I&apos;ve captured ({filled})</span>
                <ChevronDown className={cx("h-4 w-4 transition-transform", panelOpen && "rotate-180")} aria-hidden />
              </button>
              {panelOpen && <div className="mt-2"><Captured draft={draft} section={section} onEdit={editSlot} /></div>}
            </div>
          )}

          <ol className="mt-6 space-y-4" aria-live="polite" aria-label="Conversation">
            <AnimatePresence initial={false}>
              {msgs.map((m) => (
                <motion.li key={m.id} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cx("flex gap-3", m.role === "user" && "justify-end")}>
                  {m.role === "companion" && <LogoMark className="mt-1 h-8 w-8 shrink-0" />}
                  <div className={cx("max-w-[min(36rem,85%)] rounded-[1.3rem] px-4 py-3 text-[1.02rem] leading-relaxed", m.role === "user" ? "bg-forest text-ivory" : "bg-paper text-charcoal ring-1 ring-line")} data-testid={m.role === "companion" ? "companion-msg" : "user-msg"}>
                    {m.text}
                    {m.role === "companion" && m.edu?.map((id) => EDU_TOPICS[id] && (
                      <details key={id} className="mt-3 rounded-xl bg-mint/70 px-3 py-2 text-[0.95rem] ring-1 ring-sage/60" data-testid="companion-edu">
                        <summary className="cursor-pointer font-bold text-forest"><BookOpen className="mr-1 inline h-4 w-4" aria-hidden />{EDU_TOPICS[id].title}</summary>
                        <p className="mt-1 text-ink-soft">{EDU_TOPICS[id].body}</p>
                      </details>
                    ))}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
            {busy && <li className="flex gap-3"><SproutLoader label="Thinking" /></li>}
          </ol>

          {msgs.length === 1 && !busy && (
            <div className="mt-5 flex flex-wrap gap-2" aria-label="Ways to start">
              {STARTERS.map((s) => <button key={s} type="button" onClick={() => setText(s)} className="rounded-full bg-paper px-4 py-2 text-sm text-ink-soft ring-1 ring-line hover:text-forest hover:ring-forest/40">{s}</button>)}
            </div>
          )}

          {q && !busy && (
            <div className="mt-4 space-y-2" data-testid="companion-question" data-qid={q.id}>
              {q.hint && <p className="text-sm text-ink-faint">{q.hint}</p>}
              {q.chips && (
                <div className="flex flex-wrap gap-2">
                  {q.chips.map((c) => <Chip key={c.value} className="!min-h-10 !py-2" onClick={() => void send({ answering: { questionId: q.id, value: c.value, via: "chip" }, label: c.label, via: "chip" })}>{c.label}</Chip>)}
                </div>
              )}
              <div className="flex flex-wrap gap-3 text-sm">
                {!q.chips?.some((c) => c.value === "unsure") && <button type="button" className="font-bold text-ink-soft underline-offset-4 hover:underline" onClick={() => void send({ answering: { questionId: q.id, value: "unsure", via: "chip" }, label: "I'm not sure", via: "chip" })}>I&apos;m not sure</button>}
                {!q.safetyCritical && <button type="button" className="font-bold text-ink-soft underline-offset-4 hover:underline" onClick={() => void send({ skip: q.id, label: "Skip this question", via: "chip" })}>Skip</button>}
              </div>
            </div>
          )}

          {actions.length > 0 && !busy && (
            <div className="mt-5 flex flex-wrap gap-2" data-testid="companion-actions">
              {actions.map((a) => (
                <Button key={a.type + a.label} size="sm" variant={a.type.startsWith("save") ? "primary" : "secondary"} onClick={() => runAction(a)}>
                  {a.label}
                </Button>
              ))}
            </div>
          )}

          {error && <Notice tone="attention" className="mt-4">{error}</Notice>}
          <div ref={endRef} />
        </div>

        {showPanel && (
          <aside className="hidden lg:block" aria-label="What I've captured">
            <div className="sticky top-24"><Captured draft={draft} section={section} onEdit={editSlot} /></div>
          </aside>
        )}
      </div>

      {/* Composer */}
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="fixed inset-x-0 bottom-[4.6rem] z-30 border-t border-line bg-ivory/95 px-4 py-3 backdrop-blur md:bottom-0 no-print">
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <label htmlFor="companion-input" className="sr-only">Your message</label>
          <textarea id="companion-input" data-testid="companion-input" rows={1} value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            placeholder={q ? "Answer in your own words…" : "Type, or tap the mic and speak…"} className={cx(inputCls, "max-h-40 min-h-12 resize-none")} />
          <VoiceInput compact onText={(t) => setText((p) => (p ? `${p} ${t}` : t))} />
          <Button type="submit" aria-label="Send" disabled={busy || !text.trim()} className="!h-12 !w-12 !p-0" data-testid="companion-send"><ArrowUp className="h-5 w-5" aria-hidden /></Button>
        </div>
        <p className="mx-auto mt-1.5 max-w-3xl text-center text-[0.72rem] text-ink-faint">
          {engine === "claude" ? "Your words are sent to Claude (Anthropic) to fill in the details — use made-up details in this prototype." : "Details are filled in by BodyStory's built-in rules."} Voice: your browser converts speech to text and may use its provider&apos;s speech service — only record your own voice. Nothing is saved until you review it. BodyStory doesn&apos;t diagnose.
          {draft.statements.length > 0 && <button type="button" onClick={() => reset(true)} className="ml-2 inline-flex items-center gap-1 font-bold underline-offset-4 hover:underline"><RotateCcw className="h-3 w-3" aria-hidden />Start over</button>}
        </p>
      </form>

      {review && (
        <ReviewDialog action={review} draft={draft} signedIn={signedIn} onClose={() => setReview(null)} onEdit={editSlot}
          onSaved={(concernId, kind) => {
            setReview(null);
            router.refresh();
            router.push(`/story/${concernId}?${kind === "story" ? "new=1" : "tab=timeline"}`);
          }} />
      )}
    </div>
  );
}

function Captured({ draft, section, onEdit }: { draft: Draft; section: "obs" | "enc" | "chk"; onEdit: (s: "obs" | "enc" | "chk", k: string, v: string | null) => void }) {
  const slots = draft[section] as Record<string, Slot>;
  const region = draft.region ? REGIONS[draft.region as RegionId]?.shortName : null;
  const known = FIELDS[section].filter((f) => slots[f.key]?.value);
  const unknown = FIELDS[section].filter((f) => !slots[f.key]?.value);
  return (
    <section className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-line" data-testid="captured-panel">
      <h2 className="font-bold text-forest">{SECTION_TITLE[section]}</h2>
      <p className="mt-0.5 text-xs text-ink-faint">Filled in from your own words. Tap a value to correct it.</p>
      <dl className="mt-4 space-y-3">
        {region && section === "obs" && <Row label="Where" value={`${region}${draft.side && draft.side !== "unsure" ? ` · ${draft.side}` : ""}`} via="said" />}
        {known.map((f) => <EditableRow key={f.key} def={f} slot={slots[f.key]} onSave={(v) => onEdit(section, f.key, v)} />)}
      </dl>
      {draft.conflicts.length > 0 && (
        <div className="mt-4 rounded-xl bg-amber-soft px-3 py-2 text-sm ring-1 ring-amber/60" data-testid="captured-conflicts">
          <p className="font-bold text-[#6b4b12]">Both statements kept</p>
          <ul className="mt-1 space-y-1">{draft.conflicts.map((c, i) => <li key={i}>Earlier: “{c.earlier}” · Later: “{c.later}”</li>)}</ul>
        </div>
      )}
      {unknown.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-bold text-ink-soft">Unknown so far ({unknown.length})</summary>
          <dl className="mt-2 space-y-2">{unknown.map((f) => <EditableRow key={f.key} def={f} slot={slots[f.key]} onSave={(v) => onEdit(section, f.key, v)} />)}</dl>
        </details>
      )}
    </section>
  );
}

function Row({ label, value, via }: { label: string; value: string; via: Slot["via"] }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wide text-ink-faint">{label}</dt>
      <dd className="flex items-start justify-between gap-2 text-[0.97rem] text-charcoal">{value}<ViaBadge via={via} /></dd>
    </div>
  );
}

function ViaBadge({ via }: { via: Slot["via"] }) {
  if (!via) return <span className="shrink-0 rounded-full px-2 py-0.5 text-[0.7rem] font-bold text-ink-faint ring-1 ring-dashed ring-line">Unknown</span>;
  const t = { said: "You said", chip: "You chose", edited: "You edited" }[via];
  return <span className="shrink-0 rounded-full bg-mint px-2 py-0.5 text-[0.7rem] font-bold text-forest ring-1 ring-sage">{t}</span>;
}

function EditableRow({ def, slot, onSave }: { def: FieldDef; slot: Slot; onSave: (v: string | null) => void }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(slot.value ?? "");
  useEffect(() => setVal(slot.value ?? ""), [slot.value]);
  const shown = slot.value ? def.options?.find((o) => o.v === slot.value)?.l ?? (slot.value === "unsure" ? "Not sure" : slot.value) : null;
  if (!editing) {
    return (
      <div>
        <dt className="text-xs font-bold uppercase tracking-wide text-ink-faint">{def.label}</dt>
        <dd className="flex items-start justify-between gap-2">
          <button type="button" onClick={() => setEditing(true)} className={cx("group text-left text-[0.97rem]", shown ? "text-charcoal" : "italic text-ink-faint")} aria-label={`Edit ${def.label}`}>
            {shown ?? "Unknown"} <Pencil className="ml-1 inline h-3 w-3 opacity-0 transition group-hover:opacity-60" aria-hidden />
          </button>
          <ViaBadge via={slot.via} />
        </dd>
        {slot.quote && slot.via === "said" && <p className="mt-0.5 text-xs text-ink-faint">From: “{slot.quote.length > 80 ? slot.quote.slice(0, 80) + "…" : slot.quote}”</p>}
      </div>
    );
  }
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-bold uppercase tracking-wide text-ink-faint" htmlFor={`edit-${def.key}`}>{def.label}</label>
      {def.options ? (
        <select id={`edit-${def.key}`} className={inputCls} value={val} onChange={(e) => setVal(e.target.value)}>
          <option value="">Unknown</option>
          {def.options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
        </select>
      ) : (
        <input id={`edit-${def.key}`} className={inputCls} value={val} maxLength={300} onChange={(e) => setVal(e.target.value)} />
      )}
      <div className="flex gap-2">
        <Button size="sm" type="button" onClick={() => { onSave(val.trim() || null); setEditing(false); }}><Check className="h-4 w-4" aria-hidden />Save</Button>
        <Button size="sm" type="button" variant="ghost" onClick={() => { setVal(slot.value ?? ""); setEditing(false); }}>Cancel</Button>
      </div>
    </div>
  );
}

function ReviewDialog({ action, draft, signedIn, onClose, onSaved, onEdit }: {
  action: CompanionAction; draft: Draft; signedIn: boolean; onClose: () => void;
  onSaved: (concernId: string, kind: "story" | "other") => void; onEdit: (s: "obs" | "enc" | "chk", k: string, v: string | null) => void;
}) {
  const [authed, setAuthed] = useState(signedIn);
  const [title, setTitle] = useState(() => draft.obs.what.value && draft.obs.what.value.length <= 60 ? draft.obs.what.value : "");
  const [reminder, setReminder] = useState<number | null>(7);
  const [fuReminder, setFuReminder] = useState(!!draft.enc.followUp.value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => { dialogRef.current?.focus(); const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const section = action.type === "save_encounter" ? "enc" : action.type === "save_checkin" ? "chk" : "obs";
  const heading = { save_story: "Review your new health story", save_observation: "Review this update", save_encounter: "Review this visit", save_checkin: "Review this check-in" }[action.type as "save_story"] ?? "Review";

  const confirm = async () => {
    setBusy(true); setError(null);
    try {
      let r: { concernId: string };
      if (action.type === "save_story") r = await api("/api/companion/act", { method: "POST", json: { type: "create_story", draft, title: title.trim() || null, reminderInDays: reminder } });
      else if (action.type === "save_observation") r = await api("/api/companion/act", { method: "POST", json: { type: "add_observation", concernId: action.concernId, draft } });
      else if (action.type === "save_encounter") r = await api("/api/companion/act", { method: "POST", json: { type: "add_encounter", concernId: action.concernId, draft, followUpReminder: fuReminder } });
      else if (action.type === "save_checkin") r = await api("/api/companion/act", { method: "POST", json: { type: "add_checkin", concernId: action.concernId, draft, nextInDays: reminder } });
      else return;
      onSaved(r.concernId, action.type === "save_story" ? "story" : "other");
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-charcoal/40 p-0 md:place-items-center md:p-6" role="presentation" onClick={onClose}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="review-title" onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-[1.75rem] bg-ivory p-6 shadow-2xl md:rounded-[1.75rem]" data-testid="review-dialog">
        <div className="flex items-start justify-between gap-3">
          <h2 id="review-title" className="font-display text-2xl text-forest">{heading}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-ink-soft hover:bg-mint"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-1 text-sm text-ink-soft">Check each detail. Anything marked Unknown stays unknown — nothing is guessed. Your original words are saved alongside.</p>
        {action.type === "save_story" && (
          <div className="mt-4">
            <label htmlFor="story-title" className="text-sm font-bold text-charcoal">Story name</label>
            <input id="story-title" className={cx(inputCls, "mt-1")} value={title} maxLength={80} placeholder="e.g. Lump under my left arm" onChange={(e) => setTitle(e.target.value)} />
          </div>
        )}
        <div className="mt-4"><Captured draft={draft} section={section} onEdit={onEdit} /></div>
        {(action.type === "save_story" || action.type === "save_checkin") && (
          <fieldset className="mt-4">
            <legend className="text-sm font-bold text-charcoal">Remind me to check in (a personal reminder, not a clinician&apos;s instruction)</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[3, 7, 14].map((d) => <Chip key={d} selected={reminder === d} className="!min-h-10 !py-2" onClick={() => setReminder(d)}>In {d} days</Chip>)}
              <Chip selected={reminder === null} className="!min-h-10 !py-2" onClick={() => setReminder(null)}>No reminder</Chip>
            </div>
          </fieldset>
        )}
        {action.type === "save_encounter" && draft.enc.followUp.value && (
          <label className="mt-4 flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-forest" checked={fuReminder} onChange={(e) => setFuReminder(e.target.checked)} />
            <span>Set a reminder for the follow-up you were given (“{draft.enc.followUp.value}”). It will be labelled as based on your clinician&apos;s instruction, as you remember it.</span>
          </label>
        )}
        {!authed ? (
          <div className="mt-5"><ConsentPanel onCreated={() => setAuthed(true)} /></div>
        ) : (
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={confirm} disabled={busy} data-testid="review-confirm">{busy ? "Saving…" : "Confirm & save"}</Button>
            <Button variant="ghost" onClick={onClose}>Keep talking</Button>
          </div>
        )}
        {error && <Notice tone="attention" className="mt-3">{error}</Notice>}
      </div>
    </div>
  );
}
