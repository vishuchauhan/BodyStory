import { lookupShare } from "@/lib/server/shares";
import { HealthStoryView } from "@/components/summary/HealthStoryView";
import { PrintButton } from "@/components/summary/PrintButton";
import { fmtDate } from "@/lib/engine/gaps";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shared health story", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default async function SharedPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = lookupShare(token);
  if (r.state !== "ok") {
    const msg = { expired: "This link has expired.", revoked: "This link was turned off by the person who shared it.", missing: "This link isn't valid." }[r.state];
    return (
      <main id="main" className="mx-auto max-w-xl px-6 py-24 text-center" data-testid={`share-${r.state}`}>
        <h1 className="font-display text-4xl text-forest">{msg}</h1>
        <p className="mt-4 text-ink-soft">Shared health stories are only available for a limited time. Ask the person to share a new link if you still need it.</p>
      </main>
    );
  }
  return (
    <main id="main" className="mx-auto max-w-3xl px-6 py-8 md:py-14" data-testid="shared-view">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ivory-deep px-4 py-2.5 text-sm text-ink-soft">
        <span>Shared by the patient with BodyStory. This link stops working on <b>{fmtDate(r.expiresAt)}</b> and can be turned off at any time.</span>
        <PrintButton />
      </div>
      <HealthStoryView story={r.story} reader />
    </main>
  );
}
