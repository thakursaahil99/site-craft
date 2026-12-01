import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { rootUrl } from "@/lib/env";
import "./globals.css";

// Self-hosted variable fonts (from @fontsource-variable): no Google request at build or run time.
const jakarta = localFont({ src: "./fonts/plus-jakarta-sans.woff2", variable: "--font-jakarta", display: "swap", weight: "200 800" });
const bricolage = localFont({ src: "./fonts/bricolage-grotesque.woff2", variable: "--font-bricolage", display: "swap", weight: "200 800" });
// Customer-site fonts (theme.font = serif | rounded). Not preloaded: only some sites use them.
const fraunces = localFont({ src: "./fonts/fraunces.woff2", variable: "--font-fraunces", display: "swap", weight: "100 900", preload: false });
const nunito = localFont({ src: "./fonts/nunito.woff2", variable: "--font-nunito", display: "swap", weight: "200 1000", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(rootUrl()),
  title: { default: "SiteCraft AI — Craft your website with AI, right from your phone", template: "%s · SiteCraft AI" },
  description: "Speak about your business in Hindi or English, add a few photos, and get a beautiful website you can publish and share on WhatsApp in minutes.",
  applicationName: "SiteCraft AI",
  appleWebApp: { capable: true, title: "SiteCraft", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#3B2FDB",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${bricolage.variable} ${fraunces.variable} ${nunito.variable}`}>
      <body>{children}</body>
    </html>
  );
}
