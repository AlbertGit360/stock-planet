import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import { CoinGeckoAttribution } from "@/components/CoinGeckoAttribution";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Stock Planet",
  description:
    "A tokenized stock on Solana as a 3D planet: price, metrics and news explained for beginners, with a one-click Jupiter swap.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <Script src="https://plugin.jup.ag/plugin-v1.js" strategy="beforeInteractive" data-preload defer />
      </head>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-white/10">
          <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
            <Link href="/" className="text-lg font-semibold">
              🪐 Stock Planet
            </Link>
            <span className="text-sm opacity-60">tokenized stocks on Solana, explained</span>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs opacity-80">
            <span>Education, not financial advice. Tokenized stocks are not the shares themselves.</span>
            <CoinGeckoAttribution />
          </div>
        </footer>
      </body>
    </html>
  );
}
