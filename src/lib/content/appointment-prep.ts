// BodyStory — appointment preparation guide.
//
// DEMONSTRATION CONTENT ONLY. Written for a prototype; not clinically reviewed
// or validated. Must be reviewed by qualified clinicians before real-world use.

export const APPOINTMENT_PREP: {
  id: string;
  title: string;
  summary: string;
  points: string[];
  tryThis?: string;
}[] = [
  {
    id: "what-happens",
    title: "What happens in a consultation",
    summary:
      "Knowing roughly what to expect can make an appointment feel less daunting. Most follow a similar shape.",
    points: [
      "The clinician will usually start by asking what brings you in. This is your moment to explain in your own words.",
      "They will ask questions to understand the full picture, such as when it started, how it has changed, and your general health and medicines.",
      "They may examine you. They should explain what they are doing, and you can ask them to pause or explain at any time.",
      "They will share what they think, and what happens next. This might be tests, a plan to try, a referral, or simply watching and waiting.",
      "Appointments can be short. It is normal to feel nervous, and it is fine to bring notes or someone you trust.",
    ],
    tryThis:
      "Before you go, write one sentence that sums up why you are there, for example: 'I've had a lump under my right arm for three weeks and it seems to be growing.'",
  },
  {
    id: "describe-concern",
    title: "How to describe your concern",
    summary:
      "Clear descriptions help clinicians help you. Start with what you noticed, then share what you think — clearly labelled as your interpretation.",
    points: [
      "What you noticed (the observation): where it is, what it looks or feels like, and its size compared with something familiar, like a pea, a grape or an egg.",
      "When: when you first noticed it, and what you were doing at the time.",
      "Change: whether it is getting bigger, smaller, better, worse or staying the same — and how quickly.",
      "What makes it better or worse, and what you have already tried.",
      "What you think and why: it is helpful to share, but label it as your interpretation — for example, 'My guess is it's a pulled muscle, because I noticed it at the gym. But that's just my guess.'",
    ],
    tryThis:
      "Write two short lists: 'What I notice' and 'What I think it might be'. Read the first list out first.",
  },
  {
    id: "ask-questions",
    title: "How to ask questions",
    summary:
      "Questions are a normal and welcome part of any appointment. You are not wasting anyone's time by asking.",
    points: [
      "Write your top three questions down before you go, with the most important one first.",
      "Ask: 'What do you think is going on, and how sure are you?'",
      "Ask: 'What improvement should I expect, and when should I contact you again?'",
      "Ask: 'What signs would mean I should get help sooner?'",
      "If you don't understand a word or an explanation, it is fine to say: 'Could you explain that in a different way?'",
    ],
    tryThis:
      "If you run out of time, say: 'I have one more question that's important to me' — and ask it.",
  },
  {
    id: "remember-instructions",
    title: "How to remember instructions",
    summary:
      "Most of us forget a lot of what we hear at an appointment, especially if we are worried. That is normal — a few simple habits help.",
    points: [
      "Write things down during the appointment, or ask the person with you to take notes.",
      "Repeat the plan back in your own words: 'So I should… and come back if…' This lets the clinician correct anything you misheard.",
      "Ask for written instructions you can take home.",
      "Ask whether it is okay to record the key points, or to note them on your phone.",
      "If you get home and realise you are unsure, it is fine to contact the clinic and ask again.",
    ],
    tryThis: "Before you leave, finish this sentence out loud: 'The main thing I need to do next is…'",
  },
  {
    id: "visit-summary",
    title: "How to request a visit summary",
    summary:
      "A short written summary helps you remember, share information with family or other professionals, and keep your own health story joined up.",
    points: [
      "You can simply ask: 'Could I have a written summary of today's visit?'",
      "A helpful summary includes what was discussed, any tests or referrals, the plan, and when to follow up.",
      "Many clinics can share notes through a patient portal, a letter or a printout. Ask which options are available.",
      "Keep your summaries together, so you can see your story over time and share it when you see someone new.",
    ],
    tryThis:
      "Keep a simple folder or note on your phone for visit summaries, labelled by date and the reason for the visit.",
  },
  {
    id: "follow-up",
    title: "Clarifying follow-up and what to do if things change",
    summary:
      "Leaving with a clear follow-up plan means you know what 'on track' looks like — and what to do if it isn't.",
    points: [
      "Ask: 'Who will contact whom, and by when?' — for example, about test results.",
      "Ask: 'If I haven't heard back by a certain date, what should I do?'",
      "Ask what changes would mean contacting the clinic sooner, and which would mean seeking urgent help.",
      "If things are not improving as expected, or keep getting worse despite the plan, it is reasonable to ask for a reassessment — including asking to see a doctor.",
      "Following up is not 'being a bother'. It is part of good, shared care.",
    ],
    tryThis:
      "Write the follow-up date and the 'get in touch sooner if…' signs somewhere you will see them, like your calendar or fridge.",
  },
];

export const UNIVERSAL_QUESTIONS: string[] = [
  "What do you think is going on, and how certain are you?",
  "What else could it be, and how will we find out?",
  "What improvement should I expect, and when should I contact you again?",
  "What signs would mean I should get help sooner?",
  "What are the next steps, and who will contact whom?",
  "If I haven't heard about my results by a certain date, what should I do?",
  "Could you write down the plan, or give me a summary of today's visit?",
  "Is there anything I should avoid, or anything I should keep doing as normal?",
];
