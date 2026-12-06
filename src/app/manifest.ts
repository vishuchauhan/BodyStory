import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BodyStory",
    short_name: "BodyStory",
    description: "Understand your body. Remember your care. Carry your story forward.",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    background_color: "#F7F6EF",
    theme_color: "#173B34",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
