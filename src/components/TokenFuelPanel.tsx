import React, { useEffect, useState } from 'react';
import type { LiveTokenData } from '../types/game';
import type { TranslationDict } from '../i18n/translations';
import {
  fetchLiveSolanaToken,
  fetchQuickTokens,
  formatUsdPrice,
  QUICK_TOKEN_SYMBOLS,
} from '../services/coingeckoService';
import {
  Fuel,
  TrendingUp,
  TrendingDown,
  Sliders,
  Search,
  RefreshCw,
  Flame,
  Zap,
} from 'lucide-react';

interface TokenFuelPanelProps {
  selectedSymbol: string;
  onSelectToken: (symbol: string) => void;
  simulatedChangePct: number;
  onChangeSimulatedPct: (val: number) => void;
  t: TranslationDict;
}

export const TokenFuelPanel: React.FC<TokenFuelPanelProps> = ({
  selectedSymbol,
  onSelectToken,
  simulatedChangePct,
  onChangeSimulatedPct,
  t,
}) => {
  const [quickTokens, setQuickTokens] = useState<LiveTokenData[]>([]);
  const [activeToken, setActiveToken] = useState<LiveTokenData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadQuickTokens = async (forceRefresh = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchQuickTokens(forceRefresh);
      setQuickTokens(list);
      const current =
        list.find((tItem) => tItem.symbol === selectedSymbol) ?? list[0] ?? null;
      if (current && (!activeToken || forceRefresh || activeToken.symbol === current.symbol)) {
        setActiveToken(current);
        onSelectToken(current.symbol);
        onChangeSimulatedPct(Number(current.priceChange24h.toFixed(2)));
      }
    } catch {
      setErrorMsg(t.tokenFuel.fallbackErr);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQuickTokens(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectQuick = async (symbol: string) => {
    const existing = quickTokens.find((tItem) => tItem.symbol === symbol);
    if (existing) {
      setActiveToken(existing);
      onSelectToken(existing.symbol);
      onChangeSimulatedPct(Number(existing.priceChange24h.toFixed(2)));
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await fetchLiveSolanaToken(symbol);
      setActiveToken(token);
      onSelectToken(token.symbol);
      onChangeSimulatedPct(Number(token.priceChange24h.toFixed(2)));
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await fetchLiveSolanaToken(q);
      setActiveToken(token);
      onSelectToken(token.symbol);
      onChangeSimulatedPct(Number(token.priceChange24h.toFixed(2)));
    } catch {
      setErrorMsg(t.tokenFuel.notFoundErr.replace('{q}', q));
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!activeToken) {
      await loadQuickTokens(true);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const target = activeToken.address || activeToken.symbol;
      const updated = await fetchLiveSolanaToken(target, { forceRefresh: true });
      setActiveToken(updated);
      onSelectToken(updated.symbol);
      onChangeSimulatedPct(Number(updated.priceChange24h.toFixed(2)));
      setQuickTokens((prev) =>
        prev.map((item) => (item.symbol === updated.symbol ? updated : item))
      );
    } finally {
      setLoading(false);
    }
  };

  const isPositive = simulatedChangePct >= 0;
  const degenMultiplier = isPositive
    ? 1
    : Number((1 + Math.min(0.75, Math.abs(simulatedChangePct) / 35)).toFixed(2));

  return (
    <section className="pixel-box-purple bg-[#0f172a] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Fuel className="h-4 w-4 text-[#9333ea]" />
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            {t.tokenFuel.title}
          </h2>
          <span
            className={`text-[9px] font-bold px-1.5 py-0.5 border ${
              activeToken?.source === 'coingecko-onchain'
                ? 'bg-[#9333ea]/25 border-[#9333ea] text-purple-300'
                : activeToken?.source === 'coingecko-analyst'
                ? 'bg-[#22c55e]/20 border-[#22c55e] text-[#22c55e]'
                : 'bg-slate-800 border-slate-600 text-slate-300'
            }`}
          >
            {activeToken?.source === 'coingecko-onchain'
              ? 'ONCHAIN LIVE'
              : activeToken?.source === 'coingecko-analyst'
              ? 'ANALYST LIVE'
              : 'LIVE COINGECKO'}
          </span>
        </div>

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
          const item = quickTokens.find((t) => t.symbol === sym);
          const isSelected = selectedSymbol === sym;
          const pct = item?.priceChange24h ?? 0;
          const pos = pct >= 0;
          return (
            <button
              key={sym}
              type="button"
              onClick={() => void handleSelectQuick(sym)}
              className={`p-2 border-2 text-center transition cursor-pointer ${
                isSelected
                  ? 'border-[#9333ea] bg-[#090d16] shadow-[2px_2px_0px_#3b0764]'
                  : 'border-slate-700 bg-[#090d16]/70 hover:border-slate-500'
              }`}
            >
              <div className="font-bold text-[11px] text-white">{sym}</div>
              <div
                className={`text-[10px] font-bold mt-0.5 ${
                  pos ? 'text-[#22c55e]' : 'text-rose-400'
                }`}
              >
                {item ? `${pos ? '+' : ''}${pct.toFixed(1)}%` : '...'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Token Live Card */}
      {activeToken && (
        <div className="p-3 border-2 border-slate-700 bg-[#090d16] mb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {activeToken.image ? (
                <img
                  src={activeToken.image}
                  alt={activeToken.symbol}
                  className="h-8 w-8 rounded-none border border-slate-700 bg-slate-900 object-cover"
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
                <div className="text-[10px] text-slate-500">
                  {t.tokenFuel.source} <span className="text-slate-300">{activeToken.source}</span>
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
                  activeToken.priceChange24h >= 0
                    ? 'text-[#22c55e]'
                    : 'text-rose-400'
                }`}
              >
                {activeToken.priceChange24h >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                {activeToken.priceChange24h >= 0 ? '+' : ''}
                {activeToken.priceChange24h.toFixed(2)}% (24h)
              </div>
            </div>
          </div>

          {/* Race Mechanic Effect Banner */}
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
        <div className="mb-2 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/40 px-2.5 py-1">
          {errorMsg}
        </div>
      )}

      {/* Live Demo Pump/Dump Simulator Slider */}
      <div className="pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="flex items-center gap-1.5 text-slate-300 font-semibold">
            <Sliders className="h-3.5 w-3.5 text-[#22c55e]" />
            {t.tokenFuel.demoSlider}
          </span>
          <span
            className={`text-[11px] font-bold ${
              isPositive ? 'text-[#22c55e]' : 'text-rose-400'
            }`}
          >
            {isPositive ? '+' : ''}
            {simulatedChangePct.toFixed(1)}%
          </span>
        </div>
        <input
          type="range"
          min={-35}
          max={50}
          step={0.5}
          value={simulatedChangePct}
          onChange={(e) => onChangeSimulatedPct(parseFloat(e.target.value))}
          className="w-full accent-[#9333ea] cursor-pointer"
        />
      </div>
    </section>
  );
};
