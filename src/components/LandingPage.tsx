import React, { useEffect, useState } from 'react';
import type { GeckoId, LiveTokenData, TrackId } from '../types/game';
import { GECKOS, TRACKS } from '../data/gameData';
import { fetchQuickTokens, formatUsdPrice } from '../services/coingeckoService';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  Play,
  Swords,
  Fuel,
  MapPin,
  Box,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Sparkles,
} from 'lucide-react';

interface LandingPageProps {
  onStartGame: () => void;
  onOpenPvp: () => void;
  onSelectGeckoAndPlay: (geckoId: GeckoId) => void;
  onSelectTrackAndPlay: (trackId: TrackId) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartGame,
  onOpenPvp,
  onSelectGeckoAndPlay,
  onSelectTrackAndPlay,
}) => {
  const [liveTokens, setLiveTokens] = useState<LiveTokenData[]>([]);

  useEffect(() => {
    void fetchQuickTokens(false).then(setLiveTokens).catch(() => {});
  }, []);

  const nftGeckos = GECKOS.filter((g) => g.isNft);

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 pb-14">
      {/* Top Live Token Fuel Ticker Tape */}
      <div className="border-b-2 border-[#22c55e]/60 bg-[#05080f] px-3 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 overflow-x-auto text-[11px] font-bold">
            <span className="px-2 py-0.5 bg-[#22c55e] text-[#090d16] font-pixel text-[9px] shrink-0">
              LIVE TOKEN FUEL
            </span>
            {liveTokens.length > 0 ? (
              liveTokens.map((t) => {
                const pos = t.priceChange24h >= 0;
                return (
                  <span
                    key={t.symbol}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-slate-800 bg-[#090d16] shrink-0"
                  >
                    <span className="text-white">{t.symbol}</span>
                    <span className="text-slate-400">{formatUsdPrice(t.priceUsd)}</span>
                    <span
                      className={`inline-flex items-center gap-0.5 ${
                        pos ? 'text-[#22c55e]' : 'text-rose-400'
                      }`}
                    >
                      {pos ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {pos ? '+' : ''}
                      {t.priceChange24h.toFixed(1)}%
                    </span>
                  </span>
                );
              })
            ) : (
              <span className="text-slate-400">
                Conectando con CoinGecko Analyst &amp; Solana Onchain API...
              </span>
            )}
          </div>

          <div className="shrink-0">
            <WalletMultiButton className="gecko-wallet-btn" />
          </div>
        </div>
      </div>

      {/* HERO SECTION */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-6">
        <div className="pixel-box-green bg-[#0f172a] relative overflow-hidden">
          <div className="crt-scanlines pointer-events-none absolute inset-0 z-10" />
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Copy & Arcade CTAs */}
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center relative z-20">
              <div className="inline-flex items-center gap-2 self-start px-2.5 py-1 border border-[#9333ea] bg-[#9333ea]/20 text-purple-200 text-[10px] font-bold mb-4">
                <Sparkles className="h-3.5 w-3.5 text-[#22c55e]" />
                <span>SOLANA × COINGECKO LONG TAIL HACKATHON</span>
              </div>

              <h1 className="font-pixel text-2xl sm:text-4xl text-[#22c55e] leading-tight drop-shadow-[3px_3px_0px_#020617]">
                GECKO DASH
              </h1>
              <p className="font-pixel text-[11px] sm:text-xs text-cyan-300 mt-2">
                16-BIT SOLANA ARCADE RACER • LIVE TOKEN ECONOMY
              </p>

              <p className="text-xs sm:text-sm text-slate-300 mt-4 leading-relaxed">
                Corre en pistas neón impulsado por precios reales de CoinGecko, entrena a tus
                Geckos NFT en 6 Tierras unificadas, recoge cajas{' '}
                <strong className="text-amber-300">?</strong> estilo Mario Kart y desafía a otros
                jugadores en duelos <strong className="text-[#22c55e]">PvP 1v1</strong> sobre
                Solana.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStartGame}
                  className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-5 py-3.5 font-pixel text-xs flex items-center gap-2 hover:bg-emerald-400 cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>PRESS START — JUGAR AHORA</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenPvp}
                  className="pixel-btn bg-[#9333ea] border-2 border-purple-400 text-white px-5 py-3.5 font-pixel text-xs flex items-center gap-2 hover:bg-purple-600 cursor-pointer"
                >
                  <Swords className="h-4 w-4" />
                  <span>RETO PVP 1V1</span>
                </button>

                <a
                  href="https://x.com/geckodashdotfun"
                  target="_blank"
                  rel="noreferrer"
                  className="pixel-btn bg-[#090d16] border-2 border-cyan-400 text-cyan-300 px-4 py-3.5 font-pixel text-[11px] flex items-center gap-1.5 hover:bg-cyan-400/15"
                >
                  <span>𝕏</span>
                  <span>@geckodashdotfun</span>
                </a>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                <span className="px-2 py-0.5 border border-slate-700 bg-[#090d16]">
                  F2P 100% Jugable sin Wallet
                </span>
                <span className="px-2 py-0.5 border border-slate-700 bg-[#090d16]">
                  Phantom • Solflare • Backpack
                </span>
                <span className="px-2 py-0.5 border border-slate-700 bg-[#090d16]">
                  Solana Seeker Mobile Ready
                </span>
              </div>
            </div>

            {/* Right Pixel Hero Cover */}
            <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[360px] border-t-2 lg:border-t-0 lg:border-l-2 border-[#22c55e]/40 bg-[#090d16]">
              <img
                src="/hero-cover.png"
                alt="Gecko Dash 16-Bit Hero Cover"
                style={{ imageRendering: 'pixelated' }}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090d16]/70 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* 4 CORE MECHANICS ARCADE BLOCKS */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            MECÁNICAS CORE DEL ARCADE
          </h2>
          <span className="text-[11px] text-[#22c55e] font-bold">
            4 SISTEMAS INTEGRADOS
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="pixel-box-purple bg-[#0f172a] p-4">
            <div className="flex items-center gap-2 text-[#22c55e] font-pixel text-[11px] mb-2">
              <Fuel className="h-4 w-4 shrink-0" />
              <span>LIVE TOKEN FUEL</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Datos reales de CoinGecko Analyst &amp; Solana Onchain API. Tokens en{' '}
              <strong className="text-[#22c55e]">+24h%</strong> aumentan velocidad y nitro; en{' '}
              <strong className="text-rose-400">-24h%</strong> activan{' '}
              <strong>Degen Volatility</strong> con multiplicador extra.
            </p>
          </div>

          <div className="pixel-box-green bg-[#0f172a] p-4">
            <div className="flex items-center gap-2 text-cyan-300 font-pixel text-[11px] mb-2">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>6 UNIFIED LANDS</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Candy Street (F2P) + 5 Tierras NFT (Track + Training Land). Entrenar en la Tierra
              afín a los traits del Gecko otorga <strong className="text-[#22c55e]">XP x2</strong>{' '}
              y stats permanentes.
            </p>
          </div>

          <div className="pixel-box-purple bg-[#0f172a] p-4">
            <div className="flex items-center gap-2 text-amber-300 font-pixel text-[11px] mb-2">
              <Box className="h-4 w-4 shrink-0" />
              <span>MARIO KART ? BOXES</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Ruleta en pista ponderada por <strong>Item Luck</strong>: Red Candle Missiles,
              Rug-Pull Bananas, escudos, imanes y coleccionables equipables en el garaje.
            </p>
          </div>

          <div className="pixel-box-green bg-[#0f172a] p-4">
            <div className="flex items-center gap-2 text-purple-300 font-pixel text-[11px] mb-2">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>ONCHAIN 1V1 PVP</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Duelos P2P en vivo con reglas del Host, apuestas en tokens líquidos de Solana
              verificadas onchain y récords firmados con <code>signMessage</code>.
            </p>
          </div>
        </div>
      </section>

      {/* ROSTER GALLERY (5 NFT GECKOS) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            ROSTER CULTURAL DE GECKOS NFT
          </h2>
          <span className="text-[11px] text-slate-400">
            Haz clic en cualquiera para correr
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {nftGeckos.map((gecko) => (
            <button
              key={gecko.id}
              type="button"
              onClick={() => onSelectGeckoAndPlay(gecko.id)}
              className="pixel-box bg-[#0f172a] p-2.5 text-left hover:border-[#22c55e] transition cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="aspect-square w-full border border-slate-700 bg-[#090d16] overflow-hidden mb-2">
                  {gecko.portrait && (
                    <img
                      src={gecko.portrait}
                      alt={gecko.name}
                      style={{ imageRendering: 'pixelated' }}
                      className="h-full w-full object-cover group-hover:scale-105 transition"
                    />
                  )}
                </div>
                <div className="font-bold text-xs text-white truncate">{gecko.name}</div>
                <div className="text-[10px] text-slate-400 truncate">{gecko.origin}</div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {gecko.traits.map((t) => (
                    <span
                      key={t}
                      className="text-[9px] px-1.5 py-0.5 bg-slate-900 border border-slate-700 text-amber-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-2.5 text-[10px] font-bold text-[#22c55e] group-hover:underline">
                ▶ CORRER CON ESTE GECKO
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 6 UNIFIED LANDS GALLERY */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            LAS 6 TIERRAS (CIRCUITO + TRAINING LAND)
          </h2>
          <span className="text-[11px] text-slate-400">
            Elige una Tierra para iniciar
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TRACKS.map((track) => (
            <button
              key={track.id}
              type="button"
              onClick={() => onSelectTrackAndPlay(track.id)}
              className="pixel-box bg-[#0f172a] p-3 text-left hover:border-[#9333ea] transition cursor-pointer group"
            >
              <div className="h-24 w-full border border-slate-700 bg-[#090d16] overflow-hidden mb-2 relative">
                <img
                  src={track.bgImage}
                  alt={track.name}
                  style={{ imageRendering: 'pixelated' }}
                  className="h-full w-full object-cover group-hover:scale-105 transition"
                />
                <span className="absolute top-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.5 bg-[#090d16]/90 border border-[#9333ea] text-purple-200">
                  {track.isNftLand ? 'NFT LAND' : 'F2P BASE'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold text-xs text-white">{track.name}</div>
                <span className="text-[10px] text-amber-300 font-bold">
                  {track.affinityTraits.join(' / ')}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                {track.subtitle}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-3 sm:px-6 mt-10 pt-5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div>
          <strong className="text-[#22c55e]">GECKO DASH</strong> • Solana × CoinGecko Long Tail
          Hackathon
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href="https://geckodash.vercel.app/"
            target="_blank"
            rel="noreferrer"
            className="text-cyan-300 hover:underline"
          >
            geckodash.vercel.app
          </a>
          <a
            href="https://x.com/geckodashdotfun"
            target="_blank"
            rel="noreferrer"
            className="text-[#22c55e] hover:underline font-bold"
          >
            𝕏 @geckodashdotfun
          </a>
          <a
            href="https://github.com/MTheMoneyApe/gecko-dash"
            target="_blank"
            rel="noreferrer"
            className="text-purple-300 hover:underline"
          >
            GitHub Repo
          </a>
        </div>
      </footer>
    </div>
  );
};
