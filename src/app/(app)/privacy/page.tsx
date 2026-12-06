import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy" };

// Plain description of what this PROTOTYPE actually does today. Keep it accurate when behaviour changes.
const SECTIONS: { h: string; p: React.ReactNode }[] = [
  { h: "What BodyStory is right now", p: <>A prototype built for demonstration. Please use made-up (synthetic) information, not your real health details. It is not a medical device and has not been clinically validated. It does not claim HIPAA compliance, regulatory clearance or certified security.</> },
  { h: "Where your stories are stored", p: <>In a SQLite database file on the computer or server running BodyStory (for this demo, the developer&apos;s machine). That includes your stories, the words you typed or spoke, visit details, check-ins and any documents you upload. Your private space is linked to a random key kept in a secure, HTTP-only cookie in this browser — there is no password. If you clear your cookies, you lose access to that space.</> },
  { h: "When your words are sent to an AI service", p: <>If the person running BodyStory has configured an Anthropic API key, the text you type or dictate to the Companion, visit descriptions, document text and check-in notes are sent to Anthropic&apos;s Claude API to fill in structured details. This happens on the server — your browser never holds the key. Anthropic processes that text under its own API terms. Without a key, BodyStory uses built-in rules and nothing is sent. Every AI-filled detail must quote your own words, and you review everything before it&apos;s saved. Safety guidance never comes from AI — it comes from fixed rules.</> },
  { h: "Voice input", p: <>When you tap the microphone, your browser converts speech to text. Depending on your browser, it may use its provider&apos;s speech service to do this. BodyStory receives only the resulting text, and only after you send it.</> },
  { h: "Finding care", p: <>Only the type of care (for example “urgent care”) and the location you choose — a ZIP code, a city, or your device location if you allow it — are used. Your symptoms and story are never sent to a map provider. Map links open the provider&apos;s website in a new tab, where their privacy policy applies.</> },
  { h: "Sharing", p: <>Nothing is shared unless you create a link. You choose what the summary includes, every link expires, and you can turn a link off at any time. Once someone has viewed, downloaded or printed a summary, BodyStory can&apos;t take back copies they&apos;ve already made. QR codes contain only the link — no health information.</> },
  { h: "Reminders and notifications", p: <>Check-in reminders appear inside BodyStory. If you allow browser notifications, they&apos;re shown only while BodyStory is open in a tab and use neutral wording with no health details. There are no background push notifications yet. BodyStory never contacts a doctor, and no one monitors your responses.</> },
  { h: "Offline storage", p: <>The app&apos;s offline cache holds only public pages and static files — never your stories.</> },
  { h: "Your choices", p: <>You can export everything as JSON, delete a single story, reset your data, or delete your whole space at any time from <Link href="/profile" className="font-bold text-forest link-underline">Profile</Link>. Deleting removes it from BodyStory&apos;s database; it can&apos;t be undone.</> },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 md:px-8 md:pt-12">
      <p className="eyebrow">Privacy</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">Your story. Your data. Your choice.</h1>
      <p className="mt-3 text-lg text-ink-soft">What this prototype actually does with your information — in plain language.</p>
      <div className="mt-10 space-y-8">
        {SECTIONS.map((s) => (
          <section key={s.h}>
            <h2 className="font-display text-2xl text-forest">{s.h}</h2>
            <p className="mt-2 leading-relaxed text-charcoal">{s.p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
