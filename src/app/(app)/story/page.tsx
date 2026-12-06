import { redirect } from "next/navigation";

// The story list now lives in the Health Garden (which also offers a plain list view).
export default function StoryList() {
  redirect("/garden");
}
