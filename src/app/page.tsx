import Link from "next/link";
import { ArrowRight, ArrowUpRight, Minus, ArrowDownRight, HelpCircle, Lock, ShieldOff, Stethoscope } from "lucide-react";
import { getSession } from "@/lib/server/session";
import { Logo } from "@/components/shell/Logo";
import { AnatomyExplorer } from "@/components/anatomy/AnatomyExplorer";
import { LandingDemo } from "@/components/landing/LandingDemo";
import { SourceBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    n: "01", title: "Notice something different",
    body: "Describe a change in your own words — by typing or speaking. BodyStory asks gentle, specific questions and keeps what you saw apart from what you think it might be.",
    visual: (
      <div className="space-y-2">
        <p className="rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-sm ring-1 ring-line">“There&apos;s a small lump under my arm.”</p>
        <div className="flex flex-wrap gap-2 text-sm">
          {["Where exactly?", "When did you notice?", "Is it changing?"].map((x) => <span key={x} className="rounded-full bg-forest px-3 py-1 text-ivory">{x}</span>)}
        </div>
      </div>
    ),
  },
  {
    n: "02", title: "Understand your body",
    body: "Explore the area through layers — skin, muscle, lymph nodes, vessels — with plain-language explanations of what's there and why the same change can have different explanations.",
    visual: (
      <div className="flex flex-wrap gap-2 text-sm">
        {["Skin", "Muscles", "Lymphatic", "Vessels", "Skeleton"].map((x, i) => <span key={x} className={`rounded-full px-3 py-1 ring-1 ${i === 2 ? "bg-forest text-ivory ring-forest" : "bg-white ring-line"}`}>{x}</span>)}
      </div>
    ),
  },
  {
    n: "03", title: "Remember your care",
    body: "After an appointment, capture what was said by voice, text or a document. Every detail keeps its source — and anything that wasn't recorded is shown as “Not available”, never guessed.",
    visual: (
      <div className="space-y-2 rounded-2xl bg-white p-4 text-sm ring-1 ring-line">
        <p className="flex items-center justify-between gap-2"><b>Physical therapy</b><SourceBadge source="patient_recollection" /></p>
        <p className="flex items-center justify-between gap-2">Icing and stretching<SourceBadge source="clinical_document" /></p>
        <p className="flex items-center justify-between gap-2 text-ink-faint">Follow-up plan<SourceBadge source="missing" /></p>
      </div>
    ),
  },
  {
    n: "04", title: "See what changes",
    body: "Thirty-second check-ins at the moments that matter. Over time, a calm picture forms: what was expected, what's happening, and whether they match.",
    visual: (
      <div className="grid grid-cols-4 gap-2 text-center text-xs font-bold">
        {[[ArrowDownRight, "Better"], [Minus, "Same"], [ArrowUpRight, "Worse"], [HelpCircle, "Not sure"]].map(([I, l], i) => {
          const Icon = I as typeof Minus;
          return <span key={l as string} className={`flex flex-col items-center gap-1 rounded-xl px-2 py-3 ring-1 ${i === 0 ? "bg-sage text-forest ring-forest" : "bg-white ring-line"}`}><Icon className="h-4 w-4" />{l as string}</span>;
        })}
      </div>
    ),
  },
  {
    n: "05", title: "Carry your story forward",
    body: "Turn everything into a one-page, 60-second health story for your next appointment — print it, download it, or share a link that expires. Your clinician needs no account and no app.",
    visual: (
      <div className="rounded-2xl bg-white p-4 text-sm ring-1 ring-line">
        <p className="text-[0.65rem] font-bold uppercase tracking-[0.14em] text-ink-faint">My 60-second health story</p>
        <p className="mt-1 font-display text-lg text-forest">Underarm swelling</p>
        <div className="mt-2 space-y-1.5">{[90, 70, 82, 55].map((w) => <div key={w} className="h-1.5 rounded-full bg-ivory-deep" style={{ width: `${w}%` }} />)}</div>
      </div>
    ),
  },
];

export default async function Landing() {
  const s = await getSession();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-ivory/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 md:px-8">
          <Logo href="/" />
          <nav aria-label="Site" className="flex items-center gap-1 text-[0.95rem] font-bold sm:gap-3">
            <Link href="/explore" className="hidden rounded-full px-3 py-2 text-ink-soft hover:text-forest sm:inline">Explore</Link>
            <a href="#how" className="hidden rounded-full px-3 py-2 text-ink-soft hover:text-forest sm:inline">How it works</a>
            <Link href="/today" className="rounded-full bg-forest px-4 py-2 text-ivory hover:bg-forest-soft" data-testid="open-app">{s ? "My stories" : "Open BodyStory"}</Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="relative overflow-hidden">
          <div className="plate-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-10 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-16">
            <div>
              <p className="eyebrow">BodyStory</p>
              <h1 className="mt-4 font-display text-[3.2rem] leading-[0.98] tracking-tight text-forest sm:text-7xl lg:text-[5.6rem]">
                Every change <span className="italic text-terracotta-deep">has a story.</span>
              </h1>
              <p className="mt-6 max-w-xl text-xl leading-relaxed text-ink-soft">
                Understand your body. Remember your care. Carry your story forward — so the next person you see gets the whole picture.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/explore" className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3.5 text-lg font-bold text-ivory shadow-[0_10px_30px_-12px_rgb(23_59_52/0.7)] hover:bg-forest-soft" data-testid="cta-explore">Explore your body <ArrowRight className="h-5 w-5" /></Link>
                <a href="#how" className="inline-flex items-center gap-2 rounded-full bg-paper px-7 py-3.5 text-lg font-bold text-forest ring-1 ring-forest/25 hover:bg-white">See how it works</a>
              </div>
              <p className="mt-6 text-sm text-ink-faint">No diagnosis, no predictions, no one watching. Just a clearer story, in your hands.</p>
            </div>
            <div className="rounded-[2rem] bg-paper/80 p-3 ring-1 ring-line shadow-[0_40px_80px_-50px_rgb(23_59_52/0.6)] backdrop-blur-sm">
              <AnatomyExplorer compact initialLayers={["lymphatic", "vessels"]} suggest="underarm" />
            </div>
          </div>
        </section>

        <section id="how" className="scroll-mt-20 bg-paper/70 py-20 md:py-28">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-3 max-w-3xl font-display text-4xl text-forest md:text-6xl">From “huh, that&apos;s new” to a story you can hand over.</h2>
            <ol className="mt-14 space-y-6">
              {STEPS.map((st) => (
                <li key={st.n} className="grid items-center gap-6 rounded-[1.75rem] bg-ivory p-6 ring-1 ring-line md:grid-cols-[90px_1fr_340px] md:p-8">
                  <span className="font-display text-5xl text-sage-deep">{st.n}</span>
                  <div>
                    <h3 className="font-display text-3xl text-forest">{st.title}</h3>
                    <p className="mt-2 max-w-xl text-lg text-ink-soft">{st.body}</p>
                  </div>
                  <div aria-hidden>{st.visual}</div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="py-20 md:py-28">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <p className="eyebrow">Try it</p>
            <h2 className="mt-3 max-w-3xl font-display text-4xl text-forest md:text-5xl">What you saw, and what you think — kept apart.</h2>
            <p className="mt-3 max-w-2xl text-lg text-ink-soft">It&apos;s natural to explain a change by whatever happened around the same time. BodyStory keeps your observation and your interpretation side by side, so neither gets lost.</p>
            <div className="mt-10"><LandingDemo /></div>
          </div>
        </section>

        <section className="bg-paper/70 py-20 md:py-28" aria-labelledby="real-stories" data-testid="real-stories">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <p className="eyebrow">Real People. Real Stories.</p>
            <h2 id="real-stories" className="mt-3 max-w-3xl font-display text-4xl text-forest md:text-5xl">“I thought it was a pulled muscle.”</h2>
            <p className="mt-3 inline-flex rounded-full bg-terracotta/12 px-3 py-1 text-sm font-bold text-terracotta-deep ring-1 ring-terracotta/30">Fictional example, inspired by a common kind of experience — not a real patient</p>
            <ol className="mt-10 grid gap-4 md:grid-cols-4">
              {[
                { when: "Week 1", t: "Notices a lump", b: "Mark feels a painless lump under his arm after push-ups and assumes he strained something." },
                { when: "Week 2", t: "Gets it checked", b: "A walk-in clinic suggests rest and ice. No follow-up time is written down, and no notes are given to him." },
                { when: "Week 5", t: "It keeps growing", b: "He isn't sure whether that matters, or whether he's allowed to go back. Weeks pass." },
                { when: "With BodyStory", t: "A clear story to carry", b: "His own words, the visit as he remembers it, and the growth are in one place — with a prompt to get it re-evaluated and questions to ask." },
              ].map((x, i) => (
                <li key={x.t} className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-line">
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-faint">{x.when}</p>
                  <p className="mt-1 font-display text-xl text-forest">{i + 1}. {x.t}</p>
                  <p className="mt-2 text-[0.95rem] text-ink-soft">{x.b}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 max-w-3xl text-ink-soft">BodyStory can&apos;t tell anyone what a lump is. It helps people notice change, remember their care, and know when to go back. Video stories from real people are planned; none are shown yet.</p>
          </div>
        </section>

        <section className="bg-forest py-20 text-ivory md:py-24" aria-labelledby="trust-h">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <h2 id="trust-h" className="font-display text-4xl md:text-5xl">Your story. Your data. Your choice.</h2>
            <p className="mt-3 max-w-2xl text-ivory/80">A prototype — please use made-up details. <Link href="/privacy" className="font-bold text-ivory underline underline-offset-4">Read exactly how your information is handled</Link>.</p>
          </div>
          <div className="mx-auto mt-10 grid max-w-6xl gap-8 px-5 md:grid-cols-3 md:px-8">
            {[
              { icon: Lock, t: "Yours alone", b: "Stories are private to your space. Nothing is shared unless you create a link — and every link expires and can be turned off." },
              { icon: Stethoscope, t: "Built around your clinicians, not instead of them", b: "BodyStory doesn't diagnose, predict or recommend treatment. Nobody monitors it. It helps you bring a clear story to the people who can." },
              { icon: ShieldOff, t: "No pressure, no games", b: "No streaks, points or alarming red scores. Reminders are gentle and only as often as you choose." },
            ].map(({ icon: I, t, b }) => (
              <div key={t}>
                <I className="h-6 w-6 text-sage" aria-hidden />
                <p className="mt-3 font-display text-2xl">{t}</p>
                <p className="mt-2 text-ivory/80">{b}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="py-20 text-center">
          <h2 className="font-display text-4xl text-forest md:text-5xl">Noticed something?</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg text-ink-soft">Start with your own words. It takes about two minutes.</p>
          <Link href="/notice" className="mt-7 inline-flex items-center gap-2 rounded-full bg-terracotta px-7 py-3.5 text-lg font-bold text-white hover:bg-terracotta-deep">Notice something? <ArrowRight className="h-5 w-5" /></Link>
        </section>
      </main>

      <footer className="border-t border-line py-10 text-sm text-ink-faint">
        <div className="mx-auto max-w-6xl space-y-2 px-5 md:px-8">
          <p><b className="text-ink-soft">BodyStory is a prototype.</b> It is not a medical device, has not been clinically validated, and does not claim regulatory clearance or HIPAA compliance. Please use synthetic information. In an emergency, contact your local emergency services.</p>
          <p>Educational content is demonstration content that has not yet been clinically reviewed. Example people and stories are fictional.</p>
          <p className="flex flex-wrap gap-4"><Link href="/privacy" className="font-bold text-ink-soft link-underline">Privacy</Link><Link href="/pricing" className="font-bold text-ink-soft link-underline">Pricing (proposed)</Link><Link href="/care" className="font-bold text-ink-soft link-underline">Find appropriate care</Link></p>
        </div>
      </footer>
    </div>
  );
}
