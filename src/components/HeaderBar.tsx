import { feedLabel } from '../utils/feed';
import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Gamepad2,
  Swords,
  Home,
  Play,
  Car,
  Trophy,
  Volume2,
  VolumeX,
  Droplets,
  X,
  HelpCircle,
  TrendingUp,
  TrendingDown,
  Settings,
  Zap,
} from 'lucide-react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import type { AppTab, LiveTokenData, MobileControlMode, SandboxMode } from '../types/game';
import type { Locale, TranslationDict } from '../i18n/translations';
import type { MediaEmbed } from './AudioSettingsModal';
import { useSolanaNetwork } from '../contexts/SolanaNetworkContext';
import { requestDevnetAirdrop } from '../services/pvpService';
import { formatUsdPrice } from '../services/coingeckoService';
import { soundEngine } from '../utils/soundEngine';
import {
  GRAPHICS_PRESETS,
  loadGraphicsTier,
  saveGraphicsTier,
  subscribeGraphicsTier,
  loadShowFps,
  saveShowFps,
  subscribeShowFps,
  loadShowItemToasts,
  saveShowItemToasts,
  subscribeShowItemToasts,
  type GraphicsTier,
} from '../utils/graphicsQuality';

interface HeaderBarProps {
  mobileControls: MobileControlMode;
  onChangeMobileControls: (mode: MobileControlMode) => void;
  sandboxMode: SandboxMode;
  onToggleSandbox: (mode: SandboxMode) => void;
  candyBalance: number;
  onOpenCandies?: () => void;
  sugarRushActive: boolean;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  selectedTokenSymbol: string;
  liveTokens: LiveTokenData[];
  onSelectTokenAndPlay: (token: LiveTokenData) => void;
  locale: Locale;
  onChangeLocale: (loc: Locale) => void;
  onOpenAudio: () => void;
  onOpenHowToPlay: () => void;
  activeMedia?: MediaEmbed | null;
  onStopMedia?: () => void;
  t: TranslationDict;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  mobileControls,
  onChangeMobileControls,
  sandboxMode,
  onToggleSandbox,
  candyBalance,
  onOpenCandies,
  sugarRushActive,
  activeTab,
  onSelectTab,
  selectedTokenSymbol,
  liveTokens,
  onSelectTokenAndPlay,
  locale,
  onChangeLocale,
  onOpenAudio,
  onOpenHowToPlay,
  activeMedia,
  onStopMedia,
  t,
}) => {
  const { connection } = useConnection();
  const { connected, publicKey } = useWallet();
  const { network, setNetwork } = useSolanaNetwork();
  const [bannerError, setBannerError] = useState(false);
  const [pfpError, setPfpError] = useState(false);
  const [airdropping, setAirdropping] = useState(false);
  const [airdropMsg, setAirdropMsg] = useState<string | null>(null);
  const [airdropFallbackUrl, setAirdropFallbackUrl] = useState<string | null>(null);
  const [graphicsTier, setGraphicsTier] = useState<GraphicsTier>(() => loadGraphicsTier());
  const [showFps, setShowFps] = useState<boolean>(() => loadShowFps());
  const [showItemToasts, setShowItemToasts] = useState<boolean>(() => loadShowItemToasts());
  const [masterVolumePct, setMasterVolumePct] = useState<number>(() =>
    Math.round(soundEngine.getMasterVolume() * 100)
  );
  const [isMuted, setIsMuted] = useState<boolean>(
    () => soundEngine.isMuted() || soundEngine.getMasterVolume() <= 0
  );
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const lastPreviewTickRef = useRef<number>(0);

  useEffect(() => {
    return subscribeGraphicsTier(setGraphicsTier);
  }, []);

  useEffect(() => {
    return subscribeShowFps(setShowFps);
  }, []);

  useEffect(() => {
    return subscribeShowItemToasts(setShowItemToasts);
  }, []);

  useEffect(() => {
    const unsubVol = soundEngine.subscribeMasterVolume((volume) => {
      setMasterVolumePct(Math.round(volume * 100));
      setIsMuted(soundEngine.isMuted() || volume <= 0);
    });
    const unsubMute = soundEngine.subscribeMute((muted) => {
      setIsMuted(muted || soundEngine.getMasterVolume() <= 0);
    });
    return () => {
      unsubVol();
      unsubMute();
    };
  }, []);

  const handleMasterVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const pct = Math.max(0, Math.min(100, Number(e.target.value)));
    setMasterVolumePct(pct);
    setIsMuted(pct === 0);
    soundEngine.setMasterVolume(pct / 100);
  };

  const handleMasterVolumeRelease = () => {
    const now = Date.now();
    if (now - lastPreviewTickRef.current < 80) return;
    lastPreviewTickRef.current = now;
    soundEngine.unlock();
    soundEngine.playVolumePreviewTick();
  };

  useEffect(() => {
    if (!settingsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen]);

  const handleFaucet = async () => {
    if (!connected || !publicKey || airdropping) return;
    setAirdropping(true);
    setAirdropMsg(null);
    setAirdropFallbackUrl(null);
    try {
      const res = await requestDevnetAirdrop(connection, publicKey);
      if (res.ok) {
        setAirdropMsg(t.network.faucetOk);
      } else {
        setAirdropMsg(t.network.faucetErr);
        setAirdropFallbackUrl(res.fallbackUrl ?? 'https://faucet.solana.com');
      }
    } catch {
      setAirdropMsg(t.network.faucetErr);
    } finally {
      setAirdropping(false);
      setTimeout(() => {
        setAirdropMsg(null);
        setAirdropFallbackUrl(null);
      }, 8000);
    }
  };

  const tabs: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: t.nav.home, icon: <Home className="h-3.5 w-3.5" /> },
    { id: 'play', label: t.nav.play, icon: <Play className="h-3.5 w-3.5" /> },
    { id: 'garage', label: t.nav.garage, icon: <Car className="h-3.5 w-3.5" /> },
    { id: 'pvp', label: t.nav.pvp, icon: <Swords className="h-3.5 w-3.5" /> },
    { id: 'leaderboard', label: t.nav.leaderboard, icon: <Trophy className="h-3.5 w-3.5" /> },
    { id: 'booster', label: t.nav.booster, icon: <Zap className="h-3.5 w-3.5" /> },
  ];

  return (
    <header className="relative border-b-2 border-[#22c55e]/50 bg-[#090d16]">
      {/* Live Token Fuel Ribbon */}
      <div className="border-b border-[#22c55e]/40 bg-[#05080f] px-3 py-1">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-2 text-[11px] font-bold shrink-0">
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
          </div>

          <div className="flex items-center gap-2 overflow-x-auto text-[11px] font-bold">
            {liveTokens.length === 0 ? (
              <span className="text-slate-400 text-[10px]">{t.header.loadingPrices}</span>
            ) : (
              liveTokens.map((tItem) => {
                const pos = tItem.priceChange24h >= 0;
                const isSelected = selectedTokenSymbol.toUpperCase() === tItem.symbol.toUpperCase();
                return (
                  <button
                    key={tItem.symbol}
                    type="button"
                    onClick={() => onSelectTokenAndPlay(tItem)}
                    title={t.header.selectFuelTitle}
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 border transition cursor-pointer shrink-0 ${
                      isSelected
                        ? 'border-[#22c55e] bg-[#22c55e]/15'
                        : 'border-slate-800 bg-[#090d16] hover:border-[#22c55e]/70'
                    }`}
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
        </div>
      </div>

      {/* Banner background with /banner.png + fallback */}
      <div className="relative min-h-[4.5rem] sm:min-h-[5rem] w-full flex flex-col justify-between gap-1.5 py-1.5 px-3">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {!bannerError ? (
            <img
              src="/banner.png"
              alt="Gecko Dash Banner"
              onError={() => setBannerError(true)}
              className="h-full w-full object-cover opacity-55"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background:
                  'linear-gradient(135deg, #090d16 0%, #1e1b4b 45%, #14532d 100%)',
              }}
            >
              <div
                className="h-full w-full opacity-25"
                style={{
                  backgroundImage:
                    'linear-gradient(#22c55e 1px, transparent 1px), linear-gradient(90deg, #9333ea 1px, transparent 1px)',
                  backgroundSize: '24px 24px',
                }}
              />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/60 to-transparent" />
          <div className="crt-scanlines pointer-events-none absolute inset-0" />
        </div>

        {/* Top controls: Sandbox Switcher, Network, Language EN|ES|中文, Audio, X, Wallet */}
        <div className="relative z-30 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 bg-[#090d16]/90 px-2.5 py-1.5 pixel-box border-[#9333ea]">
            <Gamepad2 className="h-4 w-4 text-[#22c55e] shrink-0" />
            <span className="font-pixel text-[10px] text-slate-300 hidden sm:inline">
              {t.header.sandbox}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onToggleSandbox('F2P')}
                className={`px-2 py-1 text-[10px] font-bold tracking-wider transition cursor-pointer ${
                  sandboxMode === 'F2P'
                    ? 'bg-[#22c55e] text-[#090d16]'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                F2P
              </button>
              <button
                type="button"
                onClick={() => onToggleSandbox('NFT_HOLDER')}
                className={`px-2 py-1 text-[10px] font-bold tracking-wider transition cursor-pointer flex items-center gap-1 ${
                  sandboxMode === 'NFT_HOLDER'
                    ? 'bg-[#9333ea] text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                NFT HOLDER
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Solana Network Selector: DEVNET | MAINNET */}
            <div className="flex items-center bg-[#090d16]/95 border-2 border-slate-700 p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setNetwork('devnet')}
                className={`px-2 py-1 cursor-pointer transition ${
                  network === 'devnet'
                    ? 'bg-amber-400 text-[#090d16]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.network.devnet}
              </button>
              <button
                type="button"
                onClick={() => setNetwork('mainnet-beta')}
                className={`px-2 py-1 cursor-pointer transition ${
                  network === 'mainnet-beta'
                    ? 'bg-[#9333ea] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.network.mainnet}
              </button>
            </div>

            {network === 'devnet' && connected && publicKey && (
              <button
                type="button"
                disabled={airdropping}
                onClick={() => void handleFaucet()}
                className="pixel-btn bg-amber-400/15 border-2 border-amber-400 text-amber-300 px-2 py-1 text-[10px] font-bold flex items-center gap-1 hover:bg-amber-400/25 cursor-pointer disabled:opacity-50"
                title={t.network.faucet}
              >
                <Droplets className="h-3 w-3" />
                <span className="hidden lg:inline">
                  {airdropping ? t.network.faucetSending : '+1 DEVNET SOL'}
                </span>
              </button>
            )}

            {/* Settings */}
            <div className="relative" ref={settingsRef}>
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                className={`pixel-btn bg-[#090d16]/90 border-2 px-2.5 py-1.5 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition ${
                  settingsOpen
                    ? 'border-cyan-400 text-cyan-300 bg-cyan-400/15'
                    : 'border-slate-600 text-slate-200 hover:border-cyan-400 hover:text-cyan-300'
                }`}
                title={t.header.settingsTitle}
                aria-expanded={settingsOpen}
                aria-haspopup="true"
              >
                <Settings className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{GRAPHICS_PRESETS[graphicsTier].label}</span>
              </button>

              {settingsOpen && (
                <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 [@media(min-width:640px)_and_(min-height:501px)]:absolute [@media(min-width:640px)_and_(min-height:501px)]:top-full [@media(min-width:640px)_and_(min-height:501px)]:left-0 [@media(min-width:640px)_and_(min-height:501px)]:right-auto [@media(min-width:640px)_and_(min-height:501px)]:translate-x-0 [@media(min-width:640px)_and_(min-height:501px)]:translate-y-0 [@media(min-width:640px)_and_(min-height:501px)]:mt-1.5 max-h-[90dvh] [@media(min-width:640px)_and_(min-height:501px)]:max-h-[calc(100dvh-8.5rem)] overflow-y-auto w-64 bg-[#090d16] border-2 border-cyan-400 shadow-[4px_4px_0px_#020617] p-3 z-50 space-y-2">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                    <span className="font-pixel text-[9px] text-cyan-300">
                      ⚙️ {t.header.settingsTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(false)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                      aria-label={t.howToPlay.close}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div>
                    <div className="text-[10px] font-bold text-slate-300 mb-1.5">
                      {t.graphics.label}
                    </div>
                    <div
                      className="grid grid-cols-3 gap-1 bg-[#05080f] border border-slate-700 p-0.5 text-[10px] font-bold"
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
                          className={`py-1 cursor-pointer transition ${
                            graphicsTier === tier
                              ? 'bg-cyan-400 text-[#090d16]'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {GRAPHICS_PRESETS[tier].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div role="group" aria-label={t.header.mobileControls}>
                    <div className="mb-1.5 text-[11px] font-bold text-slate-200">
                      {t.header.mobileControls}
                    </div>
                    <div className="grid grid-cols-2 gap-1 border border-slate-700 bg-[#05080f] p-1">
                      {(['swipe', 'buttons'] as const).map(mode => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={mobileControls === mode}
                          onClick={() => onChangeMobileControls(mode)}
                          className="min-h-11 cursor-pointer touch-manipulation text-xs font-bold text-slate-300 aria-pressed:bg-cyan-400 aria-pressed:text-slate-950"
                        >
                          {t.header[mode]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                        {isMuted || masterVolumePct === 0 ? (
                          <VolumeX className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                        )}
                        <span>{t.header.masterVolumeLabel}</span>
                      </span>
                      <span
                        data-testid="master-volume-value"
                        className="font-mono text-[11px] font-bold text-cyan-300 tabular-nums"
                      >
                        {masterVolumePct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={masterVolumePct}
                      onChange={handleMasterVolumeChange}
                      onPointerUp={handleMasterVolumeRelease}
                      onTouchEnd={handleMasterVolumeRelease}
                      onKeyUp={handleMasterVolumeRelease}
                      data-testid="master-volume-slider"
                      aria-label={t.header.masterVolumeLabel}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={masterVolumePct}
                      aria-valuetext={`${masterVolumePct}%`}
                      className="w-full h-7 touch-manipulation accent-cyan-400 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                    <span className="text-[11px] font-bold text-slate-200">
                      {t.header.showFpsLabel}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={showFps}
                      onClick={() => {
                        const next = !showFps;
                        setShowFps(next);
                        saveShowFps(next);
                      }}
                      className={`px-2.5 py-1 text-[10px] font-bold border transition cursor-pointer shrink-0 ${
                        showFps
                          ? 'bg-[#22c55e] border-emerald-300 text-[#090d16]'
                          : 'bg-slate-800 border-slate-600 text-slate-300 hover:text-white'
                      }`}
                    >
                      {showFps ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                    <span className="text-[11px] font-bold text-slate-200">
                      {t.header.showItemToastsLabel}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={showItemToasts}
                      onClick={() => {
                        const next = !showItemToasts;
                        setShowItemToasts(next);
                        saveShowItemToasts(next);
                      }}
                      className={`px-2.5 py-1 text-[10px] font-bold border transition cursor-pointer shrink-0 ${
                        showItemToasts
                          ? 'bg-[#22c55e] border-emerald-300 text-[#090d16]'
                          : 'bg-slate-800 border-slate-600 text-slate-300 hover:text-white'
                      }`}
                    >
                      {showItemToasts ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Language Switcher: EN | ES | 中文 */}
            <div className="flex items-center bg-[#090d16]/95 border-2 border-slate-700 p-0.5 text-[10px] font-bold">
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

            <button
              type="button"
              onClick={onOpenHowToPlay}
              className="pixel-btn bg-[#090d16]/90 border-2 border-amber-400/80 text-amber-300 px-2.5 py-1.5 text-[10px] font-bold flex items-center gap-1 hover:bg-amber-400/15 cursor-pointer"
              title={t.header.howToPlay}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>? {t.header.howToPlay}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAudio}
              className={`pixel-btn bg-[#090d16]/90 border-2 px-2.5 py-1.5 text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                isMuted || masterVolumePct === 0
                  ? 'border-rose-400/80 text-rose-300 hover:bg-rose-400/15'
                  : 'border-[#22c55e]/80 text-[#22c55e] hover:bg-[#22c55e]/15'
              }`}
              title={t.audio.title}
            >
              {isMuted || masterVolumePct === 0 ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{t.audio.button}</span>
            </button>

            {activeMedia && (
              <div className="flex items-center bg-[#22c55e]/20 border-2 border-[#22c55e] text-[#22c55e] text-[10px] font-bold">
                <button
                  type="button"
                  onClick={onOpenAudio}
                  className="px-2 py-1 hover:bg-[#22c55e]/20 cursor-pointer"
                  title={activeMedia.title}
                >
                  🎵 BGM ON
                </button>
                {onStopMedia && (
                  <button
                    type="button"
                    onClick={onStopMedia}
                    className="px-1.5 py-1 border-l border-[#22c55e]/50 hover:text-rose-300 cursor-pointer"
                    title={t.audio.closePlayer}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}

            <a
              href="https://x.com/geckodashdotfun"
              target="_blank"
              rel="noopener noreferrer"
              className="pixel-btn bg-[#090d16]/90 border-2 border-cyan-400/80 text-cyan-300 px-2.5 py-1.5 text-[10px] font-bold flex items-center gap-1 hover:bg-cyan-400/15"
              title="Gecko Dash en X"
            >
              <span>𝕏</span>
              <span className="hidden md:inline">@geckodashdotfun</span>
            </a>

            <a
              href="https://t.me/geckodashdotfun"
              target="_blank"
              rel="noopener noreferrer"
              className="pixel-btn bg-[#090d16]/90 border-2 border-sky-400/80 text-sky-300 px-2.5 py-1.5 text-[10px] font-bold flex items-center gap-1 hover:bg-sky-400/15"
              title={t.community.telegramTooltip}
            >
              <svg className="h-3.5 w-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
              </svg>
              <span className="hidden sm:inline">Telegram</span>
              <span className="sm:hidden">TG</span>
            </a>

            <WalletMultiButton className="gecko-wallet-btn" />
          </div>
          {airdropMsg && (
            <div className="w-full text-right text-[10px] font-bold text-amber-300 mt-1">
              {airdropMsg}{' '}
              {airdropFallbackUrl && (
                <a
                  href={airdropFallbackUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-cyan-300 hover:text-cyan-200 ml-1"
                >
                  faucet.solana.com ↗
                </a>
              )}
            </div>
          )}
        </div>

        {/* Hero Title & Player PFP */}
        <div className="relative z-10 flex items-end justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative h-11 w-11 sm:h-14 sm:w-14 shrink-0 border-2 border-[#22c55e] bg-slate-900 overflow-hidden shadow-[3px_3px_0px_#020617]">
              {!pfpError ? (
                <img
                  src="/pfp.png"
                  alt="Player Avatar"
                  onError={() => setPfpError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#22c55e]/30 to-[#9333ea]/40 text-xs font-pixel text-[#22c55e]">
                  <span>🦎</span>
                  <span className="text-[8px] text-white mt-0.5">P1</span>
                </div>
              )}
              {sugarRushActive && (
                <span className="absolute bottom-0 right-0 bg-[#22c55e] text-[#090d16] text-[8px] font-bold px-1">
                  🍬
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-pixel text-sm sm:text-xl text-[#22c55e] drop-shadow-[2px_2px_0px_#000]">
                  GECKO DASH
                </h1>
                <span className="bg-[#9333ea]/30 border border-[#9333ea] text-purple-200 text-[9px] font-bold px-2 py-0.5 shrink-0">
                  SOLANA × COINGECKO
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 truncate">
                {t.header.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCandies}
            title={t.header.candyBalance}
            className="flex items-center gap-1.5 bg-[#090d16]/90 px-2.5 py-1 border border-pink-400/70 hover:border-pink-300 cursor-pointer whitespace-nowrap"
          >
            <span className="text-sm font-bold text-[#22c55e]">🍬 {candyBalance}</span>
            <span className="hidden sm:inline text-[9px] text-pink-300 font-bold">+</span>
          </button>
        </div>
      </div>

      {/* 5-View Tab Navigation Bar */}
      <nav className="border-t border-slate-800 bg-[#05080f] px-3 sm:px-6">
        <div className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto py-1.5 whitespace-nowrap">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`pixel-btn px-2.5 py-1.5 text-[10px] sm:text-xs font-pixel whitespace-nowrap flex items-center gap-1.5 shrink-0 border-2 cursor-pointer transition ${
                  active
                    ? 'bg-[#22c55e] border-emerald-300 text-[#090d16]'
                    : 'bg-[#0f172a] border-slate-700 text-slate-300 hover:border-[#9333ea] hover:text-white'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
