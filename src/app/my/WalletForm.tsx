"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Provider = { connect: () => Promise<{ publicKey: { toString(): string } }> };
declare global {
  interface Window {
    phantom?: { solana?: Provider };
    solana?: Provider;
  }
}

/** Wallet address box. "Use my wallet" asks Phantom (or any injected Solana wallet) for the address only. */
export function WalletForm({ initial }: { initial: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [err, setErr] = useState("");
  const go = (w: string) => w.trim() && router.push(`/my?wallet=${encodeURIComponent(w.trim())}`);
  const useMine = async () => {
    setErr("");
    const p = window.phantom?.solana ?? window.solana;
    if (!p) return setErr("No Solana wallet found in this browser. Paste the address instead.");
    try {
      const r = await p.connect();
      const w = r.publicKey.toString();
      setValue(w);
      go(w);
    } catch {
      setErr("The wallet did not share its address.");
    }
  };
  return (
    <form
      className="card flex flex-wrap items-end gap-3 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        go(value);
      }}
    >
      <label className="flex min-w-72 flex-1 flex-col gap-1">
        Solana wallet address
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Paste any wallet address"
          className="w-full rounded-lg border border-white/15 bg-black/30 px-3 py-2 font-mono outline-none focus:border-indigo-400"
        />
      </label>
      <button type="button" onClick={useMine} className="rounded-lg border border-white/15 px-3 py-2 hover:bg-white/5">
        Use my wallet
      </button>
      <button className="rounded-lg bg-indigo-500 px-4 py-2 font-semibold text-white hover:bg-indigo-400">Show my galaxy</button>
      {err && <p className="w-full text-rose-400">{err}</p>}
    </form>
  );
}
