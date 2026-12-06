"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BellRing, X } from "lucide-react";
import { usePathname } from "next/navigation";

interface Due { id: string; concernId: string; label: string; concernTitle: string; dueAt: string; basis: string }

/**
 * In-app reminders. Polls for due check-ins (honours the dev time simulation) and,
 * only if the person granted permission, shows a local browser notification.
 */
export function ReminderCenter() {
  const [due, setDue] = useState<Due[]>([]);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const notified = useRef<Set<string>>(new Set());
  const path = usePathname();

  const poll = useCallback(async () => {
    const r = await fetch("/api/reminders").then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (!r) return;
    setDue(r.due);
    const fresh = (r.due as Due[]).filter((d) => !notified.current.has(d.id));
    if (fresh.length && typeof Notification !== "undefined" && Notification.permission === "granted") {
      for (const d of fresh) {
        // Neutral wording: notifications can appear on a lock screen, so they never include health details or story titles.
        const opts = { body: "You have a check-in ready. Open BodyStory when it suits you.", tag: d.id, data: { url: `/checkins/${d.id}` } };
        const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
        if (reg) reg.showNotification("BodyStory", opts); else new Notification("BodyStory", opts);
      }
      fetch("/api/reminders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: fresh.map((f) => f.id) }) });
    }
    fresh.forEach((f) => notified.current.add(f.id));
  }, []);

  useEffect(() => {
    poll();
    const t = setInterval(poll, 60_000);
    const onFocus = () => poll();
    const onRefresh = () => poll();
    window.addEventListener("focus", onFocus);
    window.addEventListener("bodystory:refresh-reminders", onRefresh);
    return () => { clearInterval(t); window.removeEventListener("focus", onFocus); window.removeEventListener("bodystory:refresh-reminders", onRefresh); };
  }, [poll, path]);

  const visible = due.filter((d) => !hidden.has(d.id) && !path.startsWith(`/checkins/${d.id}`));
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4 no-print" aria-live="polite">
      <AnimatePresence>
        {visible.slice(0, 1).map((d) => (
          <motion.div key={d.id} initial={{ opacity: 0, y: -12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
            className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl bg-forest p-4 text-ivory shadow-2xl" data-testid="reminder-banner">
            <BellRing className="mt-0.5 h-5 w-5 shrink-0 text-sage" aria-hidden />
            <div className="flex-1">
              <p className="font-bold">Check-in ready{due.length > 1 ? ` (${due.length})` : ""}</p>
              <p className="text-sm text-ivory/80">{d.concernTitle} — {d.basis === "clinician_instruction" ? "based on your recorded follow-up instruction" : "a reminder you chose"}. In-app reminder.</p>
              <Link href={`/checkins/${d.id}`} className="mt-2 inline-block rounded-full bg-ivory px-4 py-1.5 text-sm font-bold text-forest">Start check-in</Link>
            </div>
            <button onClick={() => setHidden((h) => new Set(h).add(d.id))} aria-label="Hide reminder" className="rounded-full p-1 text-ivory/70 hover:text-ivory"><X className="h-4 w-4" /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
