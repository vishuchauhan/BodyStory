"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Lightbulb, RotateCcw } from "lucide-react";
import type { EduStory, StoryNode } from "@/lib/content/stories";
import { DEMO_CONTENT_NOTE } from "@/lib/content/education";
import { Button } from "@/components/ui";

interface Step { node: StoryNode; chose?: string; insight?: string }

/** Branching "Beyond the Obvious" story. No scoring — every path leads to the takeaway. */
export function StoryPlayer({ story }: { story: EduStory }) {
  const byId = new Map(story.nodes.map((n) => [n.id, n]));
  const start = byId.get(story.startId)!;
  const [path, setPath] = useState<Step[]>([{ node: start }]);
  const endRef = useRef<HTMLDivElement>(null);
  const current = path[path.length - 1].node;

  const choose = (label: string, next: string, insight?: string) => {
    const n = byId.get(next);
    if (!n) return;
    setPath((p) => [...p.slice(0, -1), { ...p[p.length - 1], chose: label, insight }, { node: n }]);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 60);
  };

  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 md:pt-12">
      <Link href="/explore/learn" className="text-sm font-bold text-ink-soft link-underline">← All stories</Link>
      <p className="eyebrow mt-4">Beyond the Obvious</p>
      <h1 className="mt-2 font-display text-4xl text-forest md:text-5xl">{story.title}</h1>
      <p className="mt-2 text-sm text-ink-faint">A fictional story. {DEMO_CONTENT_NOTE}</p>
      <ol className="mt-8 space-y-6" aria-live="polite">
        <AnimatePresence initial={false}>
          {path.map((s, i) => (
            <motion.li key={i + s.node.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <p className="text-[1.15rem] leading-relaxed">{s.node.text}</p>
              {s.node.reveal && <p className="rounded-2xl bg-mint px-5 py-3 text-forest ring-1 ring-sage"><Lightbulb className="mr-1.5 inline h-4 w-4" aria-hidden />{s.node.reveal}</p>}
              {s.chose && (
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-forest px-4 py-2.5 text-ivory">
                  <p className="font-bold">{s.chose}</p>
                  {s.insight && <p className="mt-1 text-sm text-ivory/80">{s.insight}</p>}
                </div>
              )}
              {i === path.length - 1 && s.node.choices && (
                <div className="flex flex-col gap-2 pt-1" data-testid="story-choices">
                  {s.node.choices.map((c) => (
                    <button key={c.label} onClick={() => choose(c.label, c.next, c.insight)} className="rounded-2xl bg-paper px-5 py-3.5 text-left font-bold text-forest ring-1 ring-line transition hover:bg-white hover:ring-forest/50">{c.label}</button>
                  ))}
                </div>
              )}
              {s.node.end && (
                <div className="rounded-[1.5rem] bg-paper p-6 ring-1 ring-line" data-testid="story-end">
                  <p className="eyebrow">What to take away</p>
                  <p className="mt-2 font-display text-2xl text-forest">{s.node.end.takeaway}</p>
                  <ul className="mt-4 list-inside list-disc space-y-1 text-ink-soft">{story.lessons.map((l) => <li key={l}>{l}</li>)}</ul>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Button variant="secondary" onClick={() => setPath([{ node: start }])}><RotateCcw className="h-4 w-4" /> Try a different path</Button>
                    <Button href={`/explore?region=${story.region}`} variant="ghost">Explore this part of the body</Button>
                  </div>
                </div>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      <div ref={endRef} />
      {!current.choices && !current.end && <p className="mt-6 text-ink-faint">End of this path.</p>}
    </div>
  );
}
