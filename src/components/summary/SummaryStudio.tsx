"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "motion/react";
import QRCode from "qrcode";
import { BookOpen, Check, Copy, Download, Link2, Printer, ShieldCheck, Timer } from "lucide-react";
import type { HealthStory } from "@/lib/engine/summary";
import { SECTION_LABEL, storyToText, SUMMARY_SECTIONS, type SummarySection } from "@/lib/engine/summary";
import { api, Button, Card, Chip, cx, inputCls, Notice, Spinner } from "@/components/ui";
import { HealthStoryView } from "./HealthStoryView";
import { fmt } from "@/components/story/describe";

export interface ShareRow { id: string; createdAt: string; expiresAt: string; revokedAt: string | null; viewCount: number }

const EXPIRY = [[1, "1 hour"], [24, "24 hours"], [72, "3 days"], [168, "7 days"]] as const;

export function SummaryStudio({ concernId, story: base, defaultName, shares }: { concernId: string; story: HealthStory; defaultName: string; shares: ShareRow[] }) {
  const router = useRouter();
  const [useName, setUseName] = useState(false);
  const [name, setName] = useState(defaultName);
  const [birthYear, setBirthYear] = useState("");
  const [excluded, setExcluded] = useState<Set<SummarySection>>(new Set());
  const questions = !excluded.has("questions");
  const toggleSection = (k: SummarySection) => setExcluded((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const [copied, setCopied] = useState(false);

  const story = useMemo<HealthStory>(() => ({
    ...base,
    patient: { name: useName && name.trim() ? name.trim() : null, birthYear: /^\d{4}$/.test(birthYear) ? birthYear : null, contact: null },
    original: excluded.has("original") ? [] : base.original,
    encounters: excluded.has("encounters") ? [] : base.encounters,
    response: excluded.has("response") ? [] : base.response,
    changes: excluded.has("changes") ? [] : base.changes,
    documents: excluded.has("documents") ? [] : base.documents,
    missing: excluded.has("missing") ? [] : base.missing,
    questions: questions ? base.questions : [],
    excluded: [...excluded],
  }), [base, useName, name, birthYear, questions, excluded]);

  const qs = new URLSearchParams();
  if (story.patient.name) qs.set("name", story.patient.name);
  if (story.patient.birthYear) qs.set("birthYear", story.patient.birthYear);
  if (!questions) qs.set("questions", "0");
  if (excluded.size) qs.set("exclude", [...excluded].join(","));
  const q = qs.toString() ? `?${qs}` : "";

  const copy = async () => {
    await navigator.clipboard.writeText(storyToText(story));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-12">
      <div className="no-print">
        <Link href={`/story/${concernId}`} className="text-sm font-bold text-ink-soft link-underline">← Back to story</Link>
        <p className="eyebrow mt-4">Share My Story</p>
        <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">My 60-Second Health Story</h1>
        <p className="mt-3 max-w-2xl text-lg text-ink-soft">A one-page summary built only from what you&apos;ve recorded. Nothing is sent anywhere unless you choose to — you decide who sees it and how.</p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <Card className="print-page p-6 md:p-10"><HealthStoryView story={story} /></Card>

        <aside className="no-print space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <p className="font-bold">Identify me as</p>
            <p className="text-sm text-ink-faint">Off by default. Only add what the reader needs.</p>
            <label className="mt-3 flex items-center gap-2"><input type="checkbox" checked={useName} onChange={(e) => setUseName(e.target.checked)} className="h-4 w-4 accent-forest" data-testid="id-name-toggle" /> Include my name</label>
            {useName && <input aria-label="Name to show" className={cx(inputCls, "mt-2")} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />}
            <label className="mt-3 block text-sm font-bold" htmlFor="by">Birth year <span className="font-normal text-ink-faint">(optional)</span></label>
            <input id="by" inputMode="numeric" maxLength={4} className={cx(inputCls, "mt-1")} value={birthYear} onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 1968" />
          </Card>

          <Card className="p-5" data-testid="share-sections">
            <p className="font-bold">Choose what to include</p>
            <p className="text-sm text-ink-faint">The preview, PDF, reading mode and any new link show only what&apos;s ticked.</p>
            <ul className="mt-3 space-y-1.5">
              {SUMMARY_SECTIONS.map((k) => (
                <li key={k}><label className="flex items-center gap-2"><input type="checkbox" checked={!excluded.has(k)} onChange={() => toggleSection(k)} className="h-4 w-4 accent-forest" data-testid={`include-${k}`} /> {SECTION_LABEL[k]}</label></li>
              ))}
            </ul>
          </Card>

          <Card className="space-y-2 p-5">
            <p className="font-bold">Use it at an appointment</p>
            <Button variant="secondary" className="w-full" onClick={copy} data-testid="copy-text">{copied ? <><Check className="h-4 w-4" /> Copied</> : <><Copy className="h-4 w-4" /> Copy as text</>}</Button>
            <Button variant="secondary" className="w-full" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
            <a href={`/api/concerns/${concernId}/pdf${q}`} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-paper px-5 py-2.5 font-bold text-forest ring-1 ring-forest/25 hover:bg-white hover:ring-forest/60" data-testid="download-pdf"><Download className="h-4 w-4" /> Download PDF</a>
            <Link href={`/read/${concernId}${q}`} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-2.5 font-bold text-ivory hover:bg-forest-soft" data-testid="reader-link"><BookOpen className="h-4 w-4" /> Physician reading mode</Link>
            <p className="pt-1 text-xs text-ink-faint">Reading mode shows a clean, large-type version for handing your device to a clinician. No account or app needed on their side.</p>
          </Card>

          <ShareCard concernId={concernId} story={story} shares={shares} exclude={[...excluded]} onChange={() => router.refresh()} />
        </aside>
      </div>
    </div>
  );
}

function ShareCard({ concernId, story, shares, onChange, exclude }: { concernId: string; story: HealthStory; shares: ShareRow[]; onChange: () => void; exclude: SummarySection[] }) {
  const [hours, setHours] = useState<1 | 24 | 72 | 168>(24);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    if (!link) return;
    // The QR encodes only the link (a random token) — never health information.
    QRCode.toDataURL(link.url, { margin: 1, width: 220, color: { dark: "#173B34", light: "#FBFAF5" } }).then(setQr).catch(() => setQr(null));
  }, [link]);

  const create = async () => {
    setBusy(true); setError(null);
    try {
      const r = await api<{ url: string; expiresAt: string }>(`/api/concerns/${concernId}/shares`, { method: "POST", json: { hours, name: story.patient.name, birthYear: story.patient.birthYear, includeQuestions: !exclude.includes("questions"), exclude, consent: true } });
      setLink(r); setConsent(false); onChange();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const revoke = async (id: string) => { await api(`/api/shares/${id}`, { method: "DELETE" }); if (link) setLink(null); onChange(); };

  return (
    <Card className="p-5">
      <p className="flex items-center gap-2 font-bold"><Link2 className="h-4 w-4" /> Share a temporary link</p>
      <p className="mt-1 text-sm text-ink-faint">Anyone with the link can read this summary until it expires or you turn it off. BodyStory doesn&apos;t send it to anyone — you choose who gets it.</p>
      {link ? (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-3" data-testid="share-created">
          <input readOnly value={link.url} className={cx(inputCls, "text-sm")} aria-label="Share link" onFocus={(e) => e.target.select()} data-testid="share-url" />
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={async () => { await navigator.clipboard.writeText(link.url); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>{copied ? "Copied" : "Copy link"}</Button>
            <Button size="sm" variant="ghost" onClick={() => setLink(null)}>Done</Button>
          </div>
          {qr && <img src={qr} alt="QR code containing only the temporary link" className="mx-auto h-44 w-44 rounded-xl" />}
          <p className="flex items-center gap-1.5 text-xs text-ink-faint"><Timer className="h-3.5 w-3.5" /> Expires {fmt(link.expiresAt)}. The QR code contains only the link.</p>
        </motion.div>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Link expires after">
            {EXPIRY.map(([h, l]) => <Chip key={h} role="radio" aria-checked={hours === h} selected={hours === h} onClick={() => setHours(h)} className="min-h-0 px-3 py-1.5 text-sm">{l}</Chip>)}
          </div>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-forest" data-testid="share-consent" /> I understand anyone with this link can view this summary, as shown, until it expires or I turn it off.</label>
          <p className="rounded-xl bg-amber-soft px-3 py-2 text-xs text-[#4d3708] ring-1 ring-amber/50" data-testid="share-copies-warning">Turning a link off stops new views. It can&apos;t take back copies someone has already saved, printed, downloaded or screenshotted.</p>
          {error && <Notice tone="urgent">{error}</Notice>}
          <Button className="w-full" disabled={!consent || busy} onClick={create} data-testid="share-create">{busy ? <Spinner /> : <ShieldCheck className="h-4 w-4" />} Create link</Button>
        </div>
      )}
      {shares.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-sm font-bold">Your links</p>
          <ul className="mt-2 space-y-2 text-sm" data-testid="share-list">
            {shares.map((s) => {
              const state = s.revokedAt ? "Turned off" : new Date(s.expiresAt).getTime() <= now ? "Expired" : `Active until ${fmt(s.expiresAt)}`;
              const active = !s.revokedAt && new Date(s.expiresAt).getTime() > now;
              return (
                <li key={s.id} className="flex items-center justify-between gap-2">
                  <span className={cx(!active && "text-ink-faint")}>{state} · viewed {s.viewCount}×</span>
                  {active && <button onClick={() => revoke(s.id)} className="font-bold text-alert link-underline" data-testid="share-revoke">Turn off</button>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
