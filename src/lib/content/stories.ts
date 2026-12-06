// BodyStory — "Beyond the Obvious" interactive educational stories.
//
// DEMONSTRATION CONTENT ONLY. These stories are fictional and use synthetic
// characters. They have not been clinically reviewed or validated and must be
// reviewed by qualified clinicians before any real-world use. They teach
// observation, communication and comfort with uncertainty. They do not
// diagnose, estimate likelihoods, or give treatment instructions.

import type { RegionId } from "../anatomy-types";

export interface StoryChoice {
  label: string;
  next: string;
  insight?: string;
}

export interface StoryNode {
  id: string;
  text: string;
  reveal?: string;
  choices?: StoryChoice[];
  end?: { takeaway: string };
}

export interface EduStory {
  slug: string;
  title: string;
  teaser: string;
  region: RegionId;
  tone: "everyday" | "worth-checking";
  readMinutes: number;
  nodes: StoryNode[];
  startId: string;
  lessons: string[];
}

export const EDU_STORIES: EduStory[] = [
  // ---------------------------------------------------------------------------
  // 1. Runner's calf strain — ordinary, self-limited, reassuring.
  {
    slug: "mayas-calf",
    title: "Maya's tight calf",
    teaser:
      "Halfway through a run, Maya feels a sudden grab in her calf. What helps her recover — and what helps her know she is on track?",
    region: "leg",
    tone: "everyday",
    readMinutes: 3,
    startId: "start",
    nodes: [
      {
        id: "start",
        text:
          "Maya is 34 and runs three times a week. Halfway through a hilly route, she feels a sudden sharp tightness in the back of her left calf. She can still walk, but running feels wrong.",
        choices: [
          {
            label: "Stop and walk home",
            next: "stop",
            insight: "Listening to a clear 'something changed' signal from your body is a sensible first step.",
          },
          {
            label: "Push through the last three kilometres",
            next: "push",
            insight:
              "Many keen runners do this. It is understandable — but carrying on can make it harder to tell what happened and how it is changing.",
          },
        ],
      },
      {
        id: "push",
        text:
          "Maya finishes the run, but by the evening she is limping and the calf feels sorer than it did on the road. She is not sure whether the run made it worse or whether it would have felt like this anyway.",
        reveal:
          "That uncertainty is normal. Without a clear record, it is hard to know how a change has developed. Writing things down helps.",
        choices: [
          { label: "Write down what happened and how it feels now", next: "notes" },
        ],
      },
      {
        id: "stop",
        text:
          "The next morning the calf is stiff and sore when she walks downstairs. Maya is worried she has done something serious.",
        choices: [
          {
            label: "Write down what happened and how it feels",
            next: "notes",
            insight: "Notes turn a vague worry into clear information you can share.",
          },
          {
            label: "Search online for the worst possibilities",
            next: "search",
            insight:
              "Lots of people reach for a search engine when they are worried. It is a very human thing to do.",
          },
        ],
      },
      {
        id: "search",
        text:
          "Maya reads page after page. Some stories are frightening, others say it is nothing. An hour later she feels more anxious and no clearer.",
        reveal:
          "A web page cannot examine you or know your story. Your own clear notes, and a conversation with a clinician, usually help more.",
        choices: [
          { label: "Close the browser and write notes instead", next: "notes" },
        ],
      },
      {
        id: "notes",
        text:
          "Maya writes: 'Sudden tightness in left calf, halfway up a hill on Tuesday. Can walk, sore going downstairs. No change in skin colour, not warm to touch. Tried resting with my leg up — slightly better.' She books an appointment with a physiotherapist.",
        reveal:
          "Notice what she did: she described what happened, when, how it feels, what she tried, and what she checked for. These are observations, not guesses.",
        choices: [{ label: "Go to the appointment", next: "visit" }],
      },
      {
        id: "visit",
        text:
          "The physiotherapist reads her notes, asks a few questions and examines her leg. They explain it looks like a calf muscle strain, and they agree a plan together: a break from running and a gradual return, guided by the physiotherapist.",
        choices: [
          {
            label: "Ask: 'What improvement should I expect, and when should I contact you again?'",
            next: "recovered",
            insight:
              "This is one of the most useful questions you can ask. It tells you what 'on track' looks like.",
          },
          {
            label: "Nod, say thanks and leave quickly",
            next: "unsure",
            insight:
              "Appointments can feel rushed, and it is easy to leave without asking. You can always get in touch afterwards.",
          },
        ],
      },
      {
        id: "unsure",
        text:
          "A week later Maya's calf is better, but she is not sure if it is better enough. Should she be running yet? She cannot remember exactly what was said.",
        reveal: "It is completely fine to contact a clinician after an appointment to ask for the plan again.",
        choices: [{ label: "Message the clinic to check the plan", next: "recovered" }],
      },
      {
        id: "recovered",
        text:
          "The physiotherapist explains that the soreness should ease steadily over the next couple of weeks, and that she should get in touch sooner if the calf becomes swollen, warm or red, or stops improving. Maya follows the plan. Each week it feels a little better, and she gradually returns to running.",
        end: {
          takeaway:
            "Many aches and strains settle with time and a clinician-guided plan. Knowing what improvement to expect — and when to get back in touch — is what turns 'I hope it's fine' into 'I know I'm on track'.",
        },
      },
    ],
    lessons: [
      "Clear notes about what happened and when are more helpful than online searching.",
      "Ask what improvement to expect and when to get back in touch.",
      "It is fine to contact a clinician after an appointment to clarify the plan.",
    ],
  },

  // ---------------------------------------------------------------------------
  // 2. Underarm swelling noticed at the gym — the hero story.
  {
    slug: "daniels-underarm",
    title: "Daniel and the lump he found at the gym",
    teaser:
      "Mid push-up, Daniel feels a lump under his arm. It doesn't hurt. Is that the end of the story?",
    region: "underarm",
    tone: "worth-checking",
    readMinutes: 4,
    startId: "start",
    nodes: [
      {
        id: "start",
        text:
          "Daniel is 41. During a set of push-ups, he feels something under his right arm — a firm, smooth lump, about the size of a grape. It doesn't hurt at all. He has been training hard this month.",
        choices: [
          {
            label: "Assume it's a pulled muscle and keep training",
            next: "assume",
            insight:
              "That is a very natural guess. But noticing something during exercise does not necessarily mean exercise caused it.",
          },
          {
            label: "Pause and write down what you noticed",
            next: "observe",
            insight: "Recording what you notice, before deciding what it means, keeps your options open.",
          },
        ],
      },
      {
        id: "assume",
        text:
          "Two weeks later, the lump is still there. When Daniel feels it in the shower, it seems a little bigger — maybe more like an olive now. It still doesn't hurt, so he is unsure what to think.",
        reveal:
          "No pain does not tell you a lump is harmless. A lump that is still there after a couple of weeks, or seems to be growing, is worth having checked.",
        choices: [{ label: "Start writing down what you notice", next: "observe" }],
      },
      {
        id: "observe",
        text:
          "Daniel writes: 'Lump under right arm, first noticed doing push-ups on 3 March. About the size of a grape then. Firm. Not painful. Doesn't seem to move much when I press it.' Underneath, in a separate line, he writes: 'My guess: a pulled muscle from training — not sure.'",
        reveal:
          "This is a great habit. He kept what he noticed (the observation) separate from what he thinks it might be (his interpretation), and labelled his guess as a guess.",
        choices: [
          {
            label: "Press on it several times a day to see if it has changed",
            next: "checking",
            insight:
              "Wanting to keep checking is very common when something worries us. It is worth knowing how it can affect you.",
          },
          {
            label: "Book an appointment with a doctor",
            next: "book",
            insight: "A growing or lasting lump deserves a proper look, and booking one is a calm, practical step.",
          },
        ],
      },
      {
        id: "checking",
        text:
          "Daniel presses the lump morning and night. The area starts to feel a little sore, and he finds himself thinking about it all day. He still doesn't know any more than before.",
        reveal:
          "Repeated pressing can irritate the area and increase worry, without adding useful information. Noting the details once, and then getting it checked, helps more.",
        choices: [{ label: "Book an appointment and bring your notes", next: "book" }],
      },
      {
        id: "book",
        text:
          "At the appointment, Daniel reads from his notes: when he first noticed it, the size then and now, how it feels, and that it doesn't hurt. He adds: 'I wondered if it was a muscle strain, but that's just my guess.' The clinician examines him, asks about fevers, night sweats and weight changes, and agrees a plan, including some tests and a follow-up date.",
        reveal:
          "Because Daniel described what he observed first, the clinician got a clear picture — and his guess was useful context rather than a conclusion.",
        choices: [
          {
            label: "Ask: 'What should I watch for, and when should I contact you again?'",
            next: "followup",
            insight: "Knowing what to watch for means you are not left guessing after you leave.",
          },
        ],
      },
      {
        id: "followup",
        text:
          "The clinician says: 'If it keeps growing, or anything new happens, please get back in touch before the follow-up date.' Over the next few weeks, Daniel follows the plan. But when he looks at his notes, the lump has kept growing.",
        choices: [
          {
            label: "Wait — they've already seen it, so it must be fine",
            next: "wait",
            insight:
              "It is easy to feel you would be 'bothering' someone. But you were told to get in touch if it grew — and it has.",
          },
          {
            label: "Call and ask for a reassessment",
            next: "reassess",
            insight: "Asking for a reassessment when something is not going as expected is reasonable and responsible.",
          },
        ],
      },
      {
        id: "wait",
        text:
          "Daniel decides to leave it until his next routine check, which is months away. He feels uneasy every time he notices it.",
        reveal:
          "A plan is a starting point, not a final answer. If a lump keeps growing despite a treatment plan, it is reasonable to ask to be seen again — including asking to see a doctor.",
        choices: [{ label: "Call and ask for a reassessment", next: "reassess" }],
      },
      {
        id: "reassess",
        text:
          "Daniel calls and says: 'The lump under my right arm has kept growing since my last visit. It was grape-sized and is now about the size of an egg. I'd like to be reassessed, and I'd like to see a doctor please.' He is given an appointment, and the doctor arranges further investigations. Daniel doesn't know yet what the lump is — but it is now being properly looked into.",
        end: {
          takeaway:
            "Describe what you notice, don't assume the cause, and remember that pain is not a reliable guide. An unexplained lump that is growing or lasting deserves evaluation — and if it keeps growing despite a plan, you can ask for reassessment.",
        },
      },
    ],
    lessons: [
      "Noticing a change during exercise does not mean exercise caused it.",
      "Painless does not mean harmless — growth and duration matter more.",
      "Keep observations separate from your guess, and label the guess.",
      "If something keeps changing despite a plan, ask for reassessment.",
    ],
  },

  // ---------------------------------------------------------------------------
  // 3. Skin change on the back, noticed by a partner.
  {
    slug: "rosas-back",
    title: "The spot Rosa couldn't see",
    teaser:
      "Rosa's partner mentions that a spot on her back looks different. How do you keep track of skin you can't see?",
    region: "back",
    tone: "worth-checking",
    readMinutes: 3,
    startId: "start",
    nodes: [
      {
        id: "start",
        text:
          "Rosa is 58. One evening her partner, Sam, says: 'That spot on your back looks different from how I remember it last summer.' Rosa can't see it herself.",
        choices: [
          {
            label: "Ask Sam to take a clear photo",
            next: "photo",
            insight: "A photo lets you see what someone else sees — and gives you something to compare later.",
          },
          {
            label: "Say 'Oh, that's always been there'",
            next: "dismiss",
            insight: "That might be true. But a spot that has been there for years can still change.",
          },
        ],
      },
      {
        id: "dismiss",
        text:
          "Later, Rosa keeps thinking about it. She realises she has no idea what that part of her back looked like a year ago.",
        reveal:
          "We can't easily see our own backs. Someone else noticing a change is valuable information, even if we can't confirm it ourselves.",
        choices: [{ label: "Ask Sam for a photo after all", next: "photo" }],
      },
      {
        id: "photo",
        text:
          "Sam takes a photo in good light, with a coin beside the spot for scale. They find an old holiday picture where the spot is visible. Side by side, it now looks larger, and one edge looks darker than the rest.",
        reveal:
          "This is an observation — 'larger, one edge darker' — not a conclusion. That is exactly the kind of detail a clinician finds useful.",
        choices: [
          {
            label: "Write down what has changed and book a skin check",
            next: "notes",
          },
          {
            label: "Ask Sam to photograph it every day from now on",
            next: "daily",
            insight: "Wanting to keep a close eye on it makes sense. It is worth thinking about how often helps.",
          },
        ],
      },
      {
        id: "daily",
        text:
          "After a few days of photos, Rosa is studying each one closely and feeling more anxious. The pictures look almost identical.",
        reveal:
          "Skin changes are usually easier to see over weeks or months than day to day. Daily checking can add worry without adding information. What you already have is enough to ask for a check.",
        choices: [{ label: "Write down what has changed and book a skin check", next: "notes" }],
      },
      {
        id: "notes",
        text:
          "Rosa writes: 'Spot on upper right back. Partner noticed a change on 12 May. Compared with a photo from last summer: larger — now about the size of a pencil eraser — and one edge darker. Sometimes itchy. Photos attached.' She books an appointment and asks for a skin check.",
        choices: [
          {
            label: "Start the appointment with: 'It's probably nothing, but…'",
            next: "minimise",
            insight: "Lots of people soften their concern like this, often so they don't feel like a nuisance.",
          },
          {
            label: "Start with what changed, and show the photos",
            next: "appointment",
            insight: "Leading with your observations helps the clinician see the change the way you did.",
          },
        ],
      },
      {
        id: "minimise",
        text:
          "The clinician hears 'probably nothing' first, and Rosa nearly forgets to mention the old photo.",
        reveal:
          "It is fine to share what you think. Just put the observations first — what changed, and when — and keep your guess clearly labelled as a guess.",
        choices: [{ label: "Bring out the photos and explain the change", next: "appointment" }],
      },
      {
        id: "appointment",
        text:
          "The clinician looks at the photos, examines the spot closely with a special magnifier, and checks the rest of her skin. They explain the next steps and when Rosa will hear back. Before leaving, Rosa asks for a written summary of what was decided.",
        end: {
          takeaway:
            "For skin you can't see, a partner, a clear photo and a simple comparison over time are powerful tools. Describe what has changed, ask for a skin check, and you don't need to check every day.",
        },
      },
    ],
    lessons: [
      "Someone else noticing a change is useful information.",
      "Photos with something for scale, compared over time, show change clearly.",
      "Lead with what changed; label your own guess as a guess.",
      "Occasional comparisons are more useful than daily checking.",
    ],
  },

  // ---------------------------------------------------------------------------
  // 4. Persistent fatigue blamed on a busy schedule.
  {
    slug: "priyas-tiredness",
    title: "Priya is always tired",
    teaser:
      "Exams, a part-time job, late nights — of course Priya is tired. Or is that only part of the story?",
    region: "head-neck",
    tone: "worth-checking",
    readMinutes: 3,
    startId: "start",
    nodes: [
      {
        id: "start",
        text:
          "Priya is 20 and at university. For about six weeks she has felt tired all the time. She has exams and a part-time job, so she puts it down to being busy.",
        choices: [
          {
            label: "Keep telling herself it's just a busy term",
            next: "busy",
            insight: "Busy schedules really can be tiring. It is a reasonable first thought.",
          },
          {
            label: "Separate what she notices from why she thinks it's happening",
            next: "separate",
            insight: "Splitting 'what I notice' from 'why I think it is' helps you see the full picture.",
          },
        ],
      },
      {
        id: "busy",
        text:
          "Exams finish. Priya sleeps in for a week over the break — but she still feels drained, and climbing the stairs to her flat leaves her more out of breath than it used to.",
        reveal:
          "An explanation can feel right and still not be the whole story. Timing — 'it started during exams' — doesn't prove the cause.",
        choices: [{ label: "Separate what she notices from her explanation", next: "separate" }],
      },
      {
        id: "separate",
        text:
          "Priya makes two lists. 'What I notice': tired even after eight hours' sleep; needing naps most days; more out of breath on the stairs than before; started roughly six weeks ago. 'What I think might be causing it': exams, my job, late nights.",
        reveal:
          "Now she can see that some of what she notices — like the breathlessness — isn't really explained by being busy. That's worth mentioning.",
        choices: [
          {
            label: "Keep a short daily note for two weeks: sleep, energy, anything new",
            next: "track",
            insight: "A brief daily note shows the pattern without taking over your day.",
          },
          {
            label: "Rate her energy every hour in a tracking app",
            next: "overtrack",
            insight: "Wanting detailed data is understandable. It's worth asking how much tracking actually helps.",
          },
        ],
      },
      {
        id: "overtrack",
        text:
          "After three days, Priya is thinking about her energy levels constantly. Checking every hour is making her more aware of feeling tired, not less.",
        reveal:
          "Tracking should help you notice a pattern, not keep you on constant watch. One short note a day is usually plenty.",
        choices: [{ label: "Switch to a short note once a day", next: "track" }],
      },
      {
        id: "track",
        text:
          "After two weeks, her notes show a clear pattern: she feels tired every day, whatever she does and however much she sleeps. She books an appointment and brings her two lists and her notes.",
        choices: [{ label: "Go to the appointment", next: "appointment" }],
      },
      {
        id: "appointment",
        text:
          "Priya says: 'I've felt tired every day for about eight weeks, even after a full night's sleep, and I get more out of breath on stairs than I used to. I thought it was my busy schedule, but it hasn't improved since exams ended.' The doctor asks more questions, examines her and suggests some tests.",
        choices: [
          {
            label: "Ask: 'When will I hear about results, and what should I do if I feel worse?'",
            next: "end",
            insight: "Knowing the next steps — and what to do if things change — helps you feel less in limbo.",
          },
        ],
      },
      {
        id: "end",
        text:
          "The doctor explains when the results should be back and that Priya should get in touch sooner if anything new happens or she feels worse. Priya leaves with a clear plan and a note of what was said.",
        end: {
          takeaway:
            "A busy life can explain some tiredness — but not always all of it. Keep what you notice separate from your explanation, track the pattern gently, and mention it to a clinician if it lasts.",
        },
      },
    ],
    lessons: [
      "Separate what you notice from why you think it is happening.",
      "Timing does not prove cause.",
      "A short daily note shows a pattern; constant tracking can add worry.",
      "Lasting tiredness is worth mentioning to a clinician.",
    ],
  },

  // ---------------------------------------------------------------------------
  // 5. Swollen, warm knee after gardening.
  {
    slug: "walters-knee",
    title: "Walter's warm knee",
    teaser:
      "After a long afternoon planting bulbs, Walter's knee is swollen and warm. What should he describe — and what makes it more urgent?",
    region: "knee",
    tone: "worth-checking",
    readMinutes: 3,
    startId: "start",
    nodes: [
      {
        id: "start",
        text:
          "Walter is 72 and loves his garden. He spends a long afternoon kneeling to plant bulbs. The next morning his right knee is puffy, stiff and feels warm.",
        choices: [
          {
            label: "Compare it with the other knee and note what you see",
            next: "describe",
            insight: "Comparing with the other side is a simple way to see what has changed.",
          },
          {
            label: "Blame the gardening and ignore it",
            next: "ignore",
            insight: "The gardening may well be part of the story — it's a natural link to make.",
          },
        ],
      },
      {
        id: "ignore",
        text:
          "By the afternoon the knee feels warmer, and Walter notices he is walking more slowly.",
        reveal:
          "Kneeling may be connected, but timing alone doesn't prove the cause. Warmth and swelling in a joint are worth watching closely and describing.",
        choices: [{ label: "Compare it with the other knee and note what you see", next: "describe" }],
      },
      {
        id: "describe",
        text:
          "Walter writes: 'Right knee swollen since this morning, after kneeling in the garden yesterday. Warmer than my left knee and a bit red. Hurts to bend fully. I can walk, but slowly.'",
        reveal:
          "This is a clear description: when it started, what he was doing, what he can see and feel, and what he can and can't do.",
        choices: [
          {
            label: "Check how you feel overall — any fever or shivers?",
            next: "fever",
            insight: "How your whole body feels matters as well as the joint itself.",
          },
          {
            label: "Phone the surgery and read out your notes",
            next: "call",
          },
        ],
      },
      {
        id: "fever",
        text:
          "Walter takes his temperature. It is raised, and he feels shivery.",
        reveal:
          "A hot, swollen joint together with a fever needs prompt medical care — the same day, not after the weekend.",
        choices: [
          {
            label: "Call now and say: 'I have a hot, swollen knee and a fever'",
            next: "prompt",
            insight: "Stating the key facts clearly and early helps people direct you to the right care quickly.",
          },
          {
            label: "Wait until Monday so you don't make a fuss",
            next: "wait",
            insight:
              "Many people, especially older adults, worry about being a bother. Asking for help with these signs is not making a fuss.",
          },
        ],
      },
      {
        id: "wait",
        text:
          "Walter sits down to wait, but his daughter rings. When he describes the knee and the fever, she gently encourages him to call for help today.",
        reveal:
          "Some combinations of signs — like a hot, swollen joint with a fever — are worth acting on today, even if you are not sure what they mean.",
        choices: [{ label: "Call for same-day care", next: "prompt" }],
      },
      {
        id: "call",
        text:
          "The nurse on the phone listens to Walter's notes and asks: 'Do you have a temperature? Can you put weight on it?' He checks — no fever, and he can walk. She books him in for the next morning and says to seek urgent care sooner if he develops a fever, the redness spreads, or he can't put weight on the leg.",
        choices: [{ label: "Go to the appointment", next: "seen" }],
      },
      {
        id: "prompt",
        text:
          "Walter is seen the same day. He reads out his notes and adds that he has a temperature.",
        choices: [{ label: "Continue", next: "seen" }],
      },
      {
        id: "seen",
        text:
          "The clinician examines the knee and asks questions about his health and medicines. They explain what they think needs to happen next, arrange any tests needed, and tell him clearly what to expect and when to come back. Walter asks them to write down the plan.",
        end: {
          takeaway:
            "Describe a swollen joint clearly: when it started, what you were doing, how it compares with the other side, and what you can and can't do. A hot, swollen joint with fever, or being unable to bear weight, needs prompt care.",
        },
      },
    ],
    lessons: [
      "Compare with the other side to describe a change clearly.",
      "Timing (such as gardening) may be linked, but does not prove the cause.",
      "A hot, swollen joint with fever needs prompt, same-day care.",
      "Asking for help with warning signs is never 'making a fuss'.",
    ],
  },

  // ---------------------------------------------------------------------------
  // 6. Normal recovery after an ankle sprain.
  {
    slug: "lenas-ankle",
    title: "Lena's ankle on the mend",
    teaser:
      "Lena rolls her ankle stepping off a kerb. Recovery takes time — how does she know it's going the way it should?",
    region: "ankle-foot",
    tone: "everyday",
    readMinutes: 3,
    startId: "start",
    nodes: [
      {
        id: "start",
        text:
          "Lena is 46. Stepping off a kerb, her foot rolls inward and her ankle twists. It swells on the outer side, but she can take a few steps with some discomfort.",
        choices: [
          {
            label: "Get it looked at by a clinician",
            next: "checked",
            insight: "Getting an injury checked gives you a starting point and a plan.",
          },
          {
            label: "Wait and see how it goes",
            next: "waitsee",
            insight: "Many people do this. Without a plan, though, it can be hard to tell what 'normal' recovery looks like.",
          },
        ],
      },
      {
        id: "waitsee",
        text:
          "Four days later the ankle is still swollen and bruised. Lena can't tell whether this is normal or whether it should be better by now.",
        reveal:
          "Not knowing what improvement to expect makes it hard to judge progress. A clinician can tell you what is typical and when to come back.",
        choices: [{ label: "Get it looked at by a clinician", next: "checked" }],
      },
      {
        id: "checked",
        text:
          "The clinician examines Lena's ankle and explains it is a sprain — the ligaments on the outer side have been stretched. They agree a plan with her and explain what recovery usually looks like.",
        choices: [
          {
            label: "Ask them to write down the plan and when to come back",
            next: "written",
            insight: "Written instructions are easy to check later, when the details have faded.",
          },
          {
            label: "Rely on remembering it",
            next: "memory",
            insight: "It feels like you'll remember — but appointments contain a lot of information.",
          },
        ],
      },
      {
        id: "memory",
        text:
          "A few days later Lena wonders: was she supposed to start walking more by now? Was it two weeks or three before she should come back?",
        reveal:
          "This happens to almost everyone. It is fine to contact the clinic and ask for the plan in writing.",
        choices: [{ label: "Call the clinic and ask for the plan in writing", next: "written" }],
      },
      {
        id: "written",
        text:
          "The written plan says: swelling and bruising usually ease over the first week or two; walking should get steadily more comfortable; full recovery can take several weeks. Come back if you can't put weight on it, if it is getting worse rather than better, or if it isn't clearly improving by your review date.",
        choices: [
          {
            label: "Jot down a short note every few days to compare with the plan",
            next: "compare",
            insight: "Brief notes every few days are enough to see the trend.",
          },
        ],
      },
      {
        id: "compare",
        text:
          "Lena's notes show the swelling going down in the first week and walking getting easier in the second. One spot is still a bit tender — but the plan said that can take longer. Everything matches what she was told to expect.",
        reveal:
          "Because Lena knew what improvement to expect, she could see she was on track — and she knew exactly what would mean coming back sooner.",
        choices: [{ label: "Carry on with the plan", next: "end" }],
      },
      {
        id: "end",
        text:
          "By her review, Lena is walking comfortably. The clinician checks her ankle and agrees she is recovering as expected.",
        end: {
          takeaway:
            "Recovery is easier to trust when you know what to expect. Ask what improvement is typical and when to come back, get it in writing, and compare your progress with the plan.",
        },
      },
    ],
    lessons: [
      "Ask what improvement to expect and by when.",
      "Ask for written instructions — memory fades quickly.",
      "Short notes every few days show whether you're on track.",
      "Know which changes mean coming back sooner.",
    ],
  },
];
