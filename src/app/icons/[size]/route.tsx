import { ImageResponse } from "next/og";

export const dynamic = "force-static";
export function generateStaticParams() { return [{ size: "192" }, { size: "512" }]; }

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const s = size === "512" ? 512 : 192;
  return new ImageResponse(
    (
      <div style={{ width: s, height: s, background: "#173B34", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={s * 0.78} height={s * 0.78} viewBox="0 0 64 64">
          <path d="M14 45.5c5.5-2.4 11.6-3.6 18-3.6s12.5 1.2 18 3.6" fill="none" stroke="#7FA08A" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 43V27.5" stroke="#F7F6EF" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M32 30.5c-1.2-6.6-6.4-10.6-13.6-10.4.2 7.4 5.4 11.7 13.6 10.4Z" fill="#A9C3AF" />
          <path d="M32 27.5c.9-7.6 6.8-12.6 15-12.5-.1 8.4-6.2 13.4-15 12.5Z" fill="#E4EFE7" />
          <path d="M32 27.5c3-3.6 6.7-6.5 11-8.7" fill="none" stroke="#7FA08A" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="32" cy="46.5" r="2.2" fill="#C77B65" />
        </svg>
      </div>
    ),
    { width: s, height: s },
  );
}
