import React, { useCallback, useEffect, useState } from 'react';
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
  Search,
  RefreshCw,
  Flame,
  Zap,
  Clock,
} from 'lucide-react';

interface TokenFuelPanelProps {
  selectedSymbol: string;
  onSelectToken: (symbol: string) => void;
  onTokenChangePct: (val: number) => void;
  t: TranslationDict;
}

const AUTO_REFRESH_MS = 60_000;

export const TokenFuelPanel: React.FC<TokenFuelPanelProps> = ({
  selectedSymbol,
  onSelectToken,
  onTokenChangePct,
  t,
}) => {
  const [quickTokens, setQuickTokens] = useState<LiveTokenData[]>([]);
  const [activeToken, setActiveToken] = useState<LiveTokenData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const [secondsAgo, setSecondsAgo] = useState<number>(0);

  const applyActiveToken = useCallback(
    (token: LiveTokenData) => {
      setActiveToken(token);
      onSelectToken(token.symbol);
      onTokenChangePct(Number(token.priceChange24h.toFixed(2)));
    },
    [onSelectToken, onTokenChangePct]
  );

  const loadQuickTokens = useCallback(
    async (forceRefresh = false) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const list = await fetchQuickTokens(forceRefresh);
        setQuickTokens(list);
        setLastUpdatedAt(Date.now());
        setSecondsAgo(0);

        const current =
          list.find((tItem) => tItem.symbol === selectedSymbol) ?? list[0] ?? null;
        if (current) {
          setActiveToken((prev) => {
            if (!prev || forceRefresh || prev.symbol === current.symbol) {
              onSelectToken(current.symbol);
              onTokenChangePct(Number(current.priceChange24h.toFixed(2)));
              return current;
            }
            return prev;
          });
        }
      } catch {
        setErrorMsg(t.tokenFuel.fallbackErr);
      } finally {
        setLoading(false);
      }
    },
    [onSelectToken, onTokenChangePct, selectedSymbol, t.tokenFuel.fallbackErr]
  );

  useEffect(() => {
    void loadQuickTokens(false);
    const refreshTimer = window.setInterval(() => {
      void loadQuickTokens(true);
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(refreshTimer);
  }, [loadQuickTokens]);

  useEffect(() => {
    if (!lastUpdatedAt) return;
    const tick = window.setInterval(() => {
      setSecondsAgo(Math.max(0, Math.floor((Date.now() - lastUpdatedAt) / 1000)));
    }, 1000);
    return () => window.clearInterval(tick);
  }, [lastUpdatedAt]);

  const handleSelectQuick = async (symbol: string) => {
    const existing = quickTokens.find((tItem) => tItem.symbol === symbol);
    if (existing) {
      applyActiveToken(existing);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await fetchLiveSolanaToken(symbol);
      applyActiveToken(token);
      setLastUpdatedAt(Date.now());
      setSecondsAgo(0);
    } catch {
      setErrorMsg(t.tokenFuel.fallbackErr);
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
      const token = await fetchLiveSolanaToken(q, { forceRefresh: true });
      applyActiveToken(token);
      setLastUpdatedAt(Date.now());
      setSecondsAgo(0);
    } catch {
      setErrorMsg(t.tokenFuel.notFoundErr.replace('{q}', q));
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchQuickTokens(true);
      setQuickTokens(list);
      const isQuick = list.some((item) => item.symbol === activeToken?.symbol);
      if (activeToken && !isQuick) {
        const target = activeToken.address || activeToken.symbol;
        const updated = await fetchLiveSolanaToken(target, { forceRefresh: true });
        applyActiveToken(updated);
      } else {
        const current =
          list.find((item) => item.symbol === (activeToken?.symbol ?? selectedSymbol)) ??
          list[0];
        if (current) {
          applyActiveToken(current);
        }
      }
      setLastUpdatedAt(Date.now());
      setSecondsAgo(0);
    } catch {
      setErrorMsg(t.tokenFuel.fallbackErr);
    } finally {
      setLoading(false);
    }
  };

  const liveChangePct = activeToken?.priceChange24h ?? 0;
  const isPositive = liveChangePct >= 0;
  const degenMultiplier = isPositive
    ? 1
    : Number((1 + Math.min(0.75, Math.abs(liveChangePct) / 35)).toFixed(2));

  return (
    <section className="pixel-box-purple bg-[#0f172a] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Fuel className="h-4 w-4 text-[#9333ea]" />
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            {t.tokenFuel.title}
          </h2>
          <span className="text-[9px] font-bold px-1.5 py-0.5 border bg-[#22c55e]/20 border-[#22c55e] text-[#22c55e]">
            LIVE API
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
          const item = quickTokens.find((tItem) => tItem.symbol === sym);
          const isSelected = selectedSymbol === sym;
          const pct = item?.priceChange24h;
          const pos = (pct ?? 0) >= 0;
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
        <div className="p-3 border-2 border-slate-700 bg-[#090d16] mb-2">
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
                <div className="text-[10px] text-slate-400">
                  <span className="text-slate-300">{t.tokenFuel.liveSource}</span>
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

      {/* Live Attribution & Last Update Timestamp */}
      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
        <span>{t.tokenFuel.liveSource}</span>
        {lastUpdatedAt !== null && (
          <span className="inline-flex items-center gap-1 text-slate-300">
            <Clock className="h-3 w-3 text-[#22c55e]" />
            {t.tokenFuel.updatedAgo.replace('{s}', String(secondsAgo))}
          </span>
        )}
      </div>

      {errorMsg && (
        <div className="mt-2 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/40 px-2.5 py-1">
          {errorMsg}
        </div>
      )}
    </section>
  );
};
