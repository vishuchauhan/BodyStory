import Link from "next/link";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="29" fill="#173B34" />
      <circle cx="32" cy="32" r="21" fill="none" stroke="#A9C3AF" strokeWidth="2" />
      <path d="M32 14c-6.5 7.5-6.5 28.5 0 36M32 14c6.5 7.5 6.5 28.5 0 36" fill="none" stroke="#F7F6EF" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="32" cy="32" r="3.8" fill="#C77B65" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5" aria-label="BodyStory home">
      <LogoMark className="h-8 w-8 transition-transform duration-500 group-hover:rotate-[20deg]" />
      <span className="font-display text-[1.45rem] font-medium tracking-tight text-forest">Body<span className="italic">Story</span></span>
    </Link>
  );
}
