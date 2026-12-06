import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Newsreader } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/shell/Providers";

const display = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", style: ["normal", "italic"], display: "swap" });
const sans = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson", display: "swap" });

export const metadata: Metadata = {
  title: { default: "BodyStory — Every change has a story", template: "%s · BodyStory" },
  description: "Understand your body. Remember your care. Carry your story forward.",
  applicationName: "BodyStory",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon.svg", apple: "/icons/192" },
  appleWebApp: { capable: true, title: "BodyStory", statusBarStyle: "default" },
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#173B34", width: "device-width", initialScale: 1 };

// Applies saved text-size / motion preferences before paint (non-sensitive, stored locally).
const prefsScript = `try{var p=JSON.parse(localStorage.getItem('bs-prefs')||'{}');if(p.text)document.documentElement.dataset.text=p.text;if(p.motion)document.documentElement.dataset.motion=p.motion;}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefsScript }} />
      </head>
      <body className="grain">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-forest focus:px-4 focus:py-2 focus:text-ivory">Skip to content</a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
