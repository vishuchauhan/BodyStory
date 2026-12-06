# BodyStory

*Every change has a story.* Understand your body. Remember your care. Carry your story forward.

BodyStory is a consumer web app that helps a person:

- tell the **BodyStory Companion** what's happening, in their own words, by typing or speaking;
- notice a change in their body;
- explore the anatomy involved;
- keep what they observed apart from what they assume;
- record what happened at appointments, with the source of every detail;
- track how things change through short check-ins;
- carry a clear, source-tagged one-page summary to the next clinician;
- know what kind of care to look for, and find it nearby;
- see every health story as a plant in **My Health Garden**.

> **Prototype.** Please use synthetic information only.
>
> - Not a medical device. No claims of clinical validation, regulatory clearance or HIPAA compliance.
> - Does not diagnose, predict disease or recommend treatment.
> - Nobody monitors it.
> - Educational content is demonstration content and has not been clinically reviewed.

## Run it

Requires **Node 24+**, which provides `node:sqlite`.

```powershell
npm install
npm run dev
```

The dev server runs at http://localhost:3100. Other commands:

| Command | What it does |
|---|---|
| `npm test` | Unit and integration tests (Vitest, in-memory SQLite) |
| `npm run test:e2e` | Playwright tests on desktop, tablet and mobile. Starts or reuses the dev server. |
| `npm run lint` | Type check (`tsc --noEmit`) |
| `npm run build` then `npm start` | Production build, with the service worker enabled |

## Environment

Copy `.env.example` to `.env.local`. Every variable is optional.

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Enables Claude for structured extraction. Calls are server-side only, and the output is Zod-validated and grounded. Without a key, a deterministic rule-based engine is used and labelled as such in the UI; it is never presented as generative AI. |
| `ANTHROPIC_MODEL` | Defaults to `claude-opus-5-5`. |
| `BODYSTORY_DEV_TOOLS` | Set to `0` to hide dev tools: simulated time travel, reset and scenario seeding. They are always off in production. |
| `BODYSTORY_DB` | SQLite file path. Default `data/bodystory.db`. |
| `GOOGLE_PLACES_API_KEY` | Enables live nearby-facility results on `/care` (Places API Text Search). Only the care type and chosen location are sent. Without it, `/care` offers map-search links and never invents facilities. |

## Demo

**Companion (default):** open `/notice` (or tap **Notice something?**) and type, for example, *“I found a lump under my left armpit last week after doing push-ups. It doesn't hurt.”* Answer one question at a time (chips, your own words, *I'm not sure* or *Skip*). Watch the captured panel fill in, correct anything, then **Review & save**. Choosing *Getting bigger* shows the red prompt-evaluation alert.

**Health Garden demo (development only):** open `/garden/demo` (or **Dev → Garden demo**), create the synthetic patients Mark, Emma and James, and use **Advance story** to add scripted visits and check-ins and watch each plant grow.

**Step-by-step form** (still available at `/notice?mode=manual`):

1. Open `/` and select **Explore your body**.
2. Choose the underarm, then a common observation or **I've noticed a change here**.
3. Describe the change, then review **Observed vs Assumption**.
4. Save. This creates a private space with consent.
5. Add a visit with **Capture a visit** (voice, text or document).
6. Use the **Dev** button (bottom-left) to advance simulated time, then complete the due check-in.
7. Open the **Three-Gap view** and the **Evidence map**.
8. Open the **60-Second Story**: print, PDF, physician reading mode, or an expiring share link.

You can also load synthetic scenarios A–F from **Today**, **Health Garden** or **Profile**. They are labelled as synthetic everywhere they appear. `tests/e2e/journey.spec.ts` automates the full form journey; `tests/e2e/companion.spec.ts` covers the Companion, care alerts, Find Care privacy, the garden and the new pages.

## Architecture

- **App:**
  - Next.js App Router (`src/app`). `(app)` holds the main shell: Today, Explore, Health Garden, Check-ins and Profile, plus `/notice` (Companion), `/care`, `/privacy` and `/pricing`.
  - `(reader)` holds the physician reading mode (`/read/[id]`) and the shared view (`/s/[token]`).
  - `/api/*` are route handlers. Each one checks the session, profile ownership and the request Origin.
- **Data:**
  - `src/lib/server/db.ts` defines the schema (SQLite through `node:sqlite`).
  - Every record lives in an **evidence ledger** (`evidence`, `relations`, `evidence_revisions`). Each item has a source type: patient observation, patient recollection, clinical document, generated summary or system.
  - Each item also has a verification status. A recollection can never be stored as document-supported.
  - Corrections create revisions; they never overwrite the original.
- **Privacy:**
  - A private space is a random token in an httpOnly cookie, stored only as a SHA-256 hash.
  - Every query is scoped to the active profile, and the profile is validated against the user.
  - Share links:
    - store only a token hash;
    - hold a snapshot of exactly what the patient chose to include;
    - expire after 1 hour to 7 days and can be revoked;
    - have QR codes that contain only the link.
  - The service worker never caches private pages or API responses. Public pages are cached only as copies fetched without cookies.
- **Engines** (`src/lib/engine`, deterministic):
  - `gaps.ts` is the Three-Gap engine (understanding, information and recovery). It also handles safety guidance, conflict detection and questions.
  - `summary.ts` builds the 60-Second Health Story. Missing information is shown as "Not available", never guessed.
- **AI services** (`src/lib/ai`):
  - Observation capture, visit extraction and check-in interpretation.
  - Claude via `messages.parse` with Zod schemas, when a key is set; source text is delimited as untrusted data to resist prompt injection.
  - Every extracted value must quote the source verbatim, or it is dropped.
  - The rules engine in `rules.ts` is the fallback.
- **Companion** (`src/lib/companion`):
  - `engine.ts` / `turn.ts`: intent detection, condition-specific question banks (`questions.ts`), slot merging that keeps contradictions instead of overwriting, education selection, new-story detection. Pure and unit-tested.
  - `ai.ts`: per-turn Claude extraction (structured output, grounded quotes, rules fill the rest). Claude never chooses questions or urgency.
  - `/api/companion/turn` saves nothing; `/api/companion/act` performs validated, profile-scoped actions only after the person confirms.
- **Safety protocols** (`src/lib/engine/protocols.ts`): deterministic, negation-aware rules that map what was said to a care level (emergency, prompt, scheduled, follow-up). Demonstration rules, not clinically reviewed.
- **Health Garden** (`src/lib/engine/garden.ts`): growth stages come only from saved observations, visits, check-ins and documents — never urgency or recovery.
- **Content** (`src/lib/content`): anatomy regions, education topics, safety guidance, branching stories and appointment preparation. Engines select only from this library; they never write new medical claims.

## Known limitations

- **No background push notifications.** Reminders show inside the app, and as browser notifications only while a BodyStory tab is open. Web Push (VAPID, a push subscription store and a sender) is not implemented.
- **Live facility search is untested against Google.** The Places integration is written to the Text Search (New) API but has only run without a key (map-link fallback).
- **Clinic autocomplete** suggests clinics the person has recorded before; it doesn't query an external directory.
- **Clinical content, protocols and question banks are demonstration material** and have not been clinically reviewed.
- **Pricing is a proposal.** There are no payments or paid features.
