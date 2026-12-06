import type { Metadata } from "next";
import { NoticeFlow } from "@/components/notice/NoticeFlow";
import { getSession } from "@/lib/server/session";
import { REGION_IDS, type RegionId } from "@/lib/anatomy-types";

export const metadata: Metadata = { title: "What changed?" };

export default async function NoticePage({ searchParams }: { searchParams: Promise<{ region?: string }> }) {
  const { region } = await searchParams;
  const s = await getSession();
  return <NoticeFlow signedIn={!!s} initialRegion={REGION_IDS.includes(region as RegionId) ? (region as RegionId) : null} />;
}
