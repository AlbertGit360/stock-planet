"use client";

import { useEffect, useState } from "react";

const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

/** Jupiter Plugin in integrated mode: buy or sell the stock token for USDC on Solana mainnet. */
export function JupiterSwap({ mint, symbol }: { mint: string; symbol: string }) {
  const [ready, setReady] = useState(false);
  const [tx, setTx] = useState("");

  useEffect(() => {
    let tries = 0;
    const t = setInterval(() => {
      if (window.Jupiter) {
        clearInterval(t);
        window.Jupiter.init({
          displayMode: "integrated",
          integratedTargetId: "jupiter-plugin",
          formProps: { initialInputMint: USDC, initialOutputMint: mint, fixedMint: mint, initialAmount: "10000000" } // base units: 10 USDC (6 decimals),
          containerStyles: { width: "100%", height: "560px", borderRadius: "16px", overflow: "hidden" },
          defaultExplorer: "Solscan",
          onSuccess: ({ txid }) => setTx(txid),
        });
        setReady(true);
      } else if (++tries > 50) clearInterval(t);
    }, 200);
    return () => clearInterval(t);
  }, [mint]);

  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
        This is a real swap on Solana mainnet with your own wallet and money. {symbol} is a token that tracks the stock;
        it is not the share itself. Check the amount and the route in your wallet before you sign.
      </div>
      <div id="jupiter-plugin" className="min-h-[560px]" />
      {!ready && <p className="text-sm opacity-60">Loading Jupiter…</p>}
      {tx && (
        <p className="text-sm text-emerald-400">
          Swap sent:{" "}
          <a className="underline" href={`https://solscan.io/tx/${tx}`} target="_blank" rel="noopener noreferrer">
            view on Solscan
          </a>
        </p>
      )}
    </div>
  );
}
