# Gecko Dash

> **"Don't just watch the market. Race it."**
>
> **Live Demo:** https://geckodash.vercel.app  
> **Track:** Consumer Apps — Superteam *"Long Tail: a CoinGecko API Hackathon on Solana"*  
> **Repository:** https://github.com/MTheMoneyApe/gecko-dash  
> **Community:** [X (`@geckodashdotfun`)](https://x.com/geckodashdotfun) • [Telegram](https://t.me/geckodashdotfun)  
> **Market Data:** [Powered by CoinGecko API](https://www.coingecko.com/en/api)

**Gecko Dash** is a 5-lane retro arcade racer on Solana where real-time CoinGecko market data directly powers your race physics. Pick any Solana token—from blue chips like `SOL` to long-tail SPL mints—and race across 6 cultural lands with 16/32/64-bit graphics, tactical Bullet Time items, and 2–5 player Solana PvP arenas.

---

## Official Trailer

[![Watch the Gecko Dash trailer on YouTube](public/og-preview.jpg)](https://www.youtube.com/watch?v=VI45HEts0-Y)

[Watch on YouTube](https://www.youtube.com/watch?v=VI45HEts0-Y) · [Builder's post on X](https://x.com/MTheMoneyApe/status/2132959215639486645) · [Gecko Dash on X](https://x.com/geckodashdotfun/status/2132959407814152278)

## Quick Start for Judges

1. [Open Gecko Dash](https://geckodash.vercel.app) and select **Play Free Now**. You can race without a wallet.
2. In **Token Fuel**, pick a token with a positive 24-hour change. Check the feed badge. **LIVE** uses fresh data, **CACHED** uses a saved response, and **DEMO** uses sample prices.
3. Start a 2D race on **Candy Street**. Switch lanes with the arrow keys and hold **Shift** for Nitro. On mobile, rotate to landscape and use the touch controls.
4. Repeat on the same track with a negative 24-hour change. Compare speed and Nitro recharge against the higher scoring potential of a red token (up to **1.75×**).
5. Try a ticker or paste a Solana mint address to discover a token outside the featured list. You don't need to own the token.

To explore Solana features, connect a wallet to sign a race record or open the PvP lobby and choose a free duel.

## Screenshots

| Desktop Race Arena (`1280×720`) | 6 Unified Lands & Token Fuel (`1280×720`) |
| :---: | :---: |
| ![Desktop Race Arena](docs/screenshots/01-desktop-race.png) | ![Unified Lands and Token Fuel](docs/screenshots/02-token-fuel-lands.png) |

| Mobile & Backpack Landscape (`844×390`) | Garage, Gecko Roster & Candy Claim (`1280×720`) |
| :---: | :---: |
| ![Mobile Landscape Controls](docs/screenshots/03-mobile-landscape.png) | ![Garage and Gecko Roster](docs/screenshots/04-garage-or-pvp.png) |

---

## Why Gecko Dash

Most crypto consumers stare at static candlestick charts or face heavy wallet/gas onboarding before experiencing anything fun. **Gecko Dash** turns the long tail of Solana tokens into an immediately playable arcade loop:

- **Zero Wallet Required to Start:** Jump into a 60-second race in seconds with the Free-to-Play **Rookie House Gecko** on **Candy Street**—no signup, no seed phrase, and no gas needed.
- **Playable Market Volatility:** Every Solana token becomes a unique racing "fuel." Pumping tokens boost top speed and Nitro regeneration, while dumping tokens unlock high-risk **Degen Volatility** score multipliers.
- **Beginner-Accessible, Web3-Native Depth:** Full **EN / ES / 中文** localization, interactive How-to-Play onboarding, claimable daily Candies & Sugar Rush boosts, and seamless upgrade paths into Solana wallet sign-in, `.sol`/`.skr` identity, and PvP wagering.

---

## How CoinGecko API is used

Market data is fetched via [`src/services/coingeckoService.ts`](src/services/coingeckoService.ts), [`src/useTokenFuel.ts`](src/useTokenFuel.ts), and the Vercel serverless proxy [`api/token.ts`](api/token.ts), which keeps `COINGECKO_API_KEY` server-side in production while supporting local dev and public fallbacks.

### Endpoints & Data Consumed
- **Quick-Access Batch Feed (`/api/token?batch=true` → `/simple/price`):** Fetches `SOL`, `BONK`, `WIF`, `JUP`, and `POPCAT` (`usd`, `usd_24h_change`, `usd_24h_vol`) every 60 seconds with CDN caching (`s-maxage=30, stale-while-revalidate=60`).
- **Search by Ticker (`/api/token?q={ticker}` → `/search` + `/simple/price`):** Resolves any ticker symbol via CoinGecko Analyst (`https://pro-api.coingecko.com/api/v3`) or Public API (`https://api.coingecko.com/api/v3`) and pulls live USD price, 24h % change, and 24h volume.
- **Long-Tail Solana Mint Lookup (`/api/token?q={mint}` → `/onchain/networks/solana/tokens/{address}`):** Accepts any Base58 Solana SPL mint address (`32–44` chars) via CoinGecko Onchain API (with GeckoTerminal `https://api.geckoterminal.com/api/v2` fallback) to fetch live on-chain price, 24h % change, and 24h volume for newly launched or long-tail tokens.

### How Market Conditions Drive Race Physics ([`src/utils/physics.ts`](src/utils/physics.ts))
- **Speed Multiplier:** 24h token change is clamped between `-35%` and `+50%`, scaling top speed directly (`0.65x` to `1.50x`).
- **Green Tokens (`>= 0%` 24h):** Accelerate top speed and boost **Nitro Recharge** up to `1.80x` (`1 + min(0.8, change24h / 50)`).
- **Red Tokens (`< 0%` 24h):** Trigger **Degen Volatility** mode—slower base traction in exchange for a **Risk Score Multiplier** up to `1.75x` (`1 + min(0.75, |change24h| / 35)`).

### `LIVE / CACHED / DEMO` State Transparency & Attribution
- Every feed header and Token Fuel panel displays a transparent live status pill computed by [`src/utils/feed.ts`](src/utils/feed.ts): **`🟢 LIVE`** (fresh CoinGecko response), **`🟡 CACHÉ`** (served from 60s in-memory/edge cache or preserved last live quote during an outage), or **`🟠 DEMO`** (built-in fallback quotes if all upstream APIs are unreachable).
- Official **"Powered by CoinGecko API"** attribution linking to [https://www.coingecko.com/en/api](https://www.coingecko.com/en/api) is displayed across the Token Fuel selector, Live Ticker Ribbon, Landing Page, and application footer.

---

## How Solana is used

- **Broad Wallet & Mobile Support ([`src/contexts/SolanaNetworkContext.tsx`](src/contexts/SolanaNetworkContext.tsx)):** Integrates `@solana/wallet-adapter-react` with Phantom, Solflare, Coinbase, Trust, Ledger, Bitget, Coin98, MathWallet, Torus, plus automatic **Wallet Standard** discovery (including **Backpack** and **Mobile Wallet Adapter** / Solana Seeker).
- **`signMessage`-Verified Leaderboard Records:** Players can cryptographically sign their race score, track, and timestamp with their Solana wallet (`signMessage`), verified against anti-tamper score bounds before posting to the Ranking board.
- **`.skr` & `.sol` Domain Resolution ([`src/services/domainResolver.ts`](src/services/domainResolver.ts)):** Automatically resolves connected wallet addresses to human-readable **AllDomains `.skr`** (Solana Seeker) and **Bonfida SNS `.sol`** domains with 24-hour `localStorage` caching for leaderboard and PvP display.
- **2–5 Player PvP Rooms & Upfront Solana Escrow ([`api/pvp-escrow.ts`](api/pvp-escrow.ts)):**
  - Real-time 2–5 player rooms with auto-spectator mode, synced via a zero-dependency multi-broker WebSocket MQTT 3.1.1 channel (`src/utils/wssPubSub.ts`) and WebRTC (`peerjs`) + HTTP relay fallback (`/api/pvp`).
  - Supports **SOL** and **any Solana SPL token** wagers (with automatic on-chain `decimals` lookup).
  - [`api/pvp-escrow.ts`](api/pvp-escrow.ts) is a **zero-dependency native Node.js `crypto` (Ed25519)** serverless escrow handler built for Vercel ESM: verifies upfront on-chain deposits (`MAX_DEPOSIT_AGE_SECONDS = 900`, replay & race-condition protection, rent-exemption safety), atomically settles **95% to the winner + 5% to Treasury** (`PLATFORM_FEE_BPS = 500`), and supports 100% pre-match refunds on host cancellation.
- **Devnet / Mainnet Separation:** Defaults to **Solana Devnet** (with built-in multi-RPC Devnet SOL Faucet) so judges and players can test PvP wagers risk-free, with 1-click switching to **Mainnet-Beta** backed by the hardened [`api/solana-rpc.ts`](api/solana-rpc.ts) RPC proxy.

---

## What Was Built Since December 1

Grounded directly in `git log --since="2026-12-01"`:

- **CoinGecko market feed ([7a0e4a7](https://github.com/MTheMoneyApe/gecko-dash/commit/7a0e4a7))** — Market requests go through the Vercel proxy with Pro and Demo API support. The active custom token stays highlighted across refreshes.
- **PvP localization ([5df0895](https://github.com/MTheMoneyApe/gecko-dash/commit/5df0895))** — The PvP Arena dialog now supports English, Spanish and Chinese.

- **Core Gameplay, 6 Unified Lands & 5-Lane Custom Stages (`53de7c9` → `78ec629`):** Built the full 5-lane arcade engine, 6 Unified Track + Training Lands (*Candy Street*, *Malecón Caribeño*, *Selva Bioluminiscente*, *Ruinas Andinas*, *Bangkok Night*, *Azoteas Nocturnas*) with custom per-track lane calibrations, 6 cultural Geckos (1 F2P + 5 NFT roster), CoinGecko Alpha Pods with Mario Kart-style roulette & Tactical Bullet Time target selector, animated insects, claimable Candies / Sugar Rush, and equippable wearables (including *La Familia Fedora*).
- **Articulated 2D Rig & 16 / 32 / 64-Bit Renderer (`45b5698`, `5641a88`, `1681772`):** Implemented an 8-phase articulated 2D Gecko renderer with 6 skins, runtime **16-BIT / 32-BIT / 64-BIT** graphics tier selector (`src/utils/graphicsQuality.ts`), and 1:1 sprite scaling.
- **Live CoinGecko Token Fuel & Full i18n (`0df535e`, `bb8fc1d`, `7d6f9fa`, `cf76aca`, `a6f885c`):** Built the `/api/token` serverless proxy, live batch token ribbon, 100% live CoinGecko feeds with `LIVE / CACHÉ / DEMO` transparency, `.skr`/`.sol` domain ranking, and full **EN / ES / 中文** localization.
- **5-Player PvP, SPL Wagers & Zero-Dependency Escrow (`4d079d5`, `28ba451`, `47bc6f6`, `79fc87d`, `8e909e4`):** Shipped 2–5 player PvP rooms, spectator mode, live stream chat, any-SPL token wagers, and the zero-dependency native-crypto `/api/pvp-escrow` Vercel ESM handler.
- **UX, Audio Countdown & Master Volume (`6fb9850`, `a129966`, `05aba74`, `badd966`):** Added procedural 16-bit Web Audio synth (`soundEngine.ts`), persistent YouTube/Spotify BGM player, 3-2-1 race countdown SFX, persistent **Master Volume** slider routed through a master `GainNode`, larger desktop 16:9 viewport, arrow-key scroll lock, and full-width 6-lands grid.
- **Mobile & Backpack WebView Landscape Optimizations (`85f2c99`, `a56a1de`):** Added landscape rotation gate, persistent Swipe & Buttons control modes, edge-to-edge short-height landscape canvas (`844×280` / `800×260`), side-mounted thumb controls above the 72px Backpack bottom pill, compact 2-column overlays, and non-clipping impact toasts.
- **Full-Stack Web2/Web3 Security Hardening (`670d9ad`, `03eeda2`):** Added strict query/Base58 API validation, RPC method/CORS/batch allowlisting, PvP packet sanitization, chat XSS & rate-limit defenses, and a 17-test automated pentest suite (`scripts/pentest.mjs`).

---

## Reproducible Local Setup

### Prerequisites
- **Node.js** `20+` (tested on Node 22) and `npm`

### Install & Run
```bash
git clone https://github.com/MTheMoneyApe/gecko-dash.git
cd gecko-dash
npm install
cp .env.example .env
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). Free play requires no API key. Vite serves the frontend only. Token Fuel can fall back to public market endpoints and then to labeled demo data.

### Run the frontend and Vercel functions together

Stop Vite and run the following from the repository root with Node.js 22 installed. Sign in to Vercel and follow the project setup prompts if requested.

```bash
npx vercel dev --listen 3000
```

Open [the game](http://localhost:3000) and check [the batch market feed](http://localhost:3000/api/token?batch=true) for a JSON response. For authenticated CoinGecko requests, set `COINGECKO_API_KEY` in your local server environment before starting Vercel. Leave `VITE_COINGECKO_API_KEY` empty. Vite exposes prefixed variables to browser code.

Wallet signing requires a compatible Solana wallet. Running wager escrow locally also requires server-side configuration, including `ESCROW_PRIVATE_KEY`. See [.env.example](.env.example) for RPC and treasury settings. Free races require none of these.

### Production Build & Preview
```bash
npm run build
npm run preview
```

### Verification Commands
```bash
# TypeScript type check
npx tsc --noEmit

# Unit tests (race physics, shields, rewards, feed status)
node --test scripts/*.test.mjs

# 17-test Web2/Web3 security & escrow pentest suite
node scripts/pentest.mjs
```

## Built By

[MTheMoneyApe](https://github.com/MTheMoneyApe) — Creator & Full-Stack Developer

[Developer on X](https://x.com/MTheMoneyApe) · [Gecko Dash on X](https://x.com/geckodashdotfun)

## Controls
- **Desktop:** `▲` / `▼` (or `W` / `S`) to switch lanes • `Shift` for Nitro • `E` / `Enter` to activate Alpha Pod item • `1`–`4` / `ESC` in Bullet Time Target Selector.
- **Mobile / Backpack / Solana Seeker:** Rotate to landscape for edge-to-edge canvas with **Swipe** or **Buttons** side-mounted thumb controls (`SUBIR`/`BAJAR`, `OBJETO`, `NITRO`).
