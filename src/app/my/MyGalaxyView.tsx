"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type ReactNode } from "react";
import type { Holding } from "@/lib/wallet";
import { pct, price, tone, usd } from "@/lib/format";
import { SolarSystem, type SolarHandle } from "@/components/SolarSystem";

const SITE = "https://stock-planet.vercel.app";

/** The 1200×630 picture people post: the system on the left, the numbers on the right. */
function composeShare(sys: HTMLCanvasElement, holdings: Holding[], total: number, change: number | null, hide: boolean) {
  const W = 1200;
  const H = 630;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const bg = g.createRadialGradient(330, 300, 40, 330, 300, 760);
  bg.addColorStop(0, "#141a3a");
  bg.addColorStop(1, "#05070f");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // the system, cropped to a square-ish window around its centre
  const sw = sys.width;
  const sh = sys.height;
  const box = Math.min(sw, sh * 1.6);
  g.drawImage(sys, (sw - box) / 2, (sh - box / 1.6) / 2, box, box / 1.6, 10, 100, 690, 431);

  const mono = (w: number, px: number) => `${w} ${px}px ui-monospace, Consolas, "Courier New", monospace`;
  g.textBaseline = "top";
  g.fillStyle = "#a5b4fc";
  g.font = mono(600, 18);
  g.fillText("MY STOCK GALAXY", 730, 70);
  g.fillStyle = "#e8ecf8";
  g.font = mono(700, 54);
  g.fillText(hide ? `${holdings.length} planets` : usd(total), 730, 100);
  if (change !== null) {
    g.font = mono(600, 22);
    g.fillStyle = change >= 0 ? "#6ee7b7" : "#fda4af";
    g.fillText(`${pct(change)} today`, 730, 166);
  }
  g.font = mono(500, 22);
  holdings.slice(0, 6).forEach((h, i) => {
    const y = 230 + i * 44;
    g.fillStyle = "#e8ecf8";
    g.fillText(h.symbol, 730, y);
    g.fillStyle = "#94a3b8";
    g.fillText(`${((h.valueUsd / total) * 100).toFixed(1)}%`, 880, y);
    g.fillStyle = (h.change24h ?? 0) >= 0 ? "#6ee7b7" : "#fda4af";
    g.fillText(pct(h.change24h), 1000, y);
  });
  if (holdings.length > 6) {
    g.fillStyle = "#94a3b8";
    g.fillText(`+${holdings.length - 6} more`, 730, 230 + 6 * 44);
  }
  g.font = mono(500, 17);
  g.fillStyle = "#94a3b8";
  g.fillText("stock-planet.vercel.app", 730, 560);
  g.fillText("Data by CoinGecko API · Solana", 730, 584);
  return c;
}

export function MyGalaxyView({ holdings, title, attribution }: { holdings: Holding[]; title: string; attribution: ReactNode }) {
  const sys = useRef<SolarHandle>(null);
  const [hide, setHide] = useState(false);
  const [busy, setBusy] = useState(false);
  const total = holdings.reduce((s, h) => s + h.valueUsd, 0);
  const weighted = holdings.filter((h) => h.change24h !== null);
  const wsum = weighted.reduce((s, h) => s + h.valueUsd, 0);
  const change = wsum ? weighted.reduce((s, h) => s + h.change24h! * h.valueUsd, 0) / wsum : null;
  const bodies = useMemo(
    () => holdings.slice(0, 12).map((h) => ({ id: h.id, symbol: h.symbol, image: h.image, share: total ? h.valueUsd / total : 0, change24h: h.change24h })),
    [holdings, total],
  );
  const best = [...weighted].sort((a, b) => b.change24h! - a.change24h!)[0];

  const makeImage = async () => {
    const cv = sys.current?.canvas();
    if (!cv) return null;
    const pic = composeShare(cv, holdings, total, change, hide);
    return new Promise<Blob | null>((ok) => pic.toBlob(ok, "image/png"));
  };
  const download = async () => {
    setBusy(true);
    const blob = await makeImage();
    setBusy(false);
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "my-stock-galaxy.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const share = async () => {
    const text = `My portfolio as a solar system: ${holdings.length} tokenized stocks on Solana${change === null ? "" : `, ${pct(change)} today`}. Build yours:`;
    const blob = await makeImage();
    const file = blob && new File([blob], "my-stock-galaxy.png", { type: "image/png" });
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text, url: `${SITE}/my` }).catch(() => {});
      return;
    }
    await download();
    window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(`${SITE}/my`)}`, "_blank", "noopener");
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="card">
          <div className="text-xs opacity-60">{title}</div>
          <div className="font-mono text-2xl">{hide ? "•••••" : usd(total)}</div>
          <div className="text-xs opacity-60">at CoinGecko prices</div>
        </div>
        <div className="card">
          <div className="text-xs opacity-60">Today</div>
          <div className={`font-mono text-2xl ${tone(change)}`}>{pct(change)}</div>
          <div className="text-xs opacity-60">value-weighted 24h move</div>
        </div>
        <div className="card">
          <div className="text-xs opacity-60">Planets</div>
          <div className="font-mono text-2xl">{holdings.length}</div>
          <div className="text-xs opacity-60">biggest: {holdings[0].symbol}</div>
        </div>
        <div className="card">
          <div className="text-xs opacity-60">Best today</div>
          <div className={`font-mono text-2xl ${tone(best?.change24h)}`}>{best ? best.symbol : "—"}</div>
          <div className="text-xs opacity-60">{best ? pct(best.change24h) : ""}</div>
        </div>
      </div>

      <div className="card relative overflow-hidden p-0">
        <SolarSystem ref={sys} bodies={bodies} className="h-[480px]" />
        <div className="pointer-events-none absolute bottom-3 left-4 text-xs opacity-60">
          sun = your portfolio · planet size = how much you hold · drag to turn and tilt
        </div>
        <div className="absolute right-4 top-4 flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-1 rounded-lg bg-black/40 px-2 py-1">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> hide amounts
          </label>
          <button onClick={download} disabled={busy} className="rounded-lg border border-white/15 bg-black/40 px-3 py-1 hover:bg-white/10">
            Download image
          </button>
          <button onClick={share} className="rounded-lg bg-indigo-500 px-3 py-1 font-semibold text-white hover:bg-indigo-400">
            Share on X
          </button>
        </div>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="text-left text-xs opacity-60">
            <tr>
              <th className="p-3">Planet</th>
              <th className="p-3 text-right">Holds</th>
              <th className="p-3 text-right">Price</th>
              <th className="p-3 text-right">24h</th>
              <th className="p-3 text-right">Value</th>
              <th className="p-3 text-right">Share</th>
            </tr>
          </thead>
          <tbody>
            {holdings.map((h) => (
              <tr key={h.id} className="border-t border-white/5">
                <td className="p-3">
                  <Link href={`/s/${h.id}`} className="flex items-center gap-2 hover:underline">
                    {h.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={h.image} alt="" className="h-6 w-6 rounded-full" />
                    )}
                    <span className="font-semibold">{h.symbol}</span>
                    <span className="opacity-60">{h.name.replace(/ xStock$/i, "")}</span>
                  </Link>
                </td>
                <td className="p-3 text-right font-mono">{hide ? "•••" : h.amount.toLocaleString("en-US", { maximumFractionDigits: 4 })}</td>
                <td className="p-3 text-right font-mono">{price(h.price)}</td>
                <td className={`p-3 text-right font-mono ${tone(h.change24h)}`}>{pct(h.change24h)}</td>
                <td className="p-3 text-right font-mono">{hide ? "•••" : usd(h.valueUsd)}</td>
                <td className="p-3 text-right font-mono">{total ? `${((h.valueUsd / total) * 100).toFixed(1)}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex justify-end p-3">{attribution}</div>
      </div>
    </div>
  );
}
