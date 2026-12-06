"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Eye, MessageCircleQuestion } from "lucide-react";
import type { AIResult, ObservationDraft } from "@/lib/ai/types";
import { api, Button, inputCls, Spinner } from "@/components/ui";
import { REGIONS } from "@/lib/content/regions";
import type { RegionId } from "@/lib/anatomy-types";

const EXAMPLE = "Two weeks ago I noticed a painless lump under my left arm after doing push-ups. I think it's probably just a pulled muscle.";

/** Live demo of the real observation service: separates what someone saw from what they assumed. Nothing is stored. */
export function LandingDemo() {
  const [text, setText] = useState(EXAMPLE);
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState<AIResult<ObservationDraft> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setBusy(true); setError(null);
    try { setR(await api<AIResult<ObservationDraft>>("/api/ai/observation", { method: "POST", json: { text } })); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const d = r?.data;
  const observed = d ? [
    d.what.value && ["What", d.what.value],
    d.region && ["Where", `${REGIONS[d.region as RegionId]?.shortName ?? d.region}${d.side && d.side !== "unsure" ? ` (${d.side})` : ""}`],
    d.noticedWhen.value && ["When", d.noticedWhen.value],
    d.activity.value && ["Doing", d.activity.value],
    d.pain && ["Pain", d.pain === "none" ? "none" : d.pain],
    d.changing && ["Changing", d.changing],
  ].filter(Boolean) as [string, string][] : [];
  return (
    <div className="grid gap-6 lg:grid-cols-2" data-testid="landing-demo">
      <div>
        <label htmlFor="demo-text" className="font-bold">Describe a change in your own words</label>
        <textarea id="demo-text" rows={5} className={`${inputCls} mt-2 text-lg`} value={text} onChange={(e) => { setText(e.target.value); setR(null); }} maxLength={600} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button onClick={run} disabled={busy || text.trim().length < 3} data-testid="demo-run">{busy ? <><Spinner /> Reading…</> : <>Separate what I saw from what I think <ArrowRight className="h-4 w-4" /></>}</Button>
          <span className="text-sm text-ink-faint">Nothing you type here is saved. Please use made-up details.</span>
        </div>
        {error && <p className="mt-2 text-sm text-alert">{error}</p>}
      </div>
      <div className="min-h-64 rounded-[1.5rem] bg-paper p-5 ring-1 ring-line">
        <AnimatePresence mode="wait">
          {!r ? (
            <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid h-full place-items-center text-center text-ink-faint">Your observation and your interpretation will appear here — side by side, never mixed.</motion.p>
          ) : (
            <motion.div key="res" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-mint p-4 ring-1 ring-sage" data-testid="demo-observed">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest"><Eye className="h-4 w-4" /> What you observed</p>
                  {observed.length ? <dl className="mt-2 space-y-1.5 text-sm">{observed.map(([k, v], i) => (
                    <motion.div key={k} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.07 }}><dt className="inline font-bold">{k}: </dt><dd className="inline">{v}</dd></motion.div>
                  ))}</dl> : <p className="mt-2 text-sm">Nothing specific found — that&apos;s okay. The guided questions help.</p>}
                </div>
                <div className="rounded-2xl bg-amber-soft p-4 ring-1 ring-amber/50" data-testid="demo-assumed">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6b4b12]"><MessageCircleQuestion className="h-4 w-4" /> What you assumed</p>
                  <p className="mt-2 text-sm">{d?.assumption.value ? <>“{d.assumption.value}”</> : "No explanation given."}</p>
                  {d?.assumption.value && <p className="mt-2 text-xs text-[#6b4b12]">An explanation is worth noting — and worth keeping separate. Timing can suggest a cause without proving one.</p>}
                </div>
              </div>
              <p className="mt-4 text-xs text-ink-faint">{r.notice}</p>
              <Button href="/notice" variant="secondary" size="sm" className="mt-3">Continue with the guided version <ArrowRight className="h-4 w-4" /></Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
