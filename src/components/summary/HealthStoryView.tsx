import type { HealthStory, Line } from "@/lib/engine/summary";
import { SOURCE_SHORT } from "@/lib/engine/summary";
import { fmtDate } from "@/lib/engine/gaps";
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/**
 * The "My 60-Second Health Story" document. Used for the in-app preview,
 * physician reading mode and the expiring shared view. Every line carries a
 * source tag so a reader can tell patient-reported from documented content.
 */
export function HealthStoryView({ story, reader = false }: { story: HealthStory; reader?: boolean }) {
  const off = (k: string) => !!story.excluded?.includes(k);
  const id = [story.patient.name, story.patient.birthYear && `born ${story.patient.birthYear}`, story.patient.contact].filter(Boolean).join(" · ");
  const H = ({ children }: { children: React.ReactNode }) => (
    <h2 className={cx("border-b border-line pb-1.5 font-bold uppercase tracking-[0.12em] text-forest", reader ? "mt-9 text-sm" : "mt-7 text-xs")}>{children}</h2>
  );
  return (
    <article className={cx("text-charcoal", reader ? "text-[1.12rem] leading-relaxed" : "text-[0.97rem] leading-relaxed")} data-testid="health-story">
      {story.synthetic && (
        <p className="mb-4 rounded-xl bg-terracotta/10 px-4 py-2 text-sm font-bold text-terracotta-deep ring-1 ring-terracotta/30">Synthetic demonstration data — not a real patient.</p>
      )}
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-faint">My 60-Second Health Story</p>
        <h1 className={cx("mt-1 font-display text-forest", reader ? "text-4xl md:text-5xl" : "text-3xl")}>{story.concern.title}</h1>
        <p className="mt-2 text-sm text-ink-soft">
          {id && <><b className="text-charcoal">{id}</b> · </>}
          {story.concern.region && <>{story.concern.region} · </>}
          {story.concern.firstNoticed && <>first noticed {story.concern.firstNoticed} · </>}
          prepared by the patient on {fmtDate(story.generatedAt)}
        </p>
        <p className="mt-3 rounded-xl bg-ivory-deep px-4 py-2.5 text-sm text-ink-soft">
          Written by the patient from their own observations, recollections and any documents they added. Patient-reported items have <b>not</b> been verified by a clinician. This is not a diagnosis and nothing here was generated as medical advice.
        </p>
        <Legend />
      </header>

      {!off("original") && <Section title="What I originally noticed" lines={story.original} H={H} empty="Nothing recorded." />}

      {!off("encounters") && <H>Previous healthcare visits</H>}
      {off("encounters") ? null : story.encounters.length ? (
        <div className="mt-3 space-y-4">
          {story.encounters.map((e) => (
            <div key={e.ref} className="rounded-xl bg-white/70 p-4 ring-1 ring-line">
              <p className="font-bold">{e.heading}</p>
              {e.notesAvailable !== "yes" && <p className="text-sm text-ink-faint">{e.notesAvailable === "no" ? "Visit notes not available to the patient." : "Not known whether visit notes are available."}</p>}
              <Lines lines={e.lines} />
            </div>
          ))}
        </div>
      ) : <p className="mt-2 text-ink-faint">No visits recorded.</p>}

      {!off("response") && <Section title="How it has responded" lines={story.response} H={H} empty="No updates recorded yet." />}
      {!off("changes") && <Section title="What has changed" lines={story.changes} H={H} empty="No changes recorded." />}

      {story.documents.length > 0 && (
        <>
          <H>Attached records</H>
          <ul className="mt-2 list-inside list-disc">{story.documents.map((d) => <li key={d.filename + d.uploadedAt}>{d.filename} <span className="text-sm text-ink-faint">(added {fmtDate(d.uploadedAt)})</span></li>)}</ul>
        </>
      )}

      {!off("missing") && <Section title="Information not available" lines={story.missing} H={H} empty="No gaps identified." />}
      {(story.excluded?.length ?? 0) > 0 && <p className="mt-6 text-sm italic text-ink-faint" data-testid="omitted-note">Some sections were left out by the patient.</p>}

      {story.questions.length > 0 && (
        <>
          <H>My questions</H>
          <ol className="mt-2 list-inside list-decimal space-y-1.5">{story.questions.map((q) => <li key={q}>{q}</li>)}</ol>
        </>
      )}
    </article>
  );
}

function Section({ title, lines, H, empty }: { title: string; lines: Line[]; H: React.ComponentType<{ children: React.ReactNode }>; empty: string }) {
  return (
    <>
      <H>{title}</H>
      {lines.length ? <Lines lines={lines} /> : <p className="mt-2 text-ink-faint">{empty}</p>}
    </>
  );
}

const TAG: Record<Line["source"], string> = {
  patient_observation: "bg-mint text-forest",
  patient_recollection: "bg-amber-soft text-[#6b4b12]",
  clinical_document: "bg-white text-forest ring-1 ring-forest/30",
  generated_summary: "bg-ivory-deep text-ink-soft",
  system: "bg-ivory-deep text-ink-soft",
  missing: "text-ink-faint border border-dashed border-line",
};

function Lines({ lines }: { lines: Line[] }) {
  return (
    <ul className="mt-2 space-y-1.5">
      {lines.map((l, i) => (
        <li key={i} className={cx("flex flex-wrap items-baseline gap-x-2", l.source === "missing" && "text-ink-soft")}>
          <span>{l.text}</span>
          <span className={cx("rounded-full px-2 py-px text-[0.7rem] font-bold uppercase tracking-wide whitespace-nowrap", TAG[l.source])}>{SOURCE_SHORT[l.source]}</span>
        </li>
      ))}
    </ul>
  );
}

function Legend() {
  return (
    <p className="mt-3 flex flex-wrap gap-2 text-[0.7rem] font-bold uppercase tracking-wide">
      {(["patient_observation", "patient_recollection", "clinical_document", "missing"] as const).map((s) => (
        <span key={s} className={cx("rounded-full px-2 py-px", TAG[s])}>{SOURCE_SHORT[s]}</span>
      ))}
    </p>
  );
}
