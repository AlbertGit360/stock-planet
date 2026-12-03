import { cg } from "@/lib/coingecko";
import { CoinGeckoAttribution } from "@/components/CoinGeckoAttribution";

async function solPrice(): Promise<number | null> {
  try {
    const r = await cg<{ solana?: { usd?: number } }>("/simple/price", { ids: "solana", vs_currencies: "usd" });
    return r.solana?.usd ?? null;
  } catch {
    return null;
  }
}

export default async function Home() {
  const price = await solPrice();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-3xl font-semibold">Stock Planet</h1>
      <p className="max-w-xl opacity-80">A tokenized stock on Solana as a 3D planet: price, metrics and news explained for beginners, with a one-click Jupiter swap.</p>
      <p className="font-mono">SOL: {price === null ? "no data (set COINGECKO_API_KEY)" : `$${price}`}</p>
      <CoinGeckoAttribution />
    </main>
  );
}
