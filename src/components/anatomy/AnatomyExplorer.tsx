"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronDown, Layers, Minus, Plus, RotateCcw, Repeat2, X, AlertTriangle } from "lucide-react";
import { BodyFigure, SCHEMATIC_NOTE } from "./BodyFigure";
import { REGION_BOXES } from "./geometry";
import { LAYERS, REGION_IDS, type Box, type LayerId, type RegionId, type View } from "@/lib/anatomy-types";
import { REGIONS } from "@/lib/content/regions";
import { EDU_STORIES } from "@/lib/content/stories";
import { cx } from "@/components/ui";

const FULL: Box = { x: 0, y: 0, w: 400, h: 1000 };
const LAYER_SWATCH: Record<LayerId, string> = {
  skin: "#E9DCCB", muscles: "#C77B65", skeleton: "#EEE7D6", lymphatic: "#5E8B72", vessels: "#A84E45", organs: "#D9A27F",
};
const LABELS = Object.fromEntries(REGION_IDS.map((id) => [id, REGIONS[id].shortName])) as Record<RegionId, string>;

function fit(box: Box, aspect: number, pad = 1.12): Box {
  let w = box.w * pad, h = box.h * pad;
  if (w / h < aspect) w = h * aspect; else h = w / aspect;
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

export interface ExplorerProps {
  compact?: boolean;
  initialRegion?: RegionId | null;
  /** If provided, called instead of navigating when "I've noticed a change here" is pressed */
  onNotice?: (region: RegionId) => void;
  /** layers switched on at start (when no initial region) */
  initialLayers?: LayerId[];
  /** a region to gently suggest with an on-stage prompt while nothing is selected */
  suggest?: RegionId;
}

export function AnatomyExplorer({ compact = false, initialRegion = null, initialLayers = [], suggest }: ExplorerProps) {
  const reduce = useReducedMotion();
  const [view, setView] = useState<View>(initialRegion && !REGIONS[initialRegion].views.includes("front") ? "back" : "front");
  const [layers, setLayers] = useState<Record<LayerId, boolean>>(() => {
    const base: Record<LayerId, boolean> = { skin: true, muscles: false, skeleton: false, lymphatic: false, vessels: false, organs: false };
    if (initialRegion) for (const f of REGIONS[initialRegion].focusLayers.slice(0, 2)) base[f] = true;
    else for (const f of initialLayers) base[f] = true;
    return base;
  });
  const [touchedLayers, setTouchedLayers] = useState(false);
  const [selected, setSelected] = useState<RegionId | null>(initialRegion);
  const [hovered, setHovered] = useState<RegionId | null>(null);
  const [cam, setCam] = useState<Box>(FULL);
  const [zoom, setZoom] = useState(1);
  const [showLayers, setShowLayers] = useState(!compact);
  const stage = useRef<HTMLDivElement>(null);
  const camRef = useRef(cam);
  camRef.current = cam;
  const aspect = useRef(0.62);

  const flyTo = useCallback((target: Box) => {
    const from = camRef.current;
    if (reduce) { setCam(target); return; }
    animate(0, 1, {
      duration: 0.9, ease: [0.22, 1, 0.36, 1],
      onUpdate: (t) => setCam({ x: from.x + (target.x - from.x) * t, y: from.y + (target.y - from.y) * t, w: from.w + (target.w - from.w) * t, h: from.h + (target.h - from.h) * t }),
    });
  }, [reduce]);

  const home = useCallback(() => { setZoom(1); flyTo(fit(FULL, aspect.current, 1.02)); }, [flyTo]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      aspect.current = el.clientWidth / Math.max(1, el.clientHeight);
      const box = selected ? REGION_BOXES[selected][view] : null;
      setCam(box ? fit(box, aspect.current) : fit(FULL, aspect.current, 1.02));
    });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const select = useCallback((id: RegionId) => {
    const r = REGIONS[id];
    let v = view;
    if (!r.views.includes(view)) { v = r.views[0]; setView(v); }
    setSelected(id);
    const box = REGION_BOXES[id][v];
    if (box) { setZoom(2); flyTo(fit(box, aspect.current)); }
    if (!touchedLayers) {
      setLayers((l) => ({ ...l, ...Object.fromEntries(r.focusLayers.slice(0, 2).map((f) => [f, true])) }));
    }
  }, [view, flyTo, touchedLayers]);

  const clear = () => { setSelected(null); home(); };
  const turn = () => {
    const nv: View = view === "front" ? "back" : "front";
    setView(nv);
    if (selected) {
      const box = REGION_BOXES[selected][nv];
      if (box) flyTo(fit(box, aspect.current)); else { setSelected(null); home(); }
    }
  };
  const zoomBy = (f: number) => {
    const c = camRef.current;
    const w = Math.min(FULL.w * 1.6, Math.max(60, c.w / f));
    const h = w / aspect.current;
    const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    setZoom((z) => Math.max(1, z * f));
    flyTo({ x: cx - w / 2, y: cy - h / 2, w, h });
  };
  const toggleLayer = (id: LayerId) => { setTouchedLayers(true); setLayers((l) => ({ ...l, [id]: !l[id] })); };

  // Drag: pan when zoomed in, otherwise a horizontal swipe turns the body around.
  const drag = useRef<{ x: number; y: number; cam: Box; moved: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, cam: camRef.current, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !stage.current) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
    if (!d.moved) return;
    const zoomed = d.cam.h < 900;
    if (zoomed) {
      const s = d.cam.w / stage.current.clientWidth;
      setCam({ ...d.cam, x: d.cam.x - dx * s, y: d.cam.y - dy * s });
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.moved) return;
    const zoomed = camRef.current.h < 900;
    if (!zoomed && Math.abs(e.clientX - d.x) > 70) turn();
  };
  const onWheel = (e: React.WheelEvent) => {
    if (compact && !e.ctrlKey) return;
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15);
  };

  const viewBox = `${cam.x.toFixed(1)} ${cam.y.toFixed(1)} ${cam.w.toFixed(1)} ${cam.h.toFixed(1)}`;
  const region = selected ? REGIONS[selected] : null;
  const regionsInView = REGION_IDS.filter((id) => REGIONS[id].views.includes(view));

  return (
    <div className={cx("relative grid gap-6", compact ? "lg:grid-cols-1" : "lg:grid-cols-[minmax(0,1fr)_minmax(340px,440px)]")} data-testid="anatomy-explorer">
      {/* Stage */}
      <div className="relative">
        <div
          ref={stage}
          className={cx("plate-grid relative overflow-hidden rounded-[2rem] bg-mint/60 ring-1 ring-sage/50 touch-none select-none", compact ? "h-[30rem] md:h-[34rem]" : "h-[68vh] min-h-[30rem] max-h-[52rem]")}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => (drag.current = null)} onWheel={onWheel}
        >
          <div className="pointer-events-none absolute left-5 top-4 z-10">
            <p className="eyebrow">{view === "front" ? "Front view" : "Back view"}{region ? ` · ${region.shortName}` : ""}</p>
          </div>
          <div style={{ perspective: 1400 }} className="h-full w-full">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={view} className="h-full w-full" initial={{ rotateY: reduce ? 0 : -80, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ rotateY: reduce ? 0 : 80, opacity: 0 }} transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}>
                <BodyFigure view={view} layers={layers} selected={selected} hovered={hovered} onSelect={select} onHover={setHovered} labels={LABELS} viewBox={viewBox} className="h-full w-full" title={`Interactive body, ${view} view. Select a region to learn about it.`} />
              </motion.div>
            </AnimatePresence>
          </div>

          {suggest && !selected && (
            <motion.button initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} onClick={() => select(suggest)}
              className="absolute left-5 top-11 z-10 inline-flex items-center gap-2 rounded-full bg-paper/95 py-1.5 pl-2 pr-4 text-sm font-bold text-forest shadow ring-1 ring-line hover:bg-white" data-testid="suggest-region">
              <span className="relative grid h-5 w-5 place-items-center"><span className="pulse-ring absolute inset-0 rounded-full bg-terracotta/40" /><span className="h-2.5 w-2.5 rounded-full bg-terracotta" /></span>
              Start with the {REGIONS[suggest].shortName.toLowerCase()}
            </motion.button>
          )}

          {/* hover label */}
          <AnimatePresence>
            {hovered && hovered !== selected && (
              <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-none absolute bottom-20 left-1/2 z-10 -translate-x-1/2 rounded-full bg-forest px-4 py-1.5 text-sm font-bold text-ivory shadow-lg">
                {REGIONS[hovered].shortName}
              </motion.div>
            )}
          </AnimatePresence>

          {/* controls */}
          <div className="absolute right-4 top-4 z-10 flex flex-col gap-2">
            <IconBtn label="Zoom in" onClick={() => zoomBy(1.4)}><Plus className="h-4 w-4" /></IconBtn>
            <IconBtn label="Zoom out" onClick={() => zoomBy(1 / 1.4)}><Minus className="h-4 w-4" /></IconBtn>
            <IconBtn label="Reset view" onClick={clear}><RotateCcw className="h-4 w-4" /></IconBtn>
          </div>
          <div className="absolute inset-x-4 bottom-4 z-10 flex flex-wrap items-center justify-between gap-2">
            <button onClick={turn} className="inline-flex items-center gap-2 rounded-full bg-paper/95 px-4 py-2 text-sm font-bold text-forest shadow ring-1 ring-line hover:bg-white" data-testid="turn-around">
              <Repeat2 className="h-4 w-4" aria-hidden /> Turn to {view === "front" ? "back" : "front"}
            </button>
            {compact && (
              <button onClick={() => setShowLayers((s) => !s)} aria-expanded={showLayers} className="inline-flex items-center gap-2 rounded-full bg-paper/95 px-4 py-2 text-sm font-bold text-forest shadow ring-1 ring-line hover:bg-white">
                <Layers className="h-4 w-4" aria-hidden /> Layers
              </button>
            )}
          </div>
        </div>
        <p className="mt-2 px-2 text-xs text-ink-faint">{SCHEMATIC_NOTE} Drag to {zoom > 1 ? "move around" : "turn the body"}, scroll{compact ? " with Ctrl" : ""} or use the buttons to zoom.</p>

        {/* Layers */}
        <AnimatePresence initial={false}>
          {showLayers && (
            <motion.fieldset initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 overflow-hidden">
              <legend className="eyebrow mb-2">Anatomy layers</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {LAYERS.map((l) => (
                  <label key={l.id} className={cx("group flex cursor-pointer items-start gap-3 rounded-2xl p-3 ring-1 transition", layers[l.id] ? "bg-paper ring-forest/40" : "bg-transparent ring-line hover:ring-forest/30")} title={l.description}>
                    <input type="checkbox" className="sr-only" checked={layers[l.id]} onChange={() => toggleLayer(l.id)} data-testid={`layer-${l.id}`} />
                    <span aria-hidden className={cx("mt-0.5 h-5 w-5 shrink-0 rounded-md ring-1 ring-black/10 transition", layers[l.id] ? "scale-100" : "scale-75 opacity-40")} style={{ background: LAYER_SWATCH[l.id] }} />
                    <span>
                      <span className="block text-sm font-bold">{l.label}</span>
                      <span className="block text-xs leading-snug text-ink-faint">{layers[l.id] ? "Shown" : "Hidden"}</span>
                    </span>
                  </label>
                ))}
              </div>
            </motion.fieldset>
          )}
        </AnimatePresence>

        {/* Accessible, non-graphical alternative */}
        <details className="mt-4 rounded-2xl bg-paper/60 p-4 ring-1 ring-line">
          <summary className="cursor-pointer font-bold text-forest">Browse body regions as a list</summary>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {REGION_IDS.map((id) => (
              <li key={id}><button onClick={() => select(id)} className={cx("w-full rounded-xl px-3 py-2 text-left text-sm ring-1", selected === id ? "bg-forest text-ivory ring-forest" : "ring-line hover:bg-mint")}>{REGIONS[id].shortName}</button></li>
            ))}
          </ul>
        </details>
      </div>

      {/* Region panel */}
      {!compact && (
        <div className="lg:sticky lg:top-24 lg:self-start">
          <AnimatePresence mode="wait">
            {region ? (
              <RegionPanel key={region.id} id={region.id} onClose={clear} onShowLayers={(ls) => { setTouchedLayers(true); setLayers((l) => ({ ...l, ...Object.fromEntries(ls.map((x) => [x, true])) })); }} />
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-[1.75rem] bg-paper p-7 ring-1 ring-line">
                <p className="eyebrow mb-3">Start anywhere</p>
                <h2 className="font-display text-3xl text-forest">Where did you notice something?</h2>
                <p className="mt-3 text-ink-soft">Select an area on the body to see what lies beneath it, what people commonly notice there, and how to describe a change clearly.</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {regionsInView.slice(0, 8).map((id) => (
                    <button key={id} onClick={() => select(id)} className="rounded-full bg-ivory px-3.5 py-1.5 text-sm font-bold text-forest ring-1 ring-line hover:bg-mint">{REGIONS[id].shortName}</button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      {compact && region && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-paper p-5 ring-1 ring-line">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">{region.name}</p>
              <p className="mt-1 text-ink-soft">{region.summary}</p>
            </div>
            <button onClick={clear} aria-label="Close region" className="rounded-full p-1 text-ink-faint hover:text-forest"><X className="h-4 w-4" /></button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/explore?region=${region.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-sm font-bold text-ivory">Explore beneath <ArrowRight className="h-4 w-4" /></Link>
            <Link href={`/notice?region=${region.id}`} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-terracotta-deep ring-1 ring-terracotta/40">I&apos;ve noticed a change here</Link>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button onClick={onClick} aria-label={label} title={label} className="grid h-10 w-10 place-items-center rounded-full bg-paper/95 text-forest shadow ring-1 ring-line hover:bg-white">{children}</button>;
}

function RegionPanel({ id, onClose, onShowLayers }: { id: RegionId; onClose: () => void; onShowLayers: (l: LayerId[]) => void }) {
  const r = REGIONS[id];
  const [open, setOpen] = useState<number | null>(null);
  const story = useMemo(() => EDU_STORIES.find((s) => s.region === id), [id]);
  const byLayer = useMemo(() => {
    const m = new Map<LayerId, typeof r.structures>();
    for (const s of r.structures) m.set(s.layer, [...(m.get(s.layer) ?? []), s]);
    return [...m.entries()];
  }, [r]);
  return (
    <motion.article initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.35 }}
      className="max-h-none overflow-hidden rounded-[1.75rem] bg-paper ring-1 ring-line lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto" aria-labelledby="region-title" data-testid="region-panel">
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line/70 bg-paper/95 px-6 pb-4 pt-6 backdrop-blur">
        <div>
          <p className="eyebrow">Region</p>
          <h2 id="region-title" className="mt-1 font-display text-[2rem] text-forest">{r.name}</h2>
        </div>
        <button onClick={onClose} aria-label="Close region" className="rounded-full p-2 text-ink-faint hover:bg-mint hover:text-forest"><X className="h-5 w-5" /></button>
      </div>
      <div className="space-y-7 px-6 pb-7 pt-5">
        <p className="text-[1.05rem] leading-relaxed text-ink-soft">{r.summary}</p>

        {/* 1. Common observations first — tapping one starts a conversation with the Companion */}
        <section data-testid="region-observations">
          <h3 className="eyebrow mb-2">Things people commonly notice here</h3>
          <ul className="flex flex-wrap gap-2">{r.commonObservations.map((o) => (
            <li key={o}><Link href={`/notice?region=${id}&q=${encodeURIComponent(`I've noticed ${o.charAt(0).toLowerCase() + o.slice(1)} — ${r.shortName.toLowerCase()}`)}`} className="inline-flex items-center gap-1 rounded-full bg-mint px-3 py-1.5 text-sm font-bold text-forest ring-1 ring-sage/70 transition hover:bg-sage/40">{o}<ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link></li>
          ))}</ul>
          <p className="mt-2 text-xs text-ink-faint">Tap one to tell the Companion about it. These are observations, not explanations — the same observation can have very different causes.</p>
        </section>

        {/* 2. When to get evaluated — red signals medical evaluation */}
        <section className="rounded-2xl bg-alert-soft/70 p-5 ring-1 ring-alert/40" data-testid="region-evaluation">
          <h3 className="flex items-center gap-2 font-display text-xl text-[#5a1d16]"><AlertTriangle className="h-5 w-5 text-alert" aria-hidden />When to get evaluated</h3>
          <ul className="mt-3 space-y-2">{r.careGuidance.map((g) => <li key={g} className="flex gap-2.5 text-[0.95rem] leading-relaxed text-[#4d1a14]"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-alert" />{g}</li>)}</ul>
          <Link href="/care" className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-alert ring-1 ring-alert/50">Find appropriate care <ArrowRight className="h-4 w-4" aria-hidden /></Link>
          <p className="mt-2 text-xs text-[#5a1d16]/80">Demonstration guidance — not yet clinically reviewed. If you feel seriously unwell, call 911 or seek emergency care.</p>
        </section>

        <Link href={`/notice?region=${id}`} className="flex items-center justify-between gap-3 rounded-2xl bg-terracotta px-5 py-4 font-bold text-white shadow-[0_10px_30px_-14px_rgb(168_95_74)] transition hover:bg-terracotta-deep" data-testid="notice-here">
          I&apos;ve noticed a change here <ArrowRight className="h-5 w-5" aria-hidden />
        </Link>

        {/* 3. Beneath the surface — expandable */}
        <details className="group rounded-2xl ring-1 ring-line" data-testid="region-beneath">
          <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 font-display text-xl text-forest">Beneath the surface<ChevronDown className="h-5 w-5 transition group-open:rotate-180" aria-hidden /></summary>
          <div className="space-y-6 px-4 pb-5">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="eyebrow">What lies here</h3>
              <button onClick={() => onShowLayers(r.focusLayers)} className="text-sm font-bold text-forest link-underline">Show these layers</button>
            </div>
            <div className="space-y-4">
              {byLayer.map(([layer, items]) => (
                <div key={layer}>
                  <p className="mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-faint">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: LAYER_SWATCH[layer] }} aria-hidden />
                    {LAYERS.find((l) => l.id === layer)?.label}
                  </p>
                  <ul className="space-y-2">
                    {items.map((s) => (
                      <li key={s.name} className="rounded-xl bg-ivory/70 px-3.5 py-2.5">
                        <p className="font-bold text-charcoal">{s.name}</p>
                        <p className="text-sm leading-relaxed text-ink-soft">{s.function}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
            <section className="rounded-2xl bg-ivory-deep/70 p-5">
            <h3 className="font-display text-xl text-forest">Why it&apos;s hard to tell from the outside</h3>
            <ul className="mt-3 space-y-2.5">{r.uncertainty.map((u) => <li key={u} className="flex gap-2.5 text-[0.97rem] leading-relaxed"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta" />{u}</li>)}</ul>
          </section>
            </div>
        </details>

        {/* 4. Additional details */}
        <details className="group rounded-2xl ring-1 ring-line" data-testid="region-more">
          <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 font-display text-xl text-forest">Additional details<ChevronDown className="h-5 w-5 transition group-open:rotate-180" aria-hidden /></summary>
          <div className="space-y-6 px-4 pb-5">
          <section>
            <h3 className="eyebrow mb-2">Describing a change to a clinician</h3>
            <ol className="space-y-2">{r.communicate.map((c, i) => <li key={c} className="flex gap-3 text-[0.97rem]"><span className="font-display text-lg leading-6 text-sage-deep">{i + 1}</span>{c}</li>)}</ol>
          </section>
            <section>
            <h3 className="eyebrow mb-2">Questions people ask</h3>
            <div className="divide-y divide-line rounded-2xl ring-1 ring-line">
              {r.questions.map((q, i) => (
                <div key={q.q}>
                  <button className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left font-bold" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
                    {q.q}<ChevronDown className={cx("h-4 w-4 shrink-0 transition", open === i && "rotate-180")} aria-hidden />
                  </button>
                  <AnimatePresence initial={false}>
                    {open === i && <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-4 pb-3 text-[0.95rem] leading-relaxed text-ink-soft">{q.a}</motion.p>}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </section>
            </div>
        </details>

        {story && (
          <Link href={`/explore/learn/${story.slug}`} className="block rounded-2xl bg-forest p-5 text-ivory transition hover:bg-forest-soft">
            <p className="text-xs font-bold uppercase tracking-widest text-sage">Beyond the Obvious · {story.readMinutes} min</p>
            <p className="mt-1 font-display text-xl">{story.title}</p>
            <p className="mt-1 text-sm text-ivory/75">{story.teaser}</p>
          </Link>
        )}
      </div>
    </motion.article>
  );
}
