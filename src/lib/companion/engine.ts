// BodyStory Companion — deterministic turn engine (pure, testable, client-safe).
// Generative AI may supply *extracted slots* (each grounded in a verbatim quote) and a short
// acknowledgement. Everything else — which question comes next, what's safety-relevant,
// which actions are offered — is decided here by reviewed rules.
import { CHK_FIELDS, ENC_FIELDS, OBS_FIELDS, type CompanionAction, type Draft, type Intent, type Question, type Slot } from "./types";
import { checkinBank, ENC_BANK, OBS_BANK } from "./questions";
import { changeSignals, mentionsNewObservation, sentenceCase } from "../engine/text";
import { detectRegion, extractEncounter, parseObservation } from "../ai/rules";
import { inferTemplate } from "../engine/template";
import { assessSafety } from "../engine/protocols";
import type { SafetyGuidance } from "../content/education";
import { REGIONS } from "../content/regions";
import type { RegionId } from "../anatomy-types";

export type Section = "obs" | "enc" | "chk";
export type Extracted = { region?: string | null; side?: string | null; obs?: Partial<Record<string, Slot>>; enc?: Partial<Record<string, Slot>>; chk?: Partial<Record<string, Slot>>; intent?: Intent | null };

/** What the Companion already knows about the selected story (its memory). */
export interface StoryContext {
  concernId: string;
  title: string;
  region: string | null;
  template: string | null;
  hasManagement: boolean;
  hasEncounter: boolean;
  /** all patient words recorded in this story, for safety rules */
  text: string;
  /** short "what I remember" lines shown to the person */
  memory: string[];
}

const said = (value: string | null | undefined, quote?: string | null): Slot => ({ value: value ?? null, quote: value ? quote ?? value : null, via: value ? "said" : null });
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
export const isUnsure = (t: string) => /^\s*(i'?m not sure|not sure|unsure|don'?t know|i don'?t know|no idea|can'?t remember|i don'?t remember|don'?t remember|dunno)\b/i.test(t);

// ---------------------------------------------------------------- intent
const ENCOUNTER_RE = /\b(went to (?:a |the |my )?(?:doctor|clinic|hospital|urgent care|er|physio\w*|gp|walk-in|sports)|went to (?:the )?(?:[A-Z][\w'&.-]*\s+){1,4}(?:Clinic|Hospital|Center|Centre|Care|Practice|Physio\w*)|i saw (?:a |the |my )|visited (?:a |the |my )|been to (?:a |the )|had an appointment|at the (?:clinic|hospital|doctor)|(?:doctor|physio\w*|physical therapist|therapist|nurse|pt|gp|clinician|provider|dr\.? [A-Z]\w+)\b[^.]{0,40}\b(?:said|told|gave|recommended|advised|prescribed))/i;
const FIND_RE = /\b(where (?:can|should|do) i (?:go|get|find)|find (?:a |an |me a )?(?:doctor|clinic|hospital|care|urgent care|gp)|near me|nearby|closest (?:clinic|hospital|doctor|urgent care))\b/i;
const PREP_RE = /\b(what (?:should|can|do) i ask|questions? (?:for|to ask)|prepare for (?:my |the )?(?:appointment|visit)|what to (?:ask|say|tell))\b/i;
const SUMMARY_RE = /\b(summary|share (?:my|this|it)|send (?:it |this )?to (?:my |the )?doctor|print (?:it|my))\b/i;
const BODY_Q_RE = /^(?:what|why|how|where|which|is|are|can|does|do)\b[^.]*\?\s*$/i;
const OBS_START_RE = /\b(i (?:have|noticed|found|felt|got|see|saw|am having|'ve (?:got|had|noticed))|there'?s (?:a|an|some)|my \w+ (?:has|is|hurts|feels)|(?:started|begun|began) (?:hurting|to hurt))\b/i;

export function classifyIntent(text: string, ctx: { story: StoryContext | null; current: Intent | null; pending: Section | null }): Intent {
  const t = text.trim();
  if (FIND_RE.test(t)) return "find_care";
  if (PREP_RE.test(t)) return "physician_questions";
  if (SUMMARY_RE.test(t) && !OBS_START_RE.test(t)) return "summary";
  if (ENCOUNTER_RE.test(t)) return "encounter";
  if (BODY_Q_RE.test(t) && !OBS_START_RE.test(t) && !ctx.pending) return "body_question";
  // Mid-conversation answers keep the current thread.
  if (ctx.pending && ctx.current) return ctx.current;
  if (ctx.story) {
    const region = detectRegion(t);
    if (region && ctx.story.region && region !== ctx.story.region && OBS_START_RE.test(t)) return "new_observation";
    if (changeSignals(t).length || /\b(update|since last|still|now it|it'?s (?:getting|been))\b/i.test(t)) return "recovery_update";
    if (OBS_START_RE.test(t)) return "update_existing";
  }
  return "new_observation";
}

// ---------------------------------------------------------------- rule extraction
const FACILITY_RE = /\b(?:at|to)\s+(?:the\s+)?((?:[A-Z][\w'&.-]*\s+){0,4}(?:Clinic|Hospital|Medical Center|Medical Centre|Health Center|Health Centre|Urgent Care|Physical Therapy|Physiotherapy|Practice|Walk-?in))\b/;
const PROVIDER_NAME_RE = /\b((?:Dr\.?|Doctor)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)|\b(?:named|called)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/;
const FACILITY_TYPE_RE = /\b(sports (?:walk-in )?clinic|walk-in clinic|urgent care|emergency (?:room|department)|\bER\b|primary care|family doctor|gp surgery|physical therapy clinic|physio(?:therapy)? clinic|hospital|clinic)\b/i;
const WHAT_EXTRA: [RegExp, string][] = [
  [/\bblood\b[^.]{0,40}\b(urine|pee|bathroom|toilet)\b|\b(urine|pee)\b[^.]{0,30}\bblood\b/i, "Blood noticed when using the bathroom"],
  [/\bheadaches?\b/i, "Headaches"],
  [/\b(tired|fatigue[d]?|exhausted|no energy|worn out)\b/i, "Persistent tiredness"],
  [/\b(knee|ankle|wrist|elbow|hip|shoulder)\b[^.]{0,30}\b(hurt\w*|pain|ache\w*|sore|discomfort)|\b(hurt\w*|pain|ache\w*|sore|discomfort)\b[^.]{0,30}\b(knee|ankle|wrist|elbow|hip|shoulder)\b/i, ""],
];

export function extractByRules(text: string, intent: Intent, now: Date): Extracted {
  const out: Extracted = { obs: {}, enc: {}, chk: {} };
  const region = detectRegion(text);
  if (region) out.region = region;
  const o = parseObservation(text);
  if (o.side) out.side = o.side;
  if (intent === "encounter") {
    const e = extractEncounter(text, { isDocument: false, now });
    const set = (k: string, f: { value: string | null; quote: string | null }) => { if (f.value) out.enc![k] = said(f.value, f.quote); };
    set("date", e.date); set("providerRole", e.providerType); set("reason", e.reason); set("assessment", e.assessment);
    set("recoveryExpectation", e.recoveryExpectation); set("followUp", e.followUp);
    if (e.management.length) out.enc!.management = said(e.management.map((m) => m.value).join("; "), e.management.map((m) => m.quote).join(" … "));
    const ft = text.match(FACILITY_TYPE_RE); if (ft) out.enc!.facilityType = said(sentenceCase(ft[1]), ft[1]);
    else if (e.setting.value) out.enc!.facilityType = said(e.setting.value, e.setting.quote);
    const fn = text.match(FACILITY_RE); if (fn) out.enc!.facilityName = said(fn[1].trim(), fn[1].trim());
    const pn = text.match(PROVIDER_NAME_RE); if (pn) out.enc!.providerName = said((pn[1] ?? pn[2]).trim());
    if (/\b(visit summary|after[- ]visit summary|printout|discharge (?:papers|notes)|gave me (?:a |some )?(?:notes|paperwork|leaflet))\b/i.test(text)) out.enc!.visitSummary = said("yes", text.match(/visit summary|after[- ]visit summary|printout|discharge (?:papers|notes)|notes|paperwork|leaflet/i)?.[0]);
    return out;
  }
  if (intent === "recovery_update") {
    const sig = changeSignals(text);
    const status = sig.includes("worsening") ? "worsening" : sig.includes("improving") ? "improving" : sig.includes("unchanged") ? "unchanged" : null;
    if (status) out.chk!.status = said(status, text);
    if (mentionsNewObservation(text)) out.chk!.newObservations = said(text.trim(), text.trim());
    const helped = text.match(/\b(?:the )?(?:icing|ice|stretch\w*|exercises?|medicine|medication|tablets?|cream|rest\w*|treatment|it)\s+(?:has |have |hasn'?t |haven'?t |didn'?t |doesn'?t )?(?:really )?(helped|help\w*|not helped|made no difference|made it better|isn'?t helping|is helping)/i);
    if (helped) out.chk!.managementHelped = said(/n'?t|no difference|not/i.test(helped[0]) ? "no" : "yes", helped[0]);
    out.chk!.note = said(text.trim(), text.trim());
    return out;
  }
  // observation
  let what = o.what.value ? { v: o.what.value, q: o.what.quote } : null;
  if (!what) for (const [re, label] of WHAT_EXTRA) { const m = text.match(re); if (m && label) { what = { v: label, q: m[0] }; break; } if (m && !label) { what = { v: sentenceCase(m[0]), q: m[0] }; break; } }
  if (what) out.obs!.what = said(what.v, what.q);
  if (o.noticedWhen.value) out.obs!.noticedWhen = said(o.noticedWhen.value, o.noticedWhen.quote);
  if (o.activity.value) out.obs!.activity = said(o.activity.value, o.activity.quote);
  else {
    const act = text.match(/\bI was ((?:doing|playing|lifting|running|walking|gardening|exercising|working out|swimming|cycling|training|showering|stretching)\b[\w\s'-]{0,30}?)(?=\s+(?:last|yesterday|this|on|when|and|at)\b|[.,;!]|$)/i);
    if (act) out.obs!.activity = said(act[1].trim(), act[1].trim());
  }
  if (o.changing) out.obs!.changing = said(o.changing, text.match(/bigger|larger|grow\w*|smaller|shrink\w*|same|worse|better/i)?.[0] ?? text);
  if (o.pain) out.obs!.pain = said(o.pain, text.match(/doesn'?t hurt|does not hurt|no pain|painless|not painful|hurts?|painful|sore|tender|aches?/i)?.[0] ?? text);
  if (o.assumption.value) out.obs!.assumption = said(o.assumption.value, o.assumption.quote);
  if (/\b(night sweats?|fevers?|weight loss|losing weight)\b/i.test(text)) out.obs!.associated = said(text.match(/[^.]*\b(night sweats?|fevers?|weight loss|losing weight)\b[^.]*/i)![0].trim());
  if (/\b(more than once|again|every time|a few times|several times|twice)\b/i.test(text)) out.obs!.repeat = said("yes", text.match(/more than once|again|every time|a few times|several times|twice/i)![0]);
  if (/\b(blood\w*)\b[^.]{0,30}\b(urine|pee)\b|\b(urine|pee)\b[^.]{0,30}\bblood\b/i.test(text)) out.obs!.clarify = said("in my urine", text.match(/[^.]*\b(urine|pee)\b[^.]*/i)![0].trim());
  if (/\b(haven'?t|have not|not yet) (?:seen|been to|gone to) (?:a |the |anyone|anybody)/i.test(text)) out.obs!.care = said("no", text.match(/(haven'?t|have not|not yet) (?:seen|been to|gone to) (?:a |the |anyone|anybody)\S*/i)![0]);
  return out;
}

// ---------------------------------------------------------------- merging
function sectionKeys(s: Section) { return (s === "obs" ? OBS_FIELDS : s === "enc" ? ENC_FIELDS : CHK_FIELDS) as readonly string[]; }

/** Fills empty slots; when a new statement disagrees with an earlier one, keeps the earlier value and records a conflict. */
export function merge(draft: Draft, ex: Extracted): { draft: Draft; captured: string[] } {
  const d: Draft = structuredClone(draft);
  const captured: string[] = [];
  if (ex.region && !d.region) { d.region = ex.region; captured.push("region"); }
  if (ex.side && !d.side) d.side = ex.side;
  for (const s of ["obs", "enc", "chk"] as const) {
    const part = ex[s];
    if (!part) continue;
    for (const [k, slot] of Object.entries(part)) {
      if (!slot?.value || !sectionKeys(s).includes(k)) continue;
      const cur = (d[s] as Record<string, Slot>)[k];
      if (!cur?.value) {
        (d[s] as Record<string, Slot>)[k] = slot;
        captured.push(`${s}.${k}`);
      } else if (cur.via !== "edited" && norm(cur.value) !== norm(slot.value) && !(s === "chk" && k === "note") && !isUnsure(cur.value)) {
        const exists = d.conflicts.some((c) => c.section === s && c.field === k && c.later === slot.value);
        // A progression ("getting bigger") after "same" is new information, not a contradiction, only for check-ins.
        if (!exists) d.conflicts.push({ section: s, field: k, earlier: cur.value, later: slot.value });
      }
    }
  }
  return { draft: d, captured };
}

// ---------------------------------------------------------------- answers
const YES = /^\s*(yes|yeah|yep|yup|i have|i did|it has|correct|definitely)\b/i;
const NO = /^\s*(no|nope|nah|not really|none|nothing|i haven'?t|i didn'?t|it hasn'?t|never)\b/i;

/** Maps a free-text answer to the pending question onto that question's field. */
export function mapAnswer(qn: Question, text: string): string | null {
  const t = text.trim();
  if (!t) return null;
  if (isUnsure(t)) return qn.field === "status" ? "uncertain" : "unsure";
  const sig = changeSignals(t);
  switch (qn.field) {
    case "changing": return sig.includes("worsening") ? "growing" : sig.includes("improving") ? "shrinking" : sig.includes("unchanged") ? "same" : /comes and goes|on and off/i.test(t) ? "comes-and-goes" : NO.test(t) ? "same" : null;
    case "status": return sig.includes("worsening") ? "worsening" : sig.includes("improving") ? "improving" : sig.includes("unchanged") || NO.test(t) ? "unchanged" : null;
    case "pain": return NO.test(t) || /doesn'?t hurt|painless|no pain/i.test(t) ? "none" : /\b(a lot|severe|really bad|terrible)\b/i.test(t) ? "severe" : /\b(a little|a bit|slight|mild)\b/i.test(t) ? "mild" : YES.test(t) || /hurts?|sore|pain/i.test(t) ? "moderate" : null;
    case "care": return /planning|going to|will (?:see|book)|booked/i.test(t) ? "planning" : NO.test(t) ? "no" : YES.test(t) ? "yes" : null;
    case "impact": return NO.test(t) ? "none" : /\b(a lot|very much|can'?t)\b/i.test(t) ? "a-lot" : YES.test(t) || /\bsome\b/i.test(t) ? "some" : null;
    case "managementHelped": return /\bpartly|a bit|somewhat|a little\b/i.test(t) ? "partly" : NO.test(t) || /not helped|didn'?t help|no difference/i.test(t) ? "no" : YES.test(t) || /helped/i.test(t) ? "yes" : null;
    case "associated": case "repeat": case "visitSummary": case "evaluated":
      if (NO.test(t)) return "no";
      if (YES.test(t) && t.split(/\s+/).length <= 3) return "yes";
      return t;
    case "newObservations": return NO.test(t) ? "nothing new" : t;
    default: return NO.test(t) && qn.optional ? "none" : t;
  }
}

/** Applies an answer to a specific question (chip or words). Returns the updated draft. */
export function answer(draft: Draft, qn: Question, value: string, via: "chip" | "said"): Draft {
  const d: Draft = structuredClone(draft);
  const slot: Slot = { value, quote: via === "chip" ? null : value, via };
  const sec = d[qn.section] as Record<string, Slot>;
  const cur = sec[qn.field];
  if (cur?.value && norm(cur.value) !== norm(value) && cur.via !== "edited" && !isUnsure(cur.value)) {
    d.conflicts.push({ section: qn.section, field: qn.field, earlier: cur.value, later: value });
  } else sec[qn.field] = slot;
  if (!d.answered.includes(qn.id)) d.answered.push(qn.id);
  return d;
}

// ---------------------------------------------------------------- questions
export function templateFor(draft: Draft, story: StoryContext | null): string {
  if (draft.template) return draft.template;
  if (story?.template && draft.intent !== "new_observation") return story.template;
  return inferTemplate([draft.obs.what.value, ...draft.statements].filter(Boolean).join(". "), draft.region as RegionId | null);
}

export function sectionFor(intent: Intent): Section | null {
  if (intent === "encounter") return "enc";
  if (intent === "recovery_update") return "chk";
  if (intent === "new_observation" || intent === "update_existing") return "obs";
  return null;
}

/** The next one or two unanswered, relevant questions. Safety-critical ones are never dropped. */
export function nextQuestions(draft: Draft, story: StoryContext | null, max = 1): Question[] {
  const sec = sectionFor(draft.intent);
  if (!sec) return [];
  const bank = sec === "obs" ? OBS_BANK[templateFor(draft, story)] ?? OBS_BANK.general : sec === "enc" ? ENC_BANK : checkinBank(story?.template ?? draft.template, !!story?.hasManagement || !!draft.enc.management.value);
  const open = bank.filter((qn) => {
    if (draft.answered.includes(qn.id) || draft.skipped.includes(qn.id)) return false;
    const v = (draft[qn.section] as Record<string, Slot>)[qn.field]?.value;
    if (v) return false;
    // Updating an existing story: don't re-ask things the story already has.
    if (sec === "obs" && story && draft.intent === "update_existing" && ["care", "assumption", "activity"].includes(qn.field)) return false;
    return true;
  });
  const critical = open.filter((x) => x.safetyCritical);
  // Clarify ambiguous reports (e.g. where blood was seen) before anything else.
  const first = open[0]?.id === "clarify" ? [open[0]] : [];
  const ordered = [...first, ...open.filter((x) => !first.includes(x))];
  const picked = ordered.slice(0, max);
  // Ensure an unanswered safety-critical question is asked no later than the 3rd turn's worth of questions.
  if (critical.length && !picked.some((p) => p.safetyCritical) && draft.answered.length >= 3) picked.splice(max - 1, 1, critical[0]);
  return picked;
}

// ---------------------------------------------------------------- safety + education
export function safetyFor(draft: Draft, story: StoryContext | null): SafetyGuidance[] {
  const template = templateFor(draft, story);
  const text = [story?.text, ...draft.statements, draft.obs.associated.value, draft.obs.clarify.value === "in my urine" ? "blood in my urine" : draft.obs.clarify.value === "in my stool" ? "blood in my stool" : null, draft.obs.associated.value === "can't put weight on it" ? "can't put weight on it" : null, draft.obs.associated.value === "sudden severe headache" ? "sudden severe headache" : null].filter(Boolean).join(". ");
  const growing = draft.obs.changing.value === "growing" || draft.chk.status.value === "worsening";
  return assessSafety({
    template: template as never,
    text,
    growing,
    worsening: growing,
    improving: draft.chk.status.value === "improving" || draft.obs.changing.value === "shrinking",
    noticedWhen: draft.obs.noticedWhen.value,
    hasEncounter: !!story?.hasEncounter || draft.intent === "encounter",
  });
}

export function educationFor(draft: Draft, story: StoryContext | null): string[] {
  const t = templateFor(draft, story);
  const ids: string[] = [];
  const o = draft.obs;
  if (t === "lump-swelling" && draft.region === "underarm") ids.push("underarm-tissues");
  if (o.activity.value && o.activity.value !== "nothing in particular" && o.activity.value !== "unsure") ids.push("timing-not-cause");
  if (t === "lump-swelling" && o.pain.value === "none") ids.push("painless-can-matter");
  if (o.assumption.value && o.assumption.value !== "unsure" && o.assumption.value !== "none") ids.push("symptom-not-diagnosis");
  if (t === "lump-swelling" && (o.changing.value === "growing" || draft.chk.status.value === "worsening")) ids.push("growing-lump-evaluation");
  if (t === "urinary") ids.push("blood-urine-once");
  if (t === "headache") ids.push("headache-pattern");
  if (t === "digestive") ids.push("digestive-pattern");
  if (t === "fatigue") ids.push("fatigue-pattern");
  if (t === "skin") ids.push("skin-change");
  if (draft.intent === "encounter" && ["unsure", "none given", "not discussed"].includes(String(draft.enc.followUp.value ?? draft.enc.recoveryExpectation.value))) ids.push("remember-follow-up");
  if (draft.intent === "encounter" && draft.enc.recoveryExpectation.value && ["unsure", "not discussed"].includes(draft.enc.recoveryExpectation.value)) ids.push("know-what-to-expect");
  if (draft.chk.status.value === "improving" && draft.chk.newObservations.value && draft.chk.newObservations.value !== "nothing new") ids.push("partial-improvement");
  return [...new Set(ids)].filter((id) => !draft.shownEdu.includes(id)).slice(0, 1);
}

// ---------------------------------------------------------------- actions
export function actionsFor(draft: Draft, story: StoryContext | null, safety: SafetyGuidance[], signedIn: boolean): CompanionAction[] {
  const a: CompanionAction[] = [];
  const care = safety[0]?.care ?? null;
  if (care) a.push({ type: "find_care", label: care === "emergency" ? "Emergency guidance" : "Find appropriate care nearby", level: care });
  const intent = draft.intent;
  if (intent === "new_observation" && (draft.obs.what.value || draft.region)) {
    if (story && draft.region && story.region && draft.region !== story.region) a.push({ type: "new_story", label: "Start a separate story for this" });
    a.push({ type: "save_story", label: signedIn ? "Review & save as a new health story" : "Review & save (creates your private space)" });
  }
  if (intent === "update_existing" && story) a.push({ type: "save_observation", label: `Add to “${story.title}”`, concernId: story.concernId });
  if (intent === "encounter" && story && (draft.enc.providerRole.value || draft.enc.management.value || draft.enc.facilityType.value)) a.push({ type: "save_encounter", label: `Review & save this visit to “${story.title}”`, concernId: story.concernId });
  if (intent === "recovery_update" && story && draft.chk.status.value) a.push({ type: "save_checkin", label: `Review & save this update to “${story.title}”`, concernId: story.concernId });
  if (draft.region && REGIONS[draft.region as RegionId]) a.push({ type: "open_region", label: `See what's under the surface: ${REGIONS[draft.region as RegionId].shortName.toLowerCase()}`, region: draft.region });
  if (story && (intent === "physician_questions" || intent === "recovery_update" || intent === "encounter")) a.push({ type: "open_questions", label: "Questions for my doctor", concernId: story.concernId });
  if (story && (intent === "summary" || intent === "physician_questions")) a.push({ type: "open_summary", label: "My 60-Second Health Story", concernId: story.concernId });
  if (intent === "find_care" && !care) a.push({ type: "find_care", label: "Find appropriate care", level: null });
  return a;
}

// ---------------------------------------------------------------- replies
const LABEL: Record<string, string> = {
  "obs.what": "what", region: "where", "obs.noticedWhen": "when", "obs.activity": "doing", "obs.changing": "change", "obs.pain": "pain",
  "obs.assumption": "your thought", "obs.associated": "other changes", "obs.repeat": "more than once", "obs.clarify": "where you saw it",
  "enc.date": "visit date", "enc.facilityType": "place", "enc.facilityName": "clinic", "enc.providerRole": "who you saw", "enc.providerName": "provider",
  "enc.management": "recommended", "enc.assessment": "what they said", "enc.followUp": "follow-up", "enc.recoveryExpectation": "expected recovery",
  "chk.status": "how it's going", "chk.managementHelped": "whether it helped", "chk.newObservations": "anything new",
};
const VALUE: Record<string, string> = { growing: "getting bigger", shrinking: "getting smaller", same: "about the same", none: "no pain", mild: "a little pain", moderate: "some pain", severe: "a lot of pain", worsening: "getting worse", improving: "getting better", unchanged: "about the same" };

export function describeSlot(key: string, draft: Draft): string | null {
  if (key === "region") return draft.region ? `${REGIONS[draft.region as RegionId]?.shortName ?? draft.region}${draft.side && draft.side !== "unsure" ? ` (${draft.side})` : ""}` : null;
  const [s, f] = key.split(".") as [Section, string];
  const v = (draft[s] as Record<string, Slot>)[f]?.value;
  if (!v) return null;
  return VALUE[v] ?? v;
}

/** Deterministic acknowledgement (used when generative AI is not configured). */
export function fallbackReply(draft: Draft, captured: string[], story: StoryContext | null, intent: Intent, newConflict = false): string {
  const bits = captured.filter((k) => LABEL[k] && k !== "chk.note").map((k) => `${LABEL[k]}: ${describeSlot(k, draft)}`).filter((x) => !x.endsWith(": null"));
  const conflict = draft.conflicts[draft.conflicts.length - 1];
  if (intent === "body_question") return "Good question. I can show you that part of the body and what's there — I can't tell you what a specific change is, but I can help you describe it clearly.";
  if (intent === "find_care") return "I can help you find the right kind of care nearby. Nothing about your health is sent to the map service — only the location you choose.";
  if (intent === "physician_questions") return story ? `I've prepared questions specific to “${story.title}”. You can edit, remove or add your own.` : "Tell me a little about what's going on, and I'll suggest questions specific to it.";
  if (intent === "summary") return story ? `Your 60-Second Health Story for “${story.title}” is ready to review. Nothing is shared until you choose to.` : "Once you've saved a health story, I can turn it into a one-page summary for any clinician.";
  const lead = intent === "encounter" ? "Thanks — I've started a record of that visit" : intent === "recovery_update" ? "Thanks for the update" : "Thanks, I've noted that";
  let out = bits.length ? `${lead} — ${bits.join(" · ")}.` : intent === "new_observation" && !draft.obs.what.value ? "Tell me in your own words what you've noticed — where it is and what it's like." : `${lead}.`;
  if (conflict && (newConflict || captured.length === 0)) out = `Earlier you said “${VALUE[conflict.earlier] ?? conflict.earlier}”, and now “${VALUE[conflict.later] ?? conflict.later}”. I've kept both — which is closer?`;
  return out;
}

export function newStoryHint(text: string, story: StoryContext | null): string | null {
  if (!story) return null;
  const r = detectRegion(text);
  if (r && story.region && r !== story.region && OBS_START_RE.test(text)) {
    return `This sounds like it could be a separate concern from “${story.title}”. Would you like to start a new health story for it? I won't assume the two are connected.`;
  }
  return null;
}
