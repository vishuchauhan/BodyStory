import Link from "next/link";
import { BookHeart } from "lucide-react";

export function SpaceInvite({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-16 text-center">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mint text-forest"><BookHeart className="h-7 w-7" /></span>
      <h1 className="mt-5 font-display text-4xl text-forest">{title}</h1>
      <p className="mt-3 text-lg text-ink-soft">Your personal stories begin when you save something you&apos;ve noticed. Exploring the body and learning never needs an account.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/notice" className="rounded-full bg-terracotta px-6 py-3 font-bold text-white">Notice something?</Link>
        <Link href="/explore" className="rounded-full px-6 py-3 font-bold text-forest ring-1 ring-line hover:bg-mint">Explore your body</Link>
      </div>
      <p className="mt-6 text-sm text-ink-faint">Want to see how it works first? <Link href="/profile" className="link-underline">Load a synthetic demo story</Link>.</p>
    </div>
  );
}
