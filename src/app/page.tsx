import Link from "next/link";
import { Suspense } from "react";
import { listStocks, news, type StockRow } from "@/lib/stocks";
import { look } from "@/lib/look";
import { pct, price, tone, usd } from "@/lib/format";
import { AsciiPlanet } from "@/components/AsciiPlanet";
import { CoinGeckoAttribution } from "@/components/CoinGeckoAttribution";
import { GalaxyGrid } from "./GalaxyGrid";

export default function Home() {
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h1 className="text-4xl font-bold">Every stock is a planet.</h1>
        <p className="max-w-2xl opacity-75">
          Tokenized stocks (xStocks) let you hold Apple, NVIDIA or Tesla as a token in a Solana wallet and trade it 24/7.
          Pick a planet to see what its numbers mean, in plain words, and swap it with Jupiter. Or{" "}
          <Link href="/my" className="underline">
            turn your wallet into a galaxy
          </Link>
          .
        </p>
      </section>
      <Suspense fallback={<p className="opacity-60">Charting the galaxy with CoinGecko data…</p>}>
        <Galaxy />
      </Suspense>
    </div>
  );
}

/** Today's planet: the biggest 24h mover among xStocks with a real market. */
function planetOfTheDay(stocks: StockRow[]) {
  const real = stocks.filter((s) => s.marketCap >= 1_000_000 && s.volume24h >= 50_000 && s.change24h !== null);
  return real.sort((a, b) => Math.abs(b.change24h!) - Math.abs(a.change24h!))[0] ?? null;
}

async function Galaxy() {
  const stocks = await listStocks().catch(() => []);
  if (!stocks.length) return <p className="text-rose-400">CoinGecko did not answer. Try again in a moment.</p>;
  const day = planetOfTheDay(stocks);
  const meteor = day ? (await news([day.id]).catch(() => []))[0] : undefined;
  return (
    <>
      {day && (
        <section className="card grid items-center gap-4 p-0 md:grid-cols-[1.1fr_1fr]">
          <AsciiPlanet look={look({ ...day, volatilityPct: null, moons: [] })} image={day.image} size="hero" className="h-[320px]" label={`${day.symbol} planet`} />
          <div className="space-y-3 p-5 md:pl-0">
            <div className="text-xs font-semibold uppercase tracking-widest text-indigo-300">Planet of the day</div>
            <div>
              <div className="text-3xl font-bold">
                {day.symbol} <span className="text-lg font-normal opacity-60">{day.name.replace(/ xStocks?$/i, "")}</span>
              </div>
              <div className="font-mono text-2xl">
                {price(day.price)} <span className={tone(day.change24h)}>{pct(day.change24h)}</span>
              </div>
            </div>
            <p className="text-sm opacity-80">
              The biggest move of the day among tokenized stocks with a real market: {pct(day.change24h)} in 24 hours, with{" "}
              {usd(day.volume24h)} traded.
              {day.athChangePct !== null && day.athChangePct > -3 ? " It is trading at its all-time high." : ""}
            </p>
            {meteor && (
              <a href={meteor.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-white/10 p-3 text-sm hover:bg-white/5">
                <span className="text-xs opacity-60">☄ Meteorite from the news · {meteor.source}</span>
                <span className="block">{meteor.title}</span>
              </a>
            )}
            <div className="flex items-center justify-between">
              <Link href={`/s/${day.id}`} className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400">
                Visit {day.symbol}
              </Link>
              <CoinGeckoAttribution />
            </div>
          </div>
        </section>
      )}
      <div className="flex items-center justify-between text-xs">
        <span className="opacity-60">Drag a planet to spin it. Its colors and logo come from the token, its halo from today&apos;s move.</span>
        <CoinGeckoAttribution />
      </div>
      <GalaxyGrid stocks={stocks} />
    </>
  );
}
