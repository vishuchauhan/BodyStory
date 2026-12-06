import type { ConcernTemplate } from "../domain";
import type { RegionId } from "../anatomy-types";

/** Picks a concern-specific information template from the user's own words. */
export function inferTemplate(what: string, region: RegionId | string | null): ConcernTemplate {
  const t = what.toLowerCase();
  if (/\b(urine|pee|peeing|urinat\w*|bladder)\b/.test(t) || (/\bblood\b/.test(t) && /\b(bathroom|toilet)\b/.test(t))) return "urinary";
  if (/\b(headache|migraine|head hurts|head pain)\b/.test(t)) return "headache";
  if (/\b(stomach|abdomen|abdominal|belly|bloat\w*|nause\w*|vomit\w*|diarrh\w*|constipat\w*|heartburn|indigestion|bowel|stool|poo)\b/.test(t)) return "digestive";
  if (/\b(lump|bump|swelling|swollen|mass|knot|nodule|growth)\b/.test(t) && !/\b(ankle|knee|joint|after a fall|twist)\b/.test(t)) return "lump-swelling";
  if (/\b(tired|fatigue|exhaust|no energy|worn out|sleepy)\w*/.test(t)) return "fatigue";
  if (/\b(mole|spot|rash|patch|skin|freckle|itch|lesion|blister)\w*/.test(t)) return "skin";
  if (/\b(sprain|strain|twist|fell|fall|pulled|injur|bruise|fracture|broke)\w*/.test(t)) return "injury";
  if (/\b(joint|stiff|swollen)\w*/.test(t) || region === "knee" || region === "hip") return "joint";
  if (/\b(pain|ache|sore)\w*/.test(t)) return "injury";
  return "general";
}

export function titleFor(what: string, regionLabel: string | null): string {
  const w = what.trim().replace(/[.]+$/, "");
  if (w && w.length <= 48) return w[0].toUpperCase() + w.slice(1);
  return regionLabel ? `${regionLabel} change` : "Health concern";
}
