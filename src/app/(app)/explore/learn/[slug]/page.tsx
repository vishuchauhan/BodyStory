import { notFound } from "next/navigation";
import { EDU_STORIES } from "@/lib/content/stories";
import { StoryPlayer } from "@/components/learn/StoryPlayer";

export function generateStaticParams() { return EDU_STORIES.map((s) => ({ slug: s.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = EDU_STORIES.find((x) => x.slug === slug);
  return { title: s?.title ?? "Story" };
}

export default async function LearnStory({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = EDU_STORIES.find((x) => x.slug === slug);
  if (!story) notFound();
  return <StoryPlayer story={story} />;
}
