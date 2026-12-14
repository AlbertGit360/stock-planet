import "server-only";
import { cacheLife } from "next/cache";
import { cg } from "./coingecko";

export interface StockRow {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  price: number;
  marketCap: number;
  volume24h: number;
  change24h: number | null;
  change7d: number | null;
  change30d: number | null;
  athChangePct: number | null;
}

export interface StockDetail extends StockRow {
  mint: string | null; // Solana token address
  description: string;
  homepage: string | null;
  ath: number | null;
  athDate: string | null;
  high24h: number | null;
  low24h: number | null;
  supply: number | null;
  change1y: number | null;
}

export interface PoolMoon {
  address: string;
  name: string;
  dex: string;
  liquidity: number;
  volume24h: number;
}

export interface NewsItem {
  title: string;
  url: string;
  source: string;
  postedAt: string;
  image: string | null;
}

const n = (v: unknown) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : null;
};
const https = (v: unknown) => (typeof v === "string" && v.startsWith("https://") ? v : null);

/** xStocks: tokenized stocks that live on Solana (and other chains), from the CoinGecko xstocks-ecosystem category. */
export async function listStocks(): Promise<StockRow[]> {
  "use cache";
  cacheLife("minutes");
  const r = await cg<Record<string, unknown>[]>("/coins/markets", {
    vs_currency: "usd",
    category: "xstocks-ecosystem",
    order: "market_cap_desc",
    per_page: 250,
    price_change_percentage: "24h,7d,30d",
  });
  return r
    .map((x) => ({
      id: String(x.id),
      symbol: String(x.symbol ?? "").toUpperCase(),
      name: String(x.name ?? ""),
      image: https(x.image),
      price: n(x.current_price) ?? 0,
      marketCap: n(x.market_cap) ?? 0,
      volume24h: n(x.total_volume) ?? 0,
      change24h: n(x.price_change_percentage_24h_in_currency ?? x.price_change_percentage_24h),
      change7d: n(x.price_change_percentage_7d_in_currency),
      change30d: n(x.price_change_percentage_30d_in_currency),
      athChangePct: n(x.ath_change_percentage),
    }))
    .filter((x) => x.price > 0);
}

export async function getStock(id: string): Promise<StockDetail> {
  "use cache";
  cacheLife("minutes");
  const c = await cg<Record<string, any>>(`/coins/${encodeURIComponent(id)}`, { // eslint-disable-line @typescript-eslint/no-explicit-any
    localization: false,
    tickers: false,
    community_data: false,
    developer_data: false,
  });
  const m = c.market_data ?? {};
  const mint = typeof c.platforms?.solana === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(c.platforms.solana) ? c.platforms.solana : null;
  return {
    id: c.id,
    symbol: String(c.symbol ?? "").toUpperCase(),
    name: String(c.name ?? ""),
    image: https(c.image?.large),
    price: n(m.current_price?.usd) ?? 0,
    marketCap: n(m.market_cap?.usd) ?? 0,
    volume24h: n(m.total_volume?.usd) ?? 0,
    change24h: n(m.price_change_percentage_24h),
    change7d: n(m.price_change_percentage_7d),
    change30d: n(m.price_change_percentage_30d),
    change1y: n(m.price_change_percentage_1y),
    athChangePct: n(m.ath_change_percentage?.usd),
    ath: n(m.ath?.usd),
    athDate: typeof m.ath_date?.usd === "string" ? m.ath_date.usd : null,
    high24h: n(m.high_24h?.usd),
    low24h: n(m.low_24h?.usd),
    supply: n(m.circulating_supply),
    mint,
    description: String(c.description?.en ?? "").replace(/<[^>]+>/g, "").slice(0, 1200),
    homepage: https(c.links?.homepage?.[0]),
  };
}

/** Daily-ish price points for the last `days` days, oldest first. */
export async function priceHistory(id: string, days = 90): Promise<[number, number][]> {
  "use cache";
  cacheLife("hours");
  const r = await cg<{ prices: [number, number][] }>(`/coins/${encodeURIComponent(id)}/market_chart`, { vs_currency: "usd", days });
  return r.prices.filter((p) => Number.isFinite(p[1]));
}

/** Solana pools that trade the token: they become the planet's moons. */
export async function solanaPools(mint: string): Promise<PoolMoon[]> {
  "use cache";
  cacheLife("minutes");
  const r = await cg<{ data: { attributes: Record<string, any>; relationships?: Record<string, { data?: { id: string } }> }[] }>( // eslint-disable-line @typescript-eslint/no-explicit-any
    `/onchain/networks/solana/tokens/${mint}/pools`,
    { sort: "h24_volume_usd_liquidity_desc" },
  );
  return r.data
    .map((p) => ({
      address: String(p.attributes.address),
      name: String(p.attributes.name),
      dex: p.relationships?.dex?.data?.id ?? "",
      liquidity: n(p.attributes.reserve_in_usd) ?? 0,
      volume24h: n(p.attributes.volume_usd?.h24) ?? 0,
    }))
    .filter((p) => p.liquidity > 1000)
    .slice(0, 8);
}

export async function news(coinIds: string[]): Promise<NewsItem[]> {
  "use cache";
  cacheLife("minutes");
  const lists = await Promise.all(
    coinIds.map((id) => cg<Record<string, unknown>[]>("/news", { coin_id: id }).catch(() => [] as Record<string, unknown>[])),
  );
  const seen = new Set<string>();
  return lists
    .flat()
    .filter((x) => https(x.url) && !seen.has(String(x.url)) && seen.add(String(x.url)))
    .map((x) => ({
      title: String(x.title ?? ""),
      url: String(x.url),
      source: String(x.source_name ?? ""),
      postedAt: String(x.posted_at ?? ""),
      image: https(x.image),
    }))
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
    .slice(0, 8);
}
