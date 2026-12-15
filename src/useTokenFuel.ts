import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchLiveSolanaToken, fetchQuickTokens } from './services/coingeckoService';
import type { LiveTokenData } from './types/game';
import { refreshedQuote } from './utils/feed';

export function useTokenFuel() {
  const [quickTokens, setQuickTokens] = useState<LiveTokenData[]>([]);
  const [selection, setSelection] = useState<{ token: LiveTokenData; query?: string }>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const generation = useRef(0);

  const selectQuick = useCallback((token: LiveTokenData) => {
    generation.current++;
    setSelection({ token });
    setLoading(false);
    setFailed(false);
  }, []);

  const load = useCallback(async (search?: string, options?: { forceRefresh?: boolean }) => {
    const id = ++generation.current;
    const query = search || selection?.query;
    const forceRefresh = options?.forceRefresh ?? true;
    setLoading(true);
    try {
      const [list, custom] = await Promise.all([
        search ? Promise.resolve(quickTokens) : fetchQuickTokens(forceRefresh),
        query ? fetchLiveSolanaToken(query, { forceRefresh }) : null,
      ]);
      if (id !== generation.current) return;
      const updated = list.map(item => refreshedQuote(
        quickTokens.find(prev => prev.symbol === item.symbol), item));
      setQuickTokens(updated);
      if (custom) {
        const previous = query === selection?.query ? selection?.token : undefined;
        const token = refreshedQuote(previous, custom);
        setSelection({ token, query });
      } else {
        const token = updated.find(item => item.symbol === (selection?.token.symbol ?? 'SOL'));
        if (token) setSelection({ token });
        else if (selection) setSelection({ token: { ...selection.token, cached: true } });
      }
      setFailed(false);
    } catch {
      if (id !== generation.current) return;
      setFailed(true);
      setQuickTokens(prev => prev.map(item => ({ ...item, cached: true })));
      setSelection(prev => prev && { ...prev, token: { ...prev.token, cached: true } });
    } finally {
      if (id === generation.current) setLoading(false);
    }
  }, [selection, quickTokens]);

  const refresh = useCallback(() => load(undefined, { forceRefresh: true }), [load]);

  const latest = useRef(load);
  useEffect(() => { latest.current = load; }, [load]);
  useEffect(() => {
    const refreshLive = () => latest.current(undefined, { forceRefresh: true });
    const invalidate = () => { generation.current++; };
    void refreshLive();
    const timer = window.setInterval(refreshLive, 60_000);
    return () => {
      invalidate();
      window.clearInterval(timer);
    };
  }, []);

  return {
    quickTokens,
    activeToken: selection?.token,
    activeQuery: selection?.query,
    loading,
    failed,
    selectQuick,
    load,
    refresh,
  };
}
