// One conversational turn: interpret → merge → safety → next question → actions.
// Pure: the optional `extract` lets the server plug in grounded Claude extraction.
import { actionsFor, answer, classifyIntent, educationFor, extractByRules, fallbackReply, mapAnswer, merge, newStoryHint, nextQuestions, safetyFor, sectionFor, type Extracted, type StoryContext } from "./engine";
import { checkinBank, ENC_BANK, OBS_BANK } from "./questions";
import type { CompanionAction, Draft, Intent, Question } from "./types";
import type { SafetyGuidance } from "../content/education";

export interface TurnInput {
  text?: string | null;
  /** answering a specific question, by chip or in words */
  answering?: { questionId: string; value: string; via: "chip" | "said" } | null;
  skip?: string | null;
}

export interface TurnResult {
  draft: Draft;
  intent: Intent;
  reply: string;
  questions: Question[];
  safety: SafetyGuidance[];
  education: string[];
  actions: CompanionAction[];
  captured: string[];
  newStoryHint: string | null;
}

export function findQuestion(id: string): Question | undefined {
  for (const bank of Object.values(OBS_BANK)) { const q = bank.find((x) => x.id === id); if (q) return q; }
  return ENC_BANK.find((x) => x.id === id) ?? checkinBank("lump-swelling", true).find((x) => x.id === id) ?? checkinBank("joint", true).find((x) => x.id === id);
}

export function runTurn(
  prev: Draft,
  input: TurnInput,
  story: StoryContext | null,
  opts: { now: Date; signedIn: boolean; extracted?: Extracted | null; aiReply?: string | null; pendingSection?: "obs" | "enc" | "chk" | null },
): TurnResult {
  let draft: Draft = structuredClone(prev);
  let captured: string[] = [];
  const text = input.text?.trim() ?? "";

  if (input.skip) { if (!draft.skipped.includes(input.skip)) draft.skipped.push(input.skip); }

  // Chip answers are applied directly.
  if (input.answering && input.answering.via === "chip") {
    const qn = findQuestion(input.answering.questionId);
    if (qn) { draft = answer(draft, qn, input.answering.value, "chip"); captured.push(`${qn.section}.${qn.field}`); }
  }

  let intent: Intent = draft.intent;
  if (text) {
    draft.statements.push(text);
    intent = classifyIntent(text, { story, current: prev.statements.length ? prev.intent : null, pending: opts.pendingSection ?? null });
    // A new concern in the middle of an update doesn't overwrite the current thread's data.
    draft.intent = intent;
    const ex = opts.extracted ?? extractByRules(text, intent, opts.now);
    const m = merge(draft, ex);
    draft = m.draft;
    captured = [...captured, ...m.captured];
    // Words answering the pending question fill that question's field if extraction didn't.
    if (input.answering && input.answering.via === "said") {
      const qn = findQuestion(input.answering.questionId);
      if (qn) {
        const filled = (draft[qn.section] as Record<string, { value: string | null }>)[qn.field]?.value;
        const v = mapAnswer(qn, text);
        if (!filled && v) { draft = answer(draft, qn, v, "said"); captured.push(`${qn.section}.${qn.field}`); }
        else if (!draft.answered.includes(qn.id)) draft.answered.push(qn.id);
      }
    }
  }
  if (!draft.template && sectionFor(draft.intent) === "obs") {
    // template is inferred from what's been said so far
  }

  const safety = safetyFor(draft, story);
  const questions = nextQuestions(draft, story, 1);
  const education = educationFor(draft, story);
  draft.shownEdu = [...draft.shownEdu, ...education];
  const actions = actionsFor(draft, story, safety, opts.signedIn);
  const hint = text ? newStoryHint(text, story) : null;
  // A new contradiction is always surfaced (deterministically) so the person can clarify it.
  const newConflict = draft.conflicts.length > prev.conflicts.length;
  const reply = hint ?? (newConflict ? null : opts.aiReply) ?? fallbackReply(draft, captured, story, draft.intent, newConflict);
  return { draft, intent: draft.intent, reply, questions, safety, education, actions, captured, newStoryHint: hint };
}
