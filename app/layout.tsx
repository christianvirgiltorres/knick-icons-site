import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { manifest } from "@/lib/data";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-face", display: "swap", weight: ["400", "500"] });

const description = `Customize the ink, bloom and size of ${manifest.ember.length} Bloom SVG icons or explore ${manifest.icons.length} Glass icons.`;

export const metadata: Metadata = {
  metadataBase: new URL("https://knick-icons.vercel.app"),
  title: "Knick — Bloom and Glass icons",
  description,
  openGraph: { title: "Knick — Bloom and Glass icons", description, type: "website" },
  twitter: { card: "summary", title: "Knick — Bloom and Glass icons", description, creator: "@mindofvirgil" },
  icons: { icon: "/ember/star.svg" },
};

export const viewport: Viewport = { themeColor: "#eeedeb", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body>
        <a className="skip" href="#icons">Skip to icons</a>
        {children}
      </body>
    </html>
  );
}
