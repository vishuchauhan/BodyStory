"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { STAGE_LABEL, type GardenPlant, type GrowthStage, type PlantVariant } from "@/lib/engine/garden";
import { api, Button, Notice } from "@/components/ui";
import { Plant } from "./Plant";

interface Demo { profileId: string; name: string; active: boolean; plant: GardenPlant | null }

export function GardenDemo({ demos }: { demos: Demo[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const run = async (key: string, fn: () => Promise<unknown>) => { setBusy(key); setMsg(null); try { await fn(); router.refresh(); } catch (e) { setMsg((e as Error).message); } finally { setBusy(null); } };
  const seed = () => run("seed", () => api("/api/dev", { method: "POST", json: { action: "seed-patients" } }));
  const advance = (d: Demo) => run(d.profileId, async () => {
    const r = await api<{ advanced: boolean; step: number; total: number }>("/api/dev", { method: "POST", json: { action: "advance-demo", profileId: d.profileId } });
    setMsg(r.advanced ? `${d.name}: added step ${r.step} of ${r.total}.` : `${d.name}'s demo story is complete (${r.total} steps).`);
  });
  const open = (d: Demo) => run("open" + d.profileId, async () => { await api("/api/profiles/switch", { method: "POST", json: { profileId: d.profileId } }); router.push("/garden"); });

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-12" data-testid="garden-demo">
      <p className="eyebrow inline-flex items-center gap-1.5"><FlaskConical className="h-4 w-4" aria-hidden />Development only</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-5xl">Health Garden demo</h1>
      <p className="mt-3 max-w-2xl text-ink-soft">Three synthetic demo patients — Mark, Emma and James — each with one fictional story. Advancing a story adds its next scripted event (a visit or a check-in), and the plant grows because something was documented — not because anyone got better.</p>
      <Button className="mt-5" onClick={seed} disabled={busy === "seed"} data-testid="seed-demo-patients">{demos.length ? "Reset demo patients" : "Create demo patients"}</Button>
      {msg && <Notice tone="calm" className="mt-4">{msg}</Notice>}
      {demos.length > 0 && (
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {demos.map((d) => (
            <li key={d.profileId} className="rounded-[1.75rem] bg-paper p-5 ring-1 ring-line" data-testid="demo-patient">
              <p className="font-display text-2xl text-forest">{d.name}</p>
              <p className="text-sm text-ink-soft">{d.plant?.title ?? "No story"}</p>
              {d.plant && <Plant variant={d.plant.variant} stage={d.plant.stage} className="mx-auto mt-2 h-44 w-36" label={`${STAGE_LABEL[d.plant.stage]} plant`} />}
              {d.plant && <p className="text-center text-sm text-ink-faint" data-testid="demo-stage">{STAGE_LABEL[d.plant.stage]} · {d.plant.events} saved events</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => advance(d)} disabled={busy === d.profileId} data-testid="advance-demo">Advance story</Button>
                <Button size="sm" variant="secondary" onClick={() => open(d)} disabled={d.active}>{d.active ? "Viewing" : "Open their garden"}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <section className="mt-14">
        <h2 className="font-display text-2xl text-forest">Every plant, every stage</h2>
        <p className="mt-1 text-sm text-ink-soft">Same pot and footprint for all — growth reflects documentation only.</p>
        <div className="mt-4 overflow-x-auto rounded-[1.5rem] bg-paper p-4 ring-1 ring-line">
          <table className="w-full text-center text-sm">
            <thead><tr><th scope="col" className="sr-only">Plant</th>{([1, 2, 3, 4] as GrowthStage[]).map((s) => <th key={s} scope="col" className="pb-2 font-bold text-ink-soft">{STAGE_LABEL[s]}</th>)}</tr></thead>
            <tbody>
              {(["leafy", "fern", "tulip", "daisy"] as PlantVariant[]).map((v) => (
                <tr key={v}><th scope="row" className="pr-3 text-left font-bold capitalize text-ink-soft">{v}</th>{([1, 2, 3, 4] as GrowthStage[]).map((s) => <td key={s}><Plant variant={v} stage={s} className="mx-auto h-32 w-28" /></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
