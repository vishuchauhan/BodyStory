"use client";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { api, Button, inputCls, Notice, Spinner } from "@/components/ui";

/** Explicit, informed consent before any personal health information is stored. */
export function ConsentPanel({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [store, setStore] = useState(false);
  const [understand, setUnderstand] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      await api("/api/space", { method: "POST", json: { displayName: name, consents: ["store-health-info", "understand-not-medical-advice"] } });
      onCreated();
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="rounded-[1.5rem] bg-paper p-6 ring-1 ring-line" data-testid="consent-panel">
      <p className="flex items-center gap-2 font-bold text-forest"><ShieldCheck className="h-5 w-5" aria-hidden /> Create your private space</p>
      <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
        <li>• Your stories are stored in BodyStory&apos;s database, linked to a private key held in a secure cookie in this browser. No password needed for this prototype.</li>
        <li>• Nobody else can see them — not doctors, not BodyStory staff tools, not advertisers. Nothing is shared unless you create a share link yourself.</li>
        <li>• You can export or permanently delete everything at any time from your Profile.</li>
        <li>• This is a prototype: please use made-up (synthetic) details rather than real medical information.</li>
      </ul>
      <label htmlFor="space-name" className="mt-5 block text-sm font-bold">What should we call you?</label>
      <input id="space-name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className={`${inputCls} mt-1.5`} placeholder="First name or nickname" data-testid="space-name" />
      <label className="mt-4 flex items-start gap-3 text-sm">
        <input type="checkbox" checked={store} onChange={(e) => setStore(e.target.checked)} className="mt-1 h-5 w-5 accent-[#173B34]" data-testid="consent-store" />
        <span>I agree to BodyStory storing the health information I choose to enter, as described above.</span>
      </label>
      <label className="mt-3 flex items-start gap-3 text-sm">
        <input type="checkbox" checked={understand} onChange={(e) => setUnderstand(e.target.checked)} className="mt-1 h-5 w-5 accent-[#173B34]" data-testid="consent-understand" />
        <span>I understand BodyStory doesn&apos;t diagnose, isn&apos;t monitored by clinicians, and doesn&apos;t replace medical care.</span>
      </label>
      {error && <Notice tone="urgent" className="mt-4">{error}</Notice>}
      <Button type="submit" className="mt-5" disabled={!name.trim() || !store || !understand || busy} data-testid="space-create">{busy ? <><Spinner /> Creating…</> : "Create my private space"}</Button>
    </form>
  );
}
