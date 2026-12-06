"use client";
import { useRouter } from "next/navigation";
import { api } from "@/components/ui";

export function ScheduleActions({ id }: { id: string }) {
  const router = useRouter();
  const act = async (action: "snooze" | "dismiss") => { await api(`/api/schedules/${id}`, { method: "PATCH", json: { action, days: 1 } }); router.refresh(); };
  return (
    <div className="flex gap-3 text-sm">
      <button onClick={() => act("snooze")} className="font-bold text-ink-soft link-underline">Tomorrow</button>
      <button onClick={() => act("dismiss")} className="font-bold text-ink-soft link-underline">Skip</button>
    </div>
  );
}
