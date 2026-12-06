// Shared anatomy + education content contracts.
export type RegionId =
  | "head-neck"
  | "shoulder"
  | "underarm"
  | "chest"
  | "abdomen"
  | "back"
  | "arm-elbow"
  | "wrist-hand"
  | "hip"
  | "knee"
  | "leg"
  | "ankle-foot";

export const REGION_IDS: RegionId[] = [
  "head-neck", "shoulder", "underarm", "chest", "abdomen", "back",
  "arm-elbow", "wrist-hand", "hip", "knee", "leg", "ankle-foot",
];

export type LayerId = "skin" | "muscles" | "skeleton" | "lymphatic" | "vessels" | "organs";

export const LAYERS: { id: LayerId; label: string; description: string }[] = [
  { id: "skin", label: "Skin & surface", description: "The outer body, skin and the soft tissue just beneath it." },
  { id: "muscles", label: "Muscles", description: "Major superficial muscles that move and stabilise the body." },
  { id: "skeleton", label: "Skeleton", description: "Bones and joints that give the body its frame." },
  { id: "lymphatic", label: "Lymphatic system", description: "Lymph nodes and vessels that carry lymph fluid and are part of the immune system." },
  { id: "vessels", label: "Blood vessels", description: "Major arteries (carrying blood from the heart) and veins (returning it)." },
  { id: "organs", label: "Organs", description: "Major internal organs." },
];

export type View = "front" | "back";

export interface Structure {
  name: string;
  layer: LayerId;
  /** One or two plain-language sentences on what it does. */
  function: string;
}

export interface RegionQA {
  q: string;
  a: string;
}

export interface RegionContent {
  id: RegionId;
  name: string; // e.g. "Underarm (axilla)"
  shortName: string; // e.g. "Underarm"
  views: View[]; // which views the region is visible in
  summary: string; // 1–2 sentence friendly intro
  structures: Structure[];
  /** Kinds of things people commonly notice here (observations, not diagnoses). */
  commonObservations: string[];
  /** Why the same observation here can have different explanations; uncertainty education. */
  uncertainty: string[];
  /** Practical tips for describing a change in this area to a healthcare professional. */
  communicate: string[];
  /** Reviewed-style, non-alarming guidance on when a change here deserves professional evaluation. */
  careGuidance: string[];
  /** Contextual questions a curious person might ask, with short educational answers. */
  questions: RegionQA[];
  /** Layers most relevant to explore in this region (first = default highlight). */
  focusLayers: LayerId[];
}

/** Bounding box in the BodyFigure SVG coordinate space (viewBox 0 0 400 1000). */
export interface Box { x: number; y: number; w: number; h: number }
