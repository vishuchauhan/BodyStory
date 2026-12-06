// Reviewed-style question banks for the Companion. Questions are neutral, plain-language and
// never lead toward a diagnosis. They never ask the person to press on, probe or test their body —
// only to describe what they have already noticed.
// DEMONSTRATION CONTENT: not yet clinically reviewed.
import type { Chip, Question } from "./types";

const NOT_SURE: Chip = { label: "I'm not sure", value: "unsure" };
const WHEN: Chip[] = [{ label: "Today", value: "today" }, { label: "In the last week", value: "in the last week" }, { label: "A few weeks ago", value: "a few weeks ago" }, { label: "Months ago", value: "months ago" }, NOT_SURE];
const YES_NO: Chip[] = [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }, NOT_SURE];
const CARE: Chip[] = [{ label: "Not yet", value: "no" }, { label: "Yes, I've seen someone", value: "yes" }, { label: "I'm planning to", value: "planning" }, NOT_SURE];
const CHANGE: Chip[] = [{ label: "Getting bigger / worse", value: "growing" }, { label: "About the same", value: "same" }, { label: "Getting smaller / better", value: "shrinking" }, { label: "Comes and goes", value: "comes-and-goes" }, NOT_SURE];
const PAIN: Chip[] = [{ label: "No pain", value: "none" }, { label: "A little", value: "mild" }, { label: "Quite a bit", value: "moderate" }, { label: "A lot", value: "severe" }, NOT_SURE];
const IMPACT: Chip[] = [{ label: "Not really", value: "none" }, { label: "Somewhat", value: "some" }, { label: "A lot", value: "a-lot" }, NOT_SURE];

const q = (id: string, ask: string, field: string, extra: Partial<Question> = {}): Question => ({ id, ask, field, section: "obs", ...extra });

/** Observation questions per concern type, in the order they're asked. */
export const OBS_BANK: Record<string, Question[]> = {
  "lump-swelling": [
    q("when", "When did you first notice it?", "noticedWhen", { chips: WHEN }),
    q("activity", "What were you doing when you noticed it?", "activity", { optional: true, chips: [{ label: "Exercising", value: "exercising" }, { label: "Washing or dressing", value: "washing or dressing" }, { label: "Nothing in particular", value: "nothing in particular" }, NOT_SURE] }),
    q("changing", "Have you noticed any changes in its size or appearance since then?", "changing", { chips: CHANGE, safetyCritical: true }),
    q("pain", "Have you had any pain or discomfort?", "pain", { chips: PAIN }),
    q("associated", "Have you noticed any other changes, like night sweats, fevers or losing weight without trying?", "associated", { chips: YES_NO, safetyCritical: true }),
    q("appearance", "Is there anything about how the skin over it looks that you've already noticed — like redness or a colour change?", "appearance", { optional: true, chips: [{ label: "Looks normal to me", value: "looks normal" }, { label: "Some redness", value: "some redness" }, { label: "Another change", value: "another change" }, NOT_SURE], hint: "Only what you've already seen — there's no need to press on or examine it." }),
    q("care", "Have you seen anyone about it yet?", "care", { chips: CARE }),
    q("assumption", "Do you have any thoughts about what it might be? It's fine if you don't.", "assumption", { optional: true }),
  ],
  urinary: [
    q("clarify", "Just to check I understand — where did you see the blood?", "clarify", { chips: [{ label: "In my urine (pee)", value: "in my urine" }, { label: "In or on my stool", value: "in my stool" }, { label: "On toilet paper", value: "on toilet paper" }, NOT_SURE], safetyCritical: true }),
    q("when", "When did you first notice it?", "noticedWhen", { chips: WHEN }),
    q("repeat", "Has it happened more than once?", "repeat", { chips: YES_NO }),
    q("pain", "Have you had any discomfort or difficulty when urinating?", "pain", { chips: PAIN }),
    q("associated", "Are there any other changes you've already noticed — like fever, pain in your side, or needing to go more often?", "associated", { chips: YES_NO }),
    q("care", "Have you had a medical evaluation for this yet?", "care", { chips: CARE }),
    q("assumption", "Do you have any thoughts about what might be behind it? It's fine if you don't.", "assumption", { optional: true }),
  ],
  joint: [
    q("when", "When did the discomfort begin?", "noticedWhen", { chips: WHEN }),
    q("activity", "What were you doing at the time?", "activity", { chips: [{ label: "Sport or exercise", value: "sport or exercise" }, { label: "A fall or twist", value: "a fall or twist" }, { label: "Nothing in particular", value: "nothing in particular" }, NOT_SURE] }),
    q("swelling", "Have you noticed any swelling?", "appearance", { chips: [{ label: "Yes, some swelling", value: "some swelling" }, { label: "No swelling", value: "no swelling" }, NOT_SURE] }),
    q("movement", "Has the way it moves changed — for example bending, straightening or putting weight on it?", "associated", { chips: [{ label: "Moves normally", value: "moves normally" }, { label: "Stiffer or harder to move", value: "stiffer or harder to move" }, { label: "Can't put weight on it", value: "can't put weight on it" }, NOT_SURE], safetyCritical: true }),
    q("impact", "Has it affected your usual activities?", "impact", { chips: IMPACT }),
    q("care", "Have you received any management instructions from a clinician?", "care", { chips: CARE }),
  ],
  injury: [
    q("when", "When did it happen?", "noticedWhen", { chips: WHEN }),
    q("activity", "What were you doing at the time?", "activity", { optional: true }),
    q("swelling", "Have you noticed any swelling or bruising?", "appearance", { chips: YES_NO }),
    q("movement", "Can you use it normally — for example move it or put weight on it?", "associated", { chips: [{ label: "Yes, mostly normally", value: "mostly normally" }, { label: "It's harder than usual", value: "harder than usual" }, { label: "I can't use it", value: "can't put weight on it" }, NOT_SURE], safetyCritical: true }),
    q("pain", "How much does it hurt?", "pain", { chips: PAIN }),
    q("care", "Have you seen anyone about it yet?", "care", { chips: CARE }),
  ],
  fatigue: [
    q("when", "How long have you been feeling this way?", "noticedWhen", { chips: [{ label: "Less than 2 weeks", value: "less than two weeks" }, { label: "2–6 weeks", value: "two to six weeks" }, { label: "Months", value: "months" }, NOT_SURE] }),
    q("impact", "Has it affected your daily activities?", "impact", { chips: IMPACT }),
    q("changing", "Has it changed over time?", "changing", { chips: [{ label: "Getting worse", value: "growing" }, { label: "About the same", value: "same" }, { label: "Getting better", value: "shrinking" }, { label: "Comes and goes", value: "comes-and-goes" }, NOT_SURE] }),
    q("associated", "Have you noticed any other changes — sleep, appetite, weight, mood or anything else?", "associated", { chips: YES_NO }),
    q("care", "Have you discussed it with a healthcare professional?", "care", { chips: CARE }),
    q("assumption", "Do you have any thoughts about what might be behind it?", "assumption", { optional: true }),
  ],
  skin: [
    q("when", "When did you first notice it?", "noticedWhen", { chips: WHEN }),
    q("changing", "Has it changed in size, shape or colour since you first saw it?", "changing", { chips: CHANGE, safetyCritical: true }),
    q("associated", "Has it bled, itched, or not healed?", "associated", { chips: YES_NO }),
    q("care", "Has anyone looked at it yet?", "care", { chips: CARE }),
    q("assumption", "Do you have any thoughts about what it might be?", "assumption", { optional: true }),
  ],
  headache: [
    q("onset", "Did it come on suddenly and severely, or build up gradually?", "associated", { chips: [{ label: "Suddenly and severely", value: "sudden severe headache" }, { label: "Gradually", value: "gradual" }, NOT_SURE], safetyCritical: true }),
    q("when", "When did these headaches start?", "noticedWhen", { chips: WHEN }),
    q("changing", "Have they changed — more often, stronger, or different from usual?", "changing", { chips: CHANGE }),
    q("impact", "Have they affected your usual activities?", "impact", { chips: IMPACT }),
    q("care", "Have you discussed them with a healthcare professional?", "care", { chips: CARE }),
  ],
  digestive: [
    q("when", "When did this start?", "noticedWhen", { chips: WHEN }),
    q("changing", "Has it changed over time?", "changing", { chips: CHANGE }),
    q("associated", "Have you noticed weight loss without trying, difficulty swallowing, or blood?", "associated", { chips: YES_NO, safetyCritical: true }),
    q("impact", "Has it affected eating or your usual activities?", "impact", { chips: IMPACT }),
    q("care", "Have you discussed it with a healthcare professional?", "care", { chips: CARE }),
  ],
  general: [
    q("when", "When did you first notice it?", "noticedWhen", { chips: WHEN }),
    q("changing", "Has it changed since then?", "changing", { chips: CHANGE }),
    q("impact", "Has it affected your usual activities?", "impact", { chips: IMPACT }),
    q("care", "Have you seen anyone about it yet?", "care", { chips: CARE }),
    q("assumption", "Do you have any thoughts about what it might be?", "assumption", { optional: true }),
  ],
};

const e = (id: string, ask: string, field: string, extra: Partial<Question> = {}): Question => ({ id, ask, field, section: "enc", ...extra });
/** Encounter (visit) questions — only the ones not already answered are asked. */
export const ENC_BANK: Question[] = [
  e("enc-when", "When was the visit?", "date", { chips: [{ label: "Today", value: "today" }, { label: "Yesterday", value: "yesterday" }, { label: "Last week", value: "last week" }, NOT_SURE] }),
  e("enc-who", "Who did you see — for example a doctor, nurse or physical therapist?", "providerRole"),
  e("enc-clinic", "Do you remember the clinic's name?", "facilityName", { optional: true, chips: [NOT_SURE] }),
  e("enc-provider", "Do you remember the provider's name? It's optional.", "providerName", { optional: true, chips: [{ label: "I don't remember", value: "unsure" }] }),
  e("enc-plan", "What did they recommend you do?", "management", { chips: [{ label: "Nothing specific", value: "nothing specific" }, NOT_SURE] }),
  e("enc-expect", "Did they say what improvement to expect, or by when?", "recoveryExpectation", { chips: [{ label: "They didn't say", value: "not discussed" }, NOT_SURE] }),
  e("enc-followup", "Were you given follow-up instructions — when to come back or who to contact?", "followUp", { chips: [{ label: "No follow-up given", value: "none given" }, NOT_SURE] }),
  e("enc-summary", "Did you receive a visit summary or any written notes?", "visitSummary", { chips: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }, NOT_SURE] }),
];

const c = (id: string, ask: string, field: string, extra: Partial<Question> = {}): Question => ({ id, ask, field, section: "chk", ...extra });
/** Recovery-update questions, specific to the kind of concern. */
export function checkinBank(template: string | null, hasManagement: boolean): Question[] {
  const status = template === "lump-swelling"
    ? c("chk-status", "Have you noticed a change in its size or appearance?", "status", { chips: [{ label: "Getting bigger", value: "worsening" }, { label: "About the same", value: "unchanged" }, { label: "Getting smaller", value: "improving" }, { label: "I'm not sure", value: "uncertain" }], safetyCritical: true })
    : template === "joint" || template === "injury"
      ? c("chk-status", "Are your normal activities easier or more difficult?", "status", { chips: [{ label: "Easier", value: "improving" }, { label: "About the same", value: "unchanged" }, { label: "More difficult", value: "worsening" }, { label: "I'm not sure", value: "uncertain" }] })
      : template === "fatigue"
        ? c("chk-status", "Has your energy level changed?", "status", { chips: [{ label: "Better", value: "improving" }, { label: "About the same", value: "unchanged" }, { label: "Worse", value: "worsening" }, { label: "I'm not sure", value: "uncertain" }] })
        : c("chk-status", "Since your last update, how is it?", "status", { chips: [{ label: "Getting better", value: "improving" }, { label: "About the same", value: "unchanged" }, { label: "Getting worse", value: "worsening" }, { label: "I'm not sure", value: "uncertain" }] });
  const out = [status];
  if (hasManagement) out.push(c("chk-helped", "Has the recommended management helped?", "managementHelped", { chips: [{ label: "Yes", value: "yes" }, { label: "Partly", value: "partly" }, { label: "No", value: "no" }, { label: "I'm not sure", value: "unsure" }] }));
  out.push(c("chk-new", template === "lump-swelling" ? "Have you had any new discomfort or other new changes?" : "Anything new or different?", "newObservations", { chips: [{ label: "Nothing new", value: "nothing new" }, NOT_SURE], optional: true }));
  if (template === "lump-swelling" || template === "urinary") out.push(c("chk-eval", "Have you had any further medical evaluation since your last update?", "evaluated", { chips: YES_NO }));
  return out;
}
