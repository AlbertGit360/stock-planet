# Stock Planet

Tokenized stocks on Solana as ASCII 3D planets in their brand colors: every number explained for beginners, a Jupiter swap next to it, and your own wallet as a solar system you can share.

**Live:** https://stock-planet.vercel.app

Built for the CoinGecko x Superteam **Long Tail** hackathon on Solana (December 2026). Track: **Consumer**.

**Built during the hackathon.** All code in this repository was written in the hackathon build window, starting 3 December 2026; the commit history shows it.

## What it does

1. **Galaxy** (`/`): every xStock (tokenized stocks like NVDAx, TSLAx, AAPLx) as a small ASCII planet you can grab and spin, with price and 24h move. Search by name or ticker, sort by size, today's risers and fallers, volume or distance from the all-time high.
2. **Planet of the day**: the biggest 24h mover among xStocks with a real market, on top of the galaxy, with its latest CoinGecko news item.
3. **Planet** (`/s/<coingecko id>`): a big ASCII planet drawn in real 3D. Drag to rotate, scroll to zoom. Every property comes from data:
   - **Colors and logo** = the brand, read from the token's CoinGecko logo (NVIDIA green, Tesla red, Circle blue), with the logo wrapped onto the sphere
   - **Size** = market cap of the token
   - **Spin** = 24h volume ÷ market cap
   - **Glow** = 24h price change (red → yellow → green halo)
   - **Clouds** = daily volatility over 30 days
   - **Ring** = only planets within 15% of their all-time high wear one, brighter the closer they are
   - **Moons** = the token's Solana liquidity pools (size = liquidity, speed = volume)
4. **For beginners**: what a tokenized stock is (and is not), every metric with a one-line plain-English explanation, a 90-day price chart, the Solana pools, and CoinGecko news about the token.
5. **Swap**: the Jupiter Plugin, embedded, set to buy the token with USDC on Solana mainnet. The user connects their own wallet and signs; a clear warning says it is real money.
6. **My Galaxy** (`/my`): paste a Solana wallet (or click "Use my wallet") and its xStocks become a solar system. The sun is the portfolio, each holding is a planet in its brand colors, sized by value and lit by the sun. Total value, the value-weighted 24h move, the best planet of the day, and a table of holdings. **Download image** or **Share on X** makes a 1200×630 picture of your galaxy; "hide amounts" keeps the dollar values out of it. Read-only, nothing to sign. No xStocks yet? A sample portfolio shows how it looks.

### How the ASCII planets are drawn

No 3D library: `src/components/AsciiPlanet.tsx` draws on a 2D canvas. Every character cell casts a ray at a unit sphere, turns the hit point into latitude and longitude on the rotating planet, samples the surface (brand-colored bands, the logo texture, moving clouds), lights it, and picks a character from ` .,:;-=+*#%@` by brightness. The ring and moons are depth-tested against the sphere. The brand color and logo mask are read from the CoinGecko logo image (`src/lib/ascii.ts`), served same-origin by `/api/logo` so the canvas can read its pixels. Off-screen planets stop animating.

## Screenshots

![galaxy and planet of the day](docs/screenshots/1-galaxy.png)

![planet](docs/screenshots/2-planet.png)

![my galaxy](docs/screenshots/3-my-galaxy.png)

![share image](docs/screenshots/4-share-image.png)

## How CoinGecko API is used

All calls go through the server (`src/lib/coingecko.ts`), the key never reaches the browser.

| Endpoint | Used for |
|---|---|
| `GET /coins/markets?category=xstocks-ecosystem` | the galaxy: all xStocks with price, market cap, volume, changes |
| `GET /coins/{id}` | stock page: price data, all-time high, Solana token address, description |
| `GET /coins/{id}/market_chart` | 90-day chart and the volatility that draws the clouds |
| `GET /onchain/networks/solana/tokens/{address}/pools` | the moons: Solana pools trading the token |
| `GET /news?coin_id={id}` | news about the token, and the planet of the day's news item |
| `GET /coins/list?include_platform=true` | the Solana mint of every xStock, to recognize them in a wallet (cached for a day) |
| coin logo images | the brand color and logo texture of each planet |

Every visual property of a planet is computed from CoinGecko data (`src/lib/look.ts`). Every view that shows it carries a "Data by CoinGecko API" attribution right next to the data, as the hackathon rules require, linked per the [CoinGecko attribution guide](https://brand.coingecko.com/resources/attribution-guide).

## How Solana is used

- The stocks are Solana tokens (xStocks, Token-2022). Their Solana mint address comes from CoinGecko.
- The planet's moons are the token's Solana DEX pools.
- **My Galaxy reads a wallet on Solana mainnet**: `getTokenAccountsByOwner` for both the SPL Token and Token-2022 programs (xStocks are Token-2022), matched to xStocks by mint and priced with CoinGecko (`src/lib/wallet.ts`). It only reads; the optional "Use my wallet" button asks the browser wallet for its address, nothing else.
- Buying and selling happens on Solana through the **Jupiter Plugin** (`https://plugin.jup.ag/plugin-v1.js`), with the output token fixed to the stock's mint. The user's wallet signs the swap.

## Roadmap

- **Price alerts as meteor showers**: get notified when a planet in your galaxy moves more than you set.
- **Galaxy history**: replay how your solar system grew, week by week.
- **Compare two planets** side by side, and a share image for a single planet.
- **Mobile wallet deep links** for "Use my wallet" in Phantom and Solflare apps.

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
| `SOLANA_MAINNET_RPC` | optional, Solana RPC for My Galaxy, defaults to `https://api.mainnet-beta.solana.com` |

`.env.local` is git-ignored, and a pre-commit hook (`npm run check:secrets`) blocks commits that contain a key.

Education, not financial advice. Data by [CoinGecko API](https://www.coingecko.com/en/api/).
