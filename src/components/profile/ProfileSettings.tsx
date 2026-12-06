"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Trash2, UserPlus, Users } from "lucide-react";
import { usePrefs } from "@/components/shell/Providers";
import { api, Button, Card, Chip, cx, inputCls, Notice } from "@/components/ui";
import { NotificationOptIn } from "@/components/shell/NotificationOptIn";
import { ConsentPanel } from "@/components/notice/ConsentPanel";
import { ScenarioPicker, type ScenarioInfo } from "@/components/home/ScenarioPicker";

interface P { id: string; name: string; relationship: string; authority: string | null }
interface Props { session: { userName: string; activeId: string; profiles: P[] } | null; engine: "claude" | "rules"; devTools: boolean; offsetDays: number; scenarios: ScenarioInfo[] }

export function ProfileSettings({ session, engine, devTools, offsetDays, scenarios }: Props) {
  const router = useRouter();
  const { prefs, setPrefs } = usePrefs();
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-5 pt-8 md:px-8 md:pt-12">
      <div>
        <p className="eyebrow">Profile</p>
        <h1 className="mt-2 font-display text-4xl text-forest md:text-6xl">{session ? `Hi, ${session.userName}.` : "Your settings"}</h1>
      </div>

      <Section title="Reading & motion">
        <p className="font-bold">Text size</p>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Text size">
          {([["md", "Standard"], ["lg", "Large"], ["xl", "Extra large"]] as const).map(([v, l]) => (
            <Chip key={v} role="radio" aria-checked={prefs.text === v} selected={prefs.text === v} onClick={() => setPrefs({ text: v })} className="min-h-0 py-2" data-testid={`text-${v}`}>{l}</Chip>
          ))}
        </div>
        <p className="mt-5 font-bold">Motion</p>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Motion">
          {([["system", "Follow my device"], ["reduce", "Reduce motion"]] as const).map(([v, l]) => (
            <Chip key={v} role="radio" aria-checked={prefs.motion === v} selected={prefs.motion === v} onClick={() => setPrefs({ motion: v })} className="min-h-0 py-2" data-testid={`motion-${v}`}>{l}</Chip>
          ))}
        </div>
      </Section>

      {!session ? (
        <Section title="Your private space">
          <p className="mb-4 text-ink-soft">You haven&apos;t created a space yet. You only need one when you want BodyStory to remember something.</p>
          <ConsentPanel onCreated={() => router.refresh()} />
        </Section>
      ) : (
        <>
          <Profiles session={session} />
          <Section title="Reminders">
            <p className="mb-3 text-ink-soft">Check-in reminders appear inside BodyStory. You can also allow your browser to show them as notifications on this device.</p>
            <NotificationOptIn />
          </Section>
          <DataSection />
        </>
      )}

      <Section title="How BodyStory understands your words">
        {engine === "claude" ? (
          <p>Structured extraction uses a generative AI model (Claude) on the server. It only proposes fields; every value must quote your own words, and you review everything before it&apos;s saved.</p>
        ) : (
          <p data-testid="engine-rules">No AI key is configured, so BodyStory is using its <b>built-in pattern-matching engine</b> — deterministic rules, not generative AI. Results are labelled accordingly and you review everything before it&apos;s saved.</p>
        )}
        <p className="mt-3 text-sm text-ink-faint">BodyStory doesn&apos;t diagnose, predict disease or recommend treatment. It isn&apos;t monitored by clinicians. This is a prototype: it isn&apos;t a regulated medical device and makes no claims of clinical validation or HIPAA compliance. Educational content is demonstration content that hasn&apos;t yet been clinically reviewed.</p>
      </Section>

      {devTools && <DevSection signedIn={!!session} offsetDays={offsetDays} scenarios={scenarios} />}
    </div>
  );
}

function Section({ title, children, danger }: { title: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <Card className={cx("p-6 md:p-8", danger && "ring-alert/30")}>
      <h2 className="mb-4 font-display text-2xl text-forest">{title}</h2>
      {children}
    </Card>
  );
}

function Profiles({ session }: { session: NonNullable<Props["session"]> }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [rel, setRel] = useState<"child" | "family" | "caregiving">("child");
  const [auth, setAuth] = useState<"parent/guardian" | "permission granted" | "caregiver with permission">("parent/guardian");
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sw = async (id: string) => { await api("/api/profiles/switch", { method: "POST", json: { profileId: id } }); router.refresh(); };
  const add = async () => {
    setError(null);
    try { await api("/api/profiles", { method: "POST", json: { name, relationship: rel, authority: auth, confirm: true } }); setAdding(false); setName(""); setConfirm(false); router.refresh(); }
    catch (e) { setError((e as Error).message); }
  };
  const remove = async (p: P) => {
    if (!window.confirm(`Permanently delete ${p.name}'s profile and all of their stories? This can't be undone.`)) return;
    await api(`/api/profiles/${p.id}`, { method: "DELETE" });
    if (p.id === session.activeId) await sw(session.profiles.find((x) => x.relationship === "self")!.id);
    router.refresh();
  };
  return (
    <Section title="Profiles">
      <p className="mb-4 flex items-center gap-2 text-ink-soft"><Users className="h-4 w-4" /> Keep separate stories for people you care for. Each profile&apos;s stories are kept apart.</p>
      <ul className="divide-y divide-line rounded-2xl ring-1 ring-line" data-testid="profiles">
        {session.profiles.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
            <div><p className="font-bold">{p.name} {p.id === session.activeId && <span className="ml-1 rounded-full bg-mint px-2 py-0.5 text-xs text-forest">Viewing</span>}</p><p className="text-sm text-ink-faint">{p.relationship === "self" ? "You" : `${p.relationship} · ${p.authority}`}</p></div>
            <div className="flex gap-3 text-sm">
              {p.id !== session.activeId && <button onClick={() => sw(p.id)} className="font-bold text-forest link-underline" data-testid={`switch-${p.name}`}>Switch to</button>}
              {p.relationship !== "self" && <button onClick={() => remove(p)} className="font-bold text-alert link-underline">Delete</button>}
            </div>
          </li>
        ))}
      </ul>
      {adding ? (
        <div className="mt-5 space-y-4 rounded-2xl bg-ivory-deep p-5">
          <div><label htmlFor="pn" className="text-sm font-bold">Name</label><input id="pn" className={cx(inputCls, "mt-1")} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} data-testid="profile-name" /></div>
          <div className="flex flex-wrap gap-2">{([["child", "My child"], ["family", "Family member"], ["caregiving", "Someone I care for"]] as const).map(([v, l]) => <Chip key={v} selected={rel === v} onClick={() => { setRel(v); setAuth(v === "child" ? "parent/guardian" : v === "family" ? "permission granted" : "caregiver with permission"); }} className="min-h-0 py-2">{l}</Chip>)}</div>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} className="mt-1 h-4 w-4 accent-forest" data-testid="profile-confirm" />
            {rel === "child" ? "I'm this child's parent or legal guardian." : "This person has given me permission to keep notes about their health."} I&apos;ll only record information I&apos;m entitled to keep.</label>
          {error && <Notice tone="urgent">{error}</Notice>}
          <div className="flex gap-2"><Button onClick={add} disabled={!name.trim() || !confirm} data-testid="profile-add">Add profile</Button><Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button></div>
        </div>
      ) : (
        <Button variant="secondary" className="mt-4" onClick={() => setAdding(true)} data-testid="profile-new"><UserPlus className="h-4 w-4" /> Add a family profile</Button>
      )}
    </Section>
  );
}

function DataSection() {
  const router = useRouter();
  const [confirm, setConfirm] = useState("");
  const del = async () => { await api("/api/space", { method: "DELETE" }); router.push("/"); router.refresh(); };
  return (
    <Section title="Your data" danger>
      <a href="/api/export" className="inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5 font-bold text-forest ring-1 ring-forest/25 hover:bg-white"><Download className="h-4 w-4" /> Export everything (JSON)</a>
      <div className="mt-6 border-t border-line pt-6">
        <p className="font-bold text-alert">Delete everything</p>
        <p className="mt-1 text-sm text-ink-soft">Permanently removes every profile, story, document and share link. This can&apos;t be undone. Type <b>delete</b> to confirm.</p>
        <div className="mt-3 flex max-w-sm gap-2">
          <input aria-label="Type delete to confirm" className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} data-testid="delete-confirm" />
          <Button variant="danger" disabled={confirm.trim().toLowerCase() !== "delete"} onClick={del} data-testid="delete-all"><Trash2 className="h-4 w-4" /> Delete</Button>
        </div>
      </div>
    </Section>
  );
}

function DevSection({ signedIn, offsetDays, scenarios }: { signedIn: boolean; offsetDays: number; scenarios: ScenarioInfo[] }) {
  const router = useRouter();
  const dev = async (json: unknown) => { await api("/api/dev", { method: "POST", json }); window.dispatchEvent(new Event("bodystory:refresh-reminders")); router.refresh(); };
  return (
    <Section title="Developer tools">
      <Notice tone="attention" title="Development only">These tools exist to demonstrate the product. Time travel only changes BodyStory&apos;s simulated clock for your space; reminders it triggers are simulated.</Notice>
      <p className="mt-5 font-bold">Simulated time {offsetDays ? <span className="font-normal text-ink-faint">— currently +{Math.round(offsetDays * 10) / 10} days</span> : null}</p>
      {signedIn ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {[1, 3, 7, 14].map((d) => <Button key={d} size="sm" variant="secondary" onClick={() => dev({ action: "advance", days: d })} data-testid={`profile-advance-${d}`}>+{d} day{d > 1 ? "s" : ""}</Button>)}
          <Button size="sm" variant="ghost" onClick={() => dev({ action: "reset-time" })}>Back to real time</Button>
          <Button size="sm" variant="danger" onClick={() => { if (window.confirm("Remove every story in this profile and reset time?")) void dev({ action: "reset" }); }} data-testid="profile-reset">Reset this profile&apos;s data</Button>
        </div>
      ) : <p className="text-sm text-ink-faint">Create a space to use time travel.</p>}
      <p className="mt-6 font-bold">Synthetic scenarios</p>
      <div className="mt-2"><ScenarioPicker scenarios={scenarios} signedIn={signedIn} /></div>
    </Section>
  );
}
