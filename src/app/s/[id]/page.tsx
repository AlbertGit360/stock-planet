import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getStock, news, priceHistory, solanaPools } from "@/lib/stocks";
import { LEGEND, look, volatility } from "@/lib/look";
import { pct, price, tone, usd } from "@/lib/format";
import { AsciiPlanet } from "@/components/AsciiPlanet";
import { PriceChart } from "@/components/PriceChart";
import { JupiterSwap } from "@/components/JupiterSwap";
import { CoinGeckoAttribution } from "@/components/CoinGeckoAttribution";

export default function StockPage(props: PageProps<"/s/[id]">) {
  return (
    <Suspense fallback={<p className="opacity-60">Approaching the planet…</p>}>
      <Stock params={props.params} />
    </Suspense>
  );
}

async function Stock({ params }: { params: PageProps<"/s/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[a-z0-9-]{2,80}$/.test(id)) notFound();
  const s = await getStock(id).catch(() => null);
  if (!s) notFound();
  const [hist, pools, items] = await Promise.all([
    priceHistory(id).catch(() => [] as [number, number][]),
    s.mint ? solanaPools(s.mint).catch(() => []) : Promise.resolve([]),
    news([id]).catch(() => []),
  ]);
  const vol = volatility(hist);
  const lk = look({ ...s, volatilityPct: vol, moons: pools });
  const ticker = s.symbol.replace(/X$/, "");
  const name = s.name.replace(/ xStock$/i, "");
  const liquidity = pools.reduce((a, p) => a + p.liquidity, 0);

  const facts: [string, string, string][] = [
    ["Price", price(s.price), `What one ${s.symbol} token costs right now. It is designed to follow one ${ticker} share.`],
    ["24h change", pct(s.change24h), "How much the price moved since this time yesterday."],
    ["30 days", pct(s.change30d), "The move over the last month: a calmer view than one day."],
    ["Market cap", usd(s.marketCap), `The dollar value of all ${s.symbol} tokens in circulation, not of ${name} the company.`],
    ["Volume 24h", usd(s.volume24h), "How much was traded in the last day across all markets. More volume, easier to buy and sell."],
    ["From all-time high", pct(s.athChangePct), `How far the price is below the highest it ever reached (${s.ath ? price(s.ath) : "—"}).`],
    ["Daily swings", vol === null ? "—" : `±${vol.toFixed(1)}%`, "A typical day-to-day move over the last 30 days."],
    ["Solana pool liquidity", usd(liquidity), "Money sitting in Solana pools for this token. Deeper pools mean a better price when you swap."],
  ];

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm opacity-60 hover:opacity-100">
        ← all planets
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="card relative overflow-hidden p-0">
          <div className="absolute left-4 top-4 z-10">
            <div className="text-sm opacity-60">{s.symbol}</div>
            <h1 className="text-3xl font-bold">{name}</h1>
            <div className="font-mono text-2xl">
              {price(s.price)} <span className={`text-lg ${tone(s.change24h)}`}>{pct(s.change24h)}</span>
            </div>
          </div>
          <div className="absolute bottom-3 right-4 z-10 text-xs opacity-60">drag to rotate · scroll to zoom</div>
          <AsciiPlanet look={lk} image={s.image} size="hero" className="h-[460px]" label={`${s.symbol} planet`} />
        </div>
        <div className="card space-y-3">
          <div className="text-sm font-semibold">Why does it look like this?</div>
          {LEGEND.map((l) => (
            <div key={l.title}>
              <div className="text-sm">{l.title}</div>
              <div className="text-xs opacity-60">{l.text}</div>
            </div>
          ))}
          <CoinGeckoAttribution />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-6">
          <section className="card space-y-2">
            <h2 className="text-xl font-semibold">New here? What is {s.symbol}?</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm opacity-85">
              <li>
                {s.symbol} is a <b>token on Solana</b> that tracks one share of {name} ({ticker}). The issuer says each token is backed
                1:1 by a real share it holds.
              </li>
              <li>You keep it in a normal Solana wallet and can trade it at any hour, even when the stock market is closed.</li>
              <li>
                You own the token, not the share: no shareholder vote, and when the stock exchange is closed the token price can drift
                from the share price.
              </li>
              <li>You buy it by swapping USDC or SOL for it on a Solana exchange, as shown on the right.</li>
            </ul>
          </section>

          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {facts.map(([k, v, why]) => (
              <div key={k} className="card p-3" title={why}>
                <div className="text-xs opacity-60">{k}</div>
                <div className="font-mono text-lg">{v}</div>
                <div className="mt-1 text-[11px] leading-snug opacity-50">{why}</div>
              </div>
            ))}
          </section>

          <section className="card">
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-semibold">Price, last 90 days</span>
              <CoinGeckoAttribution />
            </div>
            <PriceChart points={hist} />
          </section>

          <section className="card space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-semibold">Moons: where it trades on Solana</span>
              <CoinGeckoAttribution />
            </div>
            {pools.length ? (
              <table className="w-full text-sm">
                <tbody>
                  {pools.map((p) => (
                    <tr key={p.address} className="border-t border-white/5">
                      <td className="py-1">{p.name}</td>
                      <td className="opacity-60">{p.dex}</td>
                      <td className="text-right font-mono">{usd(p.liquidity)}</td>
                      <td className="text-right font-mono opacity-70">vol {usd(p.volume24h)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-sm opacity-60">No Solana pools found for this token.</p>
            )}
          </section>

          <section className="card space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-semibold">News</span>
              <CoinGeckoAttribution />
            </div>
            {items.length ? (
              items.map((n) => (
                <a key={n.url} href={n.url} target="_blank" rel="noopener noreferrer" className="block rounded-lg p-2 hover:bg-white/5">
                  <div className="text-sm">{n.title}</div>
                  <div className="text-xs opacity-50">
                    {n.source} · {n.postedAt ? new Date(n.postedAt).toLocaleDateString() : ""}
                  </div>
                </a>
              ))
            ) : (
              <p className="text-sm opacity-60">No recent news for {s.symbol}.</p>
            )}
          </section>
        </div>

        <aside className="space-y-2">
          <h2 className="text-xl font-semibold">Swap {s.symbol}</h2>
          {s.mint ? <JupiterSwap mint={s.mint} symbol={s.symbol} /> : <p className="opacity-60">This token has no Solana address on CoinGecko.</p>}
        </aside>
      </div>
    </div>
  );
}
