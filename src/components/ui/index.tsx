"use client";
import Link from "next/link";
import { forwardRef } from "react";
import type { SourceType, Verification } from "@/lib/domain";
import { SOURCE_LABEL } from "@/lib/domain";

export function cx(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(" "); }

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "quiet" | "danger"; size?: "sm" | "md" | "lg"; href?: string };
const base = "inline-flex items-center justify-center gap-2 rounded-full font-bold transition-[background,color,box-shadow,transform] duration-200 active:scale-[0.98] disabled:opacity-50 select-none";
const variants = {
  primary: "bg-forest text-ivory hover:bg-forest-soft shadow-[0_1px_0_rgb(255_255_255/0.15)_inset,0_6px_20px_-8px_rgb(23_59_52/0.5)]",
  secondary: "bg-paper text-forest ring-1 ring-forest/25 hover:ring-forest/60 hover:bg-white",
  ghost: "text-forest hover:bg-mint",
  quiet: "text-ink-soft hover:text-forest underline-offset-4 hover:underline",
  danger: "bg-alert text-white hover:brightness-110",
};
const sizes = { sm: "px-3.5 py-1.5 text-sm", md: "px-5 py-2.5 text-[0.95rem]", lg: "px-7 py-3.5 text-base" };

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = "primary", size = "md", className, href, children, ...rest }, ref) {
  const cls = cx(base, variants[variant], sizes[size], className);
  if (href) return <Link href={href} className={cls} {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}>{children}</Link>;
  return <button ref={ref} className={cls} {...rest}>{children}</button>;
});

export function Chip({ selected, children, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cx(
        "rounded-2xl px-4 py-3 text-left text-[0.97rem] ring-1 transition-all duration-200 min-h-12",
        selected ? "bg-forest text-ivory ring-forest shadow-[0_8px_24px_-12px_rgb(23_59_52/0.6)]" : "bg-paper text-charcoal ring-line hover:ring-forest/40 hover:bg-white",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

const SOURCE_STYLE: Record<SourceType | "missing" | "ai", string> = {
  patient_observation: "bg-mint text-forest ring-sage",
  patient_recollection: "bg-amber-soft text-[#6b4b12] ring-amber/50",
  clinical_document: "bg-white text-forest ring-forest/40",
  generated_summary: "bg-ivory-deep text-ink-soft ring-line",
  system: "bg-ivory-deep text-ink-soft ring-line",
  missing: "bg-transparent text-ink-faint ring-line border-dashed",
  ai: "bg-ivory-deep text-ink-soft ring-line",
};
export function SourceBadge({ source, label, verification }: { source: SourceType | "missing"; label?: string; verification?: Verification }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 whitespace-nowrap", SOURCE_STYLE[source])} title={verification === "document_supported" ? "Appears in a document you supplied" : undefined}>
      <span aria-hidden className={cx("h-1.5 w-1.5 rounded-full", source === "patient_observation" ? "bg-forest" : source === "patient_recollection" ? "bg-amber" : source === "clinical_document" ? "bg-forest ring-2 ring-forest/20" : "bg-ink-faint")} />
      {label ?? (source === "missing" ? "Not available" : SOURCE_LABEL[source])}
    </span>
  );
}

export function SyntheticBadge() {
  return <span className="inline-flex items-center rounded-full bg-terracotta/12 px-2.5 py-0.5 text-xs font-bold text-terracotta-deep ring-1 ring-terracotta/30">Synthetic demo data</span>;
}

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-[1.5rem] bg-paper ring-1 ring-line/80 shadow-[0_1px_0_white_inset,0_18px_40px_-28px_rgb(32_43_40/0.35)]", className)} {...rest}>{children}</div>;
}

export function Field({ label, hint, children, id }: { label: string; hint?: string; children: React.ReactNode; id: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-bold text-charcoal">{label}</label>
      {children}
      {hint && <p className="text-sm text-ink-faint">{hint}</p>}
    </div>
  );
}

export const inputCls = "w-full rounded-2xl bg-white px-4 py-3 text-base text-charcoal ring-1 ring-line placeholder:text-ink-faint/80 focus:outline-none focus:ring-2 focus:ring-forest transition-shadow";

export function Spinner({ label = "Loading" }: { label?: string }) {
  return <span role="status" aria-label={label} className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />;
}

export function Notice({ tone = "info", title, children, className }: { tone?: "info" | "attention" | "urgent" | "calm"; title?: string; children: React.ReactNode; className?: string }) {
  const s = {
    info: "bg-ivory-deep ring-line text-charcoal",
    calm: "bg-mint ring-sage text-forest",
    attention: "bg-amber-soft ring-amber/60 text-[#4d3708]",
    urgent: "bg-alert-soft ring-alert/50 text-[#5a1d16]",
  }[tone];
  return (
    <div role={tone === "urgent" ? "alert" : undefined} className={cx("rounded-2xl px-5 py-4 ring-1", s, className)}>
      {title && <p className="mb-1 font-bold">{title}</p>}
      <div className="text-[0.95rem] leading-relaxed">{children}</div>
    </div>
  );
}

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.json !== undefined ? { "content-type": "application/json", ...(init?.headers ?? {}) } : init?.headers,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}
