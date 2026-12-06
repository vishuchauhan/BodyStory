import Link from "next/link";

/**
 * BodyStory sprout mark: a small two-leaf seedling rising from a soil line inside a soft circle.
 * Original artwork. Used for the nav, favicon/PWA icons, the Companion avatar and loading states.
 */
export function LogoMark({ className = "h-8 w-8", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden={title ? undefined : true} role={title ? "img" : undefined}>
      {title && <title>{title}</title>}
      <circle cx="32" cy="32" r="30" fill="#173B34" />
      <path d="M14 45.5c5.5-2.4 11.6-3.6 18-3.6s12.5 1.2 18 3.6" fill="none" stroke="#7FA08A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M32 43V27.5" stroke="#F7F6EF" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M32 30.5c-1.2-6.6-6.4-10.6-13.6-10.4.2 7.4 5.4 11.7 13.6 10.4Z" fill="#A9C3AF" />
      <path d="M32 27.5c.9-7.6 6.8-12.6 15-12.5-.1 8.4-6.2 13.4-15 12.5Z" fill="#E4EFE7" />
      <path d="M32 27.5c3-3.6 6.7-6.5 11-8.7" fill="none" stroke="#7FA08A" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="32" cy="46.5" r="2.2" fill="#C77B65" />
    </svg>
  );
}

/** Small growing sprout used for loading states (respects reduced motion via CSS). */
export function SproutLoader({ label = "Loading" }: { label?: string }) {
  return (
    <span role="status" aria-label={label} className="inline-flex items-center gap-2 text-sm text-ink-soft">
      <LogoMark className="h-5 w-5 motion-safe:animate-pulse" />
      <span>{label}…</span>
    </span>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5" aria-label="BodyStory home">
      <LogoMark className="h-8 w-8 transition-transform duration-500 motion-safe:group-hover:-rotate-6" />
      <span className="font-display text-[1.45rem] font-medium tracking-tight text-forest">Body<span className="italic">Story</span></span>
    </Link>
  );
}
