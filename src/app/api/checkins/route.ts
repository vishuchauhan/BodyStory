import { z } from "zod";
import { body, route } from "@/lib/server/http";
import { addEvidence, addSchedule, completeSchedule, getBundle, getSchedule, relate } from "@/lib/server/repo";
import { CheckinContent, ChangeStatus } from "@/lib/domain";
import { interpretCheckin } from "@/lib/ai/service";
import { analyze } from "@/lib/engine/gaps";
import { HttpError, nowFor } from "@/lib/server/session";

const Input = z.object({
  concernId: z.string(),
  scheduleId: z.string().nullable().default(null),
  checkin: CheckinContent.omit({ interpreted: true }),
  nextInDays: z.number().min(1).max(90).nullable().default(null),
});

export const POST = route(async (req, s) => {
  const input = await body(req, Input);
  const now = nowFor(s.user.id).toISOString();
  if (input.scheduleId) {
    const sch = getSchedule(s.profile.id, input.scheduleId);
    if (sch.concernId !== input.concernId) throw new HttpError(400, "Check-in doesn't belong to this story");
  }
  const free = [input.checkin.note, input.checkin.newObservations].filter(Boolean).join(". ");
  let interpreted = null;
  if (free) {
    const r = await interpretCheckin(free);
    const signals = r.data.textSignals.filter((x): x is ChangeStatus => ChangeStatus.safeParse(x).success);
    const st = input.checkin.status;
    const conflict = (st === "improving" && (signals.includes("worsening") || r.data.newObservationMentioned)) || (st === "unchanged" && signals.includes("worsening")) || (st === "worsening" && signals.includes("improving") && !signals.includes("worsening"));
    interpreted = { textSignals: signals, newObservationMentioned: r.data.newObservationMentioned, conflict, engine: r.engine };
  }
  const before = getBundle(s.profile.id, input.concernId);
  const e = addEvidence(s.profile.id, input.concernId, {
    kind: "checkin", sourceType: "patient_observation", content: { ...input.checkin, interpreted }, originalText: free || null,
    recordedAt: now, occurredAt: now, author: s.profile.name,
    uncertainty: interpreted?.conflict ? "Selected answer and written words differ" : input.checkin.status === "uncertain" ? "Person unsure" : null,
  });
  const latestMgmt = [...before.evidence].reverse().find((x) => x.kind === "management");
  if (latestMgmt) relate(input.concernId, e.id, latestMgmt.id, "follows");
  const firstObs = before.evidence.find((x) => x.kind === "observation");
  if (firstObs && (input.checkin.status === "worsening" || input.checkin.newObservations)) relate(input.concernId, e.id, firstObs.id, "differs_from");
  if (input.checkin.remember) addEvidence(s.profile.id, input.concernId, { kind: "question", sourceType: "patient_observation", content: { text: input.checkin.remember, status: "open", origin: "user", answer: null }, recordedAt: now, occurredAt: now, author: s.profile.name });
  if (input.scheduleId) completeSchedule(s.profile.id, input.scheduleId, e.id);
  if (input.nextInDays) addSchedule(s.profile.id, input.concernId, { dueAt: new Date(new Date(now).getTime() + input.nextInDays * 864e5).toISOString(), basis: "user_selected", label: `Check in: ${before.concern.title}`, createdAt: now });
  const a = analyze(getBundle(s.profile.id, input.concernId), nowFor(s.user.id));
  return { checkinId: e.id, interpreted, safety: a.safety, headline: a.headline, conflicts: a.recovery.conflicts.filter((c) => c.evidenceId === e.id) };
});
