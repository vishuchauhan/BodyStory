"use client";
import { useState } from "react";
import Link from "next/link";
import { ExternalLink, LocateFixed, MapPin, Phone, Search, ShieldCheck } from "lucide-react";
import { CARE_CATEGORIES, CARE_ORDER } from "@/lib/content/care";
import { EMERGENCY_NUMBER, type CareLevel, type SafetyGuidance } from "@/lib/content/education";
import { api, Button, cx, inputCls, Notice } from "@/components/ui";
import { CareAlert } from "@/components/ui/CareAlert";

interface SearchResult {
  mode: "places" | "links" | "none";
  results: { name: string; address: string | null; phone: string | null; openNow: boolean | null; mapsUrl: string | null }[];
  links: { label: string; url: string }[];
  notice?: string;
}
interface PriorVisit { facilityName: string | null; facilityAddress: string | null; providerType: string | null; followUpContact: string | null; date: string | null }

export function CareFinder({ initialLevel, story, guidance, priorVisits, placesEnabled }: {
  initialLevel: CareLevel | null; story: { id: string; title: string } | null; guidance: SafetyGuidance[]; priorVisits: PriorVisit[]; placesEnabled: boolean;
}) {
  const [level, setLevel] = useState<CareLevel>(initialLevel ?? guidance[0]?.care ?? "scheduled");
  const [place, setPlace] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cat = CARE_CATEGORIES[level];
  const lastVisit = priorVisits.find((v) => v.facilityName) ?? null;

  const locate = () => {
    setError(null);
    if (!("geolocation" in navigator)) { setError("Location isn't available in this browser — type a ZIP code or city instead."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }); setPlace(""); setLocating(false); },
      () => { setError("Location permission wasn't given. That's fine — type a ZIP code or city instead."); setLocating(false); },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  };
  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true); setError(null);
    try {
      setRes(await api<SearchResult>("/api/care/search", { method: "POST", json: { level, place: coords ? null : place.trim() || null, coords, facilityName: level === "follow-up" ? lastVisit?.facilityName ?? null : null } }));
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        {guidance.length > 0 && <div className="space-y-3">{guidance.map((g) => <CareAlert key={g.id} g={g} concernId={story?.id} compact />)}</div>}

        <fieldset>
          <legend className="text-sm font-bold text-charcoal">What kind of care?</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup">
            {CARE_ORDER.map((l) => {
              const c = CARE_CATEGORIES[l];
              const on = l === level;
              const red = l === "emergency" || l === "prompt";
              return (
                <button key={l} type="button" role="radio" aria-checked={on} onClick={() => { setLevel(l); setRes(null); }} data-testid={`care-${l}`}
                  className={cx("rounded-2xl p-4 text-left ring-2 transition", on ? (l === "emergency" ? "bg-alert text-white ring-alert" : red ? "bg-alert-soft ring-alert/70" : "bg-amber-soft ring-amber/70") : "bg-paper ring-line hover:ring-forest/30")}>
                  <span className="block font-extrabold">{c.title}</span>
                  <span className={cx("mt-1 block text-sm", on && l === "emergency" ? "text-white/90" : "text-ink-soft")}>{c.when}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <section className={cx("rounded-[1.5rem] p-6 ring-1", level === "emergency" ? "bg-alert text-white ring-alert" : "bg-paper ring-line")} data-testid="care-detail">
          <h2 className="font-display text-2xl">{cat.title}</h2>
          <p className="mt-2">{cat.where}</p>
          {level === "emergency" && <a href={`tel:${EMERGENCY_NUMBER}`} className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-extrabold text-alert"><Phone className="h-4 w-4" aria-hidden />Call {EMERGENCY_NUMBER}</a>}
          <p className={cx("mt-4 text-sm font-bold", level === "emergency" ? "text-white/90" : "text-ink-soft")}>For example:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">{cat.examples.map((x) => <li key={x}>{x}</li>)}</ul>
          {level === "follow-up" && (
            <div className="mt-4 rounded-xl bg-ivory p-4 text-sm text-charcoal ring-1 ring-line">
              {priorVisits.length ? priorVisits.map((v, i) => (
                <p key={i}><b>{v.facilityName ?? v.providerType ?? "Previous visit"}</b>{v.date ? ` · ${v.date}` : ""}{v.facilityAddress ? ` · ${v.facilityAddress}` : ""}{v.followUpContact ? <><br />Follow-up contact: {v.followUpContact}</> : null}</p>
              )) : <p>No previous visit recorded for this story. <Link href={story ? `/story/${story.id}/visit` : "/garden"} className="font-bold text-forest link-underline">Record a visit</Link></p>}
            </div>
          )}
          <p className={cx("mt-4 text-xs", level === "emergency" ? "text-white/80" : "text-ink-faint")}>Demonstration rules — not clinically reviewed, not medical advice. If you&apos;re unsure, or worried, choose the more urgent option.</p>
        </section>
      </div>

      <aside className="space-y-4">
        <form onSubmit={search} className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-line" data-testid="care-search">
          <h2 className="flex items-center gap-2 font-bold text-forest"><MapPin className="h-5 w-5" aria-hidden />{level === "follow-up" && lastVisit ? `Find ${lastVisit.facilityName}` : `Find ${cat.search} nearby`}</h2>
          <p className="mt-2 flex items-start gap-1.5 text-xs text-ink-soft"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" aria-hidden />Only the type of care and the location you choose are used for the search. Your symptoms and story are never sent to the map service.</p>
          <div className="mt-4 space-y-2">
            <label htmlFor="care-place" className="text-sm font-bold">ZIP code or city</label>
            <input id="care-place" className={inputCls} value={place} maxLength={80} onChange={(e) => { setPlace(e.target.value); setCoords(null); }} placeholder="e.g. 61820 or Champaign, IL" />
            <button type="button" onClick={locate} disabled={locating} className="inline-flex items-center gap-1.5 text-sm font-bold text-forest link-underline">
              <LocateFixed className="h-4 w-4" aria-hidden />{locating ? "Finding you…" : coords ? "Using your current location" : "Use my location (optional)"}
            </button>
          </div>
          <Button type="submit" className="mt-4 w-full" disabled={busy || (!place.trim() && !coords)}><Search className="h-4 w-4" aria-hidden />{busy ? "Searching…" : "Search"}</Button>
          <p className="mt-2 text-xs text-ink-faint">{placesEnabled ? "Live results from Google Places." : "Live search isn't configured in this prototype — you'll get map links to open yourself. BodyStory never invents facility results."}</p>
        </form>
        {error && <Notice tone="attention">{error}</Notice>}
        {res && (
          <section className="rounded-[1.5rem] bg-paper p-5 ring-1 ring-line" aria-live="polite" data-testid="care-results">
            {res.notice && <p className="mb-3 text-sm text-ink-soft">{res.notice}</p>}
            {res.results.length > 0 && (
              <ul className="space-y-3">
                {res.results.map((r) => (
                  <li key={(r.name ?? "") + (r.address ?? "")} className="rounded-xl bg-ivory p-3 text-sm ring-1 ring-line">
                    <p className="font-bold text-charcoal">{r.name}</p>
                    {r.address && <p className="text-ink-soft">{r.address}</p>}
                    <p className="mt-1 flex flex-wrap gap-3">
                      {r.openNow !== null && <span className={r.openNow ? "font-bold text-forest" : "text-ink-faint"}>{r.openNow ? "Open now" : "Closed now"}</span>}
                      {r.phone && <a href={`tel:${r.phone}`} className="font-bold text-forest link-underline">{r.phone}</a>}
                      {r.mapsUrl && <a href={r.mapsUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-bold text-forest link-underline">Directions<ExternalLink className="h-3 w-3" aria-hidden /></a>}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {res.links.length > 0 && (
              <div className={cx(res.results.length > 0 && "mt-4")}>
                <p className="text-sm font-bold">{res.results.length ? "Or open a map" : "Open a map search"}</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {res.links.map((l) => <li key={l.label}><a href={l.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 rounded-full bg-ivory px-3 py-1.5 text-sm font-bold text-forest ring-1 ring-line hover:bg-mint">{l.label}<ExternalLink className="h-3.5 w-3.5" aria-hidden /></a></li>)}
                </ul>
                <p className="mt-2 text-xs text-ink-faint">Opens the map provider in a new tab with only the care type and location.</p>
              </div>
            )}
          </section>
        )}
        <p className="px-1 text-xs text-ink-faint">BodyStory doesn&apos;t book appointments or contact any clinic for you, and isn&apos;t monitored by doctors.</p>
      </aside>
    </div>
  );
}
