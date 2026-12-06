"use client";
import Link from "next/link";
import { AlertOctagon, AlertTriangle, ClipboardList, FileText, MapPin, Phone, Stethoscope } from "lucide-react";
import { CARE_LEVEL_LABEL, EMERGENCY_NUMBER, RESPONSIBILITY_NOTE, type SafetyGuidance } from "@/lib/content/education";
import { cx } from "./index";

/**
 * Medical-evaluation alert. Colour rules: red = needs medical evaluation (emergency is a stronger,
 * distinct red treatment); amber = arrange routine or follow-up care. Green is never used here.
 * Guidance comes only from deterministic protocols (lib/engine/protocols.ts) — never from AI.
 */
export function CareAlert({ g, concernId, compact = false }: { g: SafetyGuidance; concernId?: string | null; compact?: boolean }) {
  const emergency = g.care === "emergency";
  const red = emergency || g.care === "prompt";
  const Icon = emergency ? AlertOctagon : red ? AlertTriangle : Stethoscope;
  return (
    <section
      role={red ? "alert" : "status"}
      aria-labelledby={`care-${g.id}`}
      data-testid="care-alert"
      data-care={g.care}
      className={cx(
        "overflow-hidden rounded-[1.4rem] ring-2",
        emergency ? "bg-alert text-white ring-alert" : red ? "bg-alert-soft text-[#4d1a14] ring-alert/70" : "bg-amber-soft text-[#4d3708] ring-amber/70",
      )}
    >
      <div className={cx("flex items-start gap-3 px-5 pt-4", compact ? "pb-3" : "pb-2")}>
        <span className={cx("mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full", emergency ? "bg-white text-alert" : red ? "bg-alert text-white" : "bg-amber text-white")}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className={cx("text-xs font-extrabold uppercase tracking-[0.12em]", emergency ? "text-white/90" : red ? "text-alert" : "text-[#7a5510]")}>{CARE_LEVEL_LABEL[g.care]}</p>
          <h3 id={`care-${g.id}`} className="text-lg font-extrabold leading-snug">{g.title}</h3>
          {!compact && <p className={cx("mt-1 text-[0.95rem] leading-relaxed", emergency ? "text-white/95" : "")}>{g.body}</p>}
        </div>
      </div>
      {!compact && (
        <div className="px-5 pb-4">
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[0.93rem]">{g.actions.map((a) => <li key={a}>{a}</li>)}</ul>
          <div className="mt-3 flex flex-wrap gap-2">
            {emergency ? (
              <a href={`tel:${EMERGENCY_NUMBER}`} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-extrabold text-alert"><Phone className="h-4 w-4" aria-hidden /> Call {EMERGENCY_NUMBER}</a>
            ) : null}
            <Link href={`/care?level=${g.care}${concernId ? `&story=${concernId}` : ""}`} className={btn(emergency, red)}><MapPin className="h-4 w-4" aria-hidden /> {emergency ? "Nearest emergency departments" : "Find appropriate care"}</Link>
            {!emergency && concernId && <Link href={`/story/${concernId}?tab=questions`} className={btn(emergency, red)}><ClipboardList className="h-4 w-4" aria-hidden /> Prepare questions</Link>}
            {!emergency && concernId && <Link href={`/story/${concernId}/summary`} className={btn(emergency, red)}><FileText className="h-4 w-4" aria-hidden /> Health summary</Link>}
          </div>
          {!emergency && <p className="mt-2 text-sm">If you already have a clinician for this, you can contact them directly.</p>}
          <p className={cx("mt-2 text-xs", emergency ? "text-white/85" : "opacity-80")}>{RESPONSIBILITY_NOTE} BodyStory does not diagnose; this guidance comes from fixed demonstration rules.</p>
        </div>
      )}
    </section>
  );
}

const btn = (emergency: boolean, red: boolean) => cx(
  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ring-1",
  emergency ? "bg-alert text-white ring-white/70 hover:bg-white/10" : red ? "bg-white text-alert ring-alert/50 hover:bg-white/70" : "bg-white text-[#6b4b12] ring-amber/60 hover:bg-white/70",
);
