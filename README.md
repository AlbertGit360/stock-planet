# Stock Planet

A tokenized stock on Solana as a 3D planet: price, metrics and news explained for beginners, with a one-click Jupiter swap.

Built for the CoinGecko x Superteam **Long Tail** hackathon on Solana (December 2026).

## Status

Work in progress.

## Role of the CoinGecko API

Price, market data and price history of the tokenized stock that shape the planet and its info panels.

## How it uses Solana

The stock is a Solana token; the swap runs through Jupiter from the user's Solana wallet.

## Run locally

```bash
npm install
cp .env.example .env.local   # then put your CoinGecko API key in .env.local
npm run dev
```

The CoinGecko key is used only on the server (`src/lib/coingecko.ts`) and is never sent to the browser.
`.env.local` is git-ignored, and a pre-commit hook (`npm run check:secrets`) blocks commits that contain a key.

Data by [CoinGecko API](https://www.coingecko.com/en/api).
