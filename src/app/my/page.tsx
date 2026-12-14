import Link from "next/link";
import { Suspense } from "react";
import { listStocks } from "@/lib/stocks";
import { SOLANA_ADDRESS, walletHoldings, type Holding } from "@/lib/wallet";
import { CoinGeckoAttribution } from "@/components/CoinGeckoAttribution";
import { WalletForm } from "./WalletForm";
import { MyGalaxyView } from "./MyGalaxyView";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** A made-up portfolio for people without xStocks yet, priced live. */
const SAMPLE: [string, number][] = [
  ["NVDAX", 2600],
  ["TSLAX", 1700],
  ["AAPLX", 1300],
  ["SPYX", 1100],
  ["GOOGLX", 800],
  ["CRCLX", 520],
  ["COINX", 380],
  ["MSTRX", 240],
];

export default function MyGalaxyPage(props: PageProps<"/my">) {
  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <Link href="/" className="text-sm opacity-60 hover:opacity-100">
          ← all planets
        </Link>
        <h1 className="text-4xl font-bold">My Galaxy</h1>
        <p className="max-w-2xl opacity-75">
          Paste a Solana wallet and its tokenized stocks become a solar system. The sun is the whole portfolio, every xStock is
          a planet in its own colors, bigger when you hold more. Read-only: nothing to sign, nothing leaves your wallet.
        </p>
      </section>
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <Body searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function Body({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const wallet = one(sp.wallet).trim();
  const demo = one(sp.demo) === "1";
  return (
    <>
      <WalletForm initial={wallet} />
      {demo ? (
        <Suspense fallback={<p className="opacity-60">Building the sample galaxy…</p>}>
          <Sample />
        </Suspense>
      ) : wallet ? (
        SOLANA_ADDRESS.test(wallet) ? (
          <Suspense key={wallet} fallback={<p className="opacity-60">Reading the wallet on Solana and pricing it with CoinGecko…</p>}>
            <Wallet wallet={wallet} />
          </Suspense>
        ) : (
          <p className="text-rose-400">That is not a Solana address.</p>
        )
      ) : (
        <p className="text-sm opacity-70">
          No xStocks yet?{" "}
          <Link href="/my?demo=1" className="underline">
            Open a sample galaxy
          </Link>{" "}
          to see how it looks.
        </p>
      )}
    </>
  );
}

async function Sample() {
  const stocks = await listStocks().catch(() => []);
  const holdings: Holding[] = SAMPLE.flatMap(([sym, usd]) => {
    const s = stocks.find((x) => x.symbol === sym);
    return s ? [{ ...s, mint: "", amount: usd / s.price, valueUsd: usd }] : [];
  });
  return <MyGalaxyView holdings={holdings} title="Sample portfolio" attribution={<CoinGeckoAttribution />} />;
}

async function Wallet({ wallet }: { wallet: string }) {
  let holdings: Holding[];
  try {
    holdings = await walletHoldings(wallet);
  } catch {
    return <p className="text-rose-400">The Solana RPC did not answer. Try again in a moment.</p>;
  }
  if (!holdings.length)
    return (
      <p className="card text-sm opacity-80">
        No xStocks in this wallet yet. Pick a planet on the{" "}
        <Link href="/" className="underline">
          main page
        </Link>{" "}
        to buy one with Jupiter, or{" "}
        <Link href="/my?demo=1" className="underline">
          open a sample galaxy
        </Link>
        .
      </p>
    );
  return <MyGalaxyView holdings={holdings} title={`${wallet.slice(0, 4)}…${wallet.slice(-4)}`} attribution={<CoinGeckoAttribution />} />;
}
