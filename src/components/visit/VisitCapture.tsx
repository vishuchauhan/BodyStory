"use client";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, FileUp, Keyboard, Mic, Quote, Trash2, Plus } from "lucide-react";
import type { EncounterDraft, Field } from "@/lib/ai/types";
import { parseDurationDays } from "@/lib/engine/text";
import { api, Button, Chip, cx, inputCls, Notice, Spinner } from "@/components/ui";
import { VoiceInput } from "@/components/ui/VoiceInput";

type Method = "voice" | "text" | "document";
interface Extracted { data: EncounterDraft; engine: "claude" | "rules"; notice: string; ungrounded: string[]; isDocument: boolean; sourceText: string }
interface DocInfo { documentId: string; status: string; note: string | null; textPreview: string | null; filename: string }

const PROMPTS = ["Who did you see, and where?", "What did they think it might be?", "What did they recommend you do?", "Did they say how long it should take to improve?", "When should you go back, or what should make you go back sooner?"];

export function VisitCapture({ concernId, concernTitle, today, knownClinics = [] }: { concernId: string; concernTitle: string; today: string; knownClinics?: { name: string; address: string | null }[] }) {
  const router = useRouter();
  const [stage, setStage] = useState<"method" | "input" | "review">("method");
  const [method, setMethod] = useState<Method>("text");
  const [text, setText] = useState("");
  const [doc, setDoc] = useState<DocInfo | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ex, setEx] = useState<Extracted | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // editable review state
  const [date, setDate] = useState<string>("");
  const [dateUnknown, setDateUnknown] = useState(false);
  const [provider, setProvider] = useState("");
  const [setting, setSetting] = useState("");
  const [facilityName, setFacilityName] = useState("");
  const [facilityAddress, setFacilityAddress] = useState("");
  const [providerName, setProviderName] = useState("");
  const [reason, setReason] = useState("");
  const [followUpContact, setFollowUpContact] = useState("");
  const [assessment, setAssessment] = useState("");
  const [management, setManagement] = useState<string[]>([]);
  const [expectation, setExpectation] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [reassess, setReassess] = useState("");
  const [notes, setNotes] = useState<"yes" | "no" | "unknown">("unknown");
  const [questions, setQuestions] = useState<string[]>([]);
  const [remind, setRemind] = useState<number | null>(null);

  async function upload(f: File) {
    setUploading(true); setError(null);
    const fd = new FormData();
    fd.append("file", f);
    fd.append("concernId", concernId);
    try {
      const res = await fetch("/api/documents", { method: "POST", body: fd });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      setDoc(j);
    } catch (e) { setError((e as Error).message); } finally { setUploading(false); }
  }

  async function extract() {
    setBusy(true); setError(null);
    try {
      const r = await api<Extracted>("/api/ai/encounter", { method: "POST", json: doc && doc.status === "extracted" ? { documentId: doc.documentId } : { text } });
      setEx(r);
      const d = r.data;
      setDate(d.date.value ?? ""); setDateUnknown(!d.date.value);
      setProvider(d.providerType.value ?? ""); setSetting(d.setting.value ?? "");
      setAssessment(d.assessment.value ?? "");
      setManagement(d.management.map((m) => m.value!).filter(Boolean));
      setExpectation(d.recoveryExpectation.value ?? ""); setFollowUp(d.followUp.value ?? ""); setReassess(d.reassessment.value ?? "");
      setNotes(r.isDocument ? "yes" : "unknown");
      setQuestions(d.questions);
      const days = parseDurationDays(d.followUp.value);
      setRemind(days ?? null);
      setStage("review");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  const missing = useMemo(() => [
    !assessment && "What the clinician thought",
    !management.length && "What was recommended",
    !expectation && "What improvement to expect",
    !followUp && "When to follow up",
    !reassess && "What should prompt you to come back sooner",
  ].filter(Boolean) as string[], [assessment, management, expectation, followUp, reassess]);

  async function save() {
    setBusy(true); setError(null);
    try {
      const sourceType = ex?.isDocument ? "clinical_document" : "patient_recollection";
      const r = await api<{ encounterId: string }>(`/api/concerns/${concernId}/encounters`, {
        method: "POST",
        json: {
          encounter: { date: dateUnknown || !date ? null : date, dateConfirmed: !dateUnknown && !!date, providerType: provider || null, setting: setting || null, reason: reason.trim() || null, facilityName: facilityName.trim() || null, facilityAddress: facilityAddress.trim() || null, providerName: providerName.trim() || null, followUpContact: followUpContact.trim() || null, notesAvailable: notes, captureMethod: method, extractedBy: ex?.engine ?? "manual" },
          sourceType, originalText: ex?.sourceText ?? text, documentId: doc?.documentId ?? null,
          items: { assessment: assessment || null, management: management.filter((m) => m.trim()), recoveryExpectation: expectation || null, followUp: followUp || null, reassessment: reassess || null },
          questions: questions.filter((q) => q.trim()),
          followUpReminder: remind ? { inDays: remind, label: `Follow-up: ${concernTitle}` } : null,
        },
      });
      router.push(`/story/${concernId}?highlight=${r.encounterId}`);
      router.refresh();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  const quote = (f: Field | undefined) => f?.quote ? <span className="mt-1 flex items-start gap-1 text-xs text-ink-faint"><Quote className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> from {ex?.isDocument ? "the document" : "your words"}: “{f.quote}”</span> : null;

  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 md:pt-12">
      <p className="eyebrow">Capture my visit · {concernTitle}</p>
      <AnimatePresence mode="wait">
        {stage === "method" && (
          <motion.div key="m" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <h1 className="mt-2 font-display text-4xl text-forest md:text-5xl">How was your appointment?</h1>
            <p className="mt-2 text-lg text-ink-soft">Capture it while it&apos;s fresh — it takes under a minute. Use your own words; you don&apos;t need to record anyone.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {([["voice", Mic, "Say it", "Speak a quick voice note in your own words."], ["text", Keyboard, "Type it", "Write what you remember, with prompts if you like."], ["document", FileUp, "Add a document", "A visit summary, instructions, a PDF or a photo."]] as const).map(([m, Icon, t, d]) => (
                <button key={m} onClick={() => { setMethod(m); setStage("input"); }} className="group rounded-[1.5rem] bg-paper p-6 text-left ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-forest/40" data-testid={`method-${m}`}>
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-mint text-forest transition group-hover:bg-forest group-hover:text-ivory"><Icon className="h-5 w-5" /></span>
                  <p className="mt-4 font-display text-2xl text-forest">{t}</p>
                  <p className="mt-1 text-sm text-ink-soft">{d}</p>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {stage === "input" && (
          <motion.div key="i" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mt-4">
            {method === "document" ? (
              <div>
                <h1 className="font-display text-4xl text-forest">Add a document</h1>
                <p className="mt-2 text-ink-soft">The original is kept exactly as you add it. We&apos;ll try to read the text so you can check what it says.</p>
                <button onClick={() => fileRef.current?.click()} className="mt-6 flex w-full flex-col items-center justify-center gap-2 rounded-[1.5rem] border-2 border-dashed border-sage-deep/60 bg-mint/40 px-6 py-12 text-forest hover:bg-mint" disabled={uploading}>
                  {uploading ? <><Spinner /> Uploading and reading…</> : <><FileUp className="h-8 w-8" /><span className="font-bold">Choose a PDF, photo or text file</span><span className="text-sm text-ink-faint">Up to 10 MB</span></>}
                </button>
                <input ref={fileRef} type="file" accept="application/pdf,image/png,image/jpeg,image/webp,image/heic,text/plain" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} data-testid="doc-input" aria-label="Upload a document" />
                {doc && (
                  <div className="mt-5 space-y-3">
                    <p className="font-bold">{doc.filename}</p>
                    {doc.status === "extracted" ? (
                      <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-paper p-4 text-sm ring-1 ring-line" data-testid="doc-preview">{doc.textPreview}</pre>
                    ) : (
                      <Notice tone="attention" title="We couldn't read the text automatically">{doc.note} <span className="block mt-1">Type what the document says below — the original stays attached.</span></Notice>
                    )}
                    {doc.status !== "extracted" && <textarea aria-label="Key details from the document" rows={5} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Assessment: … Plan: … Follow-up: …" />}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <h1 className="font-display text-4xl text-forest">{method === "voice" ? "Tell us about the visit" : "What happened at the visit?"}</h1>
                <p className="mt-2 text-ink-soft">Just your recollection — it will be saved as what <i>you</i> remember, not as a clinical record.</p>
                {method === "voice" && <VoiceInput className="mt-5" onText={(t) => setText((p) => (p ? p + " " : "") + t)} />}
                <textarea aria-label="Your description of the visit" rows={6} className={cx(inputCls, "mt-4 text-lg leading-relaxed")} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. The physical therapist said it might be a muscle injury and told me to ice the area." data-testid="visit-text" />
                <div className="mt-3">
                  <p className="text-sm font-bold text-ink-soft">Not sure what to include? Tap a prompt:</p>
                  <div className="mt-2 flex flex-wrap gap-2">{PROMPTS.map((p) => <button key={p} onClick={() => setText((t) => (t ? t.trimEnd() + "\n" : "") + p.replace(/\?$/, ": "))} className="rounded-full bg-ivory-deep px-3 py-1.5 text-sm hover:bg-mint">{p}</button>)}</div>
                </div>
              </div>
            )}
            {error && <Notice tone="urgent" className="mt-4">{error}</Notice>}
            <div className="mt-8 flex items-center justify-between">
              <Button variant="ghost" onClick={() => setStage("method")}><ArrowLeft className="h-4 w-4" /> Back</Button>
              <Button onClick={extract} disabled={busy || (doc?.status === "extracted" ? false : text.trim().length < 5)} data-testid="visit-extract">{busy ? <><Spinner /> Organising…</> : <>Organise it <ArrowRight className="h-4 w-4" /></>}</Button>
            </div>
          </motion.div>
        )}

        {stage === "review" && ex && (
          <motion.div key="r" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4" data-testid="visit-review">
            <h1 className="font-display text-4xl text-forest">Check what we captured</h1>
            <Notice tone="info" className="mt-4"><span className="text-sm">{ex.notice}{ex.ungrounded.length ? ` ${ex.ungrounded.length} suggested detail(s) were removed because they didn't appear in the source text.` : ""}</span></Notice>
            <p className="mt-3 text-sm font-bold">Will be saved as: <span className={cx("rounded-full px-2.5 py-0.5", ex.isDocument ? "bg-white ring-1 ring-forest/40" : "bg-amber-soft ring-1 ring-amber/50")}>{ex.isDocument ? "From a document you added" : "Your recollection"}</span></p>

            <div className="mt-6 space-y-5">
              <Row label="When was the visit?">
                <div className="flex flex-wrap items-center gap-3">
                  <input type="date" aria-label="Visit date" max={today} value={dateUnknown ? "" : date} disabled={dateUnknown} onChange={(e) => setDate(e.target.value)} className={cx(inputCls, "w-auto")} />
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dateUnknown} onChange={(e) => setDateUnknown(e.target.checked)} /> I don&apos;t know</label>
                </div>
                {quote(ex.data.date)}
              </Row>
              <div className="grid gap-5 sm:grid-cols-2">
                <Row label="Who did you see?"><input aria-label="Provider" className={inputCls} value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="Not available" data-testid="field-provider" />{quote(ex.data.providerType)}</Row>
                <Row label="Type of place"><input aria-label="Setting" className={inputCls} value={setting} onChange={(e) => setSetting(e.target.value)} placeholder="e.g. walk-in clinic" />{quote(ex.data.setting)}</Row>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Row label="Clinic or hospital name (optional)">
                  <input aria-label="Clinic name" list="known-clinics" className={inputCls} value={facilityName} maxLength={160} onChange={(e) => { setFacilityName(e.target.value); const k = knownClinics.find((x) => x.name === e.target.value); if (k?.address && !facilityAddress) setFacilityAddress(k.address); }} placeholder="Not available" data-testid="field-clinic" />
                  <datalist id="known-clinics">{knownClinics.map((k) => <option key={k.name} value={k.name}>{k.address ?? ""}</option>)}</datalist>
                  {knownClinics.length > 0 && <p className="mt-1 text-xs text-ink-faint">Suggestions come from clinics you&apos;ve recorded before.</p>}
                </Row>
                <Row label="Clinic address (optional)"><input aria-label="Clinic address" className={inputCls} value={facilityAddress} maxLength={300} onChange={(e) => setFacilityAddress(e.target.value)} placeholder="Not available" /></Row>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Row label="Provider name (optional)"><input aria-label="Provider name" className={inputCls} value={providerName} maxLength={120} onChange={(e) => setProviderName(e.target.value)} placeholder="Not available" /></Row>
                <Row label="Reason for the visit"><input aria-label="Reason for visit" className={inputCls} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} placeholder="Not available" /></Row>
              </div>
              <Row label="What did they think it might be?" missing={!assessment}><input aria-label="Assessment" className={inputCls} value={assessment} onChange={(e) => setAssessment(e.target.value)} placeholder="Not available — add it if you know" data-testid="field-assessment" />{quote(ex.data.assessment)}</Row>
              <Row label="What did they recommend?" missing={!management.length}>
                <ul className="space-y-2">
                  {management.map((m, i) => (
                    <li key={i} className="flex gap-2">
                      <input aria-label={`Recommendation ${i + 1}`} className={inputCls} value={m} onChange={(e) => setManagement((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))} data-testid="field-management" />
                      <button aria-label="Remove recommendation" onClick={() => setManagement((arr) => arr.filter((_, j) => j !== i))} className="rounded-full p-2 text-ink-faint hover:text-alert"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
                {ex.data.management.map((m, i) => <span key={i}>{quote(m)}</span>)}
                <button onClick={() => setManagement((m) => [...m, ""])} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-forest link-underline"><Plus className="h-3.5 w-3.5" /> Add a recommendation</button>
              </Row>
              <Row label="What improvement should you expect?" missing={!expectation}><input aria-label="Expected recovery" className={inputCls} value={expectation} onChange={(e) => setExpectation(e.target.value)} placeholder="Not available" data-testid="field-expectation" />{quote(ex.data.recoveryExpectation)}</Row>
              <Row label="When should you follow up?" missing={!followUp}><input aria-label="Follow-up" className={inputCls} value={followUp} onChange={(e) => { setFollowUp(e.target.value); setRemind(parseDurationDays(e.target.value)); }} placeholder="Not available" data-testid="field-followup" />{quote(ex.data.followUp)}</Row>
              <Row label="Who should you contact for follow-up? (optional)"><input aria-label="Follow-up contact" className={inputCls} value={followUpContact} maxLength={200} onChange={(e) => setFollowUpContact(e.target.value)} placeholder="Not available" /></Row>
              <Row label="What should make you go back sooner?" missing={!reassess}><input aria-label="When to seek reassessment" className={inputCls} value={reassess} onChange={(e) => setReassess(e.target.value)} placeholder="Not available" />{quote(ex.data.reassessment)}</Row>
              <Row label="Do you have the clinician's own notes or a visit summary?">
                <div className="flex flex-wrap gap-2">{([["yes", "Yes"], ["no", "No"], ["unknown", "Not sure"]] as const).map(([v, l]) => <Chip key={v} selected={notes === v} onClick={() => setNotes(v)} className="min-h-0 px-3 py-1.5 text-sm" data-testid={`notes-${v}`}>{l}</Chip>)}</div>
              </Row>
              {ex.data.uncertainties.length > 0 && <Notice tone="calm" title="You mentioned you weren't sure about">{ex.data.uncertainties.map((u) => <p key={u}>“{u}”</p>)}</Notice>}
            </div>

            {missing.length > 0 && (
              <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-8 rounded-[1.5rem] border-2 border-dashed border-amber/70 bg-amber-soft/40 p-5" data-testid="visit-missing">
                <p className="font-display text-xl text-forest">Still unavailable from this visit</p>
                <ul className="mt-2 flex flex-wrap gap-2">{missing.map((m) => <li key={m} className="rounded-full bg-paper px-3 py-1 text-sm ring-1 ring-amber/50">{m}</li>)}</ul>
                <p className="mt-3 text-sm text-ink-soft">That&apos;s common — it doesn&apos;t mean anything went wrong. These will be marked &ldquo;Not available&rdquo;, never guessed. You can ask about them by phone, portal message or at your next visit:</p>
                {!expectation && <p className="mt-2 text-sm font-bold">“What improvement should I expect, and when should I contact you again?”</p>}
              </motion.section>
            )}

            <div className="mt-6 rounded-[1.5rem] bg-paper p-5 ring-1 ring-line">
              <p className="font-bold">Questions to remember for next time</p>
              {questions.map((q, i) => <input key={i} aria-label={`Question ${i + 1}`} className={cx(inputCls, "mt-2")} value={q} onChange={(e) => setQuestions((arr) => arr.map((x, j) => (j === i ? e.target.value : x)))} />)}
              <button onClick={() => setQuestions((q) => [...q, ""])} className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-forest link-underline"><Plus className="h-3.5 w-3.5" /> Add a question</button>
            </div>

            <div className="mt-6 rounded-[1.5rem] bg-paper p-5 ring-1 ring-line">
              <p className="font-bold">Check-in reminder</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[3, 7, 14].map((d) => <Chip key={d} selected={remind === d} onClick={() => setRemind(d)} className="min-h-0 px-3 py-1.5 text-sm">In {d} days</Chip>)}
                {remind && ![3, 7, 14].includes(remind) && <Chip selected className="min-h-0 px-3 py-1.5 text-sm">In {remind} days</Chip>}
                <Chip selected={remind === null} onClick={() => setRemind(null)} className="min-h-0 px-3 py-1.5 text-sm">No reminder</Chip>
              </div>
              <p className="mt-2 text-xs text-ink-faint">{followUp && parseDurationDays(followUp) === remind ? "Matches the follow-up timing you recorded." : "Your own choice — not a clinician's instruction."} Don&apos;t wait for it if things change.</p>
            </div>

            {error && <Notice tone="urgent" className="mt-4">{error}</Notice>}
            <div className="mt-8 flex items-center justify-between">
              <Button variant="ghost" onClick={() => setStage("input")}><ArrowLeft className="h-4 w-4" /> Back</Button>
              <Button size="lg" onClick={save} disabled={busy} data-testid="visit-save">{busy ? <><Spinner /> Saving…</> : "Add to my story"}</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Row({ label, missing, children }: { label: string; missing?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 flex items-center gap-2 text-sm font-bold">{label}{missing && <span className="rounded-md border border-dashed border-ink-faint/60 px-1.5 text-xs font-normal text-ink-faint">Not available</span>}</p>
      {children}
    </div>
  );
}
