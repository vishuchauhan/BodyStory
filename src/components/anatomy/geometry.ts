// Shared geometry for the BodyFigure schematic.
// Coordinate space: viewBox "0 0 400 1000", figure centred on x = 200,
// head top ≈ y 30, soles ≈ y 975 (≈ 8 head-heights of ~118 units).
//
// Bilateral parts are authored once for the viewer's LEFT half (x < 200) and
// mirrored around x = 200. In the FRONT view the viewer's left is the person's
// RIGHT; in the BACK view the viewer's left is the person's LEFT.
import type { Box, RegionId, View } from "@/lib/anatomy-types";

export const VIEWBOX = { w: 400, h: 1000 } as const;
export const CENTER_X = 200;
/** Mirror transform around the vertical midline x = 200. */
export const MIRROR = "translate(400 0) scale(-1 1)";

export const mirrorX = (x: number) => 400 - x;
const mirrorBox = (b: Box): Box => ({ x: 400 - b.x - b.w, y: b.y, w: b.w, h: b.h });
const mirrorPt = (p: { x: number; y: number }) => ({ x: mirrorX(p.x), y: p.y });

/** Closed ellipse as path data (so hit areas can all be <path>). */
export function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
}

/* ------------------------------------------------------------------ */
/* Silhouette                                                          */
/* ------------------------------------------------------------------ */

type Seg = readonly [number, number, number, number, number, number]; // c1x c1y c2x c2y x y

const HALF_START = [200, 30] as const;
/** Viewer-left half of the outline: crown → ear → neck → shoulder → outer arm →
 *  hand (palm forward, thumb lateral) → inner arm → axilla → flank → hip →
 *  outer leg → foot → inner leg → crotch. */
const HALF_OUTLINE: Seg[] = [
  [178, 30, 162, 46, 161, 72], // crown to temple
  [160, 84, 162, 92, 163, 98], // temple to ear top
  [157, 94, 155, 104, 157, 112], // ear
  [159, 120, 163, 122, 165, 120],
  [167, 130, 172, 138, 180, 146], // jaw angle to under-jaw
  [182, 152, 182, 162, 181, 170], // side of neck
  [170, 182, 148, 186, 128, 192], // trapezius slope
  [112, 197, 102, 208, 100, 228], // shoulder cap (deltoid)
  [98, 260, 94, 300, 92, 330], // outer upper arm
  [90, 352, 87, 364, 87, 377], // lateral elbow
  [84, 405, 80, 440, 76, 470], // outer forearm
  [74, 485, 72, 495, 71, 502], // wrist (radial side)
  [66, 512, 60, 530, 60, 545], // thumb
  [60, 552, 64, 556, 68, 550],
  [68, 560, 66, 575, 68, 588], // index side of fingers
  [72, 598, 86, 598, 92, 588], // fingertips
  [96, 570, 98, 540, 97, 505], // ulnar border of hand
  [99, 480, 104, 440, 110, 405], // inner forearm
  [113, 392, 115, 382, 117, 374], // medial elbow
  [119, 345, 124, 300, 128, 268], // inner upper arm
  [129, 262, 131, 258, 134, 258], // axillary apex (armpit hollow)
  [136, 280, 137, 320, 140, 350], // chest wall / flank
  [143, 375, 140, 395, 134, 420], // waist
  [128, 440, 122, 465, 122, 490], // hip
  [122, 540, 126, 600, 132, 650], // outer thigh
  [136, 680, 140, 700, 140, 720], // lateral knee
  [139, 745, 134, 780, 136, 815], // outer calf
  [139, 860, 148, 895, 150, 925], // lateral ankle
  [150, 940, 144, 955, 142, 965], // outer foot
  [140, 975, 150, 980, 165, 978], // toes
  [176, 977, 184, 974, 184, 965], // great toe
  [184, 955, 180, 945, 180, 930], // medial ankle
  [178, 900, 182, 860, 186, 810], // medial calf
  [189, 780, 186, 745, 183, 722], // medial knee
  [184, 680, 190, 620, 194, 575], // inner thigh
  [197, 545, 199, 520, 200, 508], // crotch
];

function buildSilhouette(): string {
  const f = (v: number) => Math.round(v * 10) / 10;
  let d = `M${HALF_START[0]} ${HALF_START[1]}`;
  for (const s of HALF_OUTLINE) d += `C${s[0]} ${s[1]} ${s[2]} ${s[3]} ${s[4]} ${s[5]}`;
  const ends: (readonly [number, number])[] = [HALF_START, ...HALF_OUTLINE.map((s) => [s[4], s[5]] as const)];
  for (let i = HALF_OUTLINE.length - 1; i >= 0; i--) {
    const s = HALF_OUTLINE[i];
    const prev = ends[i];
    d += `C${f(mirrorX(s[2]))} ${s[3]} ${f(mirrorX(s[0]))} ${s[1]} ${f(mirrorX(prev[0]))} ${prev[1]}`;
  }
  return d + "Z";
}

/** Full-body outline (identical for front and back views). */
export const SILHOUETTE_PATH = buildSilhouette();

/* ------------------------------------------------------------------ */
/* Regions                                                             */
/* ------------------------------------------------------------------ */

// Viewer-left-half framing (= person's LEFT in back view). Front view boxes are
// mirrored so bilateral regions consistently frame the person's LEFT side.
const L = {
  shoulder: { x: 70, y: 150, w: 140, h: 150 },
  underarm: { x: 80, y: 170, w: 140, h: 150 },
  armElbow: { x: 50, y: 220, w: 120, h: 290 },
  wristHand: { x: 30, y: 450, w: 110, h: 160 },
  hip: { x: 95, y: 400, w: 140, h: 160 },
  knee: { x: 105, y: 630, w: 110, h: 160 },
  leg: { x: 90, y: 500, w: 140, h: 450 },
  ankleFoot: { x: 110, y: 870, w: 110, h: 115 },
} satisfies Record<string, Box>;

/** Zoom target box per view (generous framing, viewBox coordinates). */
export const REGION_BOXES: Record<RegionId, Partial<Record<View, Box>>> = {
  "head-neck": { front: { x: 120, y: 20, w: 160, h: 190 }, back: { x: 120, y: 20, w: 160, h: 190 } },
  shoulder: { front: mirrorBox(L.shoulder), back: L.shoulder },
  // Shoulder → mid-chest on the person's left: axillary nodes, pec edge, lat edge, axillary vessels.
  underarm: { front: mirrorBox(L.underarm) },
  chest: { front: { x: 110, y: 170, w: 180, h: 190 } },
  abdomen: { front: { x: 110, y: 300, w: 180, h: 220 } },
  back: { back: { x: 100, y: 170, w: 200, h: 330 } },
  "arm-elbow": { front: mirrorBox(L.armElbow), back: L.armElbow },
  "wrist-hand": { front: mirrorBox(L.wristHand), back: L.wristHand },
  hip: { front: mirrorBox(L.hip), back: L.hip },
  knee: { front: mirrorBox(L.knee), back: L.knee },
  leg: { front: mirrorBox(L.leg), back: L.leg },
  "ankle-foot": { front: mirrorBox(L.ankleFoot), back: L.ankleFoot },
};

const A = {
  shoulder: { x: 118, y: 210 },
  underarm: { x: 138, y: 256 },
  armElbow: { x: 104, y: 372 },
  wristHand: { x: 84, y: 535 },
  hipFront: { x: 158, y: 482 },
  hipBack: { x: 160, y: 490 },
  knee: { x: 160, y: 712 },
  legFront: { x: 158, y: 810 },
  legBack: { x: 158, y: 800 },
  ankleFoot: { x: 165, y: 945 },
};

/** Marker point per view. Bilateral regions use the person's LEFT side
 *  (viewer's right in the front view, viewer's left in the back view). */
export const REGION_ANCHORS: Record<RegionId, Partial<Record<View, { x: number; y: number }>>> = {
  "head-neck": { front: { x: 200, y: 92 }, back: { x: 200, y: 92 } },
  shoulder: { front: mirrorPt(A.shoulder), back: A.shoulder },
  underarm: { front: mirrorPt(A.underarm) },
  chest: { front: { x: 200, y: 252 } },
  abdomen: { front: { x: 200, y: 405 } },
  back: { back: { x: 200, y: 320 } },
  "arm-elbow": { front: mirrorPt(A.armElbow), back: A.armElbow },
  "wrist-hand": { front: mirrorPt(A.wristHand), back: A.wristHand },
  hip: { front: mirrorPt(A.hipFront), back: A.hipBack },
  knee: { front: mirrorPt(A.knee), back: A.knee },
  leg: { front: mirrorPt(A.legFront), back: A.legBack },
  "ankle-foot": { front: mirrorPt(A.ankleFoot), back: A.ankleFoot },
};

/* ------------------------------------------------------------------ */
/* Hit areas                                                           */
/* ------------------------------------------------------------------ */

export interface HitArea {
  id: RegionId;
  /** Path data, authored on the viewer-left half for bilateral regions. */
  d: string;
  /** Also render a copy mirrored around x = 200 (bilateral region). */
  mirror: boolean;
}

const HIT = {
  headNeck:
    "M200 26C226 26 242 46 241 76C241 100 236 122 222 142C220 160 222 178 230 188L170 188C178 178 180 160 178 142C164 122 159 100 159 76C158 46 174 26 200 26Z",
  chest: "M150 194C175 188 225 188 250 194C262 225 264 290 262 330L138 330C136 290 138 225 150 194Z",
  abdomen: "M138 330L262 330C262 370 268 410 276 450C250 446 225 448 200 452C175 448 150 446 124 450C132 410 138 370 138 330Z",
  back: "M140 194C175 184 225 184 260 194C262 260 262 340 264 400C266 420 268 440 270 452C240 438 160 438 130 452C132 440 134 420 136 400C138 340 138 260 140 194Z",
  hipFront: "M124 450C150 446 175 448 200 452L200 510C185 525 160 535 124 530C118 505 118 475 124 450Z",
  hipBack: "M130 452C160 438 185 440 200 446L200 536C180 546 150 543 124 530C118 505 120 476 130 452Z",
  leg:
    "M122 530C145 536 175 530 198 516C196 580 190 640 186 680L136 680C130 630 122 580 122 530Z" +
    "M136 745L186 745C190 800 184 870 182 915L148 915C142 870 132 800 136 745Z",
  armElbow: "M96 246L128 262C124 300 120 340 118 380C112 410 104 440 100 466L74 466C78 430 84 400 86 378C90 330 92 290 96 246Z",
  wristHand: "M74 466L100 466C100 510 98 560 96 594C86 604 70 602 64 590C56 560 58 520 74 466Z",
  knee: ellipsePath(161, 712, 27, 33),
  ankleFoot: "M148 915L182 915C186 940 190 965 186 982L138 982C136 960 144 940 148 915Z",
  shoulder: ellipsePath(120, 213, 28, 27),
  underarm: ellipsePath(139, 256, 15, 22),
};

/** Hit areas per view, in paint order (larger first, smaller on top). */
export const HIT_AREAS: Record<View, HitArea[]> = {
  front: [
    { id: "head-neck", d: HIT.headNeck, mirror: false },
    { id: "chest", d: HIT.chest, mirror: false },
    { id: "abdomen", d: HIT.abdomen, mirror: false },
    { id: "hip", d: HIT.hipFront, mirror: true },
    { id: "leg", d: HIT.leg, mirror: true },
    { id: "arm-elbow", d: HIT.armElbow, mirror: true },
    { id: "knee", d: HIT.knee, mirror: true },
    { id: "ankle-foot", d: HIT.ankleFoot, mirror: true },
    { id: "wrist-hand", d: HIT.wristHand, mirror: true },
    { id: "shoulder", d: HIT.shoulder, mirror: true },
    { id: "underarm", d: HIT.underarm, mirror: true },
  ],
  back: [
    { id: "head-neck", d: HIT.headNeck, mirror: false },
    { id: "back", d: HIT.back, mirror: false },
    { id: "hip", d: HIT.hipBack, mirror: true },
    { id: "leg", d: HIT.leg, mirror: true },
    { id: "arm-elbow", d: HIT.armElbow, mirror: true },
    { id: "knee", d: HIT.knee, mirror: true },
    { id: "ankle-foot", d: HIT.ankleFoot, mirror: true },
    { id: "wrist-hand", d: HIT.wristHand, mirror: true },
    { id: "shoulder", d: HIT.shoulder, mirror: true },
  ],
};
