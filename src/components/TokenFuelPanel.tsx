import React, { useState } from 'react';
import { feedLabel } from '../utils/feed';
import type { useTokenFuel } from '../useTokenFuel';
import type { TranslationDict } from '../i18n/translations';
import {
  formatUsdPrice,
  QUICK_TOKEN_SYMBOLS,
} from '../services/coingeckoService';
import {
  Fuel,
  TrendingUp,
  TrendingDown,
  Search,
  RefreshCw,
  Flame,
  Zap,
} from 'lucide-react';

interface TokenFuelPanelProps {
  fuel: ReturnType<typeof useTokenFuel>;
  t: TranslationDict;
}

const ACTIVE_FUEL_CLASSES =
  'border-[#9333ea] bg-[#090d16] shadow-[2px_2px_0px_#3b0764]';

export const TokenFuelPanel: React.FC<TokenFuelPanelProps> = ({ fuel, t }) => {
  const { activeToken, activeQuery, quickTokens, loading, failed, selectQuick, load } = fuel;
  const [searchQuery, setSearchQuery] = useState('');
  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (searchQuery.trim()) void load(searchQuery.trim(), { forceRefresh: true });
  };
  const handleSelectQuick = (symbol: string) => {
    const item = quickTokens.find(token => token.symbol === symbol);
    if (item) selectQuick(item);
    else void load(symbol, { forceRefresh: true });
  };
  const handleRefresh = () => {
    void load(undefined, { forceRefresh: true });
  };
  const errorMsg = failed ? t.tokenFuel.fallbackErr : null;
  const liveChangePct = activeToken?.priceChange24h ?? 0;
  const isPositive = liveChangePct >= 0;
  const degenMultiplier = isPositive
    ? 1
    : Number((1 + Math.min(0.75, Math.abs(liveChangePct) / 35)).toFixed(2));
  const isPresetActive = Boolean(
    activeToken &&
      QUICK_TOKEN_SYMBOLS.some(
        (sym) =>
          sym === activeToken.symbol &&
          (!activeQuery || activeQuery.toUpperCase() === sym)
      )
  );
  const isCustomActive = Boolean(activeToken && !isPresetActive);

  return (
    <section className="pixel-box-purple bg-[#0f172a] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Fuel className="h-4 w-4 text-[#9333ea]" />
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            {t.tokenFuel.title}
          </h2>
          <span className="text-[9px] font-bold px-1.5 py-0.5 border border-slate-600 text-slate-100 whitespace-nowrap">
            {feedLabel(activeToken ? [activeToken] : [])}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#22c55e]/50 bg-[#22c55e]/10 text-[10px] font-bold text-[#22c55e] hover:bg-[#22c55e]/20 hover:border-[#22c55e] transition whitespace-nowrap"
          >
            <span>Powered by CoinGecko API</span>
            <span aria-hidden="true">↗</span>
          </a>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="pixel-btn flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-slate-800 border border-slate-600 text-slate-200 hover:border-[#22c55e] disabled:opacity-50 cursor-pointer"
            title={t.tokenFuel.refreshTitle}
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin text-[#22c55e]' : ''}`} />
            <span>{t.tokenFuel.refresh}</span>
          </button>
        </div>
      </div>

      {/* Search bar by Ticker or Solana Mint Address */}
      <form onSubmit={handleSearch} className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.tokenFuel.searchPlaceholder}
            className="w-full bg-[#090d16] border-2 border-slate-700 focus:border-[#9333ea] outline-none pl-8 pr-3 py-1.5 text-xs text-white"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="pixel-btn bg-[#9333ea] border-2 border-purple-400 text-white px-3 py-1.5 text-xs font-bold hover:bg-purple-600 disabled:opacity-50 cursor-pointer"
        >
          {t.tokenFuel.searchBtn}
        </button>
      </form>

      {/* Quick Access Buttons: SOL, BONK, WIF, JUP, POPCAT */}
      <div className="grid grid-cols-5 gap-1.5 mb-3">
        {QUICK_TOKEN_SYMBOLS.map((sym) => {
          const item = quickTokens.find((tItem) => tItem.symbol === sym);
          const isSelected = isPresetActive && activeToken?.symbol === sym;
          const pct = item?.priceChange24h;
          const pos = (pct ?? 0) >= 0;
          return (
            <button
              key={sym}
              type="button"
              onClick={() => void handleSelectQuick(sym)}
              className={`p-2 border-2 text-center transition cursor-pointer ${
                isSelected
                  ? ACTIVE_FUEL_CLASSES
                  : 'border-slate-700 bg-[#090d16]/70 hover:border-slate-500'
              }`}
            >
              <div className="font-bold text-[11px] text-white">{sym}</div>
              {item && typeof pct === 'number' ? (
                <div
                  className={`text-[10px] font-bold mt-0.5 ${
                    pos ? 'text-[#22c55e]' : 'text-rose-400'
                  }`}
                >
                  {`${pos ? '+' : ''}${pct.toFixed(1)}%`}
                </div>
              ) : (
                <div className="mt-1 h-3 w-10 mx-auto bg-slate-800 animate-pulse" />
              )}
            </button>
          );
        })}
      </div>

      {/* Active Token Live Card or Skeleton */}
      {!activeToken ? (
        <div className="p-3 border-2 border-slate-700 bg-[#090d16] mb-3 animate-pulse">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 bg-slate-800 border border-slate-700" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-24 bg-slate-800" />
                <div className="h-2.5 w-36 bg-slate-800" />
              </div>
            </div>
            <div className="text-right space-y-1.5">
              <div className="h-3.5 w-16 bg-slate-800 ml-auto" />
              <div className="h-3 w-20 bg-slate-800 ml-auto" />
            </div>
          </div>
          <div className="mt-2.5 text-[11px] text-slate-400">{t.tokenFuel.loading}</div>
        </div>
      ) : (
        <div
          className={`p-3 border-2 mb-2 transition ${
            isCustomActive
              ? ACTIVE_FUEL_CLASSES
              : 'border-slate-700 bg-[#090d16]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {activeToken.image ? (
                <img
                  src={activeToken.image}
                  alt={activeToken.symbol}
                  className={`h-8 w-8 rounded-none border bg-slate-900 object-cover ${
                    isCustomActive ? 'border-[#9333ea]' : 'border-slate-700'
                  }`}
                />
              ) : (
                <div className="h-8 w-8 border border-[#9333ea] bg-[#9333ea]/20 flex items-center justify-center text-xs font-bold text-purple-300">
                  {activeToken.symbol.slice(0, 3)}
                </div>
              )}
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm text-white">
                    {activeToken.symbol}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {activeToken.name}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400">
                  <span className="text-slate-300">CoinGecko</span>
                  {activeToken.address
                    ? ` • ${activeToken.address.slice(0, 4)}...${activeToken.address.slice(-4)}`
                    : ''}
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="font-bold text-sm text-white">
                {formatUsdPrice(activeToken.priceUsd)}
              </div>
              <div
                className={`text-xs font-bold inline-flex items-center gap-1 ${
                  isPositive ? 'text-[#22c55e]' : 'text-rose-400'
                }`}
              >
                {isPositive ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                {isPositive ? '+' : ''}
                {liveChangePct.toFixed(2)}% (24h)
              </div>
            </div>
          </div>

          {/* Race Mechanic Effect Banner (100% live CoinGecko 24h change) */}
          <div
            className={`mt-2.5 px-2.5 py-1.5 border text-[11px] flex items-center justify-between gap-2 ${
              isPositive
                ? 'border-[#22c55e]/50 bg-[#22c55e]/10 text-[#22c55e]'
                : 'border-rose-500/50 bg-rose-500/10 text-rose-300'
            }`}
          >
            {isPositive ? (
              <span className="flex items-center gap-1.5 font-semibold">
                <Zap className="h-3.5 w-3.5 shrink-0" />
                {t.tokenFuel.greenEffect}
              </span>
            ) : (
              <span className="flex items-center gap-1.5 font-semibold">
                <Flame className="h-3.5 w-3.5 shrink-0" />
                {t.tokenFuel.redEffect.replace('{mult}', String(degenMultiplier))}
              </span>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="mt-2 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/40 px-2.5 py-1">
          {errorMsg}
        </div>
      )}
    </section>
  );
};
