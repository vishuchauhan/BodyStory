"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ClipboardCopy, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import type { ConcernBundle } from "@/lib/domain";
import type { SuggestedQuestion } from "@/lib/content/physician-questions";
import { api, Button, cx, inputCls, Notice } from "@/components/ui";

/** Condition-specific questions for a clinician: pick, edit, add your own, copy or print. Saved ones go into the 60-Second Health Story. */
export function QuestionsPanel({ bundle, suggestions }: { bundle: ConcernBundle; suggestions: SuggestedQuestion[] }) {
  const router = useRouter();
  const saved = useMemo(() => bundle.evidence.filter((e) => e.kind === "question" && e.content.status !== "answered").map((e) => ({ id: e.id, text: String(e.content.text) })), [bundle]);
  const savedTexts = new Set(saved.map((s) => s.text.toLowerCase()));
  const fresh = suggestions.filter((s) => !savedTexts.has(s.text.toLowerCase()));
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [own, setOwn] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const toggle = (q: SuggestedQuestion) => setPicked((p) => { const n = { ...p }; if (n[q.id] !== undefined) delete n[q.id]; else n[q.id] = q.text; return n; });
  const saveSelected = async () => {
    const texts = Object.values(picked).map((t) => t.trim()).filter(Boolean);
    if (!texts.length) return;
    setBusy(true);
    try {
      for (const text of texts) await api(`/api/concerns/${bundle.concern.id}/evidence`, { method: "POST", json: { kind: "question", text } });
      setPicked({}); setMsg(`${texts.length} question${texts.length > 1 ? "s" : ""} added to your list.`); router.refresh();
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  };
  const addOwn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!own.trim()) return;
    setBusy(true);
    try { await api(`/api/concerns/${bundle.concern.id}/evidence`, { method: "POST", json: { kind: "question", text: own.trim() } }); setOwn(""); router.refresh(); }
    catch (err) { setMsg((err as Error).message); } finally { setBusy(false); }
  };
  const saveEdit = async (id: string) => {
    if (!editText.trim()) return;
    await api(`/api/evidence/${id}`, { method: "PATCH", json: { content: { text: editText.trim() }, reason: "Edited question" } });
    setEditing(null); router.refresh();
  };
  const remove = async (id: string) => { await api(`/api/evidence/${id}`, { method: "DELETE" }); router.refresh(); };
  const copy = async () => {
    const text = `Questions about: ${bundle.concern.title}\n` + saved.map((q, i) => `${i + 1}. ${q.text}`).join("\n");
    try { await navigator.clipboard.writeText(text); setMsg("Copied to your clipboard."); } catch { setMsg("Couldn't copy automatically — you can select the text instead."); }
  };

  return (
    <div className="space-y-6" data-testid="questions-panel">
      <section className="rounded-[1.75rem] bg-forest p-6 text-ivory md:p-8 print:bg-white print:text-black" data-testid="my-questions">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl">Questions for my doctor</h2>
            <p className="mt-1 text-ivory/80 print:text-black">{bundle.concern.title}. These are included in your 60-Second Health Story.</p>
          </div>
          {saved.length > 0 && (
            <div className="flex gap-2 no-print">
              <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full bg-ivory/10 px-3 py-1.5 text-sm font-bold ring-1 ring-ivory/30 hover:bg-ivory/20"><ClipboardCopy className="h-4 w-4" aria-hidden />Copy</button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-full bg-ivory/10 px-3 py-1.5 text-sm font-bold ring-1 ring-ivory/30 hover:bg-ivory/20"><Printer className="h-4 w-4" aria-hidden />Print</button>
            </div>
          )}
        </div>
        {saved.length ? (
          <ol className="mt-5 space-y-3">
            {saved.map((q, i) => (
              <li key={q.id} className="flex gap-3">
                <span className="font-display text-xl text-sage">{i + 1}</span>
                {editing === q.id ? (
                  <div className="flex-1 space-y-2">
                    <label htmlFor={`qe-${q.id}`} className="sr-only">Edit question</label>
                    <input id={`qe-${q.id}`} className={cx(inputCls, "bg-ivory")} value={editText} maxLength={500} onChange={(e) => setEditText(e.target.value)} />
                    <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => saveEdit(q.id)}><Check className="h-4 w-4" />Save</Button><Button size="sm" variant="ghost" className="!text-ivory" onClick={() => setEditing(null)}>Cancel</Button></div>
                  </div>
                ) : (
                  <div className="flex flex-1 items-start justify-between gap-2">
                    <span className="pt-0.5">{q.text}</span>
                    <span className="flex shrink-0 gap-1 no-print">
                      <button type="button" aria-label={`Edit question ${i + 1}`} onClick={() => { setEditing(q.id); setEditText(q.text); }} className="rounded-full p-1.5 hover:bg-ivory/15"><Pencil className="h-4 w-4" /></button>
                      <button type="button" aria-label={`Remove question ${i + 1}`} onClick={() => remove(q.id)} className="rounded-full p-1.5 hover:bg-ivory/15"><Trash2 className="h-4 w-4" /></button>
                    </span>
                  </div>
                )}
              </li>
            ))}
          </ol>
        ) : <p className="mt-4 text-ivory/80">No questions yet. Pick some suggestions below, or add your own.</p>}
        <form onSubmit={addOwn} className="mt-5 flex gap-2 no-print">
          <label htmlFor="own-question" className="sr-only">Add your own question</label>
          <input id="own-question" value={own} maxLength={500} onChange={(e) => setOwn(e.target.value)} className={cx(inputCls, "bg-ivory")} placeholder="Add your own question…" />
          <Button type="submit" variant="secondary" disabled={busy || !own.trim()}><Plus className="h-4 w-4" />Add</Button>
        </form>
      </section>

      {fresh.length > 0 && (
        <section className="rounded-[1.5rem] bg-paper p-6 ring-1 ring-line no-print" data-testid="suggested-questions">
          <h3 className="text-lg font-bold text-forest">Suggested for this story</h3>
          <p className="mt-1 text-sm text-ink-soft">Based on the type of concern and what&apos;s recorded so far. Select the ones you want, and edit the wording if you like.</p>
          <ul className="mt-4 space-y-3">
            {fresh.map((q) => {
              const on = picked[q.id] !== undefined;
              return (
                <li key={q.id} className={cx("rounded-2xl p-4 ring-1 transition", on ? "bg-mint ring-sage" : "bg-ivory ring-line")}>
                  <label className="flex items-start gap-3">
                    <input type="checkbox" className="mt-1 h-4 w-4 accent-forest" checked={on} onChange={() => toggle(q)} />
                    <span><span className="font-bold text-charcoal">{q.text}</span><span className="mt-0.5 block text-sm text-ink-faint">{q.why}</span></span>
                  </label>
                  {on && (
                    <div className="mt-2 pl-7">
                      <label htmlFor={`qs-${q.id}`} className="text-xs font-bold text-ink-soft">Your wording</label>
                      <input id={`qs-${q.id}`} className={cx(inputCls, "mt-1")} value={picked[q.id]} maxLength={500} onChange={(e) => setPicked((p) => ({ ...p, [q.id]: e.target.value }))} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <Button className="mt-4" onClick={saveSelected} disabled={busy || !Object.keys(picked).length} data-testid="save-questions">Add {Object.keys(picked).length || ""} selected to my questions</Button>
        </section>
      )}
      {msg && <Notice tone="calm">{msg}</Notice>}
    </div>
  );
}
