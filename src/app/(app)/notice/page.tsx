import type { Metadata } from "next";
import { NoticeFlow } from "@/components/notice/NoticeFlow";
import { Companion } from "@/components/companion/Companion";
import { getSession } from "@/lib/server/session";
import { getBundle, listConcerns } from "@/lib/server/repo";
import { storyContext } from "@/lib/companion/context";
import { REGION_IDS, type RegionId } from "@/lib/anatomy-types";

export const metadata: Metadata = { title: "Tell me what's happening" };

export default async function NoticePage({ searchParams }: { searchParams: Promise<{ region?: string; mode?: string; story?: string; q?: string }> }) {
  const sp = await searchParams;
  const s = await getSession();
  const region = REGION_IDS.includes(sp.region as RegionId) ? (sp.region as RegionId) : null;
  if (sp.mode === "manual") return <NoticeFlow signedIn={!!s} initialRegion={region} />;
  const stories = s ? listConcerns(s.profile.id).map((c) => ({ id: c.id, title: c.title, region: c.region })) : [];
  const story = s && sp.story && stories.some((x) => x.id === sp.story) ? sp.story : null;
  const memory = s && story ? storyContext(getBundle(s.profile.id, story)).memory : [];
  const q = typeof sp.q === "string" ? sp.q.slice(0, 300) : null;
  return <Companion signedIn={!!s} stories={stories} initialStory={story} initialMemory={memory} initialText={q} />;
}
