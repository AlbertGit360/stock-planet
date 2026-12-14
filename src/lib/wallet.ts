import "server-only";
import { cacheLife } from "next/cache";
import { cg } from "./coingecko";
import { listStocks, type StockRow } from "./stocks";

const RPC = process.env.SOLANA_MAINNET_RPC || "https://api.mainnet-beta.solana.com";
const TOKEN_PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];
export const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export interface Holding extends StockRow {
  mint: string;
  amount: number;
  valueUsd: number;
}

/** Solana mint → CoinGecko id, for every xStock. One /coins/list call, cached for a day. */
export async function xstockMints(): Promise<Record<string, string>> {
  "use cache";
  cacheLife("days");
  const [stocks, list] = await Promise.all([
    listStocks(),
    cg<{ id: string; platforms?: Record<string, string> }[]>("/coins/list", { include_platform: true }),
  ]);
  const ids = new Set(stocks.map((s) => s.id));
  const out: Record<string, string> = {};
  for (const c of list) {
    const mint = c.platforms?.solana;
    if (ids.has(c.id) && mint && SOLANA_ADDRESS.test(mint)) out[mint] = c.id;
  }
  return out;
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  for (let i = 0; ; i++) {
    const r = await fetch(RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      cache: "no-store",
    });
    if (r.status === 429 && i < 3) {
      await new Promise((ok) => setTimeout(ok, 600 * (i + 1)));
      continue;
    }
    const j = (await r.json()) as { result?: T; error?: { message: string } };
    if (j.error || j.result === undefined) throw new Error(j.error?.message ?? `RPC ${method} failed`);
    return j.result;
  }
}

interface ParsedAccount {
  account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null } } } } };
}

/** The xStocks a wallet holds, valued at CoinGecko prices, biggest first. Read-only. */
export async function walletHoldings(wallet: string): Promise<Holding[]> {
  const [mints, stocks, ...accounts] = await Promise.all([
    xstockMints(),
    listStocks(),
    ...TOKEN_PROGRAMS.map((programId) =>
      rpc<{ value: ParsedAccount[] }>("getTokenAccountsByOwner", [wallet, { programId }, { encoding: "jsonParsed" }]),
    ),
  ]);
  const byId = new Map(stocks.map((s) => [s.id, s]));
  const amounts = new Map<string, number>();
  for (const a of accounts.flatMap((x) => x.value)) {
    const info = a.account.data.parsed.info;
    const id = mints[info.mint];
    const amt = info.tokenAmount.uiAmount ?? 0;
    if (id && amt > 0) amounts.set(info.mint, (amounts.get(info.mint) ?? 0) + amt);
  }
  return [...amounts]
    .flatMap(([mint, amount]) => {
      const s = byId.get(mints[mint]);
      return s ? [{ ...s, mint, amount, valueUsd: amount * s.price }] : [];
    })
    .sort((a, b) => b.valueUsd - a.valueUsd);
}
