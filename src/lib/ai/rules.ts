// Deterministic, rule-based demonstration implementations of the AI services.
// Clearly labelled in the UI as pattern matching, not generative AI.
import type { CheckinInterpretation, EncounterDraft, Field, ObservationDraft } from "./types";
import type { RegionId } from "../anatomy-types";
import { changeSignals, mentionsNewObservation, sentenceCase } from "../engine/text";

const F = (value: string | null, quote: string | null = value): Field => ({ value: value ? value : null, quote: value ? quote : null });
const NONE: Field = { value: null, quote: null };

function firstMatch(text: string, res: RegExp[]): RegExpMatchArray | null {
  for (const re of res) {
    const m = text.match(re);
    if (m) return m;
  }
  return null;
}

const REGION_WORDS: [RegExp, RegionId][] = [
  [/\b(armpit|under ?arm|under (?:my |the |your )?(?:left |right )?arms?|axilla\w*)\b/i, "underarm"],
  [/\b(neck|throat|jaw|head|face|scalp|ear)\b/i, "head-neck"],
  [/\b(shoulder|collarbone)\b/i, "shoulder"],
  [/\b(chest|breast|ribs?|sternum)\b/i, "chest"],
  [/\b(stomach|belly|abdomen|tummy|navel)\b/i, "abdomen"],
  [/\b(lower back|upper back|back|spine|shoulder blade)\b/i, "back"],
  [/\b(elbow|upper arm|forearm|bicep|tricep|arm)\b/i, "arm-elbow"],
  [/\b(wrist|hand|finger|thumb|palm|knuckle)s?\b/i, "wrist-hand"],
  [/\b(hip|groin|buttock)s?\b/i, "hip"],
  [/\b(knee|kneecap)s?\b/i, "knee"],
  [/\b(thigh|calf|calves|shin|hamstring|leg)s?\b/i, "leg"],
  [/\b(ankle|foot|feet|heel|toe)s?\b/i, "ankle-foot"],
];

export function detectRegion(text: string): RegionId | null {
  for (const [re, id] of REGION_WORDS) if (re.test(text)) return id;
  return null;
}

const WHAT_RE = /\b((?:(?:an?|some)\s+)?(?:[\w-]+\s+){0,2}?(lump|bump|swelling|swollen \w+|mass|knot|mole|spot|patch|rash|lesion|ache|aching|pain|soreness|stiffness|bruise|tiredness|fatigue|exhaustion|numbness|tingling|discomfort))\b/i;

export function parseObservation(text: string): ObservationDraft {
  const t = text.trim();
  const what = t.match(WHAT_RE);
  const activity = firstMatch(t, [/\b(?:while|when|during)\s+(?:I was\s+|i was\s+)?((?:doing\s+)?[a-z][\w\s'-]{2,40}?)(?=[.,;!]|\s+(?:and|but|it|I)\b|$)/i, /\bafter\s+((?:a |my )?[a-z][\w\s'-]{2,30}?)(?=[.,;!]|\s+(?:and|but|it|I)\b|$)/i]);
  const when = firstMatch(t, [
    /\b((?:about|around|roughly|nearly|almost)?\s*(?:\d+|a|an|one|two|three|four|five|six|a few|a couple of|several)\s+(?:days?|weeks?|months?|years?)\s+ago)\b/i,
    /\b(last (?:week|month|year|night)|yesterday|today|this morning|this week|recently)\b/i,
  ]);
  const assumption = firstMatch(t, [
    /\b(?:i think|i thought|i assume[d]?|i guess(?:ed)?|i figured|i suspect(?:ed)?|i'?m (?:pretty )?sure|probably|must be|must have)\s+(?:that\s+)?(?:it'?s\s+|it is\s+|it was\s+|it'?s just\s+)?([^.;!?]{3,80})/i,
    /\b(?:maybe|perhaps)\s+(?:it'?s\s+|it is\s+)?([^.;!?]{3,80})/i,
  ]);
  let pain: ObservationDraft["pain"] = null;
  if (/\b(doesn'?t|does not|didn'?t|did not|don'?t)\s+(?:really\s+)?(hurt|ache)|\bno pain\b|\bpainless\b|\bnot (?:painful|sore|tender)\b|\bwithout (?:any )?pain\b/i.test(t)) pain = "none";
  else if (/\b(severe|excruciating|unbearable|really hurts|a lot of pain)\b/i.test(t)) pain = "severe";
  else if (/\b(sore|hurts?|painful|tender|aches?)\b/i.test(t)) pain = /\b(a bit|slightly|mild|little)\b/i.test(t) ? "mild" : "moderate";
  const signals = changeSignals(t);
  const changing: ObservationDraft["changing"] = signals.includes("worsening") ? "growing" : signals.includes("improving") ? "shrinking" : signals.includes("unchanged") ? "same" : null;
  const side = /\bleft\b/i.test(t) ? "left" : /\bright\b(?!\s+(?:now|away))/i.test(t) ? "right" : /\bboth\b/i.test(t) ? "both" : null;
  return {
    what: what ? F(sentenceCase(what[1].replace(/^(an?|some)\s+/i, "")), what[1]) : NONE,
    region: detectRegion(t),
    side,
    noticedWhen: when ? F(when[1].trim()) : NONE,
    activity: activity ? F(activity[1].trim()) : NONE,
    changing,
    pain,
    assumption: assumption ? F(sentenceCase(assumption[1]), assumption[1]) : NONE,
  };
}

const PROVIDERS: [RegExp, string][] = [
  [/\b(physical therapist|physiotherapist|physio|PT)\b/, "Physical therapist"],
  [/\b(nurse practitioner)\b/i, "Nurse practitioner"],
  [/\b(physician assistant|PA)\b/, "Physician assistant"],
  [/\b(sports medicine doctor|sports doctor)\b/i, "Sports medicine doctor"],
  [/\b(orthop(?:a)?edic(?: surgeon| doctor)?|orthopedist)\b/i, "Orthopaedic specialist"],
  [/\b(dermatologist)\b/i, "Dermatologist"],
  [/\b(GP|family doctor|primary care(?: doctor| physician)?|general practitioner)\b/i, "Primary care doctor"],
  [/\b(urgent care)\b/i, "Urgent care clinician"],
  [/\b(chiropractor)\b/i, "Chiropractor"],
  [/\b(pharmacist)\b/i, "Pharmacist"],
  [/\b(nurse)\b/i, "Nurse"],
  [/\b(specialist)\b/i, "Specialist"],
  [/\b(doctor|physician|dr\.?)\b/i, "Doctor"],
];
const SETTINGS: RegExp = /\b((?:sports |walk-in |urgent care |community )?clinic|hospital|emergency (?:department|room)|ER|A&E|urgent care|surgery|practice)\b/i;

const FOLLOW_RE = /\b(come back|return|follow[- ]?up|see (?:me|you|us|them|him|her) again|re-?check|recheck|book (?:another|a follow[- ]?up)|check (?:back )?in|another appointment)\b/i;
const REASSESS_RE = /\b(if (?:it|this|the \w+|things|symptoms?|anything)\s+(?:gets? (?:worse|bigger)|worsens|doesn'?t (?:improve|get better|go down)|does not (?:improve|get better)|grows|isn'?t (?:better|improving)|is not (?:better|improving)|changes|spreads)[^.;]*|seek (?:care|help|medical attention)[^.;]*|return sooner[^.;]*|come back sooner[^.;]*)/i;
const EXPECT_RE = /\b((?:it |this |the \w+ )?(?:should|will|would|ought to|expect(?:ed)? (?:it |this )?to)\s+(?:start to |begin to |probably |hopefully )?(?:get better|improve|heal|settle(?: down)?|go down|go away|resolve|feel better|ease)[^.;]*)/i;

function splitSentences(text: string): string[] {
  return text.replace(/\r/g, "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

/** Labelled lines in a document, e.g. "Plan: Ice 15 min 3x daily". */
function labelled(text: string, labels: string[]): string | null {
  const re = new RegExp(`^\\s*(?:${labels.join("|")})\\s*[:\\-]\\s*(.+)$`, "im");
  const m = text.match(re);
  return m ? m[1].trim() : null;
}

function isoFromText(text: string, now: Date): { value: string; quote: string } | null {
  const iso = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return { value: iso[1], quote: iso[1] };
  const months = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
  const md = text.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${months})\\w*,?\\s+(20\\d{2})\\b|\\b(${months})\\w*\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d{2})\\b`, "i"));
  if (md) {
    const day = md[1] ?? md[5];
    const mon = (md[2] ?? md[4]).slice(0, 3).toLowerCase();
    const yr = md[3] ?? md[6];
    const mi = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(mon);
    return { value: `${yr}-${String(mi + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`, quote: md[0] };
  }
  const us = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);
  if (us) return { value: `${us[3]}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}`, quote: us[0] };
  const rel = text.match(/\b(today|this morning|this afternoon|yesterday)\b/i);
  if (rel) {
    const d = new Date(now);
    if (/yesterday/i.test(rel[1])) d.setDate(d.getDate() - 1);
    return { value: d.toISOString().slice(0, 10), quote: rel[1] };
  }
  return null;
}

export function extractEncounter(text: string, opts: { isDocument: boolean; now?: Date }): EncounterDraft {
  const now = opts.now ?? new Date();
  const t = text.trim();
  const sentences = splitSentences(t);

  const provider = PROVIDERS.map(([re, label]) => ({ m: t.match(re), label })).find((p) => p.m);
  const setting = t.match(SETTINGS);
  const date = isoFromText(t, now);

  // Assessment
  let assessment: Field = NONE;
  const docAssess = opts.isDocument ? labelled(t, ["assessment", "impression", "diagnosis", "clinical impression", "working diagnosis"]) : null;
  if (docAssess) assessment = F(docAssess);
  else {
    const m = t.match(/\b(?:said|thought|told me|mentioned|suspected|believed|felt|explained|reckoned|suggested)\s+(?:that\s+)?(?:it|this|the \w+|my \w+)?\s*(?:was|is|'s|might be|may be|could be|could have been|is probably|was probably|looked like|looks like|seemed like|seems like|might have been)\s+((?:a |an |just |probably |possibly )?[^.;,]+?)(?=\s+and\s+(?:told|said|recommended|suggested|advised|gave|asked|that)|[.;,]|$)/i);
    if (m) {
      const hedged = /(might|may|could|probably|possibly|looked like|looks like|seemed|seems)/i.test(m[0]);
      const core = m[1].replace(/^(probably |possibly )/i, "").trim();
      assessment = F(hedged ? `Possibly ${core}` : sentenceCase(core), m[0]);
    }
  }

  // Management
  const management: Field[] = [];
  const docPlan = opts.isDocument ? labelled(t, ["plan", "instructions", "treatment", "recommendations?", "management", "advice"]) : null;
  if (docPlan) management.push(F(sentenceCase(docPlan), docPlan));
  else {
    const re = /\b(?:told me to|asked me to|recommended(?: that I)?|suggested(?: that I| I)?|advised(?: me)?(?: to)?|said (?:I should|to)|wants me to|gave me|prescribed(?: me)?|showed me how to)\s+([^.;]+?)(?=\s+and\s+(?:said|told|come|that|if|to come|to return|to follow)|[.;]|$)/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      const v = m[1].trim();
      if (FOLLOW_RE.test(v) || /^if\b/i.test(v)) continue;
      management.push(F(sentenceCase(v), m[1]));
    }
  }

  // Recovery expectation
  const docExp = opts.isDocument ? labelled(t, ["expected recovery", "expected course", "prognosis", "expected improvement"]) : null;
  const exp = docExp ? { 1: docExp } : t.match(EXPECT_RE);
  const recoveryExpectation = exp ? F(sentenceCase(exp[1]), exp[1]) : NONE;

  // Follow-up
  const docFollow = opts.isDocument ? labelled(t, ["follow[- ]?up", "return visit", "next appointment", "review"]) : null;
  let followUp: Field = NONE;
  if (docFollow) followUp = F(sentenceCase(docFollow), docFollow);
  else {
    const s = sentences.find((x) => FOLLOW_RE.test(x) && !/^if\b/i.test(x) && !/(don'?t|do not|didn'?t|can'?t|cannot) (remember|recall|know)/i.test(x));
    if (s) {
      const m = s.match(new RegExp(`(${FOLLOW_RE.source}[^.;]*)`, "i"));
      if (m && !/\bif\b/i.test(m[1].split(/\s+/).slice(0, 4).join(" "))) followUp = F(sentenceCase(m[1]), m[1]);
    }
  }

  // Reassessment instructions
  const docReassess = opts.isDocument ? labelled(t, ["return if", "seek care if", "return precautions", "red flags", "when to seek help"]) : null;
  const re2 = docReassess ? { 1: docReassess } : t.match(REASSESS_RE);
  const reassessment = re2 ? F(sentenceCase(re2[1]), re2[1]) : NONE;
  if (followUp.value && reassessment.value && reassessment.quote && followUp.quote?.includes(reassessment.quote)) followUp = NONE;

  const questions = sentences.filter((s) => /\?$/.test(s) || /\b(i (?:forgot|meant|wanted) to ask|i wonder|i'?d like to know)\b/i.test(s));
  const uncertainties = sentences.filter((s) => /\b(don'?t|do not|didn'?t|can'?t|cannot) (remember|recall|know)|not sure|no idea|unclear\b/i.test(s));

  const reason = t.match(/\b(?:about|for|because of|regarding)\s+(?:the |my |a )?([^.;,]*?(?:lump|swelling|pain|injury|sprain|strain|rash|spot|knee|ankle|back|tiredness|fatigue)[^.;,]*)/i);

  return {
    date: date ? F(date.value, date.quote) : NONE,
    providerType: provider?.m ? F(provider.label, provider.m[0]) : NONE,
    setting: setting ? F(sentenceCase(setting[1]), setting[1]) : NONE,
    reason: reason ? F(sentenceCase(reason[1]), reason[1]) : NONE,
    assessment,
    management,
    recoveryExpectation,
    followUp,
    reassessment,
    questions,
    uncertainties,
  };
}

export function interpretCheckin(text: string): CheckinInterpretation {
  const size = text.match(/\b(\d+(?:\.\d+)?)\s*(cm|mm|in(?:ch(?:es)?)?)\b/i);
  return {
    textSignals: changeSignals(text),
    newObservationMentioned: mentionsNewObservation(text),
    sizeMentioned: size ? F(size[0]) : NONE,
  };
}
