import { feedLabel } from '../utils/feed';
import React, { useEffect, useState } from 'react';
import type { GeckoId, LiveTokenData, TrackId } from '../types/game';
import type { Locale, TranslationDict } from '../i18n/translations';
import {
  getLocalizedCollectible,
  getLocalizedGecko,
  getLocalizedTrack,
} from '../i18n/gameDataLocale';
import { GECKOS, TRACKS, COLLECTIBLES } from '../data/gameData';
import { formatUsdPrice } from '../services/coingeckoService';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import {
  GRAPHICS_PRESETS,
  loadGraphicsTier,
  saveGraphicsTier,
  subscribeGraphicsTier,
  type GraphicsTier,
} from '../utils/graphicsQuality';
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
  HelpCircle,
  Zap,
  Trophy,
} from 'lucide-react';

interface LandingPageProps {
  onStartGame: () => void;
  onOpenGarage: () => void;
  onOpenPvp: () => void;
  onOpenLeaderboard: () => void;
  onOpenHowToPlay: () => void;
  liveTokens: LiveTokenData[];
  onSelectTokenAndPlay: (token: LiveTokenData) => void;
  onSelectGeckoAndPlay: (geckoId: GeckoId) => void;
  onSelectTrackAndPlay: (trackId: TrackId) => void;
  ownsFedora: boolean;
  onEquipLaFamiliaFedora?: () => void;
  locale: Locale;
  onChangeLocale: (loc: Locale) => void;
  t: TranslationDict;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartGame,
  onOpenGarage,
  onOpenPvp,
  onOpenLeaderboard,
  onOpenHowToPlay,
  liveTokens,
  onSelectTokenAndPlay,
  onSelectGeckoAndPlay,
  onSelectTrackAndPlay,
  ownsFedora,
  onEquipLaFamiliaFedora,
  locale,
  onChangeLocale,
  t,
}) => {
  const [graphicsTier, setGraphicsTier] = useState<GraphicsTier>(() => loadGraphicsTier());

  useEffect(() => {
    return subscribeGraphicsTier(setGraphicsTier);
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#090d16] text-slate-100 pb-10">
      {/* Top Live Token Fuel Ticker Tape */}
      <div className="border-b-2 border-[#22c55e]/60 bg-[#05080f] px-3 py-1">
        <div className="max-w-7xl mx-auto flex flex-wrap md:flex-nowrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto text-[11px] font-bold">
            <span className="px-2 py-0.5 bg-[#22c55e] text-[#090d16] font-pixel text-[9px] shrink-0">
              {t.header.liveTokenFuel}
            </span>
            <a
              href="https://www.coingecko.com/en/api"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-1.5 py-0.5 border border-[#22c55e]/45 bg-[#22c55e]/10 text-[10px] font-bold text-[#22c55e] hover:bg-[#22c55e]/20 hover:border-[#22c55e] transition whitespace-nowrap shrink-0"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e] animate-pulse" />
              <span>Powered by CoinGecko API</span>
              <span className="text-[9px] text-slate-200">{feedLabel(liveTokens)}</span>
            </a>
            <span className="text-[10px] text-slate-400 font-normal shrink-0 whitespace-nowrap">
              {t.landing.tokenFuelMicro}
            </span>
            {liveTokens.length === 0 ? (
              <span className="text-slate-400 text-[10px]">
                {t.header.loadingPrices}
              </span>
            ) : (
              liveTokens.map((tItem) => {
                const pos = tItem.priceChange24h >= 0;
                return (
                  <button
                    key={tItem.symbol}
                    type="button"
                    onClick={() => onSelectTokenAndPlay(tItem)}
                    title={t.header.selectFuelTitle}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-slate-800 bg-[#090d16] hover:border-[#22c55e] transition cursor-pointer shrink-0"
                  >
                    <span className="text-white">{tItem.symbol}</span>
                    <span className="text-slate-300 font-mono">
                      {formatUsdPrice(tItem.priceUsd)}
                    </span>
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
                      {tItem.priceChange24h.toFixed(1)}%
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center bg-[#090d16] border-2 border-slate-700 p-0.5 text-[10px] font-bold"
              title={t.graphics.label}
              role="group"
              aria-label={t.graphics.label}
            >
              {(['16bit', '32bit', '64bit'] as GraphicsTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => {
                    setGraphicsTier(tier);
                    saveGraphicsTier(tier);
                  }}
                  className={`px-1.5 py-1 cursor-pointer transition ${
                    graphicsTier === tier
                      ? 'bg-cyan-400 text-[#090d16]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {GRAPHICS_PRESETS[tier].label}
                </button>
              ))}
            </div>
            <div className="flex items-center bg-[#090d16] border-2 border-slate-700 p-0.5 text-[10px] font-bold">
              {(['en', 'es', 'zh'] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => onChangeLocale(loc)}
                  className={`px-2 py-1 cursor-pointer transition ${
                    locale === loc
                      ? 'bg-[#22c55e] text-[#090d16]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {loc === 'en' ? 'EN' : loc === 'es' ? 'ES' : '中文'}
                </button>
              ))}
            </div>
            <WalletMultiButton className="gecko-wallet-btn" />
          </div>
        </div>
      </div>

      {/* HERO SECTION */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-3">
        <div className="pixel-box-green bg-[#0f172a] relative overflow-hidden">
          <div className="crt-scanlines pointer-events-none absolute inset-0 z-10" />
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-center">
            {/* Left Copy & Arcade CTAs */}
            <div className="lg:col-span-5 p-3 sm:p-5 flex flex-col justify-center relative z-20">
              <div className="inline-flex items-center gap-2 self-start px-2.5 py-1 border border-[#9333ea] bg-[#9333ea]/20 text-purple-200 text-[10px] font-bold mb-4">
                <Sparkles className="h-3.5 w-3.5 text-[#22c55e]" />
                <span>{t.landing.badge}</span>
              </div>

              <h1 className="font-pixel text-xl sm:text-3xl text-[#22c55e] leading-tight drop-shadow-[3px_3px_0px_#020617]">
                GECKO DASH
              </h1>
              <p className="font-pixel text-[10px] sm:text-xs text-cyan-300 mt-2">
                {t.landing.heroSubtitle}
              </p>

              <p className="text-xs sm:text-sm text-slate-200 mt-4 leading-relaxed">
                {t.landing.heroDesc}
              </p>

              <div className="mt-3 space-y-2.5">
                <button
                  type="button"
                  onClick={onStartGame}
                  className="pixel-btn w-full sm:w-auto bg-[#22c55e] border-2 border-emerald-200 text-[#090d16] px-6 py-3.5 font-pixel text-xs flex items-center justify-center sm:justify-start gap-3 hover:bg-emerald-400 shadow-[0_0_20px_rgba(34,197,94,0.35)] cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-current shrink-0" />
                  <div className="text-left">
                    <div>{t.landing.pressStart}</div>
                    <div className="font-sans text-[11px] font-bold text-[#052e16] mt-0.5">
                      {t.landing.playFreeSubtitle}
                    </div>
                  </div>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenPvp}
                    className="pixel-btn bg-[#9333ea]/90 border-2 border-purple-400 text-white px-3.5 py-2.5 font-pixel text-[10px] flex items-center gap-1.5 hover:bg-purple-600 cursor-pointer"
                  >
                    <Swords className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.landing.pvpArena}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenHowToPlay}
                    className="pixel-btn bg-[#090d16] border-2 border-amber-400/80 text-amber-300 px-3.5 py-2.5 font-pixel text-[10px] flex items-center gap-1.5 hover:bg-amber-400/15 cursor-pointer"
                  >
                    <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.landing.howToPlay}</span>
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a
                  href="https://x.com/geckodashdotfun"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pixel-btn bg-[#090d16] border border-cyan-400/70 text-cyan-300 px-3 py-1.5 text-[10px] font-bold flex items-center gap-1.5 hover:bg-cyan-400/15"
                >
                  <span>𝕏</span>
                  <span>@geckodashdotfun</span>
                </a>
                <a
                  href="https://t.me/geckodashdotfun"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pixel-btn bg-[#090d16] border border-sky-400/70 text-sky-300 px-3 py-1.5 text-[10px] font-bold flex items-center gap-1.5 hover:bg-sky-400/15"
                >
                  <span>✈️</span>
                  <span>{t.community.telegramCommunity}</span>
                </a>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                <span className="px-2 py-0.5 border border-slate-700 bg-[#090d16]">
                  {t.landing.f2pTag}
                </span>
                <span className="px-2 py-0.5 border border-slate-700 bg-[#090d16]">
                  {t.landing.walletsTag}
                </span>
                <span className="px-2 py-0.5 border border-slate-700 bg-[#090d16]">
                  {t.landing.seekerTag}
                </span>
              </div>
            </div>

            {/* Right Pixel Hero Cover (16:9 full, uncropped) */}
            <div className="lg:col-span-7 relative w-full aspect-video border-t-2 lg:border-t-0 lg:border-l-2 border-[#22c55e]/40 bg-[#090d16] overflow-hidden">
              <img
                src="/hero-cover.png"
                alt="Gecko Dash 16-Bit Hero Cover"
                style={{ imageRendering: 'pixelated' }}
                className="w-full aspect-video object-contain block"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d16]/30 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS IN 3 STEPS */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-5">
        <h2 className="font-pixel text-xs sm:text-sm text-white mb-3">
          {t.landing.stepsTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="pixel-box bg-[#0f172a] border-2 border-[#22c55e]/50 p-4">
            <div className="flex items-center gap-2 text-[#22c55e] font-pixel text-[10px] mb-2">
              <Play className="h-4 w-4 shrink-0" />
              <span>{t.landing.step1Title}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{t.landing.step1Desc}</p>
          </div>
          <div className="pixel-box bg-[#0f172a] border-2 border-cyan-400/50 p-4">
            <div className="flex items-center gap-2 text-cyan-300 font-pixel text-[10px] mb-2">
              <Zap className="h-4 w-4 shrink-0" />
              <span>{t.landing.step2Title}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{t.landing.step2Desc}</p>
          </div>
          <div className="pixel-box bg-[#0f172a] border-2 border-purple-400/50 p-4">
            <div className="flex items-center gap-2 text-purple-300 font-pixel text-[10px] mb-2">
              <Trophy className="h-4 w-4 shrink-0" />
              <span>{t.landing.step3Title}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{t.landing.step3Desc}</p>
          </div>
        </div>
      </section>

      {/* 4 CORE MECHANICS ARCADE BLOCKS */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            {t.landing.mechanicsTitle}
          </h2>
          <span className="text-[11px] text-[#22c55e] font-bold">
            {t.landing.mechanicsCount}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="pixel-box-purple bg-[#0f172a] p-4">
            <div className="flex items-center gap-2 text-[#22c55e] font-pixel text-[11px] mb-2">
              <Fuel className="h-4 w-4 shrink-0" />
              <span>{t.landing.mech1Title}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{t.landing.mech1Desc}</p>
          </div>

          <div className="pixel-box-green bg-[#0f172a] p-4">
            <div className="flex items-center gap-2 text-cyan-300 font-pixel text-[11px] mb-2">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{t.landing.mech2Title}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{t.landing.mech2Desc}</p>
          </div>

          <div className="pixel-box-purple bg-[#0f172a] p-4">
            <div className="flex items-center gap-2 text-amber-300 font-pixel text-[11px] mb-2">
              <Box className="h-4 w-4 shrink-0" />
              <span>{t.landing.mech3Title}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{t.landing.mech3Desc}</p>
          </div>

          <div className="pixel-box-green bg-[#0f172a] p-4">
            <div className="flex items-center gap-2 text-purple-300 font-pixel text-[11px] mb-2">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{t.landing.mech4Title}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{t.landing.mech4Desc}</p>
          </div>
        </div>
      </section>

      {/* ROSTER GALLERY (6 GECKOS) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            {t.landing.rosterTitle}
          </h2>
          <span className="text-[11px] text-slate-400">{t.landing.rosterHint}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {GECKOS.map((gecko) => {
            const locGecko = getLocalizedGecko(gecko, locale);
            return (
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
                  <div className="text-[10px] text-slate-400 truncate">{locGecko.origin}</div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {gecko.traits.map((tr) => (
                      <span
                        key={tr}
                        className="text-[9px] px-1.5 py-0.5 bg-slate-900 border border-slate-700 text-amber-300"
                      >
                        {tr}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-2.5 text-[10px] font-bold text-[#22c55e] group-hover:underline">
                  {t.landing.runWithGecko}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* QUICK ACCESS CARDS: GARAGE, PVP ESCROW, RANKING */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onOpenGarage}
            className="pixel-box bg-[#0f172a] p-4 text-left hover:border-amber-400 transition cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-pixel text-[11px] text-amber-300">
                  🎩 {t.landing.quickGarageTitle}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t.landing.quickGarageDesc}
              </p>
            </div>
            <div className="mt-3 text-[11px] font-bold text-amber-300 group-hover:underline">
              {t.landing.quickGarageCta}
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenPvp}
            className="pixel-box-purple bg-[#0f172a] p-4 text-left hover:border-[#22c55e] transition cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-pixel text-[11px] text-purple-300">
                  ⚔️ {t.landing.quickPvpTitle}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t.landing.quickPvpDesc}
              </p>
            </div>
            <div className="mt-3 text-[11px] font-bold text-[#22c55e] group-hover:underline">
              {t.landing.quickPvpCta}
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="pixel-box bg-[#0f172a] p-4 text-left hover:border-cyan-400 transition cursor-pointer group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-pixel text-[11px] text-cyan-300">
                  🏆 {t.landing.quickRankingTitle}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t.landing.quickRankingDesc}
              </p>
            </div>
            <div className="mt-3 text-[11px] font-bold text-cyan-300 group-hover:underline">
              {t.landing.quickRankingCta}
            </div>
          </button>
        </div>
      </section>

      {/* WEARABLES & COLLAB SHOWCASE */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            {t.landing.wearablesTitle}
          </h2>
          <a
            href="https://x.com/LaFamilia_so"
            target="_blank"
            rel="noreferrer"
            className="text-[11px] font-bold text-amber-300 hover:underline"
          >
            Collab: @LaFamilia_so ↗
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {COLLECTIBLES.map((item) => {
            const isFedora = item.id === 'la_familia_fedora';
            const locItem = getLocalizedCollectible(item, locale);
            return (
              <div
                key={item.id}
                className={
                  isFedora
                    ? 'pixel-box p-3.5 border-2 border-amber-400 bg-gradient-to-br from-[#1f1209] via-[#0f172a] to-[#2a0a12] shadow-[0_0_20px_rgba(251,191,36,0.2)] flex flex-col justify-between gap-3'
                    : 'pixel-box bg-[#0f172a] p-3.5 flex flex-col justify-between gap-2'
                }
              >
                <div>
                  {isFedora && (
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center px-2 py-0.5 bg-gradient-to-r from-amber-400 via-yellow-400 to-rose-500 text-[#090d16] font-pixel text-[9px] font-bold">
                        {t.landing.officialCollab}
                      </span>
                      <a
                        href="https://x.com/LaFamilia_so"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] font-bold text-amber-300 hover:underline"
                      >
                        𝕏 @LaFamilia_so
                      </a>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    <div
                      className={`h-11 w-11 shrink-0 flex items-center justify-center text-2xl border ${
                        isFedora
                          ? 'border-amber-400 bg-[#090d16]'
                          : 'border-slate-700 bg-[#090d16]'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-white truncate">
                        {locItem.name}
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        {locItem.description}
                      </p>
                    </div>
                  </div>
                </div>

                {isFedora && (
                  <button
                    type="button"
                    onClick={() =>
                      onEquipLaFamiliaFedora
                        ? onEquipLaFamiliaFedora()
                        : onStartGame()
                    }
                    className="pixel-btn w-full bg-gradient-to-r from-amber-400 to-rose-500 border-2 border-amber-200 text-[#090d16] px-3 py-2 font-pixel text-[10px] font-bold hover:brightness-110 cursor-pointer"
                  >
                    {ownsFedora ? t.landing.equipFedoraBtn : '🎩 La Familia Fedora · 50 🍬'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6 UNIFIED LANDS GALLERY */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            {t.landing.landsTitle}
          </h2>
          <span className="text-[11px] text-slate-400">{t.landing.landsHint}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TRACKS.map((track) => {
            const locTrack = getLocalizedTrack(track, locale);
            const diffClass =
              track.difficulty === 'EASY'
                ? 'border-emerald-400 text-emerald-300'
                : track.difficulty === 'MEDIUM'
                ? 'border-amber-400 text-amber-300'
                : 'border-rose-400 text-rose-300';
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrackAndPlay(track.id)}
                className="pixel-box bg-[#0f172a] p-3 text-left hover:border-[#9333ea] transition cursor-pointer group"
              >
                <div className="h-24 w-full border border-slate-700 bg-[#090d16] overflow-hidden mb-2 relative">
                  <img
                    src={track.bgImage}
                    alt={locTrack.name}
                    style={{ imageRendering: 'pixelated' }}
                    className="h-full w-full object-cover group-hover:scale-105 transition"
                  />
                  <span className="absolute top-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.5 bg-[#090d16]/90 border border-[#9333ea] text-purple-200">
                    {track.isNftLand ? t.tracks.nftLand : t.tracks.f2pBase}
                  </span>
                  <span
                    className={`absolute top-1.5 right-1.5 text-[9px] font-bold px-1.5 py-0.5 bg-[#090d16]/90 border ${diffClass}`}
                  >
                    {track.difficulty}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-xs text-white">{locTrack.name}</div>
                  <span className="text-[10px] text-amber-300 font-bold">
                    {track.affinityTraits.join(' / ')}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {locTrack.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-3 sm:px-6 mt-10 pt-5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            <strong className="text-[#22c55e]">GECKO DASH</strong> • Solana × CoinGecko Long Tail
            Hackathon
          </span>
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#22c55e]/50 bg-[#22c55e]/10 text-[10px] font-bold text-[#22c55e] hover:bg-[#22c55e]/20 hover:border-[#22c55e] transition whitespace-nowrap"
          >
            <span>Powered by CoinGecko API</span>
            <span aria-hidden="true">↗</span>
          </a>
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
            rel="noopener noreferrer"
            className="text-[#22c55e] hover:underline font-bold"
          >
            𝕏 @geckodashdotfun
          </a>
          <a
            href="https://t.me/geckodashdotfun"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-300 hover:underline font-bold"
          >
            ✈️ {t.community.telegramCommunity}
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
