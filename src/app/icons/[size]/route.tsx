import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export function generateStaticParams() { return [{ size: "192" }, { size: "512" }]; }

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const s = size === "512" ? 512 : 192;
  return new ImageResponse(
    (
      <div style={{ width: s, height: s, background: "#173B34", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={s * 0.62} height={s * 0.62} viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="27" fill="none" stroke="#A9C3AF" strokeWidth="2.5" />
          <path d="M32 12c-7 9-7 31 0 40M32 12c7 9 7 31 0 40" fill="none" stroke="#F7F6EF" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="32" r="4.5" fill="#C77B65" />
        </svg>
      </div>
    ),
    { width: s, height: s },
  );
}
