// Condition-specific questions a person may want to ask a clinician.
// Neutral, open questions: they never suggest a diagnosis, a test or a treatment the person should demand.
// DEMONSTRATION CONTENT: not yet clinically reviewed.
import type { ConcernBundle } from "../domain";
import type { GapAnalysis } from "../engine/gaps";

export interface SuggestedQuestion { id: string; text: string; why: string }

const Q = (id: string, text: string, why: string): SuggestedQuestion => ({ id, text, why });

const BANK: Record<string, SuggestedQuestion[]> = {
  "lump-swelling": [
    Q("lump-what", "What do you think this lump or swelling could be, and what else might it be?", "Helps you understand the possibilities being considered."),
    Q("lump-check", "Does it need any tests or imaging, or is watching it reasonable for now?", "Clarifies whether further evaluation is planned."),
    Q("lump-change", "What changes should make me come back sooner?", "Gives you a clear threshold for returning."),
    Q("lump-when", "If it hasn't gone away, when should it be checked again?", "Sets a timeframe for reassessment."),
    Q("lump-who", "Who should I contact if it keeps growing?", "So you know where to go next."),
  ],
  urinary: [
    Q("uri-cause", "What could cause blood to appear like this, and what needs to be ruled out?", "Opens a conversation about possible causes."),
    Q("uri-tests", "Which tests do you recommend, and when will I get the results?", "Clarifies next steps and timing."),
    Q("uri-again", "What should I do if I see blood again?", "Gives you a plan if it happens again."),
    Q("uri-urgent", "Which symptoms would mean I should seek urgent care?", "Sets clear warning signs."),
    Q("uri-follow", "Will I need a follow-up appointment, and with whom?", "So follow-up isn't missed."),
  ],
  joint: [
    Q("jt-cause", "What do you think is causing the pain, and what else could it be?", "Helps you understand the assessment."),
    Q("jt-activity", "What should I avoid, and what activity is OK while it heals?", "Clarifies what's safe to do."),
    Q("jt-recovery", "How long should recovery take, and what does normal progress look like?", "Gives you a recovery expectation to compare against."),
    Q("jt-sooner", "What changes should make me come back sooner?", "Gives you a clear threshold for returning."),
    Q("jt-next", "If it isn't improving by then, what would the next step be?", "Sets a plan if recovery stalls."),
  ],
  injury: [
    Q("inj-what", "What was injured, and how sure are you about that?", "Clarifies the assessment and its certainty."),
    Q("inj-imaging", "Does this need an X-ray or other imaging?", "Clarifies whether further evaluation is planned."),
    Q("inj-load", "How much can I use it, and when can I return to sport or work?", "Clarifies what's safe to do."),
    Q("inj-recovery", "How long should recovery take?", "Gives you a recovery expectation to compare against."),
    Q("inj-sooner", "What changes should make me come back sooner?", "Gives you a clear threshold for returning."),
  ],
  fatigue: [
    Q("fat-cause", "What could be contributing to this tiredness?", "Opens a conversation about possible causes."),
    Q("fat-tests", "Are there any tests that would help understand it?", "Clarifies whether further evaluation is planned."),
    Q("fat-track", "What should I keep track of before my next visit?", "Helps you bring useful information."),
    Q("fat-sooner", "Which changes would mean I should come back sooner?", "Sets clear warning signs."),
  ],
  skin: [
    Q("skin-what", "What do you think this skin change is, and what else might it be?", "Helps you understand the assessment."),
    Q("skin-watch", "What changes in it should I watch for?", "Gives you specific things to look out for."),
    Q("skin-check", "Does it need a closer look by a specialist or a sample?", "Clarifies whether further evaluation is planned."),
    Q("skin-photo", "Would photos over time be helpful to you?", "Helps you document change."),
  ],
  headache: [
    Q("hd-type", "What kind of headache do you think this is?", "Helps you understand the assessment."),
    Q("hd-triggers", "What should I track — timing, triggers, medicines?", "Helps you bring useful information."),
    Q("hd-meds", "How often is it safe to take pain relief for these?", "Clarifies safe use of what you're taking."),
    Q("hd-urgent", "Which headache symptoms mean I should seek emergency care?", "Sets clear warning signs."),
  ],
  digestive: [
    Q("dig-cause", "What could be causing these symptoms?", "Opens a conversation about possible causes."),
    Q("dig-diet", "Should I keep a food or symptom diary?", "Helps you bring useful information."),
    Q("dig-tests", "Do I need any tests?", "Clarifies whether further evaluation is planned."),
    Q("dig-urgent", "Which symptoms would mean I should seek urgent care?", "Sets clear warning signs."),
  ],
  general: [
    Q("gen-what", "What do you think is going on, and what else might it be?", "Helps you understand the assessment."),
    Q("gen-next", "What are the next steps, and when?", "Clarifies the plan."),
    Q("gen-sooner", "What changes should make me come back sooner?", "Gives you a clear threshold for returning."),
    Q("gen-contact", "Who should I contact with questions after today?", "So you know where to go next."),
  ],
};

/** 3–5 suggestions tailored to the story: its type, what's missing, and how it's going. */
export function suggestPhysicianQuestions(b: ConcernBundle, a: GapAnalysis): SuggestedQuestion[] {
  const bank = BANK[b.concern.template] ?? BANK.general;
  const out: SuggestedQuestion[] = [];
  const latest = [...b.evidence].reverse().find((e) => e.kind === "checkin")?.content.status;
  const hasEncounter = b.evidence.some((e) => e.kind === "encounter");
  const hasExpectation = b.evidence.some((e) => e.kind === "recovery_expectation");
  if (latest === "worsening" || a.safety.some((s) => s.care === "prompt")) {
    out.push(Q("ctx-worse", hasEncounter ? "It hasn't improved as expected — should the plan change, or should I be re-examined?" : "This has been changing — how soon should it be looked at?", "Based on what you've recorded about how it's changing."));
  }
  if (hasEncounter && !hasExpectation) out.push(Q("ctx-expect", "How long should it take to improve, so I know if things are on track?", "No expected recovery time is recorded yet."));
  for (const q of bank) if (out.length < 5 && !out.some((x) => x.text === q.text)) out.push(q);
  return out.slice(0, 5);
}
