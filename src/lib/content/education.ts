// Reviewed-content library for contextual education. The engines may only
// select from these entries; they never write new medical claims.
// STATUS: demonstration content written for the prototype. It must be reviewed
// by qualified clinicians against current guidance before real-world use.

export interface EduTopic {
  id: string;
  title: string;
  body: string;
  /** a short optional knowledge check (no scoring, no rewards) */
  check?: { prompt: string; options: { label: string; correct: boolean; explain: string }[] };
}

export const EDU_TOPICS: Record<string, EduTopic> = {
  "timing-not-cause": {
    id: "timing-not-cause",
    title: "When you noticed it isn't always why it happened",
    body:
      "Noticing a change during exercise does not necessarily mean exercise caused it. Activity often just draws our attention to a part of the body. A change may have been there before, or may have a different cause altogether.",
    check: {
      prompt: "You notice a lump while stretching. What does that tell you on its own?",
      options: [
        { label: "Stretching caused it", correct: false, explain: "It might have — but noticing something during an activity doesn't establish the cause." },
        { label: "When and where I noticed it", correct: true, explain: "Exactly. That's a useful observation to share; the cause is a separate question." },
        { label: "That it's nothing to worry about", correct: false, explain: "The timing alone can't tell us whether it matters." },
      ],
    },
  },
  "painless-can-matter": {
    id: "painless-can-matter",
    title: "No pain doesn't settle the question",
    body:
      "Pain is one signal among many. Some changes that deserve attention are painless, and some painful ones are minor. The absence of pain does not establish that an unexplained lump is harmless.",
  },
  "symptom-not-diagnosis": {
    id: "symptom-not-diagnosis",
    title: "An observation isn't a diagnosis",
    body:
      "What you notice — a lump, an ache, tiredness — is an observation. An explanation for it becomes a diagnosis only after a healthcare professional has assessed it. Keeping the two separate helps everyone think clearly.",
  },
  "growing-lump-evaluation": {
    id: "growing-lump-evaluation",
    title: "Growing or lasting lumps deserve a look",
    body:
      "Many public health services advise seeing a doctor about a lump that is getting bigger, has lasted more than a couple of weeks, feels hard or fixed in place, or comes with unexplained fevers, night sweats or weight loss. Most lumps turn out to be harmless — getting one checked is about knowing, not fearing.",
  },
  "new-change-reassess": {
    id: "new-change-reassess",
    title: "A new change can be a reason to ask again",
    body:
      "Recommendations are based on what was known at the time. If something changes — it grows, spreads, or a new symptom appears — it's reasonable to ask for a reassessment, even if you already have a plan. You can ask to see a doctor.",
  },
  "partial-improvement": {
    id: "partial-improvement",
    title: "One thing improving doesn't explain everything",
    body:
      "If one symptom gets better but another doesn't, the improvement doesn't necessarily explain the rest. It's worth mentioning both when you next speak with a clinician.",
  },
  "know-what-to-expect": {
    id: "know-what-to-expect",
    title: "Know what 'better' should look like",
    body:
      "It helps to ask what improvement to expect and by when. Without that, it's hard to tell whether recovery is on track — and easy to wait too long, or worry too soon.",
  },
  "bring-your-story": {
    id: "bring-your-story",
    title: "Your notes can travel with you",
    body:
      "Different clinics don't always see each other's notes. A short, dated summary of what you noticed, who you saw, and what was recommended helps the next person pick up where the last left off.",
  },
  "fatigue-pattern": {
    id: "fatigue-pattern",
    title: "Tiredness has many explanations",
    body:
      "Busy weeks make anyone tired, but persistent fatigue that doesn't lift with rest is worth describing to a clinician. Noting how long it has lasted, what it stops you doing, and anything else that's changed is more useful than a guess at the cause.",
  },
  "ordinary-recovery": {
    id: "ordinary-recovery",
    title: "Steady progress is good information too",
    body:
      "Most everyday injuries improve with time and the care plan you were given. Recording that progress is useful — it shows your plan is working and gives you a clear record if anything changes.",
  },
  "skin-change": {
    id: "skin-change",
    title: "Describe the change, not just the spot",
    body:
      "For skin changes, what matters most is change over time: size, shape, colour, edges, itching or bleeding. A dated description (or a photo kept privately) is more useful than memory alone.",
  },
  "body-checking": {
    id: "body-checking",
    title: "You don't need to check constantly",
    body:
      "Checking an area many times a day can make it sore and raise worry without adding information. A calm update at the times you've chosen is enough — and you can always seek care sooner if something clearly changes.",
  },
};

// Additional topics for the Companion (demonstration content, not clinically reviewed).
Object.assign(EDU_TOPICS, {
  "underarm-tissues": { id: "underarm-tissues", title: "There's more under the arm than muscle", body: "Noticing a lump during exercise doesn't necessarily mean exercise caused it. The underarm contains muscles, lymph nodes, blood vessels, fat and skin glands — a change there can come from any of them, which is why it's worth having an unexplained lump looked at." },
  "blood-urine-once": { id: "blood-urine-once", title: "Once is enough to mention it", body: "Blood in the urine can come and go, and it doesn't always hurt. Because it can stop on its own, it's easy to put off — but the fact that it happened at all is the useful information for a doctor." },
  "headache-pattern": { id: "headache-pattern", title: "Patterns help more than single moments", body: "For headaches, how often they happen, what they feel like and whether that's changing is often more useful to a clinician than any single episode. Noting what you were doing, sleep and medicines can help." },
  "digestive-pattern": { id: "digestive-pattern", title: "Describe the change, not just the discomfort", body: "For digestive changes, it helps to describe what's different from your usual: how often, how long, and anything that came with it, like weight change or trouble swallowing." },
  "remember-follow-up": { id: "remember-follow-up", title: "It's fine to ask what happens next", body: "If you're not sure what was expected after a visit, you can call the clinic and ask: what improvement should I expect, by when, and who should I contact if it doesn't happen?" },
} satisfies Record<string, EduTopic>);

export function topic(id: string): EduTopic {
  const t = EDU_TOPICS[id];
  if (!t) throw new Error(`Unknown education topic ${id}`);
  return t;
}

// Care guidance shown when the deterministic protocols (engine/protocols.ts) match.
// DEMONSTRATION RULES: written conservatively from widely published public guidance for
// this prototype. They are NOT clinically validated and must be reviewed by clinicians.
export type CareLevel = "emergency" | "prompt" | "scheduled" | "follow-up";

export interface SafetyGuidance {
  id: string;
  /** "urgent" = emergency care now; "prompt-evaluation" = see a doctor soon; "attention" = arrange routine/follow-up care */
  level: "urgent" | "prompt-evaluation" | "attention";
  care: CareLevel;
  title: string;
  body: string;
  actions: string[];
}

export const CARE_LEVEL_LABEL: Record<CareLevel, string> = {
  emergency: "Emergency care",
  prompt: "Prompt medical evaluation",
  scheduled: "Scheduled appointment",
  "follow-up": "Follow up with your existing clinician",
};

export const EMERGENCY_NUMBER = "911"; // US demonstration

const g = (id: string, care: CareLevel, title: string, body: string, actions: string[]): SafetyGuidance => ({
  id, care, title, body, actions,
  level: care === "emergency" ? "urgent" : care === "prompt" ? "prompt-evaluation" : "attention",
});

export const SAFETY: Record<string, SafetyGuidance> = {
  "red-flags": g("red-flags", "emergency", "Call 911 or go to an emergency department now",
    "What you've described can be a sign of something that needs emergency care. Don't wait, and don't finish anything in BodyStory first.",
    ["Call 911 (US) or your local emergency number", "Go to the nearest emergency department", "If you can, have someone stay with you"]),
  "urinary-retention": g("urinary-retention", "emergency", "Not being able to pass urine needs emergency care",
    "Being unable to pass urine, or passing large clots, needs to be seen urgently. Please go to an emergency department or call 911.",
    ["Call 911 (US) or your local emergency number", "Go to the nearest emergency department"]),
  "headache-emergency": g("headache-emergency", "emergency", "A sudden, severe headache needs emergency care",
    "A sudden \"worst ever\" headache, or a headache with a stiff neck and fever, after a head injury, or with confusion, weakness or trouble speaking, needs emergency care now.",
    ["Call 911 (US) or your local emergency number", "Go to the nearest emergency department"]),
  "urinary-blood": g("urinary-blood", "prompt", "Please arrange prompt medical evaluation",
    "You reported seeing blood in your urine. Even if it happened only once and even without pain, this should be checked by a doctor soon. Please don't wait for a check-in. If you can't pass urine, are passing clots, have a high fever or feel very unwell, seek emergency care.",
    ["Contact your doctor or an urgent care clinic", "Find appropriate care nearby", "Bring your 60-Second Health Story"]),
  "bathroom-blood": g("bathroom-blood", "prompt", "Please arrange prompt medical evaluation",
    "You reported seeing blood when using the bathroom. Whether it was in urine, in stool or on toilet paper, unexplained blood should be checked by a doctor soon — even if it happened once and didn't hurt. If you can't pass urine, are bleeding heavily, feel faint or have severe pain, seek emergency care.",
    ["Contact your doctor or an urgent care clinic", "Find appropriate care nearby", "Note where you saw it and how often"]),
  "stool-blood": g("stool-blood", "prompt", "Please arrange prompt medical evaluation",
    "You mentioned blood in your stool or very dark stools. This should be checked by a doctor soon. If you are bleeding heavily, feel faint, or have severe abdominal pain, seek emergency care.",
    ["Contact your doctor or an urgent care clinic", "Find appropriate care nearby"]),
  "growing-lump": g("growing-lump", "prompt", "Please arrange prompt medical evaluation",
    "You reported an unexplained lump or swelling that is increasing in size. Even without pain, this warrants medical attention. Please don't wait for your next check-in, and if you're already following a plan and it's still growing, it's reasonable to ask for reassessment.",
    ["Contact your doctor or book an appointment", "Find appropriate care nearby", "Mention that it is still growing", "Bring your 60-Second Health Story"]),
  "lump-systemic": g("lump-systemic", "prompt", "Please arrange prompt medical evaluation",
    "You've described a lump together with other changes such as night sweats, fevers or unexplained weight loss. That combination should be checked by a doctor soon.",
    ["Contact your doctor or book an appointment", "Find appropriate care nearby", "Mention all the changes you've noticed"]),
  "persistent-lump": g("persistent-lump", "prompt", "A lump that hasn't gone away is worth a doctor's look",
    "An unexplained lump that has lasted more than a couple of weeks is worth having checked by a doctor, even when it doesn't hurt.",
    ["Book an appointment with a doctor", "Find appropriate care nearby", "Bring your 60-Second Health Story"]),
  "skin-changing": g("skin-changing", "prompt", "A changing spot is worth having checked",
    "A mole or skin spot that is changing in size, shape or colour, bleeding, or not healing should be looked at by a doctor soon.",
    ["Book an appointment with a doctor", "Find appropriate care nearby", "Note when you first saw the change"]),
  "injury-function": g("injury-function", "prompt", "An injury you can't use normally should be checked",
    "If you can't put weight on it, can't move it, it looks misshapen, or numbness is spreading, get it checked at urgent care or by a doctor today.",
    ["Visit an urgent care clinic", "Find appropriate care nearby"]),
  "joint-hot": g("joint-hot", "prompt", "A hot, swollen joint should be checked today",
    "A joint that is hot, red and swollen — especially with a fever — should be seen by a doctor or urgent care today.",
    ["Visit an urgent care clinic or contact your doctor today", "Find appropriate care nearby"]),
  "worsening-after-care": g("worsening-after-care", "follow-up", "It's getting worse despite the plan — contact your clinician",
    "You've reported that this is getting worse even though you've seen someone about it. Contact the clinician who is looking after you, or another healthcare service, rather than waiting for a check-in.",
    ["Contact the clinician you saw", "Ask whether reassessment is needed", "Bring your 60-Second Health Story"]),
  "worsening-general": g("worsening-general", "prompt", "Things getting worse is a good reason to see a clinician",
    "You've reported that this is getting worse. Please contact a doctor or another healthcare service rather than waiting for the next check-in.",
    ["Contact a doctor", "Find appropriate care nearby"]),
  "fatigue-persistent": g("fatigue-persistent", "scheduled", "Lasting tiredness is worth discussing with a doctor",
    "Tiredness that lasts more than a couple of weeks or gets in the way of daily life is worth discussing at a routine appointment — sooner if it's getting worse or you notice other changes.",
    ["Book a routine appointment", "Bring your 60-Second Health Story"]),
  "digestive-persistent": g("digestive-persistent", "scheduled", "Ongoing digestive changes are worth discussing with a doctor",
    "Digestive changes that last more than a couple of weeks, or that come with weight loss or difficulty swallowing, are worth discussing with a doctor.",
    ["Book an appointment with a doctor", "Bring your 60-Second Health Story"]),
};

export const RESPONSIBILITY_NOTE =
  "BodyStory does not share your updates with any doctor, and no one is monitoring your responses. You remain responsible for contacting healthcare services — don't wait for a check-in if you're worried.";

export const DEMO_CONTENT_NOTE =
  "Demonstration content — not yet clinically reviewed. Not medical advice and not a diagnosis.";
