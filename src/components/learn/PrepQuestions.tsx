"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, Chip } from "@/components/ui";

export function PrepQuestions({ questions }: { questions: string[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const toggle = (q: string) => setPicked((p) => (p.includes(q) ? p.filter((x) => x !== q) : [...p, q]));
  return (
    <div className="mt-5">
      <div className="flex flex-col gap-2">{questions.map((q) => <Chip key={q} selected={picked.includes(q)} onClick={() => toggle(q)}>{q}</Chip>)}</div>
      {picked.length > 0 && (
        <div className="mt-6 rounded-[1.5rem] bg-paper p-5 ring-1 ring-line">
          <p className="font-bold">My questions</p>
          <ol className="mt-2 list-inside list-decimal space-y-1">{picked.map((q) => <li key={q}>{q}</li>)}</ol>
          <Button variant="secondary" className="mt-4" onClick={async () => { await navigator.clipboard.writeText(picked.map((q, i) => `${i + 1}. ${q}`).join("\n")); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>{copied ? <><Check className="h-4 w-4" /> Copied</> : <><Copy className="h-4 w-4" /> Copy list</>}</Button>
          <p className="mt-2 text-xs text-ink-faint">To keep questions with a specific concern, add them from that story&apos;s Three-Gap view.</p>
        </div>
      )}
    </div>
  );
}
