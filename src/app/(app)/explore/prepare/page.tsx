import Link from "next/link";
import { APPOINTMENT_PREP, UNIVERSAL_QUESTIONS } from "@/lib/content/appointment-prep";
import { DEMO_CONTENT_NOTE } from "@/lib/content/education";
import { PrepQuestions } from "@/components/learn/PrepQuestions";

export const metadata = { title: "Prepare for an appointment" };

export default function PreparePage() {
  return (
    <div className="mx-auto max-w-4xl px-5 pt-8 md:px-8 md:pt-12">
      <Link href="/explore" className="text-sm font-bold text-ink-soft link-underline">← Explore</Link>
      <p className="eyebrow mt-4">Appointment preparation</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">Walk in with your story ready.</h1>
      <ol className="mt-10 space-y-5">
        {APPOINTMENT_PREP.map((p, i) => (
          <li key={p.id}>
            <details className="group rounded-[1.5rem] bg-paper p-6 ring-1 ring-line open:ring-forest/30" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint font-bold text-forest">{i + 1}</span>
                <span><span className="block font-display text-2xl text-forest">{p.title}</span><span className="text-ink-soft">{p.summary}</span></span>
              </summary>
              <ul className="mt-4 list-inside list-disc space-y-1.5 pl-1 md:pl-13">{p.points.map((x) => <li key={x}>{x}</li>)}</ul>
              {p.tryThis && <p className="mt-4 rounded-2xl bg-amber-soft px-4 py-3 text-[#4d3708]"><b>Try this:</b> {p.tryThis}</p>}
            </details>
          </li>
        ))}
      </ol>
      <section className="mt-12">
        <h2 className="font-display text-3xl text-forest">Questions worth asking</h2>
        <p className="mt-2 text-ink-soft">Pick the ones that matter to you. They stay on this screen until you copy them.</p>
        <PrepQuestions questions={UNIVERSAL_QUESTIONS} />
      </section>
      <p className="mt-10 text-sm text-ink-faint">{DEMO_CONTENT_NOTE}</p>
    </div>
  );
}
