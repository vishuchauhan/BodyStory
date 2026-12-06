"use client";
import { useState } from "react";
import { motion } from "motion/react";
import type { EduTopic } from "@/lib/content/education";
import { cx } from "@/components/ui";

/** Optional, unscored reflection — no points, no badges. */
export function KnowledgeCheck({ check }: { check: NonNullable<EduTopic["check"]> }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="rounded-2xl p-5 ring-1 ring-line" data-testid="knowledge-check">
      <p className="text-xs font-bold uppercase tracking-widest text-ink-faint">Quick reflection · optional</p>
      <p className="mt-2 font-bold">{check.prompt}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {check.options.map((o, i) => (
          <button key={o.label} onClick={() => setPick(i)} aria-pressed={pick === i}
            className={cx("rounded-xl px-3 py-2.5 text-left text-sm ring-1 transition", pick === i ? (o.correct ? "bg-mint ring-forest" : "bg-ivory-deep ring-ink-faint") : "ring-line hover:bg-mint/50")}>
            {o.label}
          </button>
        ))}
      </div>
      {pick !== null && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-sm text-ink-soft" role="status">{check.options[pick].explain}</motion.p>}
    </div>
  );
}
