"use client";

import { useEffect, useRef } from "react";
import { AreaSeries, ColorType, createChart, type UTCTimestamp } from "lightweight-charts";

export function PriceChart({ points }: { points: [number, number][] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = createChart(ref.current, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: "#a8b3cf" },
      grid: { vertLines: { visible: false }, horzLines: { color: "#1b2340" } },
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false },
    });
    const up = points.length > 1 && points[points.length - 1][1] >= points[0][1];
    const s = chart.addSeries(AreaSeries, {
      lineColor: up ? "#34d399" : "#fb7185",
      topColor: up ? "rgba(52,211,153,0.35)" : "rgba(251,113,133,0.35)",
      bottomColor: "rgba(0,0,0,0)",
      lineWidth: 2,
    });
    // One point per second at most; CoinGecko returns ms timestamps.
    const seen = new Set<number>();
    s.setData(
      points
        .map(([t, v]) => ({ time: Math.floor(t / 1000) as UTCTimestamp, value: v }))
        .filter((p) => !seen.has(p.time) && seen.add(p.time)),
    );
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [points]);
  return <div ref={ref} className="h-64 w-full" />;
}
