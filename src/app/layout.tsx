import type { Metadata, Viewport } from "next";
import { Nunito_Sans, Fraunces, Caveat } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store/provider";

const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap" });

export const metadata: Metadata = {
  title: "Nanaven — A little place for everything worth keeping",
  description: "Nanaven is a cozy private scrapbook for picture collections, creative canvases, and expressive profiles.",
};

export const viewport: Viewport = {
  themeColor: "#f4ece0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${nunito.variable} ${fraunces.variable} ${caveat.variable}`}>
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
