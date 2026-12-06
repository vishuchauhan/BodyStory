"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Sprout, CalendarCheck2, CircleUserRound, Compass, Plus, SunMedium } from "lucide-react";
import { Logo } from "./Logo";
import { cx } from "@/components/ui";
import { ReminderCenter } from "./ReminderCenter";
import { DevPanel } from "./DevPanel";

export interface ShellInfo {
  signedIn: boolean;
  profileName: string | null;
  isSelf: boolean;
  devTools: boolean;
  simulatedOffsetDays: number;
  dueCount: number;
}

const NAV = [
  { href: "/today", label: "Today", icon: SunMedium },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/garden", label: "Health Garden", short: "Garden", icon: Sprout },
  { href: "/checkins", label: "Check-ins", icon: CalendarCheck2 },
  { href: "/profile", label: "Profile", icon: CircleUserRound },
];

export function AppShell({ info, children }: { info: ShellInfo; children: React.ReactNode }) {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(href + "/") || (href === "/garden" && path.startsWith("/story"));
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-ivory/85 backdrop-blur-md no-print">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
          <Logo href={info.signedIn ? "/today" : "/"} />
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
                className={cx("relative rounded-full px-4 py-2 text-[0.95rem] font-bold transition-colors", active(n.href) ? "text-forest" : "text-ink-soft hover:text-forest")}>
                {active(n.href) && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-mint ring-1 ring-sage/60" />}
                {n.label}
                {n.href === "/checkins" && info.dueCount > 0 && <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-terracotta px-1.5 text-[0.7rem] text-white" aria-label={`${info.dueCount} due`}>{info.dueCount}</span>}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            {info.signedIn && !info.isSelf && <span className="hidden rounded-full bg-amber-soft px-3 py-1 text-xs font-bold text-[#6b4b12] ring-1 ring-amber/50 sm:inline">Viewing: {info.profileName}</span>}
            <Link href="/notice" className="hidden items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-[0.95rem] font-bold text-white shadow-[0_8px_24px_-10px_rgb(199_123_101/0.9)] transition hover:bg-terracotta-deep md:inline-flex">
              <Plus className="h-4 w-4" aria-hidden /> Notice something?
            </Link>
          </div>
        </div>
        {info.simulatedOffsetDays !== 0 && (
          <div className="bg-amber-soft py-1 text-center text-xs font-bold text-[#6b4b12]">Development time simulation: +{Math.round(info.simulatedOffsetDays * 10) / 10} days. Reminders are simulated.</div>
        )}
      </header>

      {info.signedIn && <ReminderCenter />}

      <AnimatePresence mode="wait" initial={false}>
        <motion.main id="main" key={path.split("/").slice(0, 3).join("/")} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} className="pb-36 md:pb-16">
          {children}
        </motion.main>
      </AnimatePresence>

      {/* Mobile: floating action + bottom navigation */}
      {!path.startsWith("/notice") && <Link href="/notice" className="fixed bottom-[5.4rem] right-4 z-40 inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-3 font-bold text-white shadow-[0_12px_30px_-10px_rgb(168_95_74/0.9)] md:hidden no-print">
        <Plus className="h-5 w-5" aria-hidden /> Notice something?
      </Link>}
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden no-print">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map((n) => {
            const on = active(n.href);
            return (
              <li key={n.href}>
                <Link href={n.href} aria-current={on ? "page" : undefined} className={cx("relative flex flex-col items-center gap-0.5 py-2.5 text-[0.72rem] font-bold", on ? "text-forest" : "text-ink-faint")}>
                  {on && <motion.span layoutId="tab-dot" className="absolute top-1 h-1 w-6 rounded-full bg-forest" />}
                  <n.icon className="h-[1.35rem] w-[1.35rem]" strokeWidth={on ? 2.3 : 1.8} aria-hidden />
                  {"short" in n ? n.short : n.label}
                  {n.href === "/checkins" && info.dueCount > 0 && <span className="absolute right-[22%] top-1.5 h-2.5 w-2.5 rounded-full bg-terracotta ring-2 ring-paper" aria-label={`${info.dueCount} due`} />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {info.devTools && info.signedIn && !path.startsWith("/notice") && <DevPanel offsetDays={info.simulatedOffsetDays} />}
    </div>
  );
}
