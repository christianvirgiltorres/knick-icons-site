import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import manifest from "@/generated/manifest.json";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-face", display: "swap", weight: ["400", "500"] });

const description = `${manifest.stats.iconCount} original glass icons on a 24 × 24 grid, as SVG and React components. MIT licensed.`;

export const metadata: Metadata = {
  metadataBase: new URL("https://knick-icons.vercel.app"),
  title: "Knick — glass icons for React and the web",
  description,
  openGraph: { title: "Knick icons", description, type: "website" },
  twitter: { card: "summary", title: "Knick icons", description, creator: "@mindofvirgil" },
  icons: { icon: "/icons/diamond.svg" },
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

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
