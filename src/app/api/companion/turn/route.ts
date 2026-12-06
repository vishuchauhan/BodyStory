import { z } from "zod";
import { publicRoute, body } from "@/lib/server/http";
import { getSession, nowFor } from "@/lib/server/session";
import { getBundle } from "@/lib/server/repo";
import { Draft } from "@/lib/companion/types";
import { classifyIntent, sectionFor, type StoryContext } from "@/lib/companion/engine";
import { findQuestion, runTurn } from "@/lib/companion/turn";
import { extractTurn } from "@/lib/companion/ai";
import { storyContext } from "@/lib/companion/context";
import { aiEngine } from "@/lib/ai/service";

// One conversational turn. The client holds the draft; nothing is saved here.
// Saving happens only through /api/companion/act after the person confirms.
const Input = z.object({
  draft: Draft.prefault({}),
  text: z.string().max(2000).nullable().default(null),
  answering: z.object({ questionId: z.string().max(60), value: z.string().max(600), via: z.enum(["chip", "said"]) }).nullable().default(null),
  skip: z.string().max(60).nullable().default(null),
  concernId: z.string().max(64).nullable().default(null),
});

export const POST = publicRoute(async (req) => {
  const input = await body(req, Input);
  const s = await getSession();
  const now = s ? nowFor(s.user.id) : new Date();
  let story: StoryContext | null = null;
  if (s && input.concernId) story = storyContext(getBundle(s.profile.id, input.concernId)); // profile-scoped; throws 404 otherwise

  const pending = input.answering ? findQuestion(input.answering.questionId) : null;
  const text = input.text?.trim() || null;
  let extracted = null, ack: string | null = null, engine: "claude" | "rules" = "rules";
  if (text) {
    const intent = classifyIntent(text, { story, current: input.draft.statements.length ? input.draft.intent : null, pending: pending?.section ?? null });
    const r = await extractTurn(text, { intent: sectionFor(intent) ? intent : input.draft.intent, asked: pending?.ask ?? null, storyTitle: story?.title ?? null, now });
    extracted = r.extracted; ack = r.ack; engine = r.engine;
  }
  const result = runTurn(input.draft, { text, answering: input.answering, skip: input.skip }, story, {
    now, signedIn: !!s, extracted, aiReply: ack, pendingSection: pending?.section ?? null,
  });
  return { ...result, engine: text ? engine : aiEngine(), memory: story?.memory ?? [], storyTitle: story?.title ?? null };
});
