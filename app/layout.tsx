import type { Metadata, Viewport } from "next";
import "@fontsource/bungee/400.css";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/700.css";
import "@fontsource/jetbrains-mono/800.css";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "TYPE OR DIE 💀 — Type fast. Or get eaten.",
  description:
    "A chaotic typing survival arcade game. Type words to blast WiFi zombies, angry chickens, corporate bosses and the Final Boss before they eat you.",
  applicationName: "TYPE OR DIE",
  authors: [{ name: "Ahsan Weha", url: "https://ahsan-weha.vercel.app" }],
  creator: "Ahsan Weha",
  keywords: ["typing game", "arcade", "wpm", "typing test", "browser game", "nextjs"],
  openGraph: {
    title: "TYPE OR DIE 💀",
    description: "Type fast. Or get eaten. A funny, chaotic typing survival arcade game.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TYPE OR DIE 💀",
    description: "Type fast. Or get eaten.",
  },
};

export const viewport: Viewport = {
  themeColor: "#07040d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
