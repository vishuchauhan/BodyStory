// Small deterministic text helpers shared by the rule-based services and the gap engine.
import type { ChangeStatus } from "../domain";

const NEGATORS = /\b(not|no|never|isn't|isnt|hasn't|hasnt|doesn't|doesnt|didn't|didnt|wasn't|nothing|without)\b|n't\b/i;

function negated(text: string, index: number): boolean {
  const before = text.slice(Math.max(0, index - 28), index);
  // only consider the current clause
  const clause = before.split(/[.,;!?]|\bbut\b/i).pop() ?? "";
  return NEGATORS.test(clause);
}

function findSignals(text: string, re: RegExp): boolean {
  const g = new RegExp(re.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = g.exec(text))) {
    if (!negated(text, m.index)) return true;
  }
  return false;
}

const WORSE = /\b(bigger|larger|grow(?:s|ing|n)?|grew|worse|worsen\w*|spread\w*|more swollen|more swelling|swelling (?:has )?(?:increased|gone up)|increas\w*|expand\w*|getting harder|harder now|doubled|new lump|another lump|new swelling|swollen again|swelling (?:is )?back)\b/;
const BETTER = /\b(better|smaller|shrink\w*|shrunk|improv\w*|less swollen|less pain|going down|gone down|healing|healed|easier|reduced|settling|settled)\b/;
const SAME = /\b(same|unchanged|no change|not changed|hasn't changed|stable|about the same)\b/;

/** Returns the change directions a free-text statement expresses (may be several, or none). */
export function changeSignals(text: string | null | undefined): ChangeStatus[] {
  if (!text) return [];
  const out: ChangeStatus[] = [];
  if (findSignals(text, WORSE)) out.push("worsening");
  if (findSignals(text, BETTER)) out.push("improving");
  if (SAME.test(text)) out.push("unchanged");
  return out;
}

const NEW_OBS = /\b(new|another|also (?:noticed|have|got)|started|appeared|now (?:also|have)|night sweats|fever|weight loss|itch\w*|rash|bruis\w*|numb\w*|tingl\w*)\b/i;
export function mentionsNewObservation(text: string | null | undefined): boolean {
  if (!text) return false;
  const g = new RegExp(NEW_OBS.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = g.exec(text))) if (!negated(text, m.index)) return true;
  return false;
}

const RED_FLAGS = /\b(chest pain|can'?t breathe|cannot breathe|short(?:ness)? of breath|trouble breathing|fainted|passed out|slurred|face drooping|sudden weakness|one side numb|confus\w*|coughing (?:up )?blood|vomiting blood|severe bleeding|bleeding (?:won't|wont) stop|suicid\w*)\b/i;
export function hasRedFlag(text: string | null | undefined): boolean {
  if (!text) return false;
  const g = new RegExp(RED_FLAGS.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = g.exec(text))) if (!negated(text, m.index)) return true;
  return false;
}

const NUM_WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, "a couple of": 2, "couple of": 2, "a couple": 2 };

/** Parses durations such as "2 weeks", "ten days", "a couple of weeks". Vague phrases ("a few weeks") return null. */
export function parseDurationDays(text: string | null | undefined): number | null {
  if (!text) return null;
  const m = text.toLowerCase().match(/\b(\d+(?:\.\d+)?|a couple of|couple of|a couple|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s*(?:-|to\s+\d+\s*)?\s*(day|week|month)s?\b/);
  if (!m) return null;
  const n = /\d/.test(m[1]) ? parseFloat(m[1]) : NUM_WORDS[m[1]];
  if (!n) return null;
  return Math.round(n * (m[2] === "day" ? 1 : m[2] === "week" ? 7 : 30));
}

export const HEDGE = /\b(might|may|could|possibly|probably|perhaps|maybe|likely|think|thought|seems?|looks? like)\b/i;

export function sentenceCase(s: string): string {
  const t = s.trim().replace(/\s+/g, " ").replace(/[.\s]+$/, "");
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}
