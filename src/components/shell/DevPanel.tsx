"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, X } from "lucide-react";
import { api } from "@/components/ui";

/** Development-only controls: simulated time travel and data reset. Clearly labelled. */
export function DevPanel({ offsetDays }: { offsetDays: number }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const act = async (json: unknown, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try { await api("/api/dev", { method: "POST", json }); router.refresh(); window.dispatchEvent(new Event("bodystory:refresh-reminders")); } finally { setBusy(false); }
  };
  return (
    <div className="fixed bottom-[5.4rem] left-4 z-40 md:bottom-6 no-print">
      {open ? (
        <div className="w-72 rounded-2xl bg-charcoal p-4 text-ivory shadow-2xl" role="dialog" aria-label="Development tools">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-widest text-amber">Development only</p>
            <button onClick={() => setOpen(false)} aria-label="Close development tools"><X className="h-4 w-4" /></button>
          </div>
          <p className="mb-3 text-sm text-ivory/75">Simulated time: {offsetDays ? `+${Math.round(offsetDays * 10) / 10} days` : "real time"}. Advancing time only affects this demo account.</p>
          <div className="grid grid-cols-3 gap-2">
            {[1, 3, 7].map((d) => <button key={d} disabled={busy} onClick={() => act({ action: "advance", days: d })} className="rounded-xl bg-white/10 py-2 text-sm font-bold hover:bg-white/20" data-testid={`dev-advance-${d}`}>+{d} day{d > 1 ? "s" : ""}</button>)}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button disabled={busy} onClick={() => act({ action: "reset-time" })} className="rounded-xl bg-white/10 py-2 text-sm hover:bg-white/20">Real time</button>
            <button disabled={busy} onClick={() => act({ action: "reset" }, "Delete all stories in this profile and reset time? (development reset)")} className="rounded-xl bg-alert/80 py-2 text-sm font-bold hover:bg-alert" data-testid="dev-reset">Reset data</button>
          </div>
          <a href="/garden/demo" className="mt-2 block rounded-xl bg-white/10 py-2 text-center text-sm font-bold hover:bg-white/20" data-testid="dev-garden-demo">Garden demo (Mark, Emma, James)</a>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-full bg-charcoal px-3.5 py-2 text-xs font-bold text-amber shadow-lg" data-testid="dev-open">
          <FlaskConical className="h-4 w-4" aria-hidden /> Dev{offsetDays ? ` +${Math.round(offsetDays)}d` : ""}
        </button>
      )}
    </div>
  );
}
