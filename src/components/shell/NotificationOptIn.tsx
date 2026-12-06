"use client";
import { useEffect, useState } from "react";
import { Bell } from "lucide-react";

/** Asks for browser notification permission only on an explicit tap. */
export function NotificationOptIn() {
  const [state, setState] = useState<NotificationPermission | "unsupported" | null>(null);
  useEffect(() => setState(typeof Notification === "undefined" ? "unsupported" : Notification.permission), []);
  if (state === null) return null;
  if (state === "unsupported") return <p className="text-sm text-ink-faint">Reminders appear inside BodyStory. This browser doesn&apos;t support notifications.</p>;
  if (state === "granted") return <p className="inline-flex items-center gap-2 rounded-full bg-mint px-4 py-2 text-sm font-bold text-forest"><Bell className="h-4 w-4" /> Browser notifications on for this device. Reminders are shown by your browser only while BodyStory is open in a tab — there are no background push notifications yet.</p>;
  if (state === "denied") return <p className="text-sm text-ink-faint">Notifications are blocked in your browser settings. Reminders will still appear inside BodyStory.</p>;
  return (
    <button onClick={async () => setState(await Notification.requestPermission())} className="inline-flex items-center gap-2 rounded-full bg-paper px-4 py-2 text-sm font-bold text-forest ring-1 ring-line hover:bg-mint" data-testid="enable-notifications">
      <Bell className="h-4 w-4" /> Also remind me with browser notifications
    </button>
  );
}
