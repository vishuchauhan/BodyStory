// BodyStory — educational region content.
//
// DEMONSTRATION CONTENT ONLY. This text is written for a prototype and has not
// been clinically reviewed or validated. It must be reviewed by qualified
// clinicians before any real-world use. It is educational: it does not
// diagnose, estimate likelihoods, or give treatment instructions.

import type { RegionContent, RegionId } from "../anatomy-types";

export const REGIONS: Record<RegionId, RegionContent> = {
  // ---------------------------------------------------------------------------
  "head-neck": {
    id: "head-neck",
    name: "Head and neck (cervical region)",
    shortName: "Head & neck",
    views: ["front", "back"],
    summary:
      "Your neck holds up your head, protects important pathways, and lets you turn, nod and swallow. A lot of different structures share this small space.",
    structures: [
      {
        name: "Skin and scalp",
        layer: "skin",
        function:
          "Covers and protects the head and neck. The scalp has many hair follicles and a rich blood supply.",
      },
      {
        name: "Sternocleidomastoid muscle",
        layer: "muscles",
        function:
          "A long strap-like muscle on each side of the neck. It helps you turn and tilt your head.",
      },
      {
        name: "Trapezius muscle (upper part)",
        layer: "muscles",
        function:
          "A broad muscle across the back of the neck and shoulders. It helps hold up your head and lift your shoulders.",
      },
      {
        name: "Cervical spine (neck bones)",
        layer: "skeleton",
        function:
          "Seven small stacked bones that support your head and protect the spinal cord, while still letting the neck bend and turn.",
      },
      {
        name: "Cervical lymph nodes",
        layer: "lymphatic",
        function:
          "Small bean-shaped filters along the sides and back of the neck. They are part of the immune system and often get bigger for a while when the body is fighting an infection such as a cold.",
      },
      {
        name: "Carotid arteries and jugular veins",
        layer: "vessels",
        function:
          "The carotid arteries carry blood up to the head and brain. The jugular veins bring it back down towards the heart.",
      },
      {
        name: "Thyroid gland",
        layer: "organs",
        function:
          "A butterfly-shaped gland at the front of the neck. It makes hormones that help set the body's energy use.",
      },
    ],
    commonObservations: [
      "A lump or swelling you can feel",
      "Stiffness or difficulty turning the head",
      "Aching after sitting or looking at a screen for a long time",
      "Tender bumps during or after a cold",
      "A change in skin colour or texture",
      "A change in voice or swallowing",
    ],
    uncertainty: [
      "Many different structures sit close together in the neck, so a lump here could come from skin, lymph nodes, glands or other tissues.",
      "Lymph nodes often swell for a short time when the body is fighting a common infection. That is one possible reason, not the only one.",
      "Neck stiffness after a long day at a desk may be linked to posture, but timing alone does not prove the cause.",
      "Feeling no pain does not by itself tell you whether a change is harmless.",
    ],
    communicate: [
      "Say when you first noticed it, and what you were doing at the time.",
      "Describe the size compared with a familiar object, such as a pea, a grape or a marble.",
      "Mention whether it has changed since you first noticed it — bigger, smaller or the same.",
      "Explain what makes it better or worse, such as turning your head, swallowing or resting.",
      "Tell them what you have already tried, such as rest, heat or pain relief, and whether it helped.",
    ],
    careGuidance: [
      "A neck lump that is growing, lasts more than a couple of weeks, or feels hard or fixed in place deserves a check with a doctor.",
      "Trouble breathing or swallowing, or sudden severe neck pain with fever, needs urgent medical help.",
      "A lasting change in your voice or swallowing is worth mentioning to a doctor.",
    ],
    questions: [
      {
        q: "Why do the glands in my neck feel bigger when I have a cold?",
        a: "The 'glands' people feel are usually lymph nodes. They are part of the immune system and can swell while it is busy fighting an infection. They often settle again in a few weeks. If one keeps growing or does not settle, it is worth having it checked.",
      },
      {
        q: "What does the thyroid do?",
        a: "The thyroid is a small gland in the front of the neck. It makes hormones that help control how the body uses energy. Doctors can check how it is working with a simple examination and blood tests.",
      },
      {
        q: "Is it normal for my neck to feel stiff after a long day at a desk?",
        a: "Many people notice stiffness after holding one position for a long time. It is still useful to notice the pattern — when it happens and what helps — so you can describe it clearly if it continues.",
      },
    ],
    focusLayers: ["lymphatic", "muscles", "skeleton", "vessels", "organs", "skin"],
  },

  // ---------------------------------------------------------------------------
  shoulder: {
    id: "shoulder",
    name: "Shoulder (glenohumeral region)",
    shortName: "Shoulder",
    views: ["front", "back"],
    summary:
      "The shoulder is the most mobile joint in the body. That freedom of movement depends on a team of muscles and tendons working together.",
    structures: [
      {
        name: "Skin over the shoulder",
        layer: "skin",
        function: "Covers and protects the joint and the muscles around it.",
      },
      {
        name: "Deltoid muscle",
        layer: "muscles",
        function:
          "The rounded muscle that gives the shoulder its shape. It lifts the arm forwards, sideways and backwards.",
      },
      {
        name: "Rotator cuff muscles and tendons",
        layer: "muscles",
        function:
          "Four small muscles whose tendons wrap around the top of the arm bone. They keep the ball of the joint centred in its socket as you move.",
      },
      {
        name: "Humerus, scapula and clavicle",
        layer: "skeleton",
        function:
          "The upper arm bone, shoulder blade and collarbone. Together they form the shoulder joint and its frame.",
      },
      {
        name: "Bursa (subacromial bursa)",
        layer: "skeleton",
        function:
          "A small fluid-filled cushion that helps tendons glide smoothly under the bony tip of the shoulder.",
      },
      {
        name: "Axillary and subclavian vessels",
        layer: "vessels",
        function:
          "Large blood vessels passing near the shoulder. They carry blood to and from the whole arm.",
      },
    ],
    commonObservations: [
      "Aching after activity",
      "Stiffness or a reduced range of movement",
      "Pain when lifting the arm overhead",
      "A clicking or catching feeling",
      "Discomfort when lying on that side at night",
    ],
    uncertainty: [
      "Shoulder discomfort can come from the joint, tendons, muscles, or even from the neck, so where you feel it is not always where it starts.",
      "Pain that began after lifting or sport may be linked to that activity, but timing alone does not prove the cause.",
      "How much something hurts does not always match how significant the change is.",
    ],
    communicate: [
      "Say when it started and whether it came on suddenly or slowly.",
      "Describe which movements are hard, such as reaching up to a shelf or behind your back.",
      "Mention whether it is changing — getting better, worse or staying the same.",
      "Explain what makes it better or worse, including sleep position and activity.",
      "Tell them what you have tried, such as rest, ice or heat, and whether it helped.",
    ],
    careGuidance: [
      "Shoulder pain that stops you using your arm, or does not improve over a few weeks, is worth a check with a doctor or physiotherapist.",
      "A visible change in shape after a fall or injury deserves prompt medical attention.",
      "Sudden pain in the left shoulder or arm together with chest pain, breathlessness or sweating needs emergency help straight away.",
    ],
    questions: [
      {
        q: "What is the rotator cuff?",
        a: "It is a group of four small muscles and their tendons around the shoulder joint. They work quietly in the background to keep the joint steady while bigger muscles move the arm.",
      },
      {
        q: "Why does my shoulder hurt more at night?",
        a: "Some people notice shoulder discomfort more when lying on it or when the arm is still for a long time. It is a useful detail to share, because it helps a clinician understand the pattern.",
      },
      {
        q: "Can neck problems be felt in the shoulder?",
        a: "Yes, sometimes. Nerves from the neck travel down into the shoulder and arm, so discomfort can be felt in a different place from where it begins.",
      },
    ],
    focusLayers: ["muscles", "skeleton", "vessels", "skin"],
  },

  // ---------------------------------------------------------------------------
  underarm: {
    id: "underarm",
    name: "Underarm (axilla)",
    shortName: "Underarm",
    views: ["front"],
    summary:
      "Your underarm is a small hollow where the arm meets the chest. It is a busy crossroads: muscles, lymph nodes, large blood vessels and nerves all pass through it, wrapped in fat and connective tissue.",
    structures: [
      {
        name: "Axillary lymph nodes",
        layer: "lymphatic",
        function:
          "A group of small bean-shaped filters. They clean lymph fluid coming from the arm, the chest wall and parts of the upper body. They are part of the immune system and can get bigger for many different reasons.",
      },
      {
        name: "Pectoralis major",
        layer: "muscles",
        function:
          "The large chest muscle that forms the front wall of the underarm. It pulls the arm across the body and helps with pushing, as in a push-up.",
      },
      {
        name: "Latissimus dorsi",
        layer: "muscles",
        function:
          "A broad back muscle that forms the back wall of the underarm. It pulls the arm down and back, as when climbing or rowing.",
      },
      {
        name: "Serratus anterior",
        layer: "muscles",
        function:
          "A muscle along the side of the ribs, shaped a little like the teeth of a saw. It holds the shoulder blade against the ribcage and helps you reach forward and push.",
      },
      {
        name: "Axillary artery and vein",
        layer: "vessels",
        function:
          "The main blood vessels of the arm. The artery carries blood from the heart to the arm, and the vein carries it back.",
      },
      {
        name: "Brachial plexus nerves",
        layer: "organs",
        function:
          "A network of nerves passing from the neck through the underarm into the arm. They carry signals for movement and feeling in the arm and hand.",
      },
      {
        name: "Skin with sweat glands and hair follicles",
        layer: "skin",
        function:
          "Underarm skin has many sweat glands and hair follicles. It is often warm and moist, and it can react to shaving, deodorant or friction.",
      },
      {
        name: "Fat and connective tissue",
        layer: "skin",
        function:
          "Soft padding that fills the space and cushions the nodes, vessels and nerves as the arm moves.",
      },
    ],
    commonObservations: [
      "A lump or swelling you can feel",
      "Tenderness or soreness after exercise",
      "Aching after activity such as push-ups or lifting",
      "Redness, a bump or irritation after shaving or using a new deodorant",
      "A change in skin colour or texture",
      "Stiffness or tightness when lifting the arm",
    ],
    uncertainty: [
      "Noticing a change during exercise does not necessarily mean exercise caused it. Exercise is often simply when we pay attention to this part of the body.",
      "The absence of pain does not establish that an unexplained lump is harmless. Some lumps that need attention are painless, and some harmless ones are sore.",
      "Several different structures sit close together here — skin, glands, lymph nodes, muscle, fat, vessels and nerves — so a lump in this area can come from different tissues.",
      "Lymph nodes here can enlarge for many reasons, such as a nearby skin irritation, an infection in the arm, or a recent vaccination. Only an assessment can tell which explanation fits.",
    ],
    communicate: [
      "Say when you first noticed it and what you were doing, for example 'I felt it while doing push-ups about three weeks ago'.",
      "Describe the size compared with a familiar object — a pea, a grape, an olive or an egg — and the shape.",
      "Say whether it is changing: getting bigger, smaller, or staying the same since you first found it.",
      "Describe how it feels: soft or firm, whether it moves under your fingers or seems fixed, and whether it is tender. Also say what makes it better or worse.",
      "Tell them what you have tried and what you were told before, such as rest or a treatment plan, and whether anything changed.",
    ],
    careGuidance: [
      "Unexplained lumps that are growing, have lasted more than a couple of weeks, feel hard or fixed in place, or come with unexplained fevers, night sweats or weight loss deserve evaluation by a doctor.",
      "If a lump keeps growing despite a treatment plan, it is reasonable to ask for a reassessment — including asking to see a doctor.",
      "A red, hot, very painful area, especially with a fever, should be checked promptly.",
      "You do not need to check the area every day. Noticing once, noting the details, and then arranging a check is usually more useful than repeated pressing.",
    ],
    questions: [
      {
        q: "What are lymph nodes and why are there so many in the armpit?",
        a: "Lymph nodes are small filters along the lymph vessels. They help the immune system spot and respond to germs. The armpit has a cluster of them because lymph from the arm, chest wall and upper body drains through this area.",
      },
      {
        q: "I noticed a lump while working out. Does that mean I strained something?",
        a: "Not necessarily. Exercise is often just when we notice things, because we are moving and touching that area. A strain is one possibility, but a lump that is growing or not going away deserves a check rather than an assumption.",
      },
      {
        q: "It doesn't hurt. Doesn't that mean it is fine?",
        a: "Pain is not a reliable guide on its own. Some lumps that need attention are painless, and some harmless ones are sore. What helps more is noticing whether it is changing, how long it has been there, and how it feels.",
      },
      {
        q: "What will a doctor usually do?",
        a: "They will often ask questions about when you noticed it and how it has changed, then gently examine the area. Sometimes they arrange a scan or other tests. Coming with clear notes about timing and size makes the visit easier.",
      },
    ],
    focusLayers: ["lymphatic", "muscles", "vessels", "skin"],
  },

  // ---------------------------------------------------------------------------
  chest: {
    id: "chest",
    name: "Chest (thorax)",
    shortName: "Chest",
    views: ["front"],
    summary:
      "The chest is a protective cage of ribs around the heart and lungs. Muscles on the outside help you breathe and move your arms.",
    structures: [
      {
        name: "Skin and breast tissue",
        layer: "skin",
        function:
          "Skin covers the chest. Breast tissue, present in everyone in different amounts, sits on top of the chest muscles.",
      },
      {
        name: "Pectoral muscles",
        layer: "muscles",
        function: "Large muscles on the front of the chest that move the arms and help with pushing.",
      },
      {
        name: "Intercostal muscles",
        layer: "muscles",
        function: "Small muscles between the ribs that help the chest expand and relax as you breathe.",
      },
      {
        name: "Ribs and sternum (breastbone)",
        layer: "skeleton",
        function:
          "Curved bones joined to the breastbone at the front. They protect the heart and lungs while still moving with each breath.",
      },
      {
        name: "Heart",
        layer: "organs",
        function: "A muscular pump that sends blood around the body with every beat.",
      },
      {
        name: "Lungs",
        layer: "organs",
        function:
          "Two spongy organs that take in oxygen from the air you breathe and let out carbon dioxide.",
      },
      {
        name: "Aorta and major vessels",
        layer: "vessels",
        function:
          "The aorta is the body's largest artery. It carries blood from the heart to the rest of the body.",
      },
    ],
    commonObservations: [
      "Aching in the chest muscles after exercise",
      "Tenderness when pressing on the ribs",
      "A lump or swelling you can feel",
      "A change in skin colour or texture",
      "Feeling short of breath with activity",
    ],
    uncertainty: [
      "Chest discomfort can come from the muscles, ribs, lungs, heart, stomach or even anxiety. The same feeling can have very different causes.",
      "Discomfort that started after exercise may or may not be linked to it — timing alone does not prove the cause.",
      "Mild discomfort does not always mean something is minor, and strong discomfort does not always mean something is serious.",
    ],
    communicate: [
      "Say when it started and exactly what you were doing at the time.",
      "Describe where you feel it and whether it spreads, for example to the arm, jaw or back.",
      "Describe what it feels like — tight, sharp, aching or burning — and how long each episode lasts.",
      "Explain what makes it better or worse, such as breathing in, moving, resting or eating.",
      "Mention anything else you noticed at the same time, such as breathlessness, sweating or feeling faint.",
    ],
    careGuidance: [
      "Chest pain or pressure, especially with breathlessness, sweating, feeling sick or pain spreading to the arm, jaw or back, needs emergency help straight away.",
      "A lump or a change in the skin of the chest or breast that does not go away deserves a check with a doctor.",
      "New breathlessness with everyday activity is worth discussing with a doctor soon.",
    ],
    questions: [
      {
        q: "Can sore chest muscles feel like something more serious?",
        a: "Sometimes. Muscle soreness can be uncomfortable and worrying. Because chest symptoms can have many causes, sudden or unexplained chest pain should always be taken seriously and checked.",
      },
      {
        q: "Why do my ribs move when I breathe?",
        a: "The ribs are joined by small muscles and flexible cartilage. When you breathe in, they lift and widen to make room for the lungs to fill.",
      },
      {
        q: "Do men have breast tissue?",
        a: "Yes. Everyone has some breast tissue. Changes in it are worth noticing and mentioning to a doctor, whatever your sex.",
      },
    ],
    focusLayers: ["organs", "muscles", "skeleton", "vessels", "lymphatic", "skin"],
  },

  // ---------------------------------------------------------------------------
  abdomen: {
    id: "abdomen",
    name: "Abdomen (belly)",
    shortName: "Abdomen",
    views: ["front"],
    summary:
      "Your abdomen holds many of the organs that digest food and process nutrients. Layers of muscle wrap around them like a supportive belt.",
    structures: [
      {
        name: "Skin and abdominal wall",
        layer: "skin",
        function:
          "Skin and a layer of fat cover the belly. The belly button marks where the umbilical cord was attached before birth.",
      },
      {
        name: "Rectus abdominis and oblique muscles",
        layer: "muscles",
        function:
          "The 'six-pack' muscle and the side muscles. They support your posture, protect the organs and help you bend and twist.",
      },
      {
        name: "Stomach",
        layer: "organs",
        function: "A stretchy bag that holds food and starts breaking it down with acid and enzymes.",
      },
      {
        name: "Liver",
        layer: "organs",
        function:
          "A large organ in the upper right of the belly. It processes nutrients, stores energy and helps clear substances from the blood.",
      },
      {
        name: "Small and large intestines",
        layer: "organs",
        function:
          "Long, folded tubes. The small intestine absorbs nutrients and the large intestine absorbs water and forms stool.",
      },
      {
        name: "Abdominal lymph nodes",
        layer: "lymphatic",
        function:
          "Many small filters deep inside the belly that help the immune system watch over the gut.",
      },
      {
        name: "Abdominal aorta",
        layer: "vessels",
        function: "The main artery running down the back of the abdomen, supplying blood to the organs and legs.",
      },
    ],
    commonObservations: [
      "Bloating or a feeling of fullness",
      "Aching or cramping",
      "A lump or swelling you can feel, sometimes more noticeable when coughing or straining",
      "Changes in bowel habits",
      "Soreness in the belly muscles after exercise",
    ],
    uncertainty: [
      "Many organs sit close together in the abdomen, so where you feel discomfort does not always point to one organ.",
      "Discomfort after a meal may or may not be caused by that meal — timing does not prove cause.",
      "Changes can come and go. Keeping track of the pattern over time is more useful than any single moment.",
    ],
    communicate: [
      "Say when you first noticed it and whether it comes and goes or is always there.",
      "Point to where you feel it and say if it moves or spreads.",
      "Describe how it is changing over days or weeks.",
      "Explain what makes it better or worse, such as eating, moving, lying down or going to the toilet.",
      "Mention what you have tried, such as changes to diet or medicines from a pharmacy, and the effect.",
    ],
    careGuidance: [
      "Severe or worsening belly pain, especially with fever, repeated vomiting or a hard, tender belly, needs prompt medical care.",
      "A lasting change in bowel habits, blood in stool, or unexplained weight loss deserves a check with a doctor.",
      "A bulge that becomes painful and cannot be pushed back needs urgent medical attention.",
    ],
    questions: [
      {
        q: "Why do I sometimes feel a bulge near my belly button when I cough?",
        a: "Pressure inside the belly rises when you cough or strain, which can make a weak spot in the wall more noticeable. It is worth mentioning to a doctor so they can take a look.",
      },
      {
        q: "Is it normal for digestion to change from day to day?",
        a: "Yes, some variation is normal. A change that lasts for weeks, or that comes with other new symptoms, is worth noting down and discussing.",
      },
      {
        q: "Where is the liver?",
        a: "Mostly in the upper right part of the belly, tucked under the lower ribs. The ribs help protect it.",
      },
    ],
    focusLayers: ["organs", "muscles", "vessels", "lymphatic", "skin"],
  },

  // ---------------------------------------------------------------------------
  back: {
    id: "back",
    name: "Back (dorsal region)",
    shortName: "Back",
    views: ["back"],
    summary:
      "Your back supports your whole upper body and protects the spinal cord. It is also a large area of skin that is hard to see yourself.",
    structures: [
      {
        name: "Skin of the back",
        layer: "skin",
        function:
          "A large area of skin that gets sun exposure but is hard to see without help. A partner, mirror or photo can help you notice changes.",
      },
      {
        name: "Trapezius and latissimus dorsi",
        layer: "muscles",
        function:
          "Broad muscles across the upper and middle back. They move the shoulders and arms and help with pulling.",
      },
      {
        name: "Erector spinae muscles",
        layer: "muscles",
        function: "Long muscles running beside the spine. They keep you upright and help you bend and straighten.",
      },
      {
        name: "Spine (vertebrae and discs)",
        layer: "skeleton",
        function:
          "A column of bones separated by cushioning discs. It supports the body and protects the spinal cord.",
      },
      {
        name: "Ribs and shoulder blades",
        layer: "skeleton",
        function: "The ribs curve around from the spine, and the shoulder blades glide over them as you move your arms.",
      },
      {
        name: "Kidneys",
        layer: "organs",
        function:
          "Two bean-shaped organs near the lower ribs at the back. They filter waste from the blood and make urine.",
      },
    ],
    commonObservations: [
      "Aching after lifting or sitting for a long time",
      "Stiffness, especially in the morning",
      "A mole or spot that someone else points out",
      "A change in skin colour or texture",
      "Muscle tightness or knots",
    ],
    uncertainty: [
      "Back discomfort is very common and can come from muscles, joints, discs, nerves or organs nearby.",
      "Pain that started after lifting may be linked to it, but timing alone does not prove the cause.",
      "A skin spot you have only just noticed may have been there for a while — or may be new. Photos over time help tell the difference.",
    ],
    communicate: [
      "Say when you first noticed it, or when someone else pointed it out.",
      "For a skin spot, describe its size compared with something familiar, like a pencil eraser, and its colour and edges.",
      "Mention whether it is changing. Dated photos taken in similar light are very helpful.",
      "For aches, explain what makes it better or worse, such as sitting, walking or lying down.",
      "Tell them what you have tried and whether it helped.",
    ],
    careGuidance: [
      "A skin spot that is new, changing in size, shape or colour, bleeding, or not healing is worth showing to a doctor.",
      "Back pain with numbness in the groin area, new weakness in the legs, or new trouble controlling the bladder or bowel needs emergency care.",
      "Back pain with fever, or pain that keeps getting worse over weeks, deserves a medical check.",
    ],
    questions: [
      {
        q: "How can I keep an eye on skin I can't see?",
        a: "A partner, family member or a photo can help. Taking a clear photo every few months, in similar light, lets you compare without needing to check constantly.",
      },
      {
        q: "Why is my back stiff in the morning?",
        a: "Many people feel stiffer after lying still for a long time. Noting how long the stiffness lasts and what helps is useful information to share.",
      },
      {
        q: "Where are the kidneys?",
        a: "They sit towards the back of the body, on either side of the spine, partly protected by the lower ribs.",
      },
    ],
    focusLayers: ["skin", "muscles", "skeleton", "organs"],
  },

  // ---------------------------------------------------------------------------
  "arm-elbow": {
    id: "arm-elbow",
    name: "Arm and elbow (brachium and cubital region)",
    shortName: "Arm & elbow",
    views: ["front", "back"],
    summary:
      "The upper arm and elbow let you bend, straighten and turn your forearm. Strong muscles work across a hinge-like joint.",
    structures: [
      {
        name: "Skin of the arm",
        layer: "skin",
        function: "Covers the arm. The skin at the back of the elbow is loose so the joint can bend fully.",
      },
      {
        name: "Biceps",
        layer: "muscles",
        function: "The muscle at the front of the upper arm. It bends the elbow and turns the palm upward.",
      },
      {
        name: "Triceps",
        layer: "muscles",
        function: "The muscle at the back of the upper arm. It straightens the elbow.",
      },
      {
        name: "Forearm muscles and tendons",
        layer: "muscles",
        function:
          "Muscles that start near the elbow and control the wrist and fingers. Their tendons attach to small bony points on each side of the elbow.",
      },
      {
        name: "Humerus, radius and ulna",
        layer: "skeleton",
        function: "The upper arm bone and two forearm bones. They meet at the elbow joint.",
      },
      {
        name: "Brachial artery and arm veins",
        layer: "vessels",
        function:
          "The brachial artery carries blood down the arm. Veins at the inner elbow are often used for blood tests.",
      },
      {
        name: "Ulnar nerve ('funny bone')",
        layer: "organs",
        function:
          "A nerve that passes behind the inner elbow. Bumping it causes the tingling 'funny bone' feeling in the little finger.",
      },
    ],
    commonObservations: [
      "Aching after activity such as gripping or lifting",
      "Stiffness or difficulty straightening the elbow",
      "Swelling at the back of the elbow",
      "Tingling in the fingers",
      "A lump or swelling you can feel",
    ],
    uncertainty: [
      "Elbow discomfort can come from tendons, the joint, nerves or the skin, and the same feeling can have different causes.",
      "Pain that started after a new activity may or may not be linked to it — timing does not prove cause.",
      "Tingling in the hand can begin at the elbow, the wrist or the neck, so where you feel it is not always where it starts.",
    ],
    communicate: [
      "Say when it started and what you had been doing in the days before.",
      "Describe which movements are hard, such as gripping, lifting a kettle or turning a key.",
      "Mention whether it is changing over time.",
      "Explain what makes it better or worse, including rest and certain positions.",
      "Tell them what you have tried, such as rest, a brace or ice, and whether it helped.",
    ],
    careGuidance: [
      "A visible change in shape after a fall, or being unable to move the elbow, needs prompt medical care.",
      "A red, hot, swollen elbow, especially with fever, should be checked promptly.",
      "Ongoing numbness or weakness in the hand is worth discussing with a doctor.",
    ],
    questions: [
      {
        q: "Why does hitting my 'funny bone' make my fingers tingle?",
        a: "The 'funny bone' is actually the ulnar nerve, which sits close to the skin behind the inner elbow. Bumping it sends a jolt of tingling along the nerve to the ring and little fingers.",
      },
      {
        q: "Why is blood often taken from the inside of the elbow?",
        a: "Several veins run close to the surface there, so they are easier to see and reach.",
      },
      {
        q: "Can gripping things make the elbow sore?",
        a: "The muscles that grip start near the elbow, so lots of gripping can sometimes be felt there. A clinician can help work out what is going on if it continues.",
      },
    ],
    focusLayers: ["muscles", "skeleton", "vessels", "skin"],
  },

  // ---------------------------------------------------------------------------
  "wrist-hand": {
    id: "wrist-hand",
    name: "Wrist and hand (carpus and manus)",
    shortName: "Wrist & hand",
    views: ["front", "back"],
    summary:
      "Your hands combine strength with fine control. Many small bones, tendons and nerves fit into a small space.",
    structures: [
      {
        name: "Skin of the hand",
        layer: "skin",
        function:
          "The palm has thick skin for grip, while the back of the hand has thinner skin. Fingertips are packed with nerve endings for touch.",
      },
      {
        name: "Flexor and extensor tendons",
        layer: "muscles",
        function:
          "Cord-like tendons that connect forearm muscles to the fingers. They bend and straighten the fingers.",
      },
      {
        name: "Small hand muscles",
        layer: "muscles",
        function: "Muscles inside the hand that control fine movements, like pinching and spreading the fingers.",
      },
      {
        name: "Carpal bones, metacarpals and phalanges",
        layer: "skeleton",
        function:
          "Eight small wrist bones, five palm bones and the finger bones. Together they make a flexible but strong frame.",
      },
      {
        name: "Radial and ulnar arteries",
        layer: "vessels",
        function:
          "Two arteries that bring blood into the hand. The radial artery is where a pulse is often felt at the wrist.",
      },
      {
        name: "Median nerve (carpal tunnel)",
        layer: "organs",
        function:
          "A nerve passing through a narrow tunnel at the wrist. It gives feeling to the thumb and first fingers and controls some thumb muscles.",
      },
    ],
    commonObservations: [
      "Stiffness, especially in the morning",
      "Tingling or numbness in the fingers",
      "A lump or swelling you can feel near a joint or tendon",
      "Aching after activity such as typing or gripping",
      "A change in skin colour or texture",
    ],
    uncertainty: [
      "Tingling in the fingers can come from the wrist, elbow or neck, so where you feel it is not always where it starts.",
      "A small lump near the wrist could come from a joint, a tendon sheath, the skin or other tissues.",
      "Stiffness after a busy day of hand use may be linked to it, but timing alone does not prove the cause.",
    ],
    communicate: [
      "Say when you first noticed it and whether it is worse at certain times, such as at night or on waking.",
      "Say which fingers are affected — this detail can be very helpful.",
      "Describe the size of any lump compared with something familiar, like a pea, and whether it is changing.",
      "Explain what makes it better or worse, such as shaking the hand, resting or certain tasks.",
      "Tell them what you have tried, such as a splint or rest, and the effect.",
    ],
    careGuidance: [
      "A hand or wrist injury with a change in shape, severe pain or inability to move fingers needs prompt care.",
      "A red, hot, swollen finger or hand, especially after a cut or bite, should be checked promptly.",
      "Ongoing numbness, weakness or dropping things is worth discussing with a doctor.",
    ],
    questions: [
      {
        q: "What is the carpal tunnel?",
        a: "It is a narrow passage at the front of the wrist made by small bones and a strong band of tissue. Tendons and the median nerve pass through it.",
      },
      {
        q: "Why do my fingers feel stiff in the morning?",
        a: "Joints can feel stiffer after resting. Noting how long it lasts, and which joints are affected, helps a clinician understand the pattern.",
      },
      {
        q: "Where can I feel my pulse?",
        a: "Often on the thumb side of the inner wrist, where the radial artery runs close to the surface.",
      },
    ],
    focusLayers: ["skeleton", "muscles", "vessels", "skin"],
  },

  // ---------------------------------------------------------------------------
  hip: {
    id: "hip",
    name: "Hip and groin (coxal and inguinal region)",
    shortName: "Hip",
    views: ["front", "back"],
    summary:
      "The hip is a deep ball-and-socket joint that carries your weight as you stand, walk and climb. The groin crease at the front holds lymph nodes and large vessels.",
    structures: [
      {
        name: "Skin of the hip and groin",
        layer: "skin",
        function: "Covers the hip and the crease where the leg meets the body.",
      },
      {
        name: "Gluteal muscles",
        layer: "muscles",
        function:
          "The buttock muscles. They straighten the hip, steady the pelvis when you stand on one leg, and power climbing and rising from a chair.",
      },
      {
        name: "Hip flexors (iliopsoas)",
        layer: "muscles",
        function: "Deep muscles at the front of the hip that lift the leg forward when you walk.",
      },
      {
        name: "Pelvis and femur (hip joint)",
        layer: "skeleton",
        function:
          "The ball at the top of the thigh bone fits into a cup in the pelvis. Smooth cartilage lets it move easily.",
      },
      {
        name: "Inguinal lymph nodes",
        layer: "lymphatic",
        function:
          "Small filters in the groin crease. They clean lymph from the legs and lower body and can swell when the body is fighting an infection.",
      },
      {
        name: "Femoral artery and vein",
        layer: "vessels",
        function: "Large vessels passing through the groin that carry blood to and from the leg.",
      },
    ],
    commonObservations: [
      "Aching after walking or climbing stairs",
      "Stiffness, especially getting up from a chair",
      "A lump or swelling you can feel in the groin",
      "Pain when lying on that side",
      "Discomfort felt in the groin, buttock or thigh",
    ],
    uncertainty: [
      "Hip discomfort can be felt in the groin, buttock, thigh or even the knee, so where you feel it is not always where it starts.",
      "A lump in the groin could come from lymph nodes, the abdominal wall, vessels or other tissues.",
      "Discomfort after a long walk may be linked to it, but timing alone does not prove the cause.",
    ],
    communicate: [
      "Say when it started and whether it came on after a fall, a new activity or gradually.",
      "Point to where you feel it — front, side or back — and say if it spreads.",
      "Mention whether it is changing, and how far you can walk compared with before.",
      "Explain what makes it better or worse, such as stairs, sitting, rest or sleeping position.",
      "For a groin lump, describe its size compared with something familiar and whether it changes when you cough or lie down.",
    ],
    careGuidance: [
      "Being unable to stand or walk after a fall, especially in an older adult, needs urgent medical care.",
      "A groin lump that is growing, lasts more than a couple of weeks, or becomes painful and hard deserves a check with a doctor.",
      "Hip pain that is steadily limiting your daily life is worth discussing with a doctor or physiotherapist.",
    ],
    questions: [
      {
        q: "Why can hip problems be felt in the knee?",
        a: "Nerves that serve the hip also serve parts of the thigh and knee, so the brain can sometimes 'place' the discomfort further down the leg.",
      },
      {
        q: "What are the lumps in my groin I can sometimes feel?",
        a: "The groin has lymph nodes that filter fluid from the legs. They can sometimes be felt, especially after a cut or infection on the leg. A lump that grows or does not settle is worth having checked.",
      },
      {
        q: "Why is the hip so stable?",
        a: "The ball sits deep in its socket and is held by strong ligaments and muscles. This makes it sturdy enough to carry the body's weight.",
      },
    ],
    focusLayers: ["skeleton", "muscles", "lymphatic", "vessels", "skin"],
  },

  // ---------------------------------------------------------------------------
  knee: {
    id: "knee",
    name: "Knee (genu)",
    shortName: "Knee",
    views: ["front", "back"],
    summary:
      "The knee is a large hinge joint that bends, straightens and carries your weight. It relies on ligaments, cartilage and muscles to stay steady.",
    structures: [
      {
        name: "Skin over the knee",
        layer: "skin",
        function: "Covers the kneecap and joint. It stretches as the knee bends.",
      },
      {
        name: "Quadriceps and hamstrings",
        layer: "muscles",
        function:
          "The quadriceps at the front of the thigh straighten the knee. The hamstrings at the back bend it.",
      },
      {
        name: "Femur, tibia and patella (kneecap)",
        layer: "skeleton",
        function:
          "The thigh bone and shin bone meet at the knee. The kneecap sits in front and helps the thigh muscles work efficiently.",
      },
      {
        name: "Menisci (cartilage cushions)",
        layer: "skeleton",
        function: "Two C-shaped pads of cartilage that cushion the joint and help spread weight evenly.",
      },
      {
        name: "Ligaments (ACL, PCL, MCL, LCL)",
        layer: "skeleton",
        function: "Strong bands that hold the bones together and keep the knee stable when you twist or turn.",
      },
      {
        name: "Joint lining and fluid",
        layer: "skeleton",
        function:
          "A thin lining makes a small amount of fluid that keeps the joint moving smoothly. It can make more fluid when the joint is irritated, causing swelling.",
      },
      {
        name: "Popliteal lymph nodes and vessels",
        layer: "vessels",
        function:
          "Behind the knee, an artery and vein carry blood to and from the lower leg, alongside a few small lymph nodes.",
      },
    ],
    commonObservations: [
      "Swelling or puffiness around the knee",
      "Stiffness, especially after rest",
      "Aching after activity such as stairs, kneeling or gardening",
      "Clicking, catching or giving way",
      "Warmth or redness over the joint",
      "A lump or swelling you can feel behind the knee",
    ],
    uncertainty: [
      "Knee swelling can come from the joint lining, cartilage, ligaments, a bursa or the skin. The same swelling can have different causes.",
      "Swelling after kneeling or gardening may be linked to it, but timing alone does not prove the cause.",
      "Pain that is mild does not always mean something is minor, and pain that is strong does not always mean something is serious.",
    ],
    communicate: [
      "Say when you first noticed it and what you had been doing, such as kneeling, a twist or a fall.",
      "Describe the swelling — where it is, roughly how big compared with the other knee, and whether it is warm.",
      "Mention whether it is changing over hours or days.",
      "Explain what makes it better or worse, such as resting, bending, stairs or walking.",
      "Tell them what you have tried, such as rest, ice or raising the leg, and whether it helped.",
    ],
    careGuidance: [
      "A hot, red, swollen knee together with a fever or feeling unwell needs prompt medical care.",
      "Being unable to put weight on the leg, or a knee that suddenly locks, deserves a prompt check.",
      "Swelling, pain or redness in the calf below the knee, especially after a long journey or surgery, should be checked promptly.",
      "Swelling that keeps coming back is worth discussing with a doctor or physiotherapist.",
    ],
    questions: [
      {
        q: "Why does my knee swell?",
        a: "When the joint is irritated, its lining can make extra fluid, which causes puffiness. There are many possible reasons, so describing when it started and how it changes helps a clinician.",
      },
      {
        q: "What are the menisci?",
        a: "They are two rubbery, C-shaped cushions inside the knee. They help absorb shock and spread your weight across the joint.",
      },
      {
        q: "Why does my knee feel stiff after sitting?",
        a: "Joints can feel stiffer after staying still for a while. Noting how long the stiffness lasts once you start moving is a helpful detail.",
      },
    ],
    focusLayers: ["skeleton", "muscles", "vessels", "skin"],
  },

  // ---------------------------------------------------------------------------
  leg: {
    id: "leg",
    name: "Leg (thigh and calf)",
    shortName: "Leg",
    views: ["front", "back"],
    summary:
      "Your legs carry you through the day. Big muscles move them, and the calf muscles also help pump blood back up towards the heart.",
    structures: [
      {
        name: "Skin of the leg",
        layer: "skin",
        function: "Covers the leg. The lower leg skin can show changes in circulation, such as colour or swelling.",
      },
      {
        name: "Quadriceps and hamstrings",
        layer: "muscles",
        function: "Large thigh muscles that straighten and bend the knee and power walking and running.",
      },
      {
        name: "Calf muscles (gastrocnemius and soleus)",
        layer: "muscles",
        function:
          "Muscles at the back of the lower leg that point the foot and push you forward. When they squeeze, they help push blood back up the leg.",
      },
      {
        name: "Femur, tibia and fibula",
        layer: "skeleton",
        function: "The thigh bone and two shin bones. They carry your weight and anchor the leg muscles.",
      },
      {
        name: "Leg arteries and veins",
        layer: "vessels",
        function:
          "Arteries bring blood down to the leg and foot. Veins, with one-way valves, carry it back up towards the heart.",
      },
      {
        name: "Leg lymphatic vessels",
        layer: "lymphatic",
        function: "Thin channels that carry lymph fluid up from the leg towards the groin lymph nodes.",
      },
    ],
    commonObservations: [
      "Aching or tightness after activity",
      "Cramps, especially at night",
      "Swelling around the lower leg or ankle",
      "A change in skin colour or texture",
      "Visible or bulging veins",
    ],
    uncertainty: [
      "Calf discomfort can come from the muscles, veins, nerves or even the back, and the same feeling can have different causes.",
      "Soreness after a run may be linked to it, but timing alone does not prove the cause.",
      "Swelling in one leg and swelling in both legs can mean different things. Noting which is a helpful detail.",
    ],
    communicate: [
      "Say when it started and what you had been doing, such as a new exercise or a long journey.",
      "Say whether it is one leg or both, and exactly where you feel it.",
      "Mention whether it is changing — spreading, easing or staying the same.",
      "Explain what makes it better or worse, such as walking, resting or raising the leg.",
      "Tell them what you have tried and the effect.",
    ],
    careGuidance: [
      "Swelling, warmth, pain or redness in one calf, especially after a long journey, surgery or a period of not moving, should be checked promptly.",
      "Sudden breathlessness or chest pain together with a painful, swollen leg needs emergency help straight away.",
      "A leg wound that is not healing, or skin that is changing colour, is worth showing to a doctor or nurse.",
    ],
    questions: [
      {
        q: "How do the calf muscles help circulation?",
        a: "When the calf muscles squeeze during walking, they press on the deep veins and help push blood upward. One-way valves stop it flowing back down.",
      },
      {
        q: "Why do I get leg cramps at night?",
        a: "Night cramps are common and have many possible triggers. If they are frequent or disturbing your sleep, it is worth mentioning to a doctor or pharmacist.",
      },
      {
        q: "Why might my ankles swell at the end of the day?",
        a: "Gravity pulls fluid down when you stand or sit for a long time. Noting whether it goes down overnight, and whether it affects one or both legs, is helpful to share.",
      },
    ],
    focusLayers: ["muscles", "vessels", "skeleton", "lymphatic", "skin"],
  },

  // ---------------------------------------------------------------------------
  "ankle-foot": {
    id: "ankle-foot",
    name: "Ankle and foot (tarsus and pes)",
    shortName: "Ankle & foot",
    views: ["front", "back"],
    summary:
      "Your feet carry your whole weight with every step. The ankle joint and the many small foot bones work together to absorb shock and keep you balanced.",
    structures: [
      {
        name: "Skin of the foot",
        layer: "skin",
        function:
          "Thick on the sole for protection and thinner on top. Foot skin is worth looking after, especially if feeling in the feet is reduced.",
      },
      {
        name: "Achilles tendon",
        layer: "muscles",
        function: "The strong tendon joining the calf muscles to the heel. It lets you push off when walking or running.",
      },
      {
        name: "Small foot muscles",
        layer: "muscles",
        function: "Muscles inside the foot that support the arches and help with balance.",
      },
      {
        name: "Ankle and foot bones",
        layer: "skeleton",
        function:
          "The shin bones meet the talus to form the ankle. Twenty-six bones in the foot make a flexible, springy arch.",
      },
      {
        name: "Ankle ligaments",
        layer: "skeleton",
        function:
          "Strong bands on the inner and outer ankle that hold the bones together. The outer ligaments are the ones most often stretched in a sprain.",
      },
      {
        name: "Plantar fascia",
        layer: "skeleton",
        function: "A thick band along the sole that supports the arch and acts like a spring when you walk.",
      },
      {
        name: "Foot arteries and veins",
        layer: "vessels",
        function:
          "Arteries bring blood down to the toes. A pulse can often be felt on the top of the foot and behind the inner ankle.",
      },
    ],
    commonObservations: [
      "Swelling around the ankle",
      "Aching after activity such as walking or running",
      "Heel pain, especially with the first steps in the morning",
      "Stiffness",
      "A change in skin colour or texture, or a sore that is slow to heal",
    ],
    uncertainty: [
      "Ankle swelling can come from an injury, the joint, the veins, or fluid collecting from standing — the same swelling can have different causes.",
      "Pain after a twist is likely to be linked to it, but how it feels at first does not tell you how significant it is.",
      "Being able to walk on an ankle does not always mean nothing needs checking.",
    ],
    communicate: [
      "Say when it started and exactly what happened, such as which way the foot turned.",
      "Describe where the swelling or pain is and how it compares with the other side.",
      "Mention whether it is improving, staying the same or getting worse day by day.",
      "Explain what makes it better or worse, such as resting, raising the foot or walking.",
      "Tell them what you have tried, such as rest, ice or support, and whether it helped.",
    ],
    careGuidance: [
      "Being unable to take a few steps after an injury, or a change in shape of the ankle, needs prompt medical care.",
      "A sore on the foot that is slow to heal, especially if you have reduced feeling in your feet, should be shown to a doctor or nurse.",
      "A red, hot, swollen foot with fever, or a foot that turns pale, cold or blue, needs urgent care.",
      "If an injury is not improving as expected, it is reasonable to go back and ask for a review.",
    ],
    questions: [
      {
        q: "What happens in an ankle sprain?",
        a: "The ligaments that hold the ankle bones together are stretched or partly torn, usually when the foot rolls. A clinician can check the ankle and explain what recovery to expect.",
      },
      {
        q: "Why does my heel hurt with my first steps in the morning?",
        a: "Some people notice this when tissues on the sole have tightened overnight. It is a useful pattern to mention to a clinician if it keeps happening.",
      },
      {
        q: "How many bones are in the foot?",
        a: "Twenty-six in each foot. Together they form arches that spread your weight and absorb shock.",
      },
    ],
    focusLayers: ["skeleton", "muscles", "vessels", "skin"],
  },
};

export function getRegion(id: string): RegionContent | undefined {
  return Object.prototype.hasOwnProperty.call(REGIONS, id)
    ? REGIONS[id as RegionId]
    : undefined;
}
