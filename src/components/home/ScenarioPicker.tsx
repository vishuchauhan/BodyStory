"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { api, cx, Spinner } from "@/components/ui";
import { ConsentPanel } from "@/components/notice/ConsentPanel";

export interface ScenarioInfo { key: string; title: string; blurb: string }

/** Loads clearly labelled synthetic scenarios (A–F) into the current profile. */
export function ScenarioPicker({ scenarios, signedIn, compact = false }: { scenarios: ScenarioInfo[]; signedIn: boolean; compact?: boolean }) {
  const router = useRouter();
  const [needSpace, setNeedSpace] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(signedIn);

  const seed = async (key: string) => {
    if (!ready) { setNeedSpace(true); setPending(key); return; }
    setPending(key); setError(null);
    try {
      const r = await api<{ concernId: string }>("/api/concerns", { method: "POST", json: { scenario: key } });
      router.push(`/story/${r.concernId}`);
      router.refresh();
    } catch (e) { setError((e as Error).message); setPending(null); }
  };

  if (needSpace && !ready) {
    return <ConsentPanel onCreated={() => { setReady(true); setNeedSpace(false); if (pending) void (async () => { const r = await api<{ concernId: string }>("/api/concerns", { method: "POST", json: { scenario: pending } }); router.push(`/story/${r.concernId}`); router.refresh(); })(); }} />;
  }
  return (
    <div>
      <p className="flex items-center gap-2 text-sm text-ink-faint"><FlaskConical className="h-4 w-4" /> Every demo story is synthetic and labelled as such — none of it is a real person.</p>
      <ul className={cx("mt-3 grid gap-3", compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3")}>
        {scenarios.map((s) => (
          <li key={s.key}>
            <button onClick={() => seed(s.key)} disabled={!!pending && ready} data-testid={`seed-${s.key}`}
              className="h-full w-full rounded-[1.25rem] bg-paper p-4 text-left ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-forest/40 disabled:opacity-60">
              <span className="text-xs font-bold uppercase tracking-wider text-terracotta-deep">Scenario {s.key}</span>
              <span className="mt-1 flex items-center gap-2 font-bold text-forest">{s.title}{pending === s.key && ready && <Spinner />}</span>
              {!compact && <span className="mt-1 block text-sm text-ink-soft">{s.blurb}</span>}
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="mt-2 text-sm text-alert">{error}</p>}
    </div>
  );
}
