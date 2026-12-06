"use client";

// BodyFigure — hand-authored, layered schematic of a gender-neutral adult in
// standard anatomical position (front + back views). Pure render: the parent
// owns selection/hover state and any zoom (via a wrapping transform).
//
// Conventions: bilateral parts are authored on the viewer-left half (x < 200)
// and mirrored with <Sym>. FRONT view: viewer-left = person's RIGHT.
// BACK view: viewer-left = person's LEFT.

import { memo, useId, useMemo, type KeyboardEvent, type ReactNode } from "react";
import type { LayerId, RegionId, View } from "@/lib/anatomy-types";
import { HIT_AREAS, MIRROR, REGION_ANCHORS, SILHOUETTE_PATH } from "./geometry";

export const SCHEMATIC_NOTE = "Simplified educational illustration — not to scale and not for diagnosis.";

export interface BodyFigureProps {
  view: View;
  layers: Record<LayerId, boolean>;
  selected?: RegionId | null;
  hovered?: RegionId | null;
  onSelect?: (id: RegionId) => void;
  onHover?: (id: RegionId | null) => void;
  labels?: Partial<Record<RegionId, string>>;
  /** neutral saved-observation markers, e.g. personal body map. Do NOT colour by severity. */
  markers?: { region: RegionId; label: string }[];
  interactive?: boolean; // default true; when false, no hit areas
  className?: string;
  title?: string; // svg <title> for screen readers
  /** optional camera (zoom) — the parent animates this */
  viewBox?: string;
}

/* ------------------------------------------------------------------ */
/* Palette                                                             */
/* ------------------------------------------------------------------ */

const C = {
  forest: "#173B34",
  sage: "#A9C3AF",
  ivory: "#F7F6EF",
  skin: "#EFE6DA",
  skinStroke: "#D9CBBB",
  m1: "#C77B65",
  m2: "#B56A55",
  m3: "#D79A86",
  mStroke: "#9A5443",
  tendon: "#E6CDBB",
  bone: "#F4EFE3",
  boneStroke: "#B9AE98",
  node: "#5E8B72",
  lymphVessel: "#7FA88E",
  artery: "#A84E45",
  vein: "#4F6D8A",
};

const LAYER_ORDER: LayerId[] = ["skin", "skeleton", "organs", "muscles", "vessels", "lymphatic"];
const INNER_LAYERS: LayerId[] = ["muscles", "skeleton", "lymphatic", "vessels", "organs"];

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Renders children, plus a copy mirrored around x = 200. */
function Sym({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform={MIRROR}>{children}</g>
    </>
  );
}

const BONE = { fill: C.bone, stroke: C.boneStroke, strokeWidth: 0.9, strokeLinejoin: "round" as const };

/** Long bone (epiphysis–shaft–epiphysis) from (x1,y1) to (x2,y2). */
function LongBone(p: { x1: number; y1: number; x2: number; y2: number; r1: number; rs: number; r2: number }) {
  const dx = p.x2 - p.x1;
  const dy = p.y2 - p.y1;
  const L = Math.hypot(dx, dy);
  const a = (Math.atan2(-dx, dy) * 180) / Math.PI;
  const e1 = p.r1 * 0.9;
  const e2 = p.r2 * 0.9;
  const { r1: a1, rs, r2: a2 } = p;
  const v = r1;
  const d =
    `M${v(-a1)} ${v(e1)}C${v(-a1)} ${v(-e1 * 0.35)} ${v(a1)} ${v(-e1 * 0.35)} ${v(a1)} ${v(e1)}` +
    `C${v(a1)} ${v(e1 * 2)} ${v(rs)} ${v(e1 * 2.2)} ${v(rs)} ${v(L * 0.35)}L${v(rs)} ${v(L * 0.65)}` +
    `C${v(rs)} ${v(L - e2 * 2.2)} ${v(a2)} ${v(L - e2 * 2)} ${v(a2)} ${v(L - e2)}` +
    `C${v(a2)} ${v(L + e2 * 0.35)} ${v(-a2)} ${v(L + e2 * 0.35)} ${v(-a2)} ${v(L - e2)}` +
    `C${v(-a2)} ${v(L - e2 * 2)} ${v(-rs)} ${v(L - e2 * 2.2)} ${v(-rs)} ${v(L * 0.65)}L${v(-rs)} ${v(L * 0.35)}` +
    `C${v(-rs)} ${v(e1 * 2.2)} ${v(-a1)} ${v(e1 * 2)} ${v(-a1)} ${v(e1)}Z`;
  return <path d={d} transform={`translate(${p.x1} ${p.y1}) rotate(${v(a)})`} {...BONE} />;
}

/** Outlined bone drawn as a stroke (ribs, small bones). */
function BonePath({ d, w = 2.2 }: { d: string; w?: number }) {
  return (
    <>
      <path d={d} fill="none" stroke={C.boneStroke} strokeWidth={w + 1.5} strokeLinecap="round" />
      <path d={d} fill="none" stroke={C.bone} strokeWidth={w} strokeLinecap="round" />
    </>
  );
}

/** A digit (metacarpal/metatarsal + phalanges) as segmented outlined bones. */
function Digit({ x1, y1, x2, y2, segs, w }: { x1: number; y1: number; x2: number; y2: number; segs: number[]; w: number }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < segs.length - 1; i++) {
    const t0 = segs[i] + 0.025;
    const t1 = segs[i + 1] - 0.025;
    const d = `M${r1(x1 + (x2 - x1) * t0)} ${r1(y1 + (y2 - y1) * t0)}L${r1(x1 + (x2 - x1) * t1)} ${r1(y1 + (y2 - y1) * t1)}`;
    out.push(<BonePath key={i} d={d} w={Math.max(1, w - i * 0.35)} />);
  }
  return <>{out}</>;
}

function Vertebra({ y, w, h, spinous = false }: { y: number; w: number; h: number; spinous?: boolean }) {
  return (
    <g>
      <rect x={r1(200 - w / 2)} y={r1(y)} width={r1(w)} height={r1(h)} rx={r1(h / 2.6)} {...BONE} />
      {spinous && <ellipse cx={200} cy={r1(y + h / 2)} rx={2.3} ry={r1(h / 2.3)} fill="#E9E1D0" stroke={C.boneStroke} strokeWidth={0.6} />}
    </g>
  );
}

type Muscle = { d: string; f?: string; a?: number };

function Muscles({ list, fib }: { list: Muscle[]; fib: (a: number) => string }) {
  return (
    <>
      {list.map((m, i) => (
        <g key={i}>
          <path d={m.d} fill={m.f ?? C.m1} stroke={C.mStroke} strokeWidth={0.6} strokeLinejoin="round" />
          {m.a !== undefined && <path d={m.d} fill={`url(#${fib(m.a)})`} opacity={0.17} />}
        </g>
      ))}
    </>
  );
}

function Organ({ d, fill, stroke, sheen, opacity }: { d: string; fill: string; stroke: string; sheen: string; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <path d={d} fill={fill} stroke={stroke} strokeWidth={0.9} strokeLinejoin="round" />
      <path d={d} fill={`url(#${sheen})`} />
    </g>
  );
}

type NodeSpec = readonly [cx: number, cy: number, rx: number, ry: number, rot?: number];

function LymphNodes({ list }: { list: readonly NodeSpec[] }) {
  return (
    <>
      {list.map(([cx, cy, rx, ry, rot = 0], i) => (
        <ellipse
          key={i}
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          transform={rot ? `rotate(${rot} ${cx} ${cy})` : undefined}
          fill={C.node}
          stroke={C.forest}
          strokeWidth={0.7}
        />
      ))}
    </>
  );
}

function Strokes({ list, color, w, opacity }: { list: string[]; color: string; w: number; opacity?: number }) {
  return (
    <g fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={opacity}>
      {list.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Muscles data (viewer-left half)                                     */
/* ------------------------------------------------------------------ */

const FRONT_MUSCLES: Muscle[] = [
  { d: "M181 152C181 166 168 180 130 192L136 197C156 193 172 187 184 178Z", f: C.m2, a: 59 }, // trapezius (upper edge)
  { d: "M167 122C171 144 180 168 196 192L185 194C179 172 170 148 164 126Z", f: C.m1, a: -25 }, // sternocleidomastoid
  { d: "M174 302C161 298 150 302 145 312C142 340 145 372 143 400C141 420 143 433 149 442C161 460 177 480 191 498C183 470 177 420 175 362Z", f: C.m3, a: -45 }, // external oblique
  { d: "M134 262C137 290 139 320 142 348L147 345C145 318 143 290 139 264Z", f: C.m2, a: 8 }, // latissimus dorsi edge
  ...[286, 300, 314, 328].map((y) => ({
    d: `M141 ${y}C149 ${y - 5} 158 ${y - 2} 164 ${y + 5}C157 ${y + 9} 148 ${y + 9} 142 ${y + 7}Z`,
    f: C.m3,
    a: -55,
  })), // serratus anterior digitations
  { d: "M195 198L195 290C182 298 162 300 150 292C141 286 133 268 126 244C128 234 134 222 142 212C152 203 170 198 195 198Z", f: C.m2, a: -70 }, // pectoralis major
  { d: "M150 197C134 193 113 197 104 220C100 245 100 275 105 300C113 285 122 262 128 240C132 222 140 206 150 197Z", f: C.m1, a: 0 }, // deltoid
  { d: "M104 262C100 300 101 340 108 372L103 374C95 345 94 300 99 268Z", f: C.m2, a: 5 }, // brachialis / lateral triceps
  { d: "M119 250C127 276 126 322 111 372C101 346 99 300 106 264C109 255 113 250 119 250Z", f: C.m1, a: 5 }, // biceps brachii
  { d: "M93 352C85 380 83 420 80 460C78 480 77 490 76 498L83 498C87 460 96 412 103 382Z", f: C.m2, a: 8 }, // brachioradialis
  { d: "M115 377C110 400 105 432 98 468C95 482 93 492 92 499L83 499C85 468 92 420 103 383Z", f: C.m1, a: 11 }, // forearm flexors
  { d: "M198 300C188 298 178 300 174 304C173 360 177 440 190 498L198 498Z", f: C.m1, a: 0 }, // rectus abdominis
  { d: "M134 452C128 470 126 490 128 510L136 512C138 490 140 470 139 450Z", f: C.m2, a: 10 }, // tensor fasciae latae
  { d: "M136 495C124 545 124 612 136 672C142 690 150 698 156 700C147 660 141 600 143 545C143 520 141 503 136 495Z", f: C.m2, a: -15 }, // vastus lateralis
  { d: "M149 466C157 470 168 530 168 590C168 640 164 670 160 688C152 660 144 620 143 580C141 530 143 480 149 466Z", f: C.m1, a: -3 }, // rectus femoris
  { d: "M168 600C180 625 187 660 183 690C179 703 170 705 163 701C167 671 170 640 168 600Z", f: C.m3, a: 40 }, // vastus medialis
  { d: "M186 506C191 501 197 506 198 516C196 562 192 602 186 642C182 602 175 562 167 532C172 516 178 508 186 506Z", f: C.m3, a: 20 }, // adductors
  { d: "M139 446C152 520 176 600 185 702L179 706C168 612 147 530 134 452Z", f: C.m3, a: -10 }, // sartorius
  { d: "M154 700C158 707 162 707 166 700L165 728C162 731 158 731 155 728Z", f: C.tendon }, // patellar ligament
  { d: "M183 742C191 767 191 802 183 837C181 802 179 772 177 747Z", f: C.m2, a: 0 }, // gastrocnemius (medial edge)
  { d: "M144 742C139 780 140 830 147 880L150 878C146 830 145 780 148 742Z", f: C.m3, a: 0 }, // fibularis
  { d: "M150 736C156 733 162 741 162 761C162 821 164 881 170 931L166 933C156 881 148 811 146 761C146 746 147 738 150 736Z", f: C.m1, a: -3 }, // tibialis anterior
];

const BACK_MUSCLES: Muscle[] = [
  { d: "M197 300C187 322 183 380 185 440C187 455 192 465 198 468Z", f: C.m3, a: 0 }, // erector spinae (hint)
  { d: "M169 226C158 222 146 224 140 232C141 255 151 276 166 290C170 268 171 246 169 226Z", f: C.m3, a: -50 }, // infraspinatus
  { d: "M164 292C150 284 140 274 133 264L129 270C138 280 150 290 160 298Z", f: C.m1, a: 80 }, // teres major
  { d: "M186 300C178 296 172 293 166 290C154 284 143 274 134 262C137 300 140 340 141 372C144 400 150 420 160 432C170 434 180 430 186 426C184 390 184 340 186 300Z", f: C.m1, a: -40 }, // latissimus dorsi
  { d: "M200 120C194 130 190 150 186 165C170 180 148 186 128 194C140 205 158 212 172 220L200 222Z", f: C.m2, a: 59 }, // trapezius (upper)
  { d: "M200 222L170 222C172 260 184 310 200 346Z", f: C.m2, a: -35 }, // trapezius (lower)
  { d: "M130 195C113 196 102 210 101 232C100 260 101 285 105 302C116 282 130 256 146 228C152 220 158 216 166 214C152 206 140 200 130 195Z", f: C.m1, a: 0 }, // deltoid (posterior)
  { d: "M100 262C96 300 98 340 106 370L101 372C94 345 92 300 96 268Z", f: C.m2, a: 5 }, // triceps (lateral head)
  { d: "M122 238C128 270 127 320 113 372C103 350 97 300 100 262C105 248 113 238 122 238Z", f: C.m1, a: 5 }, // triceps brachii
  { d: "M96 372C88 400 82 440 77 494L86 497C90 452 98 410 106 380Z", f: C.m2, a: 10 }, // radial wrist extensors
  { d: "M106 380C99 410 92 452 87 497L94 498C98 455 106 415 114 384Z", f: C.m1, a: 10 }, // extensor digitorum / ulnar group
  { d: "M136 452C144 432 168 422 194 428L196 440C176 438 156 444 138 458Z", f: C.m2, a: 30 }, // gluteus medius
  { d: "M198 440C180 430 156 432 140 450C128 470 126 500 136 525C150 540 176 541 197 530Z", f: C.m1, a: 55 }, // gluteus maximus
  { d: "M131 530C125 580 128 640 140 700L146 690C142 640 140 582 146 536Z", f: C.m2, a: -10 }, // vastus lateralis
  { d: "M190 532C197 562 195 602 189 632L184 602C186 572 186 547 190 532Z", f: C.m2, a: 20 }, // adductor magnus
  { d: "M180 536C187 592 189 652 181 708L172 706C177 652 176 592 172 540Z", f: C.m3, a: -5 }, // semitendinosus / semimembranosus
  { d: "M168 532C155 582 146 642 143 706L152 708C157 652 169 592 179 538Z", f: C.m1, a: 10 }, // biceps femoris
  { d: "M141 800C140 840 149 880 160 900L170 900C181 880 186 840 186 805C182 830 175 846 166 848C156 848 147 834 141 800Z", f: C.m3, a: 0 }, // soleus
  { d: "M157 722C145 742 138 782 145 832C150 842 156 840 160 832C160 792 160 752 157 722Z", f: C.m1, a: 0 }, // gastrocnemius (lateral)
  { d: "M163 722C179 737 188 782 183 840C178 850 168 848 164 836C163 792 162 752 163 722Z", f: C.m2, a: 0 }, // gastrocnemius (medial)
  { d: "M160 840C162 880 161 905 161 930L170 930C170 905 169 880 168 840Z", f: C.tendon }, // Achilles tendon
];

const FIBRE_ANGLES = Array.from(
  new Set([...FRONT_MUSCLES, ...BACK_MUSCLES].map((m) => m.a).filter((a): a is number => a !== undefined)),
);

/* ------------------------------------------------------------------ */
/* Skeleton pieces                                                     */
/* ------------------------------------------------------------------ */

const PELVIS_HALF =
  "M196 448C185 432 166 419 146 421C138 422 136 432 140 445C143 460 150 468 152 478C150 490 156 505 166 512C172 520 182 520 186 512C190 508 194 508 197 506L197 492C190 490 180 482 172 476C175 465 185 455 196 455Z" +
  "M169 497A6.5 9 -20 1 0 182 497A6.5 9 -20 1 0 169 497Z";

function UpperLimbBones() {
  return (
    <>
      <circle cx={122} cy={214} r={11} {...BONE} />
      <LongBone x1={121} y1={222} x2={102} y2={372} r1={8} rs={4.6} r2={11} />
      <LongBone x1={96} y1={386} x2={78} y2={497} r1={4} rs={2.8} r2={6} />
      <LongBone x1={107} y1={380} x2={91} y2={497} r1={6} rs={2.8} r2={4} />
      {(
        [
          [78, 508], [84, 507], [90, 507], [95, 509],
          [77, 515], [83, 515], [89, 515], [95, 516],
        ] as const
      ).map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={3} ry={2.6} {...BONE} strokeWidth={0.7} />
      ))}
      <Digit x1={77} y1={518} x2={63} y2={548} segs={[0, 0.45, 0.75, 1]} w={2.8} />
      <Digit x1={80} y1={520} x2={72} y2={587} segs={[0, 0.42, 0.68, 0.85, 1]} w={2.6} />
      <Digit x1={85} y1={521} x2={79} y2={593} segs={[0, 0.42, 0.68, 0.85, 1]} w={2.6} />
      <Digit x1={89} y1={520} x2={86} y2={588} segs={[0, 0.42, 0.68, 0.85, 1]} w={2.5} />
      <Digit x1={92} y1={520} x2={91} y2={576} segs={[0, 0.45, 0.7, 0.86, 1]} w={2.3} />
    </>
  );
}

function LowerLimbBones({ front }: { front: boolean }) {
  return (
    <>
      <ellipse cx={139} cy={492} rx={7} ry={9} {...BONE} />
      <BonePath d="M156 483L146 492" w={8} />
      <circle cx={157} cy={482} r={10} {...BONE} />
      <LongBone x1={147} y1={492} x2={160} y2={700} r1={8} rs={6} r2={15} />
      {front && <ellipse cx={160} cy={697} rx={8.5} ry={10} {...BONE} />}
      <LongBone x1={147} y1={734} x2={150} y2={928} r1={4} rs={2.2} r2={4.5} />
      <LongBone x1={162} y1={722} x2={167} y2={925} r1={14} rs={6} r2={8} />
      {front ? (
        <>
          {(
            [
              [160, 936, 6, 4], [170, 937, 6, 4], [157, 943, 4, 3], [165, 944, 4, 3], [173, 943, 4, 3],
            ] as const
          ).map(([x, y, rx, ry], i) => (
            <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} {...BONE} strokeWidth={0.7} />
          ))}
          <Digit x1={174} y1={946} x2={181} y2={973} segs={[0, 0.55, 0.8, 1]} w={3} />
          <Digit x1={169} y1={947} x2={171} y2={975} segs={[0, 0.55, 0.75, 0.9, 1]} w={2.4} />
          <Digit x1={164} y1={947} x2={163} y2={975} segs={[0, 0.55, 0.75, 0.9, 1]} w={2.3} />
          <Digit x1={160} y1={946} x2={156} y2={972} segs={[0, 0.55, 0.75, 0.9, 1]} w={2.2} />
          <Digit x1={156} y1={945} x2={149} y2={968} segs={[0, 0.55, 0.75, 0.9, 1]} w={2} />
        </>
      ) : (
        <>
          <ellipse cx={165} cy={934} rx={8} ry={5} {...BONE} />
          <path d="M156 944C156 936 174 936 175 944C176 956 172 966 165 966C158 966 155 956 156 944Z" {...BONE} />
        </>
      )}
    </>
  );
}

const FRONT_RIBS = (() => {
  const starts: [number, number][] = [
    [193, 200], [193, 214], [193, 228], [193, 242], [193, 256], [193, 270], [193, 284], [186, 304], [176, 318], [164, 330],
  ];
  const xl = [172, 160, 152, 147, 144, 143, 143, 144, 146, 150];
  return starts.map(([sx, sy], i) => {
    const x = xl[i];
    return `M${sx} ${sy}C${sx - 15} ${sy - 6} ${x + 10} ${sy - 14} ${x} ${sy - 6}C${x - 3} ${sy - 2} ${x - 3} ${sy + 6} ${x - 1} ${sy + 12}`;
  });
})();

const BACK_RIBS = (() => {
  const xl = [172, 158, 150, 146, 143, 142, 142, 143, 145, 149, 163, 176];
  return xl.map((x, i) => {
    const y = 198 + i * 12.6;
    const base = `M191 ${r1(y)}C178 ${r1(y - 5)} 158 ${r1(y - 3)} ${x} ${r1(y + 10)}`;
    return i < 10 ? `${base}C${x - 2} ${r1(y + 16)} ${x - 1} ${r1(y + 22)} ${x + 1} ${r1(y + 28)}` : base;
  });
})();

/* ------------------------------------------------------------------ */
/* Shared organ shapes                                                 */
/* ------------------------------------------------------------------ */

const SPLEEN_FRONT = "M246 316C255 314 260 324 259 336C258 348 253 354 247 350C243 344 242 328 246 316Z";
const SPLEEN_BACK = "M146 312C154 310 159 318 158 330C157 342 152 347 147 344C143 338 142 324 146 312Z";
const KIDNEY = "M0 -24C-12 -24 -16 -10 -15 2C-14 16 -8 26 2 25C10 24 12 16 8 8C5 4 5 -4 8 -8C12 -16 10 -24 0 -24Z";
const ADRENAL = "M-8 -23C-6 -32 6 -34 10 -25C4 -23 -2 -22 -8 -23Z";

/* ------------------------------------------------------------------ */
/* Layer art                                                           */
/* ------------------------------------------------------------------ */

interface Ids {
  skin: string;
  sheen: string;
  halo: string;
  fib: (a: number) => string;
}

function makeIds(uid: string): Ids {
  return {
    skin: `bf-skin-${uid}`,
    sheen: `bf-sheen-${uid}`,
    halo: `bf-halo-${uid}`,
    fib: (a: number) => `bf-fib-${a < 0 ? "m" : ""}${Math.abs(a)}-${uid}`,
  };
}

function SkinArt({ view, ids, mode }: { view: View; ids: Ids; mode: "solid" | "ghost" }) {
  const ghost = mode === "ghost";
  const details =
    view === "front"
      ? {
          sym: [
            "M190 194C172 192 155 196 138 198", // clavicle
            "M192 286C175 292 158 290 147 280", // lower pectoral contour
            "M100 377C106 380 112 378 116 374", // elbow crease
            "M76 566L75 590M83 568L83 594M89 566L90 590", // fingers
            "M71 512C74 520 76 530 74 540", // thenar
            "M152 690C156 682 166 682 170 690C172 700 168 710 161 712C154 710 150 700 152 690Z", // kneecap
            "M150 446C162 462 176 480 190 500", // inguinal fold
          ],
          central: ["M200 300L200 380"],
        }
      : {
          sym: [
            "M168 212C166 240 166 270 166 290C158 286 148 270 142 252", // scapula
            "M198 532C180 542 155 540 134 528", // gluteal fold
            "M146 712C155 716 168 716 178 712", // popliteal crease
            "M156 948C160 958 172 958 176 948", // heel
            "M98 376C102 372 108 372 110 378", // olecranon
          ],
          central: ["M200 176C200 260 200 360 200 440", "M200 456C200 490 200 515 200 532"],
        };
  return (
    <g>
      <path
        d={SILHOUETTE_PATH}
        fill={`url(#${ids.skin})`}
        fillOpacity={ghost ? 0.25 : 1}
        stroke={C.skinStroke}
        strokeWidth={1.2}
        strokeLinejoin="round"
        style={{ transition: "fill-opacity 300ms ease" }}
      />
      <g style={{ opacity: ghost ? 0.35 : 0.9, transition: "opacity 300ms ease" }}>
        <Sym>
          <Strokes list={details.sym} color={C.skinStroke} w={0.9} />
        </Sym>
        <Strokes list={details.central} color={C.skinStroke} w={0.8} opacity={0.7} />
        {view === "front" && <ellipse cx={200} cy={388} rx={2.2} ry={3} fill="none" stroke={C.skinStroke} strokeWidth={1} />}
        {view === "back" && (
          <Sym>
            <circle cx={186} cy={452} r={1.8} fill={C.skinStroke} opacity={0.7} />
          </Sym>
        )}
      </g>
    </g>
  );
}

function SkeletonArt({ view }: { view: View }) {
  if (view === "front") {
    return (
      <g>
        {/* lumbar vertebral bodies (seen through the abdomen) and sacrum */}
        {[0, 1, 2, 3, 4].map((i) => (
          <Vertebra key={i} y={348 + i * 19} w={22 + i * 1.5} h={15} />
        ))}
        <Sym>
          <path d={PELVIS_HALF} {...BONE} fillRule="evenodd" />
          <path d="M192 452C178 440 160 432 146 432" fill="none" stroke={C.boneStroke} strokeWidth={0.6} opacity={0.7} />
        </Sym>
        <path d="M186 444C194 440 206 440 214 444C214 465 208 488 200 498C192 488 186 465 186 444Z" {...BONE} />
        {/* cervical vertebrae */}
        {[0, 1, 2, 3, 4].map((i) => (
          <Vertebra key={`c${i}`} y={150 + i * 8} w={14} h={6.5} />
        ))}
        <Sym>
          {FRONT_RIBS.map((d, i) => (
            <BonePath key={i} d={d} w={2.3} />
          ))}
          <BonePath d="M198 300C186 314 168 330 150 342" w={2.4} />
          <path d="M194 189C178 184 160 194 132 192C128 193 128 199 132 199C160 200 178 191 194 196C197 195 197 190 194 189Z" {...BONE} />
          <UpperLimbBones />
          <LowerLimbBones front />
        </Sym>
        <path
          d="M193 192C196 189 204 189 207 192L206 212C205 214 204 216 205 220L205 290C205 296 202 302 200 306C198 302 195 296 195 290L195 220C196 216 195 214 194 212Z"
          {...BONE}
        />
        {/* skull */}
        <path d="M200 36C222 36 236 54 235 80C234 94 230 104 228 110C222 116 216 122 208 124L192 124C184 122 178 116 172 110C170 104 166 94 165 80C164 54 178 36 200 36Z" {...BONE} />
        <path d="M170 108C168 120 170 132 176 138C184 146 192 149 200 149C208 149 216 146 224 138C230 132 232 120 230 108L226 110C226 122 222 132 214 138C208 142 192 142 186 138C178 132 174 122 174 110Z" {...BONE} />
        <Sym>
          <ellipse cx={186} cy={90} rx={9} ry={7.5} fill="#E3D9C6" stroke={C.boneStroke} strokeWidth={0.8} />
          <path d="M172 104C176 100 180 100 184 103" fill="none" stroke={C.boneStroke} strokeWidth={0.7} />
        </Sym>
        <path d="M200 100C196 104 194 110 196 114L204 114C206 110 204 104 200 100Z" fill="#E3D9C6" stroke={C.boneStroke} strokeWidth={0.8} />
        <path d="M186 124L214 124M190 120V128M195 120V128M200 120V128M205 120V128M210 120V128" fill="none" stroke={C.boneStroke} strokeWidth={0.6} />
      </g>
    );
  }
  return (
    <g>
      <Sym>
        {BACK_RIBS.map((d, i) => (
          <BonePath key={i} d={d} w={2.3} />
        ))}
      </Sym>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Vertebra key={`c${i}`} y={126 + i * 9.4} w={16} h={7} spinous />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <Vertebra key={`t${i}`} y={193 + i * 12.8} w={18 + i * 0.6} h={10} spinous />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <Vertebra key={`l${i}`} y={350 + i * 18.5} w={28} h={15} spinous />
      ))}
      <Sym>
        <path d={PELVIS_HALF} {...BONE} fillRule="evenodd" />
      </Sym>
      <path d="M184 444C194 440 206 440 216 444C216 466 209 488 200 500C191 488 184 466 184 444Z" {...BONE} />
      <path d="M197 500L200 512L203 500" {...BONE} />
      <Sym>
        {[452, 464, 476, 487].map((y) => (
          <circle key={y} cx={192} cy={y} r={1.6} fill="#E3D9C6" stroke={C.boneStroke} strokeWidth={0.5} />
        ))}
        {/* scapula, spine of scapula, lateral clavicle */}
        <path d="M170 206C166 230 165 260 166 292C160 290 150 272 140 250C136 240 132 228 130 220C128 214 130 208 136 206C148 205 160 204 170 206Z" {...BONE} />
        <path d="M169 226C158 218 145 210 134 202C130 198 126 198 126 203C132 208 150 222 168 232Z" fill="#ECE5D5" stroke={C.boneStroke} strokeWidth={0.8} />
        <BonePath d="M130 197C145 193 160 192 172 190" w={3} />
        <UpperLimbBones />
        <LowerLimbBones front={false} />
        <path d="M172 110C170 120 172 132 178 140" fill="none" stroke={C.boneStroke} strokeWidth={2.4} strokeLinecap="round" />
      </Sym>
      <path d="M200 36C222 36 236 54 235 82C234 100 228 114 216 122C210 125 190 125 184 122C172 114 166 100 165 82C164 54 178 36 200 36Z" {...BONE} />
      <path d="M172 72C182 64 192 60 200 58C208 60 218 64 228 72" fill="none" stroke={C.boneStroke} strokeWidth={0.7} />
      <path d="M200 40V58" fill="none" stroke={C.boneStroke} strokeWidth={0.6} />
    </g>
  );
}

function OrgansArt({ view, ids }: { view: View; ids: Ids }) {
  const s = ids.sheen;
  if (view === "front") {
    return (
      <g>
        <Organ d={SPLEEN_FRONT} fill="#9C5A5E" stroke="#6E3D41" sheen={s} />
        {/* colon frame + small intestine */}
        <path
          d="M160 462C150 450 150 420 154 395C156 384 164 380 175 384C195 392 215 388 235 380C246 376 252 384 250 400C248 425 248 445 240 460C232 470 220 472 212 476C206 480 202 486 200 492"
          fill="none" stroke="#B48C6E" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round"
        />
        <path
          d="M160 462C150 450 150 420 154 395C156 384 164 380 175 384C195 392 215 388 235 380C246 376 252 384 250 400C248 425 248 445 240 460C232 470 220 472 212 476C206 480 202 486 200 492"
          fill="none" stroke="#D8AE8E" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round"
        />
        <path
          d="M160 462C150 450 150 420 154 395C156 384 164 380 175 384C195 392 215 388 235 380C246 376 252 384 250 400C248 425 248 445 240 460C232 470 220 472 212 476C206 480 202 486 200 492"
          fill="none" stroke="#B48C6E" strokeWidth={11} strokeDasharray="1 6" opacity={0.35}
        />
        <path d="M156 466C154 474 158 480 162 478" fill="none" stroke="#B48C6E" strokeWidth={2.5} strokeLinecap="round" />
        <Organ d="M170 400C186 405 214 405 236 397C241 420 239 445 228 457C215 465 195 469 174 461C164 445 164 422 170 400Z" fill="#E2BFA0" stroke="#B48C6E" sheen={s} />
        <Strokes
          list={[
            "M176 412C186 406 194 418 204 412C214 406 222 418 230 410",
            "M174 428C184 422 192 434 202 428C212 422 220 434 232 426",
            "M178 444C188 438 196 450 206 444C216 438 222 448 228 442",
          ]}
          color="#B48C6E" w={0.9} opacity={0.8}
        />
        <Organ d="M186 488C186 478 214 478 214 488C214 500 207 506 200 506C193 506 186 500 186 488Z" fill="#E8C9A6" stroke="#B48C6E" sheen={s} />
        <Organ d="M222 326C230 318 246 318 253 330C258 346 253 371 239 382C228 391 212 389 204 381C200 376 203 368 210 368C222 371 232 362 234 350C235 340 229 334 222 326Z" fill="#D9A27F" stroke="#A8724F" sheen={s} />
        <Organ d="M144 312C160 301 202 301 238 312C242 316 241 322 234 325C212 335 191 352 168 366C157 372 148 370 144 360C140 345 140 325 144 312Z" fill="#8C5A47" stroke="#5F3B2F" sheen={s} />
        <path d="M208 312C206 325 200 340 196 348" fill="none" stroke="#5F3B2F" strokeWidth={0.7} opacity={0.6} />
        <ellipse cx={166} cy={364} rx={5} ry={8} transform="rotate(-25 166 364)" fill="#A3A86F" stroke="#6F7447" strokeWidth={0.7} />
        {/* lungs */}
        <Organ d="M188 208C181 197 170 197 162 206C151 224 145 260 145 300C145 318 147 330 152 334C163 328 177 319 190 315C193 282 193 240 188 208Z" fill="#E3B5A9" stroke="#B9857A" sheen={s} />
        <Organ d="M212 208C219 197 230 197 238 206C249 224 255 260 255 300C255 318 253 330 248 334C240 334 230 328 222 322C218 312 224 300 226 290C220 284 213 270 212 252C211 236 211 222 212 208Z" fill="#E3B5A9" stroke="#B9857A" sheen={s} />
        <Strokes list={["M190 262C176 264 160 266 147 270", "M147 272C160 292 172 308 184 318", "M253 262C243 285 232 305 222 322"]} color="#B9857A" w={0.8} />
        {/* heart — left of midline (person's left = viewer's right) */}
        <Organ d="M196 258C206 248 226 252 233 268C240 286 243 304 236 318C222 324 202 320 191 307C184 295 185 272 196 258Z" fill="#B5574B" stroke="#7E3A32" sheen={s} />
        <Strokes list={["M206 258C214 276 220 298 232 316", "M192 284C200 282 206 274 208 262"]} color="#7E3A32" w={0.8} opacity={0.8} />
        {/* brain */}
        <Organ d="M168 78C166 52 184 40 200 40C216 40 234 52 232 78C232 90 230 98 226 102C222 96 218 86 212 82C206 80 194 80 188 82C182 86 178 96 174 102C170 98 168 90 168 78Z" fill="#E9C9C0" stroke="#B98F86" sheen={s} />
        <path d="M200 42V80" stroke="#B98F86" strokeWidth={0.8} />
        <Sym>
          <Strokes list={["M196 50C188 52 184 58 188 64C192 70 184 74 178 72", "M174 62C180 66 182 72 178 80", "M194 68C188 70 190 76 186 80"]} color="#B98F86" w={0.7} />
        </Sym>
      </g>
    );
  }
  return (
    <g>
      <Organ d="M168 80C166 52 184 40 200 40C216 40 234 52 232 80C232 94 226 104 214 108L186 108C174 104 168 94 168 80Z" fill="#E9C9C0" stroke="#B98F86" sheen={s} />
      <path d="M200 42V106" stroke="#B98F86" strokeWidth={0.8} />
      <Sym>
        <Strokes list={["M196 52C188 54 184 60 188 66C192 72 184 76 178 74", "M176 86C182 90 190 88 194 96"]} color="#B98F86" w={0.7} />
        <Organ d="M178 110C182 102 196 104 198 112C198 120 188 124 182 120C178 118 177 114 178 110Z" fill="#DDB2A8" stroke="#B98F86" sheen={s} />
        <Organ d="M190 204C183 195 170 196 162 206C151 224 145 262 144 305C144 328 147 342 154 346C166 340 180 338 192 340C195 300 195 240 190 204Z" fill="#E3B5A9" stroke="#B9857A" sheen={s} />
        <path d="M188 222C176 260 160 300 150 336" fill="none" stroke="#B9857A" strokeWidth={0.8} />
      </Sym>
      {/* liver on the person's right (viewer's right in back view), spleen on the person's left */}
      <Organ d="M206 316C224 304 250 300 260 306C263 320 260 340 250 348C236 352 220 346 206 338Z" fill="#8C5A47" stroke="#5F3B2F" sheen={s} />
      <Organ d={SPLEEN_BACK} fill="#9C5A5E" stroke="#6E3D41" sheen={s} />
      <Organ d="M188 488C188 480 212 480 212 488C212 498 206 503 200 503C194 503 188 498 188 488Z" fill="#E8C9A6" stroke="#B48C6E" sheen={s} opacity={0.6} />
      {(
        [
          ["", 168, 360],
          [MIRROR, 168, 370],
        ] as const
      ).map(([t, x, y], i) => (
        <g key={i} transform={t || undefined}>
          <path d={`M176 ${y + 8}C182 ${y + 48} 186 ${y + 92} 194 ${y + 122}`} fill="none" stroke="#B48C6E" strokeWidth={1.4} />
          <g transform={`translate(${x} ${y}) rotate(12)`}>
            <path d={ADRENAL} fill="#D2A56F" stroke="#9A7648" strokeWidth={0.7} />
            <Organ d={KIDNEY} fill="#9B5D4E" stroke="#6E3F34" sheen={s} />
          </g>
        </g>
      ))}
    </g>
  );
}

function VesselsArt({ view }: { view: View }) {
  if (view === "front") {
    return (
      <g>
        <Sym>
          <Strokes
            color={C.vein}
            w={1.6}
            list={[
              "M176 128C178 150 181 175 184 200", // internal jugular
              "M192 208C180 205 160 208 150 216C140 224 132 240 128 258C124 290 120 330 117 368C112 405 104 455 96 505", // subclavian → axillary → basilic
              "M197 428C186 446 177 462 171 476C168 490 170 500 173 508C176 560 180 610 180 648", // iliac → femoral vein
            ]}
          />
          <Strokes
            color={C.vein}
            w={1.2}
            list={[
              "M168 118C166 140 166 165 170 190", // external jugular
              "M74 502C80 460 86 415 92 382C96 340 99 295 106 258C112 240 126 224 148 214", // cephalic
              "M94 384C102 380 110 376 117 368", // median cubital
              "M174 506C182 560 188 620 187 690C186 720 183 745 181 775C179 830 177 890 177 928C177 942 172 950 164 954", // great saphenous
              "M150 948C158 956 170 956 178 946", // dorsal venous arch
            ]}
          />
          <Strokes
            color={C.artery}
            w={1.8}
            list={[
              "M190 200C188 180 185 155 182 134", // common carotid
              "M180 203C168 199 156 203 147 211C138 220 131 236 126 254C121 285 117 330 110 372", // subclavian → axillary → brachial
              "M199 426C190 440 180 452 172 466C166 478 163 492 164 505C166 560 172 610 176 648", // iliac → femoral
            ]}
          />
          <Strokes
            color={C.artery}
            w={1.3}
            list={[
              "M182 134C180 124 177 116 172 108",
              "M182 134C184 124 184 114 182 104",
              "M110 372C102 400 90 450 80 496C78 510 80 522 86 528", // radial
              "M110 372C110 410 101 460 94 496C92 512 90 522 86 528", // ulnar
              "M78 530C82 538 92 538 95 528", // palmar arch
              "M164 515C158 540 154 570 152 600", // deep femoral
              "M154 740C157 800 161 870 165 935C166 948 167 958 168 966", // anterior tibial → dorsalis pedis
            ]}
          />
        </Sym>
        {/* great veins */}
        <Strokes
          color={C.vein}
          w={2.4}
          list={["M184 200C188 204 192 208 194 212", "M216 200C210 206 200 208 194 212", "M194 212L194 266", "M193 292C193 330 195 380 197 428", "M197 428L203 428"]}
        />
        {/* aorta: ascending, arch (curving to the person's left), descending */}
        <Strokes color={C.artery} w={2.5} list={["M204 282C200 260 200 238 208 230C216 222 226 228 224 246C222 262 218 290 212 320C206 350 202 390 200 425"]} />
        <Strokes
          color={C.artery}
          w={1.8}
          list={[
            "M206 236C201 226 196 214 192 206L190 200", // brachiocephalic → right common carotid
            "M192 206C188 204 184 203 180 203", // → right subclavian
            "M212 229C211 220 210 210 210 200", // left common carotid
            "M218 233C220 222 218 210 220 203", // left subclavian
          ]}
        />
      </g>
    );
  }
  return (
    <g>
      <Sym>
        <Strokes
          color={C.artery}
          w={1.3}
          list={[
            "M194 205C193 180 193 150 192 125", // vertebral artery
            "M182 132C180 120 182 108 188 98", // occipital artery
            "M162 748C156 800 152 860 152 912", // fibular artery
          ]}
        />
        <Strokes
          color={C.artery}
          w={1.7}
          list={[
            "M128 258C124 290 118 330 112 372", // brachial (medial arm)
            "M178 640C172 668 165 695 162 730C166 800 172 870 176 922", // popliteal → posterior tibial
          ]}
        />
        <Strokes
          color={C.vein}
          w={1.5}
          list={[
            "M117 368C122 330 126 290 130 260", // basilic
            "M168 735C168 700 174 670 182 642", // popliteal vein
          ]}
        />
        <Strokes
          color={C.vein}
          w={1.2}
          list={[
            "M92 382C96 340 100 295 106 258", // cephalic
            "M80 505C82 470 86 430 92 385", // dorsal forearm veins
            "M94 505C100 470 108 420 112 385",
            "M76 520C82 512 90 512 94 520", // dorsal venous network
            "M150 932C156 880 160 820 162 765C163 745 165 730 167 718", // small saphenous
          ]}
        />
      </Sym>
    </g>
  );
}

const AXILLARY_NODES: NodeSpec[] = [
  [148, 226, 3, 2.2, -30], // apical
  [143, 233, 3.2, 2.3, -35],
  [136, 243, 3.4, 2.5, -60], // central
  [140, 252, 3.6, 2.6, -70],
  [130, 250, 3.2, 2.4, -80], // lateral (humeral)
  [133, 263, 3.4, 2.5, -75], // posterior (subscapular)
  [146, 266, 3.4, 2.5, -60], // anterior (pectoral)
  [149, 277, 3.2, 2.3, -55],
];

function LymphaticArt({ view, ids }: { view: View; ids: Ids }) {
  if (view === "front") {
    return (
      <g>
        <path d={SPLEEN_FRONT} fill={C.sage} fillOpacity={0.45} stroke={C.node} strokeWidth={1} />
        <Sym>
          <ellipse cx={140} cy={254} rx={17} ry={27} transform="rotate(-20 140 254)" fill={`url(#${ids.halo})`} />
          <Strokes
            color={C.lymphVessel}
            w={0.9}
            list={[
              "M90 560C94 520 100 470 106 430C110 405 112 385 113 365", // medial arm → epitrochlear
              "M115 350C120 310 124 280 132 258",
              "M70 530C76 480 84 430 92 385C98 340 104 290 116 250C124 238 134 230 143 230", // lateral arm
              "M150 282C146 268 140 254 138 244C142 236 146 230 150 224C156 214 162 200 166 190", // axillary chain → supraclavicular
              "M182 300C170 296 158 288 150 280", // chest wall → pectoral nodes
              "M178 126C175 145 178 165 181 178C176 182 170 185 165 189", // cervical chain
              "M178 955C184 900 188 830 186 760C184 720 188 680 190 620C190 570 184 540 178 522", // medial leg
              "M160 950C162 880 160 800 164 740C168 680 170 600 170 540C168 520 166 505 164 492", // anteromedial leg
              "M152 478C166 466 182 448 196 432", // inguinal → iliac
            ]}
          />
          <LymphNodes
            list={[
              [167, 104, 2.2, 1.7], // preauricular
              [183, 138, 2.6, 1.9, 20], // submandibular
              [178, 128, 2.4, 1.8], // cervical chain
              [173, 141, 2.8, 2.1, 70],
              [176, 153, 2.8, 2.1, 75],
              [179, 165, 2.6, 2, 80],
              [181, 176, 2.4, 1.9],
              [170, 186, 2.8, 2], // supraclavicular
              [162, 190, 2.6, 1.9],
              ...AXILLARY_NODES,
              [113, 360, 2.6, 1.9, -80], // epitrochlear
              [115, 351, 2.3, 1.7, -80],
              [152, 478, 3, 2.2, 28], // inguinal (horizontal)
              [162, 486, 3.2, 2.3, 30],
              [172, 494, 3.2, 2.3, 32],
              [176, 508, 3, 2.2, 80], // inguinal (vertical)
              [178, 520, 2.8, 2.1, 85],
            ]}
          />
        </Sym>
        {/* cisterna chyli + thoracic duct ascending to the left venous angle (person's left) */}
        <ellipse cx={200} cy={414} rx={3.5} ry={6} fill={C.sage} stroke={C.node} strokeWidth={0.8} />
        <Strokes color={C.lymphVessel} w={1.3} list={["M200 408C198 360 202 300 204 250C206 220 214 200 226 190C228 186 230 182 228 178"]} />
        <Strokes color={C.lymphVessel} w={1} list={["M178 194C182 196 184 198 184 200"]} />
      </g>
    );
  }
  return (
    <g>
      <path d={SPLEEN_BACK} fill={C.sage} fillOpacity={0.45} stroke={C.node} strokeWidth={1} />
      <Sym>
        <Strokes
          color={C.lymphVessel}
          w={0.9}
          list={[
            "M156 930C158 880 160 800 160 726", // back of calf → popliteal
            "M160 704C162 650 170 590 178 540", // popliteal → deep inguinal
            "M84 520C90 470 98 420 104 380C110 330 118 290 130 262", // back of arm → axilla
            "M184 120C179 138 177 160 180 178", // posterior cervical
          ]}
        />
        <LymphNodes
          list={[
            [186, 118, 2.6, 1.9], // occipital
            [180, 125, 2.3, 1.7],
            [177, 140, 2.6, 2, 75], // posterior cervical
            [177, 154, 2.6, 2, 80],
            [179, 168, 2.4, 1.9, 80],
            [131, 246, 3, 2.2, -75], // posterior axillary (subscapular)
            [134, 256, 3.2, 2.4, -70],
            [137, 266, 3.2, 2.3, -65],
            [156, 708, 3, 2.2, 10], // popliteal
            [164, 714, 3, 2.2, -10],
            [160, 722, 2.8, 2.1],
          ]}
        />
      </Sym>
    </g>
  );
}

function MusclesArt({ view, ids, dim }: { view: View; ids: Ids; dim: boolean }) {
  return (
    <g style={{ opacity: dim ? 0.8 : 1, transition: "opacity 300ms ease" }}>
      {view === "front" && <rect x={198} y={300} width={4} height={198} fill={C.tendon} />}
      <Sym>
        <Muscles list={view === "front" ? FRONT_MUSCLES : BACK_MUSCLES} fib={ids.fib} />
        {view === "front" && (
          <Strokes list={["M174 336C182 338 190 336 198 337", "M175 372C183 374 191 372 198 373", "M177 410C184 412 191 410 198 411"]} color={C.mStroke} w={0.8} opacity={0.55} />
        )}
      </Sym>
    </g>
  );
}

const LayerArt = memo(function LayerArt({
  view,
  layer,
  uid,
  skinMode,
  dimMuscles,
}: {
  view: View;
  layer: LayerId;
  uid: string;
  skinMode: "solid" | "ghost";
  dimMuscles: boolean;
}) {
  const ids = makeIds(uid);
  switch (layer) {
    case "skin":
      return <SkinArt view={view} ids={ids} mode={skinMode} />;
    case "skeleton":
      return <SkeletonArt view={view} />;
    case "organs":
      return <OrgansArt view={view} ids={ids} />;
    case "muscles":
      return <MusclesArt view={view} ids={ids} dim={dimMuscles} />;
    case "vessels":
      return <VesselsArt view={view} />;
    case "lymphatic":
      return <LymphaticArt view={view} ids={ids} />;
  }
});

/* ------------------------------------------------------------------ */
/* Styles (scoped by class prefix)                                     */
/* ------------------------------------------------------------------ */

const CSS = `
.bf-hit{cursor:pointer;outline:none}
.bf-hit .bf-hit-shape{transition:fill-opacity 220ms ease,stroke-opacity 220ms ease,stroke-width 220ms ease}
.bf-hit:not([aria-pressed="true"]):hover .bf-hit-shape{fill:${C.sage};fill-opacity:.28;stroke:${C.forest};stroke-opacity:1;stroke-width:.5px}
.bf-hit:focus-visible .bf-hit-shape{fill:${C.sage};fill-opacity:.22;stroke:${C.forest};stroke-opacity:1;stroke-width:2.25px;stroke-dasharray:none}
@keyframes bf-pulse{0%{transform:scale(1);opacity:.5}70%{transform:scale(2.6);opacity:0}100%{transform:scale(2.6);opacity:0}}
.bf-pulse{transform-box:fill-box;transform-origin:center;animation:bf-pulse 2.6s ease-out infinite}
@media (prefers-reduced-motion: reduce){
  .bf-pulse{animation:none;opacity:0}
  .bf-root,.bf-root *{transition:none!important}
}
`;

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function BodyFigure({
  view,
  layers,
  selected = null,
  hovered = null,
  onSelect,
  onHover,
  labels,
  markers,
  interactive = true,
  className,
  title,
  viewBox = "0 0 400 1000",
}: BodyFigureProps) {
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ""), [rawId]);
  const ids = useMemo(() => makeIds(uid), [uid]);

  const anyInner = INNER_LAYERS.some((l) => layers[l]);
  const skinMode: "solid" | "ghost" = anyInner ? "ghost" : "solid";
  const skinState = !layers.skin ? "off" : skinMode;
  const dimMuscles = layers.skeleton || layers.organs;
  const label = title ?? `Human body, ${view} view`;

  const labelFor = (id: RegionId) => labels?.[id] ?? id;

  const onKey = (id: RegionId) => (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      onSelect?.(id);
    }
  };

  // Offset multiple markers within the same region so they don't overlap.
  const placedMarkers = useMemo(() => {
    const count: Partial<Record<RegionId, number>> = {};
    return (markers ?? []).flatMap((m, i) => {
      const at = REGION_ANCHORS[m.region]?.[view];
      if (!at) return [];
      const k = count[m.region] ?? 0;
      count[m.region] = k + 1;
      const ang = k * 2.4;
      const rad = k === 0 ? 0 : 9 + 2 * k;
      return [{ key: `${m.region}-${i}`, region: m.region, label: m.label, x: r1(at.x + Math.cos(ang) * rad), y: r1(at.y + Math.sin(ang) * rad) }];
    });
  }, [markers, view]);

  return (
    <svg
      viewBox={viewBox}
      xmlns="http://www.w3.org/2000/svg"
      className={["bf-root", className].filter(Boolean).join(" ")}
      role={interactive ? "group" : "img"}
      aria-label={label}
      data-view={view}
      data-skin-mode={skinState}
    >
      <title>{label}</title>
      <style>{CSS}</style>
      <defs>
        <radialGradient id={ids.skin} cx="50%" cy="38%" r="68%">
          <stop offset="0" stopColor="#F8F2E9" />
          <stop offset="0.6" stopColor={C.skin} />
          <stop offset="1" stopColor="#E5D7C5" />
        </radialGradient>
        <radialGradient id={ids.sheen} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.32} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={ids.halo} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={C.sage} stopOpacity={0.5} />
          <stop offset="1" stopColor={C.sage} stopOpacity={0} />
        </radialGradient>
        {FIBRE_ANGLES.map((a) => (
          <pattern key={a} id={ids.fib(a)} patternUnits="userSpaceOnUse" width={3.2} height={8} patternTransform={`rotate(${a})`}>
            <line x1={0.8} y1={0} x2={0.8} y2={8} stroke="#6B2C20" strokeWidth={0.55} />
          </pattern>
        ))}
      </defs>

      {/* ground shadow + orientation outline (visible when skin is off) */}
      <ellipse cx={200} cy={981} rx={72} ry={6} fill={C.forest} opacity={0.06} aria-hidden="true" />
      <path
        d={SILHOUETTE_PATH}
        fill="none"
        stroke="#6F6658"
        strokeWidth={1}
        aria-hidden="true"
        style={{ opacity: layers.skin ? 0 : 0.15, transition: "opacity 300ms ease", pointerEvents: "none" }}
      />

      {LAYER_ORDER.map((id) => {
        const on = !!layers[id];
        return (
          <g
            key={id}
            data-layer={id}
            aria-hidden={on ? undefined : true}
            style={{ opacity: on ? 1 : 0, transition: "opacity 300ms ease", pointerEvents: on ? undefined : "none" }}
          >
            <LayerArt view={view} layer={id} uid={uid} skinMode={skinMode} dimMuscles={dimMuscles} />
          </g>
        );
      })}

      {interactive && (
        <g data-hit-areas="">
          {HIT_AREAS[view].map((h) => {
            const isSel = selected === h.id;
            const active = isSel || hovered === h.id;
            const shape = {
              className: "bf-hit-shape",
              d: h.d,
              fill: active ? C.sage : "transparent",
              fillOpacity: active ? 0.28 : 0,
              stroke: C.forest,
              strokeOpacity: active ? 1 : 0,
              strokeWidth: isSel ? 1.5 : 0.5,
              strokeDasharray: isSel ? "4 3" : undefined,
              vectorEffect: "non-scaling-stroke" as const,
              pointerEvents: "all" as const,
            };
            return (
              <g
                key={h.id}
                role="button"
                tabIndex={0}
                aria-label={labelFor(h.id)}
                aria-pressed={isSel}
                data-region={h.id}
                className="bf-hit"
                onClick={() => onSelect?.(h.id)}
                onKeyDown={onKey(h.id)}
                onPointerEnter={() => onHover?.(h.id)}
                onPointerLeave={() => onHover?.(null)}
                onFocus={() => onHover?.(h.id)}
                onBlur={() => onHover?.(null)}
              >
                <path {...shape} />
                {h.mirror && <path {...shape} transform={MIRROR} />}
              </g>
            );
          })}
        </g>
      )}

      {placedMarkers.length > 0 && (
        <g data-markers="">
          {placedMarkers.map((m) => (
            <g
              key={m.key}
              data-marker-region={m.region}
              transform={`translate(${m.x} ${m.y})`}
              role="img"
              aria-label={m.label}
              style={{ cursor: interactive && onSelect ? "pointer" : undefined }}
              onClick={interactive ? () => onSelect?.(m.region) : undefined}
            >
              <title>{m.label}</title>
              <circle className="bf-pulse" r={4.6} fill="none" stroke={C.forest} strokeWidth={1.4} pointerEvents="none" />
              <circle r={4.6} fill={C.forest} stroke={C.ivory} strokeWidth={2.2} />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

export default BodyFigure;
