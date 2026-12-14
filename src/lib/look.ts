// How the numbers shape a planet. Pure, shared by the 3D scene, the CSS planets and the legend.

export interface LookInput {
  id: string;
  marketCap: number;
  volume24h: number;
  change24h: number | null;
  athChangePct: number | null;
  volatilityPct: number | null; // daily, from price history
  moons: { liquidity: number; volume24h: number }[];
}

export interface Look {
  radius: number; // 0.6–1.0
  spin: number; // radians per second
  hue: number; // 0 red … 50 yellow … 130 green
  clouds: number; // 0–0.8 opacity
  ring: number; // 0 = no ring, else 0.3–1 brightness
  moons: { size: number; distance: number; speed: number }[];
  seed: number;
}

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const logPos = (v: number, lo: number, hi: number) => (v <= 0 ? 0 : clamp((Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))));

export function look(s: LookInput): Look {
  const turnover = s.marketCap > 0 ? s.volume24h / s.marketCap : 0;
  const ch = s.change24h ?? 0;
  let seed = 0;
  for (const c of s.id) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  return {
    radius: 0.6 + 0.4 * logPos(s.marketCap, 1e5, 1e9),
    spin: 0.05 + 1.4 * logPos(turnover, 0.005, 2),
    hue: 50 + clamp(ch / 5, -1, 1) * (ch >= 0 ? 80 : 50),
    clouds: s.volatilityPct === null ? 0.2 : 0.8 * logPos(s.volatilityPct, 0.5, 6),
    // only planets close to their record wear a ring, brighter the closer they are
    ring: s.athChangePct === null || s.athChangePct < -15 ? 0 : 0.3 + 0.7 * clamp(1 + s.athChangePct / 15),
    moons: s.moons.map((m, i) => ({
      size: 0.04 + 0.1 * logPos(m.liquidity, 1e3, 5e6),
      distance: 1.9 + i * 0.35,
      speed: 0.1 + 0.9 * logPos(m.volume24h, 1e3, 5e6),
    })),
    seed,
  };
}

/** Daily volatility in % from price points (std. dev. of day-to-day returns). */
export function volatility(prices: [number, number][], days = 30): number | null {
  const p = prices.slice(-days - 1).map((x) => x[1]);
  if (p.length < 8) return null;
  const r = p.slice(1).map((x, i) => Math.log(x / p[i]));
  const m = r.reduce((a, b) => a + b, 0) / r.length;
  return Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / (r.length - 1)) * 100;
}

export const LEGEND: { key: keyof Omit<Look, "seed" | "moons"> | "moons"; title: string; text: string }[] = [
  { key: "radius", title: "Size = market cap", text: "How much of this stock has been turned into tokens, in dollars. Bigger planet, more tokens out there." },
  { key: "spin", title: "Spin = trading activity", text: "24h trading volume compared to market cap. A fast spin means the token changes hands a lot." },
  { key: "hue", title: "Colors and logo = the brand", text: "Taken from the token's logo on CoinGecko: NVIDIA is green, Tesla red, Circle blue." },
  { key: "hue", title: "Glow = today's move", text: "The halo around the planet is green when the price is up over 24 hours, yellow when flat, red when down." },
  { key: "clouds", title: "Clouds = volatility", text: "How much the price usually jumps day to day (last 30 days). Stormy planet, bumpier ride." },
  { key: "ring", title: "Ring = near the top", text: "Only planets within 15% of their all-time high wear a ring, and it gets brighter the closer the price is to the record." },
  { key: "moons", title: "Moons = Solana pools", text: "Each moon is a Solana liquidity pool where you can swap this token. Bigger moon, deeper pool." },
];
