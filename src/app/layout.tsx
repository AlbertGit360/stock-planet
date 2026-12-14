import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Logo } from "@/components/Logo";
import { CoinGeckoAttribution } from "@/components/CoinGeckoAttribution";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Stock Planet",
  description:
    "Tokenized stocks on Solana as ASCII 3D planets in their brand colors: explained for beginners, swappable with Jupiter, and your wallet as a galaxy you can share.",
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
            <Link href="/" aria-label="Stock Planet home">
              <Logo />
            </Link>
            <span className="hidden text-sm opacity-60 md:inline">tokenized stocks on Solana, explained</span>
            <Link href="/my" className="ml-auto rounded-lg border border-indigo-400/40 px-3 py-1 text-sm hover:bg-indigo-500/20">
              My Galaxy
            </Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs opacity-80">
            <span>Education, not financial advice. Tokenized stocks are not the shares themselves.</span>
            <CoinGeckoAttribution withLogo />
          </div>
        </footer>
      </body>
    </html>
  );
}
