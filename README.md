# Gecko Dash — 16-Bit Solana × CoinGecko Long Tail Arcade Racer

> **Live Demo:** https://geckodash.vercel.app/  
> **Repository:** https://github.com/MTheMoneyApe/gecko-dash  
> **X (Twitter):** https://x.com/geckodashdotfun (`@geckodashdotfun`)  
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

### 5. CoinGecko Alpha Pods, Animated Insects & Wearables
- **3 Animated Insects** with wing-flapping pixel animations: **Golden Cricket** (`+10 pts`), **Neon Firefly** (`+25 pts` + Nitro), and **Emerald Beetle** (`+50 pts`).
- **CoinGecko Alpha Pods** (emerald-green & gold capsules with glowing gecko/leaf emblem) trigger a roulette weighted by `Item Luck`:
  - **Throwables**: `Red Candle Missile` (homing), `Rug-Pull Banana` (lane trap), `Gas Fee Shockwave` (AoE slow & obstacle clear).
  - **Instant Boosts**: `Solana Warp Turbo`, `CoinGecko Shield`, `Liquidity Magnet` (6s).
  - **Permanent Wearables**: `Golden Pit Vipers`, `Solana Jet-Pack`, `CoinGecko Crown`, `Neon Cyber-Scarf`, `Diamond Hands Gloves`, and the official **`La Familia Fedora`** (`@LaFamilia_so` — white fedora with black band and Spanish flag detail, `+5% Handling & +5% Score`) — equippable in **Boost + Look** or **Look Only** mode.

### 6. Onchain 1v1 PvP Mode (`PeerJS` + Solana Wallet Adapter)
- Host creates a 6-character room code & shareable invite link (`https://geckodash.vercel.app/?pvp=CODE`), locking Land, duration (`30s`–`120s`), Nitro (`Allowed`/`Blocked`), NFTs (`Active`/`Equalized`), and Friendly vs Token Wager mode.
- Wagers verify live CoinGecko liquidity and onchain Solana balances (`getBalance` / `getParsedTokenAccountsByOwner`), require cryptographic `signMessage` agreement signatures from both Host and Rival, sync attacks & positions in real time over WebRTC (`peerjs`), and support direct SOL settlement (`SystemProgram.transfer`).
- Includes **"PROBAR DUELO (SIMULAR RIVAL)"** for instant solo testing.

---

## Local Development

```bash
git clone https://github.com/MTheMoneyApe/gecko-dash.git
cd gecko-dash
npm install
cp .env.example .env
npm run dev
```

### Controls
- **PC / Laptop**: `▲` / `▼` (or `W` / `S`) to switch lanes • `Shift` for Nitro • `E` / `Enter` to use Alpha Pod item.
- **Mobile / Solana Seeker**: Large tactile buttons for Lane Up/Down, `[SHIFT] NITRO`, and `[E] ITEM`.
