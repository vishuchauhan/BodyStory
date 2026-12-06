"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { cx } from "./index";

/* Minimal typing for the Web Speech API (not in TS DOM lib everywhere). */
interface SR extends EventTarget { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null }

function getSR(): (new () => SR) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Voice note of the person's OWN words, using the browser's speech recognition when available.
 * Falls back gracefully to typing. Never records anyone else.
 */
export function VoiceInput({ onText, className, compact = false }: { onText: (t: string) => void; className?: string; /** icon-only button; the caller must show the speech disclosure nearby */ compact?: boolean }) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<SR | null>(null);
  useEffect(() => setSupported(!!getSR()), []);

  const toggle = () => {
    setError(null);
    if (listening) { rec.current?.stop(); return; }
    const C = getSR();
    if (!C) return;
    const r = new C();
    r.lang = navigator.language || "en-US";
    r.interimResults = false;
    r.continuous = true;
    r.onresult = (e) => {
      let t = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
      if (t.trim()) onText(t.trim());
    };
    r.onerror = (e) => setError(e.error === "not-allowed" ? "Microphone permission was declined. You can type instead." : "Voice input stopped. You can type instead.");
    r.onend = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  };

  if (compact) {
    if (supported === false) return null;
    return (
      <div className={cx("relative", className)}>
        <button type="button" onClick={toggle} disabled={supported === null} aria-pressed={listening} aria-label={listening ? "Stop listening" : "Speak instead"} title={error ?? (listening ? "Listening… tap to stop" : "Speak instead")} data-testid="voice-button"
          className={cx("grid h-12 w-12 place-items-center rounded-full ring-1 transition", listening ? "bg-terracotta text-white ring-terracotta motion-safe:animate-pulse" : error ? "bg-paper text-alert ring-alert/50" : "bg-paper text-forest ring-line hover:ring-forest/40")}>
          {error ? <MicOff className="h-5 w-5" aria-hidden /> : <Mic className="h-5 w-5" aria-hidden />}
        </button>
        {error && <p role="status" className="sr-only">{error}</p>}
      </div>
    );
  }
  if (supported === false) {
    return <p className={cx("text-xs text-ink-faint", className)} data-testid="voice-unsupported">Voice input isn&apos;t available in this browser — typing works just as well.</p>;
  }
  return (
    <div className={cx("flex flex-col gap-1", className)}>
      <button type="button" onClick={toggle} disabled={supported === null} aria-pressed={listening}
        className={cx("inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ring-1 transition", listening ? "bg-terracotta text-white ring-terracotta" : "bg-paper text-forest ring-line hover:ring-forest/40")}>
        {listening ? <><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" /></span> Listening… tap to stop</> : <><Mic className="h-4 w-4" aria-hidden /> Speak instead</>}
      </button>
      <p className="text-xs text-ink-faint">Your browser converts speech to text, and may use its provider&apos;s speech service to do so. Only record your own voice.</p>
      {error && <p className="flex items-center gap-1 text-xs text-alert"><MicOff className="h-3.5 w-3.5" aria-hidden />{error}</p>}
    </div>
  );
}
