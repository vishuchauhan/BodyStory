// Original botanical SVG plants for the Health Garden. Same pot and footprint for every plant:
// growth shows how much is documented — never urgency, health or recovery. Plants never wilt.
import type { GrowthStage, PlantVariant } from "@/lib/engine/garden";

const GREEN = { deep: "#2A5148", mid: "#7FA08A", light: "#A9C3AF", pale: "#E4EFE7" };
const BLOOM: Record<PlantVariant, { petal: string; centre: string }> = {
  leafy: { petal: "#F1C9B8", centre: "#C77B65" },
  fern: { petal: "#E4EFE7", centre: "#7FA08A" },
  tulip: { petal: "#E39A82", centre: "#C77B65" },
  daisy: { petal: "#FBFAF5", centre: "#D9A441" },
};

/** Rounds SVG numbers so server and browser render identical markup (trig results can differ in the last digit). */
const r2 = (n: number) => Math.round(n * 100) / 100;

/** An almond leaf whose base sits at (0,0), pointing up, then rotated/placed. */
function Leaf({ x, y, angle, len, width, fill, vein = true }: { x: number; y: number; angle: number; len: number; width: number; fill: string; vein?: boolean }) {
  const w = r2(len * width);
  len = r2(len);
  return (
    <g transform={`translate(${r2(x)} ${r2(y)}) rotate(${r2(angle)})`}>
      <path d={`M0 0 C ${w} ${r2(-len * 0.25)}, ${r2(w * 0.8)} ${r2(-len * 0.8)}, 0 ${-len} C ${r2(-w * 0.8)} ${r2(-len * 0.8)}, ${-w} ${r2(-len * 0.25)}, 0 0 Z`} fill={fill} />
      {vein && <path d={`M0 -2 L0 ${r2(-len * 0.85)}`} stroke={GREEN.deep} strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" />}
    </g>
  );
}

function Frond({ x, y, angle, len }: { x: number; y: number; angle: number; len: number }) {
  const pinnae = Math.round(len / 7);
  return (
    <g transform={`translate(${r2(x)} ${r2(y)}) rotate(${r2(angle)})`}>
      <path d={`M0 0 Q ${r2(len * 0.12)} ${r2(-len * 0.5)} 0 ${r2(-len)}`} stroke={GREEN.mid} strokeWidth="2" fill="none" strokeLinecap="round" />
      {Array.from({ length: pinnae }, (_, i) => {
        const t = (i + 1) / (pinnae + 1), py = -len * t, l = (1 - t * 0.7) * len * 0.28;
        return (
          <g key={i}>
            <Leaf x={len * 0.06 * Math.sin(t * Math.PI)} y={py} angle={62} len={l} width={0.32} fill={GREEN.mid} vein={false} />
            <Leaf x={len * 0.06 * Math.sin(t * Math.PI)} y={py} angle={-62} len={l} width={0.32} fill={GREEN.light} vein={false} />
          </g>
        );
      })}
    </g>
  );
}

function Flower({ variant, x, y }: { variant: PlantVariant; x: number; y: number }) {
  const c = BLOOM[variant];
  if (variant === "tulip") {
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d="M-11 0 C-13 -10 -9 -20 -6 -22 L-3 -14 L0 -24 L3 -14 L6 -22 C9 -20 13 -10 11 0 C7 5 -7 5 -11 0 Z" fill={c.petal} />
        <path d="M-4 1 C-3 -8 3 -8 4 1" fill={c.centre} opacity="0.35" />
      </g>
    );
  }
  const petals = variant === "daisy" ? 12 : 6;
  const len = variant === "daisy" ? 13 : 11;
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: petals }, (_, i) => (
        <ellipse key={i} cx="0" cy={-len / 2 - 2} rx={variant === "daisy" ? 2.6 : 4.6} ry={len / 2} fill={c.petal} stroke={GREEN.deep} strokeOpacity="0.12" transform={`rotate(${(360 / petals) * i})`} />
      ))}
      <circle r={variant === "daisy" ? 5 : 4.5} fill={c.centre} />
    </g>
  );
}

const STEM = { 1: 26, 2: 52, 3: 78, 4: 92 } as const;

export function Plant({ variant, stage, className, label }: { variant: PlantVariant; stage: GrowthStage; className?: string; label?: string }) {
  const base = 150; // soil line
  const h = STEM[stage];
  const top = base - h;
  const leafLen = 20 + stage * 7;
  // leaf pairs along the stem, spaced by stage
  const pairs = stage === 1 ? 0 : stage === 2 ? 1 : stage === 3 ? 2 : 3;
  return (
    <svg viewBox="0 0 160 190" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <ellipse cx="80" cy="184" rx="44" ry="4" fill="#202B28" opacity="0.08" />
      <g className="plant-sway" style={{ transformOrigin: `80px ${base}px` }}>
        {variant === "fern" ? (
          <>
            {stage === 1 && <><Leaf x={80} y={base} angle={-35} len={18} width={0.5} fill={GREEN.light} /><Leaf x={80} y={base} angle={35} len={18} width={0.5} fill={GREEN.mid} /></>}
            {stage >= 2 && <Frond x={80} y={base} angle={-28} len={h * 0.9} />}
            {stage >= 2 && <Frond x={80} y={base} angle={26} len={h * 0.85} />}
            {stage >= 3 && <Frond x={80} y={base} angle={-6} len={h} />}
            {stage >= 3 && <Frond x={80} y={base} angle={-50} len={h * 0.65} />}
            {stage >= 4 && <Frond x={80} y={base} angle={48} len={h * 0.7} />}
            {stage >= 4 && <Flower variant="fern" x={80} y={top - 4} />}
          </>
        ) : (
          <>
            <path d={`M80 ${base} C ${variant === "tulip" ? 80 : 77} ${base - h * 0.4}, ${variant === "tulip" ? 80 : 83} ${base - h * 0.7}, 80 ${top}`} stroke={GREEN.mid} strokeWidth={stage >= 3 ? 3.4 : 2.6} fill="none" strokeLinecap="round" />
            {/* cotyledons */}
            <Leaf x={80} y={top + 2} angle={-58} len={stage === 1 ? 24 : 16} width={0.55} fill={GREEN.light} />
            <Leaf x={80} y={top + 2} angle={58} len={stage === 1 ? 24 : 16} width={0.55} fill={GREEN.mid} />
            {Array.from({ length: pairs }, (_, i) => {
              const y = base - h * (0.28 + i * 0.22);
              const shape = variant === "tulip" ? { width: 0.22, len: leafLen * 1.5 } : variant === "daisy" ? { width: 0.6, len: leafLen * 0.8 } : { width: 0.5, len: leafLen };
              return (
                <g key={i}>
                  <Leaf x={80} y={y} angle={variant === "tulip" ? -22 : -52 + i * 6} len={shape.len} width={shape.width} fill={i % 2 ? GREEN.light : GREEN.mid} />
                  <Leaf x={80} y={y - 6} angle={variant === "tulip" ? 22 : 52 - i * 6} len={shape.len * 0.95} width={shape.width} fill={i % 2 ? GREEN.mid : GREEN.light} />
                </g>
              );
            })}
            {stage >= 4 && <Flower variant={variant} x={80} y={top - 6} />}
            {stage === 3 && variant !== "leafy" && <circle cx="80" cy={top - 3} r="4" fill={BLOOM[variant].petal} stroke={GREEN.mid} strokeWidth="1.5" />}
          </>
        )}
      </g>
      {/* pot — identical for every plant */}
      <path d="M48 150 H112 L105 182 H55 Z" fill="#C77B65" />
      <rect x="44" y="144" width="72" height="10" rx="3" fill="#A85F4A" />
      <path d="M50 148 Q80 141 110 148" stroke="#5C3A2E" strokeOpacity="0.35" strokeWidth="3" fill="none" />
    </svg>
  );
}
