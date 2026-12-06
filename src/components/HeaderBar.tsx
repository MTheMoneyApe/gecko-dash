import React, { useState } from 'react';
import { Sparkles, Gamepad2, Swords, Home } from 'lucide-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import type { SandboxMode } from '../types/game';

interface HeaderBarProps {
  sandboxMode: SandboxMode;
  onToggleSandbox: (mode: SandboxMode) => void;
  candyBalance: number;
  sugarRushActive: boolean;
  onOpenPvp: () => void;
  onGoHome: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  sandboxMode,
  onToggleSandbox,
  candyBalance,
  sugarRushActive,
  onOpenPvp,
  onGoHome,
}) => {
  const [bannerError, setBannerError] = useState(false);
  const [pfpError, setPfpError] = useState(false);

  return (
    <header className="relative overflow-hidden border-b-2 border-[#22c55e]/50 bg-[#090d16]">
      {/* Banner background with /banner.png + fallback */}
      <div className="relative h-36 sm:h-44 w-full overflow-hidden">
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
            {/* Pixel grid fallback */}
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

        {/* Top-right Demo Sandbox Switcher, PvP 1v1 & Wallet */}
        <div className="absolute top-3 right-3 left-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 bg-[#090d16]/90 px-2.5 py-1.5 pixel-box border-[#9333ea]">
            <Gamepad2 className="h-4 w-4 text-[#22c55e]" />
            <span className="font-pixel text-[10px] text-slate-300 hidden sm:inline">
              DEMO SANDBOX:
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

          <div className="flex items-center gap-2">
            <a
              href="https://x.com/geckodashdotfun"
              target="_blank"
              rel="noreferrer"
              className="pixel-btn bg-[#090d16]/90 border-2 border-cyan-400/80 text-cyan-300 px-2.5 py-1.5 text-[10px] font-bold flex items-center gap-1 hover:bg-cyan-400/15"
              title="Gecko Dash en X"
            >
              <span>𝕏</span>
              <span className="hidden sm:inline">@geckodashdotfun</span>
            </a>
            <button
              type="button"
              onClick={onGoHome}
              className="pixel-btn bg-[#090d16]/90 border-2 border-slate-600 text-slate-200 px-2.5 py-1.5 text-[10px] font-bold flex items-center gap-1 hover:border-[#22c55e] hover:text-[#22c55e] cursor-pointer"
              title="Volver a la portada"
            >
              <Home className="h-3.5 w-3.5" />
              <span>INICIO</span>
            </button>
            <button
              type="button"
              onClick={onOpenPvp}
              className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-3 py-1.5 font-pixel text-[10px] flex items-center gap-1.5 hover:bg-emerald-400 cursor-pointer"
            >
              <Swords className="h-3.5 w-3.5" />
              <span>MODO PVP 1V1</span>
            </button>
            <WalletMultiButton className="gecko-wallet-btn" />
          </div>
        </div>

        {/* Hero Title & Player PFP */}
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Player PFP with /pfp.jpg + fallback */}
            <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 border-2 border-[#22c55e] bg-slate-900 overflow-hidden shadow-[3px_3px_0px_#020617]">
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

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-pixel text-lg sm:text-2xl text-[#22c55e] drop-shadow-[2px_2px_0px_#000]">
                  GECKO DASH
                </h1>
                <span className="bg-[#9333ea]/30 border border-[#9333ea] text-purple-200 text-[10px] font-bold px-2 py-0.5">
                  SOLANA × COINGECKO
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Long Tail Arcade Racer • 16-Bit Pixel Economy
              </p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3 bg-[#090d16]/90 px-3 py-1.5 border border-slate-700">
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase">Candy Balance</div>
              <div className="text-sm font-bold text-[#22c55e]">🍬 {candyBalance}</div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
