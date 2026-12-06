import type { Metadata } from "next";
import { Check } from "lucide-react";

export const metadata: Metadata = { title: "Pricing (proposed)" };

const PLANS = [
  { name: "Free", price: "$0", period: "", note: "For getting started", features: ["The BodyStory Companion", "Up to 3 active health stories", "My Health Garden", "60-Second Health Story with expiring share links", "Explore beneath the surface"] },
  { name: "Plus", price: "$4.99", period: "/month", alt: "or $39.99/year", note: "For ongoing stories", features: ["Unlimited health stories", "Document capture for visit summaries", "Condition-specific questions for every visit", "Extended check-in schedules", "PDF export of your full history"], featured: true },
  { name: "Family", price: "$9.99", period: "/month", alt: "or $79.99/year", note: "For people you care for", features: ["Everything in Plus", "Separate spaces for up to 5 people", "Caregiver profiles with clear consent", "Shared reminders you control"] },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-12">
      <p className="eyebrow">Pricing</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">Simple plans. Proposed, not yet live.</h1>
      <p className="mt-3 max-w-2xl rounded-2xl bg-amber-soft px-4 py-3 text-[#4d3708] ring-1 ring-amber/60" data-testid="pricing-proposed">
        These prices are a <b>proposal</b> for discussion. BodyStory is a prototype: there are no payments, no subscriptions and no paid features today. Everything you see is free to try with synthetic information.
      </p>
      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {PLANS.map((p) => (
          <li key={p.name} className={`flex flex-col rounded-[1.75rem] p-6 ring-1 ${p.featured ? "bg-forest text-ivory ring-forest" : "bg-paper ring-line"}`}>
            <p className="font-display text-2xl">{p.name}</p>
            <p className={`text-sm ${p.featured ? "text-ivory/75" : "text-ink-faint"}`}>{p.note}</p>
            <p className="mt-4"><span className="font-display text-5xl">{p.price}</span><span className={p.featured ? "text-ivory/80" : "text-ink-soft"}>{p.period}</span></p>
            {p.alt && <p className={`text-sm ${p.featured ? "text-ivory/80" : "text-ink-soft"}`}>{p.alt}</p>}
            <ul className="mt-5 flex-1 space-y-2 text-[0.95rem]">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className={`mt-0.5 h-4 w-4 shrink-0 ${p.featured ? "text-sage" : "text-forest"}`} aria-hidden />{f}</li>)}</ul>
            <span className={`mt-6 inline-flex justify-center rounded-full px-5 py-2.5 text-sm font-bold ${p.featured ? "bg-ivory/15 text-ivory" : "bg-ivory-deep text-ink-soft"}`} aria-disabled="true">Not available yet</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-ink-faint">Safety guidance, care alerts and deleting your data would always be free. Plans would never limit access to your own information.</p>
    </div>
  );
}
