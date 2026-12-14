"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { StockRow } from "@/lib/stocks";
import { look } from "@/lib/look";
import { pct, price, tone, usd } from "@/lib/format";
import { AsciiPlanet } from "@/components/AsciiPlanet";

const SORTS = {
  big: { label: "Biggest", fn: (a: StockRow, b: StockRow) => b.marketCap - a.marketCap },
  up: { label: "Rising today", fn: (a: StockRow, b: StockRow) => (b.change24h ?? -1e9) - (a.change24h ?? -1e9) },
  down: { label: "Falling today", fn: (a: StockRow, b: StockRow) => (a.change24h ?? 1e9) - (b.change24h ?? 1e9) },
  busy: { label: "Most traded", fn: (a: StockRow, b: StockRow) => b.volume24h - a.volume24h },
  top: { label: "Near all-time high", fn: (a: StockRow, b: StockRow) => (b.athChangePct ?? -1e9) - (a.athChangePct ?? -1e9) },
} as const;
type SortKey = keyof typeof SORTS;
const PAGE = 30;

/** The galaxy: search by name or ticker, sort, and show more. Filtering happens in the browser. */
export function GalaxyGrid({ stocks }: { stocks: StockRow[] }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("big");
  const [shown, setShown] = useState(PAGE);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return stocks
      .filter((x) => x.marketCap >= 50_000 || s)
      .filter((x) => !s || x.symbol.toLowerCase().includes(s) || x.name.toLowerCase().includes(s))
      .sort(SORTS[sort].fn);
  }, [stocks, q, sort]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setShown(PAGE);
          }}
          placeholder="Search: Tesla, NVDA, gold…"
          className="min-w-56 flex-1 rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm outline-none focus:border-indigo-400"
        />
        {(Object.keys(SORTS) as SortKey[]).map((k) => (
          <button
            key={k}
            onClick={() => {
              setSort(k);
              setShown(PAGE);
            }}
            className={`rounded-full border px-3 py-1 text-sm ${sort === k ? "border-indigo-400 bg-indigo-500/20" : "border-white/15 opacity-75 hover:opacity-100"}`}
          >
            {SORTS[k].label}
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {list.slice(0, shown).map((s) => (
            <Link key={s.id} href={`/s/${s.id}`} className="card block text-center transition hover:border-indigo-400/60">
              <AsciiPlanet look={look({ ...s, volatilityPct: null, moons: [] })} image={s.image} className="h-44" label={`${s.symbol} planet`} />
              <div className="font-semibold">{s.symbol}</div>
              <div className="truncate text-xs opacity-60">{s.name.replace(/ xStocks?$/i, "")}</div>
              <div className="mt-1 font-mono text-sm">
                {price(s.price)} <span className={tone(s.change24h)}>{pct(s.change24h)}</span>
              </div>
              <div className="text-xs opacity-50">mcap {usd(s.marketCap)}</div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="opacity-60">No planet matches “{q}”.</p>
      )}
      {list.length > shown && (
        <div className="text-center">
          <button onClick={() => setShown((n) => n + PAGE)} className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:bg-white/5">
            Show more planets ({list.length - shown} left)
          </button>
        </div>
      )}
    </div>
  );
}
