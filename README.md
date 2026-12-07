# Gecko Dash — 16-Bit Solana × CoinGecko Long Tail Arcade Racer

> **Live Demo:** https://geckodash.vercel.app/  
> **Repository:** https://github.com/MTheMoneyApe/gecko-dash  
> **X (Twitter):** https://x.com/geckodashdotfun (`@geckodashdotfun`)  
> **Telegram:** https://t.me/geckodashdotfun  
> **Built for:** Solana × CoinGecko Long Tail Hackathon (Superteam Earn)

**Gecko Dash** is a 16-bit cyberpunk arcade racer on Solana powered by **real-time CoinGecko Analyst & Solana Onchain API market data**. Built with a clean 5-view tabbed navigation (`Home`, `Play`, `Garage`, `PvP`, `Ranking`) and full **EN / ES / 中文** i18n support, every race is dynamically driven by live token price action, cultural NFT Geckos, unified Track + Training Lands, **CoinGecko Alpha Pods**, animated pixel insects, and P2P Solana wallet duels.

---

## Key Features & Mechanics

### 1. Live Token Fuel (CoinGecko Analyst + Solana Onchain API)
- Search any Solana token by **ticker** (`SOL`, `BONK`, `WIF`, `JUP`, `POPCAT`, etc.) or **Solana Mint Address** (32–44 char Base58).
- **Green Tokens (`+24h%`)**: Boost top speed and accelerate Nitro/Candy recharge.
- **Red Tokens (`-24h%`)**: Trigger **Degen Volatility** mode with up to a `1.75x` risk score multiplier.
- Includes a live **Demo Pump/Dump Simulator** slider for instant testing.

### 2. Serverless Proxy Architecture (`/api/token.ts`)
To keep `COINGECKO_API_KEY` secure in production while maintaining zero-config local fallback:
- **Production (`import.meta.env.PROD`)**: Frontend calls `/api/token?q={query}` (Vercel Serverless Function in [`api/token.ts`](api/token.ts)), which attaches `x-cg-pro-api-key` from `process.env.COINGECKO_API_KEY` against `https://pro-api.coingecko.com/api/v3` (`/simple/price`, `/search`, `/onchain/networks/solana/tokens/{address}`).
- **Local Dev & Fallback**: Uses `VITE_COINGECKO_API_KEY` if set, with automatic fallback to `https://api.coingecko.com/api/v3` and `https://api.geckoterminal.com/api/v2` + 60-second in-memory caching.

### 3. 6 Unified Lands (Track + Training Land)
Each Land is a single NFT representing both a **60-second Race Circuit** and a **Free-Time Training Land**:
1. **Candy Street** (`F2P Base`) — *Rookie House Gecko* (`Starter / Balanced`)
2. **Malecón Caribeño** — *El Flow Caribeño* (`Tropical / Speed`)
3. **Selva Bioluminiscente** — *Selva Striker* (`Jungle / Agility`)
4. **Ruinas Andinas** — *Cóndor Andino* (`Altitude / Nitro`)
5. **Bangkok Night** — *Bangkok Neon Tokay* (`Neon / Drift`)
6. **Azoteas Nocturnas** — *Tarentola Rooftop* (`Urban / Tech`)

Training in a Land matching your Gecko's traits grants **XP x2** and accelerated permanent upgrades to `Top Speed`, `Nitro Regen`, `Handling`, and `Item Luck` (persisted in `localStorage` per connected Solana wallet or local session).

### 4. Cultural NFT Gecko Roster
Play 100% Free-to-Play with **Rookie House Gecko**, or connect Phantom / Solflare / Backpack (or toggle Demo NFT Holder) to unlock all 5 cultural NFT Geckos:

| Gecko | Species | Origin | Traits | Portrait |
| :--- | :--- | :--- | :--- | :---: |
| **El Flow Caribeño** | *Gonatodes albogularis* | Caribbean / CO / VE | `Tropical` • `Speed` | <img src="public/geckos/flow-caribeno.png" width="56" /> |
| **Selva Striker** | *Thecadactylus rapicauda* | Amazon Basin | `Jungle` • `Agility` | <img src="public/geckos/selva-striker.png" width="56" /> |
| **Cóndor Andino** | *Phyllodactylus sentosus* | Andes (PE / CL) | `Altitude` • `Nitro` | <img src="public/geckos/condor-andino.png" width="56" /> |
| **Bangkok Neon Tokay** | *Gekko gecko* | Southeast Asia | `Neon` • `Drift` | <img src="public/geckos/bangkok-tokay.png" width="56" /> |
| **Tarentola Rooftop** | *Tarentola mauritanica* | Mediterranean | `Urban` • `Tech` | <img src="public/geckos/tarentola-rooftop.png" width="56" /> |

### 5. CoinGecko Alpha Pods, Bullet Time Target Selector, Insects & Wearables
- **3 Animated Insects** with wing-flapping pixel animations: **Golden Cricket** (`+10 pts`), **Neon Firefly** (`+25 pts` + Nitro), and **Emerald Beetle** (`+50 pts`).
- **CoinGecko Alpha Pods** (emerald-green & gold capsules with glowing gecko/leaf emblem) trigger a roulette weighted by `Item Luck`:
  - **Throwables + Tactical Bullet Time**: `Red Candle Missile` (homing), `Rug-Pull Banana` (lane trap), `Gas Fee Shockwave` (AoE slow & obstacle clear). Drawing or activating a throwable triggers **Bullet Time (`0.18x` slow-mo)** and opens a **Target Selector Mini-Menu** listing all active racers, their position, and relative distance (`1`–`4` hotkeys or tap, `[ESC]` to save for later).
  - **Instant Boosts**: `Solana Warp Turbo`, `CoinGecko Shield`, `Liquidity Magnet` (6s).
  - **Permanent Wearables**: `Golden Pit Vipers`, `Solana Jet-Pack`, `CoinGecko Crown`, `Neon Cyber-Scarf`, `Diamond Hands Gloves`, and the official **`La Familia Fedora`** (`@LaFamilia_so` — white fedora with black band and Spanish flag detail, `+5% Handling & +5% Score`) — equippable in **Boost + Look** or **Look Only** mode.

### 6. 16-Bit Chiptune Audio + YouTube / Spotify Persistent Player
- **Procedural 16-Bit Web Audio Synth (`soundEngine.ts`)**: Zero-asset synthesized retro SFX (lane jump, insect pickup, Nitro, Alpha Pod roulette, Bullet Time slow-mo, throw, impact, victory jingle) + optional chiptune BGM loop with independent SFX/BGM volume sliders and global mute.
- **YouTube & Spotify Background Playback**: Paste any YouTube or Spotify URL (track, playlist, album) or pick from 3 quick Gaming/Synthwave presets inside the Audio modal. Once loaded, the player stays mounted in the background (`🎵 BGM ON` badge in the header) without obstructing mobile touch controls.

### 7. 5-Player PvP Rooms, Any-SPL Wagers (95%/5% Atomic Settlement) & Live Stream Chat
- **Solana Network Switcher (`DEVNET | MAINNET`)**: Defaults to **`DEVNET`** with a multi-RPC **Devnet SOL Faucet** (`0.5 SOL` with automatic Ankr fallback and `faucet.solana.com` link) so players and judges can test wagers risk-free, with 1-click switching to **`MAINNET`**.
- **5-Player Rooms + Auto-Spectator + Mobile Arena Focus**: Host creates a 6-character room code & shareable invite link (`https://geckodash.vercel.app/?pvp=CODE`), synced over a zero-dependency multi-broker **WebSocket MQTT 3.1.1** channel (`WssRoomChannel`) + WebRTC (`peerjs`). Host can launch anytime from `2/5` players (with optional AI bot fill). Slot 6+ or latecomers automatically enter **Live Spectator Mode**. On mobile (`< 768px`), racing enters fullscreen **Arena Focus** with zoomed `520px` camera and `2x2` touch controls.
- **Any Solana SPL Token Wagers & Atomic 95% / 5% Settlement**: Quick-pick **`SOL`**, **`USDC`**, **`BONK`**, **`WIF`**, **`JUP`** or search **any SPL Mint Address** (with automatic onchain `decimals` detection via `getParsedAccountInfo` and CoinGecko USD pricing). Matches use `signMessage` agreements and settle via **one atomic `Transaction`** (`SystemProgram.transfer` for SOL, or `createAssociatedTokenAccountIdempotentInstruction` + `createTransferCheckedInstruction` for SPL tokens) sending **95% to the winner** and **5% to `TREASURY_WALLET`** (`PLATFORM_FEE_BPS = 500`), with Solscan links for both.
- **Upfront PvP Escrow (`/api/pvp-escrow.ts`)**: When `ESCROW_PRIVATE_KEY` (Base58 or JSON byte array) is configured on the server, both Host and Guest deposit their wager upfront into the Escrow wallet when creating/joining the room (1 signature each). Upon race finish, `/api/pvp-escrow` verifies both deposits on-chain and atomically pays **95% to the winner + 5% to Treasury** without requiring another wallet approval (or refunds 100% if the Host cancels before launch). If `ESCROW_PRIVATE_KEY` is not set, the game seamlessly falls back to direct post-race settlement.
- **Collapsible Live Stream Chat**: Twitch/Pump.fun-style 16-bit chat with role badges (`HOST`, `RACER`, `SPECTATOR`, `FEED`), 1-click emoji reactions (`🦎`, `🚀`, `🔥`, `💎`, `💀`), real-time room broadcast in PvP, and live match event feeds in Solo/Training.

---

## Local Development

```bash
git clone https://github.com/MTheMoneyApe/gecko-dash.git
cd gecko-dash
npm install
cp .env.example .env
npm run dev
```

### Environment Variables
- `COINGECKO_API_KEY`: CoinGecko Analyst API key used by `/api/token`.
- `VITE_TREASURY_WALLET`: Solana Treasury public key receiving the 5% PvP platform fee.
- `ESCROW_PRIVATE_KEY`: Optional Solana Escrow Keypair (Base58 or JSON byte array) for `/api/pvp-escrow` upfront wager deposits, automatic 95%/5% payouts, and pre-match refunds.

### Controls
- **PC / Laptop**: `▲` / `▼` (or `W` / `S`) to switch lanes • `Shift` for Nitro • `E` / `Enter` to use Alpha Pod item • `1`–`4` / `ESC` in Bullet Time Target Selector.
- **Mobile / Solana Seeker**: Large tactile buttons for Lane Up/Down, `[SHIFT] NITRO`, and `[E] ITEM`.
