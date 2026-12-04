# Stock Planet

A tokenized stock on Solana as a 3D planet: its price, metrics and news explained for beginners, with a Jupiter swap right next to it.

Built for the CoinGecko x Superteam **Long Tail** hackathon on Solana (December 2026). Track: **Consumer**.

**Built during the hackathon.** All code in this repository was written in the hackathon build window, starting 3 December 2026; the commit history shows it.

## What it does

1. **Galaxy** (`/`): every xStock (tokenized stocks like NVDAx, TSLAx, AAPLx) as a small planet, with price and 24h move.
2. **Planet** (`/s/<coingecko id>`): a Three.js planet built from live data. You can rotate and zoom it.
   - **Size** = market cap of the token
   - **Spin** = 24h volume ÷ market cap
   - **Color** = 24h price change (red → yellow → green)
   - **Clouds** = daily volatility over 30 days
   - **Ring** = distance from the all-time high (bright when close to the top)
   - **Moons** = the token's Solana liquidity pools (size = liquidity, speed = volume)
3. **For beginners**: what a tokenized stock is (and is not), every metric with a one-line plain-English explanation, a 90-day price chart, the Solana pools, and CoinGecko news about the token.
4. **Swap**: the Jupiter Plugin, embedded, set to buy the token with USDC on Solana mainnet. The user connects their own wallet and signs; a clear warning says it is real money.

## Screenshots

![galaxy](docs/screenshots/1-galaxy.png)

![planet](docs/screenshots/2-planet.png)

![beginners and swap](docs/screenshots/3-beginners-and-swap.png)

## How CoinGecko API is used

All calls go through the server (`src/lib/coingecko.ts`), the key never reaches the browser.

| Endpoint | Used for |
|---|---|
| `GET /coins/markets?category=xstocks-ecosystem` | the galaxy: all xStocks with price, market cap, volume, changes |
| `GET /coins/{id}` | stock page: price data, all-time high, Solana token address, description |
| `GET /coins/{id}/market_chart` | 90-day chart and the volatility that draws the clouds |
| `GET /onchain/networks/solana/tokens/{address}/pools` | the moons: Solana pools trading the token |
| `GET /news?coin_id={id}` | news about the token |

Every visual property of a planet is computed from CoinGecko data (`src/lib/look.ts`). Every view that shows it carries a "Data by CoinGecko API" attribution right next to the data, as the hackathon rules require, linked per the [CoinGecko attribution guide](https://brand.coingecko.com/resources/attribution-guide).

## How Solana is used

- The stocks are Solana tokens (xStocks, Token-2022). Their Solana mint address comes from CoinGecko.
- The planet's moons are the token's Solana DEX pools.
- Buying and selling happens on Solana through the **Jupiter Plugin** (`https://plugin.jup.ag/plugin-v1.js`), with the output token fixed to the stock's mint. The user's wallet signs the swap.

## Run locally

```bash
npm install
cp .env.example .env.local   # put your CoinGecko API key in .env.local
npm run dev                  # http://localhost:3000
```

| Variable | Meaning |
|---|---|
| `COINGECKO_API_KEY` | CoinGecko API key (server only) |
| `COINGECKO_API_PLAN` | `demo` or `pro` |

`.env.local` is git-ignored, and a pre-commit hook (`npm run check:secrets`) blocks commits that contain a key.

Education, not financial advice. Data by [CoinGecko API](https://www.coingecko.com/en/api/).
