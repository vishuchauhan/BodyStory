// Deterministic care-seeking protocols. Medical urgency is decided ONLY here — never by
// generative AI. DEMONSTRATION RULES for this prototype: conservative, based on widely
// published public guidance, not clinically validated. Must be reviewed before real use.
import type { ConcernTemplate } from "../domain";
import { SAFETY, type SafetyGuidance } from "../content/education";
import { hasRedFlag, parseDurationDays } from "./text";

export interface SafetyFacts {
  template: ConcernTemplate | null;
  /** everything the person has said about this concern */
  text: string;
  growing?: boolean;
  worsening?: boolean;
  improving?: boolean;
  daysSinceFirst?: number | null;
  /** free text such as "two weeks ago" — used when the record is new */
  noticedWhen?: string | null;
  hasEncounter?: boolean;
}

const has = (re: RegExp, text: string) => re.test(text);
const NEG = /\b(no|not|never|without|haven'?t|hasn'?t|didn'?t|don'?t)\b[^.,;]{0,24}$/i;
/** true when the pattern matches somewhere that isn't negated in its clause */
function said(text: string, re: RegExp) {
  const g = new RegExp(re.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = g.exec(text))) {
    const before = text.slice(Math.max(0, m.index - 30), m.index).split(/[.;!?]|\bbut\b/i).pop() ?? "";
    if (!NEG.test(before)) return true;
  }
  return false;
}

export const URINE_BLOOD = /\b(blood\w* (?:in|when|while) (?:my |the )?(?:urine|pee|peeing|urinat\w*)|(?:pink|red|brown|cola)[- ]colou?red (?:urine|pee)|(?:urine|pee) (?:was|is|looked|looks) (?:pink|red|bloody)|bloody (?:urine|pee)|hematuria|haematuria)\b/;
export const BATHROOM_BLOOD = /\bblood\b[^.]{0,40}\b(bathroom|toilet|loo)\b|\b(bathroom|toilet)\b[^.]{0,40}\bblood\b/;
const STOOL_BLOOD = /\b(blood\w* (?:in|on) (?:my |the )?(?:stool|poo|poop|bowel movement|toilet paper)|black,? tarry|tarry stool|bloody stool|rectal bleeding)\b/;
const URINE_RETENTION = /\b(can'?t (?:pee|urinate|pass urine)|cannot (?:pee|urinate|pass urine)|unable to (?:pee|urinate|pass urine)|passing (?:large )?clots)\b/;
const HEADACHE_EMERGENCY = /\b(worst headache|thunderclap|sudden (?:and )?severe headache|headache[^.]{0,30}stiff neck|stiff neck[^.]{0,30}headache|headache[^.]{0,30}(?:after|since) (?:I )?(?:hit|bang|bump)\w* my head)\b/;
const SYSTEMIC = /\b(night sweats?|drenching sweats|unexplained weight loss|losing weight without|lost weight without|fevers?)\b/;
const SKIN_CHANGING = /\b(mole|spot|freckle|patch|lesion)\b[^.]{0,60}\b(changing|changed|bigger|growing|darker|bleed\w*|itch\w*|irregular|not heal\w*|won'?t heal)\b/;
const INJURY_FUNCTION = /\b(can'?t (?:put|bear) (?:any )?weight|can'?t walk|can'?t move (?:it|my)|looks? (?:deformed|misshapen|out of place)|bone (?:is )?sticking|numbness (?:is )?spreading)\b/;
const JOINT_HOT = /\b(hot|warm)[^.]{0,20}(red|swollen)[^.]{0,30}\b(joint|knee|ankle|elbow|wrist)|\b(joint|knee|ankle|elbow|wrist)\b[^.]{0,30}\b(hot|warm) and (red|swollen)/;
const SEVERE_ABDO = /\b(severe|unbearable|worst)\b[^.]{0,20}\b(stomach|abdominal|belly) pain\b/;
const DIGESTIVE_FLAGS = /\b(difficulty swallowing|trouble swallowing|food (?:gets )?stuck|unexplained weight loss|vomiting (?:for )?(?:days|a week))\b/;

/** Returns the reviewed guidance that applies, most urgent first. Never returns a diagnosis. */
export function assessSafety(f: SafetyFacts): SafetyGuidance[] {
  const t = f.text ?? "";
  const out: SafetyGuidance[] = [];
  const push = (id: string) => { if (!out.some((x) => x.id === id)) out.push(SAFETY[id]); };
  const days = f.daysSinceFirst ?? parseDurationDays(f.noticedWhen ?? null);

  // Emergency first — shown immediately, before any further questions.
  if (hasRedFlag(t) || said(t, SEVERE_ABDO)) push("red-flags");
  if (said(t, URINE_RETENTION)) push("urinary-retention");
  if (said(t, HEADACHE_EMERGENCY)) push("headache-emergency");

  // Prompt evaluation
  const urine = said(t, URINE_BLOOD), stool = said(t, STOOL_BLOOD);
  if (urine) push("urinary-blood");
  if (stool) push("stool-blood");
  // Blood seen "in the bathroom" without saying where: don't assume urine or stool — same urgency, neutral wording.
  if (!urine && !stool && (said(t, BATHROOM_BLOOD) || (f.template === "urinary" && said(t, /\bblood\b/)))) push("bathroom-blood");
  const isLump = f.template === "lump-swelling";
  if (isLump && said(t, SYSTEMIC)) push("lump-systemic");
  if (isLump && f.growing) push("growing-lump");
  if (said(t, SKIN_CHANGING)) push("skin-changing");
  if (said(t, INJURY_FUNCTION)) push("injury-function");
  if (has(JOINT_HOT, t)) push("joint-hot");
  if (!isLump && f.worsening) push(f.hasEncounter ? "worsening-after-care" : "worsening-general");
  if (isLump && !f.growing && !f.improving && days != null && days > 14) push("persistent-lump");

  // Scheduled evaluation
  if (f.template === "fatigue" && ((days != null && days >= 14) || said(t, /\b(can'?t (?:work|cope|get through)|affect\w* (?:my )?(?:work|daily|everyday))\b/))) push("fatigue-persistent");
  if (f.template === "digestive" && ((days != null && days >= 14) || said(t, DIGESTIVE_FLAGS))) push("digestive-persistent");

  const rank = { urgent: 0, "prompt-evaluation": 1, attention: 2 } as const;
  return out.sort((a, b) => rank[a.level] - rank[b.level]);
}

/** The most urgent care level that applies, or null when no protocol matched. */
export function careLevelFor(guidance: SafetyGuidance[]) {
  return guidance[0]?.care ?? null;
}
