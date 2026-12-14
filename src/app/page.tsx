import Link from "next/link";
import { Suspense } from "react";
import { listStocks } from "@/lib/stocks";
import { look } from "@/lib/look";
import { pct, price, tone, usd } from "@/lib/format";
import { AsciiPlanet } from "@/components/AsciiPlanet";
import { CoinGeckoAttribution } from "@/components/CoinGeckoAttribution";

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-4xl font-bold">Every stock is a planet.</h1>
        <p className="max-w-2xl opacity-75">
          Tokenized stocks (xStocks) let you hold Apple, NVIDIA or Tesla as a token in a Solana wallet and trade it 24/7.
          Pick a planet to see what its numbers mean, in plain words, and swap it with Jupiter.
        </p>
      </section>
      <Suspense fallback={<p className="opacity-60">Charting the galaxy with CoinGecko data…</p>}>
        <Galaxy />
      </Suspense>
    </div>
  );
}

async function Galaxy() {
  const stocks = await listStocks().catch(() => []);
  if (!stocks.length) return <p className="text-rose-400">CoinGecko did not answer. Try again in a moment.</p>;
  return (
    <>
      <div className="flex items-center justify-between text-xs">
        <span className="opacity-60">Drag a planet to spin it. Its colors and logo come from the token, its halo from today&apos;s move.</span>
        <CoinGeckoAttribution />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stocks.map((s) => (
          <Link key={s.id} href={`/s/${s.id}`} className="card block text-center transition hover:border-indigo-400/60">
            <AsciiPlanet look={look({ ...s, volatilityPct: null, moons: [] })} image={s.image} className="h-44" label={`${s.symbol} planet`} />
            <div className="font-semibold">{s.symbol}</div>
            <div className="truncate text-xs opacity-60">{s.name.replace(/ xStock$/i, "")}</div>
            <div className="mt-1 font-mono text-sm">
              {price(s.price)} <span className={tone(s.change24h)}>{pct(s.change24h)}</span>
            </div>
            <div className="text-xs opacity-50">mcap {usd(s.marketCap)}</div>
          </Link>
        ))}
      </div>
    </>
  );
}
