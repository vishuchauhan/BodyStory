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

export function topic(id: string): EduTopic {
  const t = EDU_TOPICS[id];
  if (!t) throw new Error(`Unknown education topic ${id}`);
  return t;
}

// Safety guidance shown when the engines detect a matching situation.
export interface SafetyGuidance {
  id: string;
  level: "prompt-evaluation" | "urgent";
  title: string;
  body: string;
  actions: string[];
}

export const SAFETY: Record<string, SafetyGuidance> = {
  "growing-lump": {
    id: "growing-lump",
    level: "prompt-evaluation",
    title: "A lump that is growing should be checked by a doctor",
    body:
      "You've described a lump or swelling that is getting bigger. Please arrange an appointment with a doctor soon rather than waiting for your next scheduled check-in. If you're already following a plan and it's still growing, it's reasonable to ask for reassessment.",
    actions: ["Book an appointment with a doctor", "Bring your 60-Second Health Story", "Mention that it is still growing"],
  },
  "persistent-lump": {
    id: "persistent-lump",
    level: "prompt-evaluation",
    title: "A lump that hasn't gone away is worth a doctor's look",
    body:
      "An unexplained lump that has lasted more than a couple of weeks is worth having checked by a doctor, even when it doesn't hurt.",
    actions: ["Book an appointment with a doctor", "Bring your 60-Second Health Story"],
  },
  "red-flags": {
    id: "red-flags",
    level: "urgent",
    title: "Some symptoms need urgent care",
    body:
      "If you have chest pain, trouble breathing, sudden weakness or numbness, confusion, severe bleeding, a high fever with a hot red swollen area, or you feel seriously unwell, contact emergency services or go to an emergency department now.",
    actions: ["Call your local emergency number", "Go to the nearest emergency department"],
  },
  "worsening-general": {
    id: "worsening-general",
    level: "prompt-evaluation",
    title: "Things getting worse is a good reason to contact a clinician",
    body:
      "You've reported that this is getting worse. Contact the clinician who is looking after you, or another healthcare service, rather than waiting for the next scheduled check-in.",
    actions: ["Contact your clinician", "Bring your 60-Second Health Story"],
  },
};

export const RESPONSIBILITY_NOTE =
  "BodyStory does not share your updates with any doctor, and no one is monitoring your responses. You remain responsible for contacting healthcare services — don't wait for a check-in if you're worried.";

export const DEMO_CONTENT_NOTE =
  "Demonstration content — not yet clinically reviewed. Not medical advice and not a diagnosis.";
