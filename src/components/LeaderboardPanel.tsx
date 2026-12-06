import React, { useEffect, useMemo, useState } from 'react';
import type { LeaderboardEntry } from '../types/game';
import type { TranslationDict } from '../i18n/translations';
import { formatElapsedMmSs } from '../utils/physics';
import {
  formatWalletShort,
  isSolanaWalletAddress,
  resolveSolanaDomainsBatch,
  type ResolvedDomain,
} from '../services/domainResolver';
import { Trophy, Play, ShieldCheck, Search } from 'lucide-react';

interface LeaderboardPanelProps {
  leaderboard: LeaderboardEntry[];
  onGoToPlay: () => void;
  t: TranslationDict;
}

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  leaderboard,
  onGoToPlay,
  t,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [domainsByWallet, setDomainsByWallet] = useState<Record<string, ResolvedDomain>>({});

  useEffect(() => {
    const wallets = leaderboard
      .map((e) => e.player)
      .filter((p) => isSolanaWalletAddress(p));
    if (wallets.length === 0) return;
    let mounted = true;
    void resolveSolanaDomainsBatch(wallets).then((res) => {
      if (mounted) setDomainsByWallet(res);
    });
    return () => {
      mounted = false;
    };
  }, [leaderboard]);

  const sortedEntries = useMemo(
    () => [...leaderboard].sort((a, b) => b.score - a.score),
    [leaderboard]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedEntries;
    return sortedEntries.filter((entry) => {
      const resolved = domainsByWallet[entry.player]?.domain ?? '';
      return (
        entry.player.toLowerCase().includes(q) ||
        resolved.toLowerCase().includes(q) ||
        entry.geckoName.toLowerCase().includes(q) ||
        entry.trackName.toLowerCase().includes(q) ||
        entry.tokenSymbol.toLowerCase().includes(q)
      );
    });
  }, [sortedEntries, searchQuery, domainsByWallet]);

  return (
    <section className="pixel-box-green bg-[#0f172a] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="font-pixel text-xs sm:text-sm text-white">
              {t.leaderboard.title}
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-[#22c55e]/15 border border-[#22c55e]/50 text-[#22c55e]">
              {sortedEntries.length} {t.leaderboard.totalPlayers}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {t.leaderboard.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToPlay}
          className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-4 py-2 font-pixel text-[10px] flex items-center gap-1.5 hover:bg-emerald-400 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>{t.leaderboard.playNow}</span>
        </button>
      </div>

      <div className="mb-3 relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t.leaderboard.searchPlaceholder}
          className="w-full bg-[#090d16] border border-slate-700 focus:border-[#22c55e] outline-none pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500"
        />
      </div>

      <div className="overflow-x-auto max-h-[500px] overflow-y-auto border border-slate-800 bg-[#090d16] p-3">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-[#090d16] z-10">
            <tr className="text-[10px] text-slate-400 border-b border-slate-800">
              <th className="py-2 pr-3">#</th>
              <th className="py-2 pr-3">{t.leaderboard.player}</th>
              <th className="py-2 pr-3">{t.leaderboard.gecko}</th>
              <th className="py-2 pr-3">{t.leaderboard.land}</th>
              <th className="py-2 pr-3">{t.leaderboard.token}</th>
              <th className="py-2 pr-3">{t.leaderboard.distance}</th>
              <th className="py-2 text-right">{t.leaderboard.score}</th>
            </tr>
          </thead>
          <tbody>
            {filteredEntries.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-400 text-xs">
                  {t.leaderboard.noResults}
                </td>
              </tr>
            ) : (
              filteredEntries.map((entry, idx) => {
                const isWallet = isSolanaWalletAddress(entry.player);
                const resolved = domainsByWallet[entry.player];
                const hasDomain = Boolean(resolved?.domain);
                const shortWallet = isWallet ? formatWalletShort(entry.player) : entry.player;

                return (
                  <tr key={entry.id} className="border-b border-slate-800/60">
                    <td className="py-2 pr-3 font-bold text-[#22c55e]">{idx + 1}</td>
                    <td className="py-2 pr-3 font-semibold text-white">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {hasDomain ? (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold border ${
                                resolved?.tld === 'skr'
                                  ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                                  : 'bg-purple-500/15 border-purple-400 text-purple-200'
                              }`}
                            >
                              {resolved?.domain}
                            </span>
                          ) : (
                            <span className="font-mono text-xs">{shortWallet}</span>
                          )}
                          {entry.verified && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e]">
                              <ShieldCheck className="h-3 w-3" />
                              {t.leaderboard.verifiedWallet}
                            </span>
                          )}
                        </div>
                        {hasDomain && (
                          <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                            {shortWallet}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2 pr-3 text-slate-300">{entry.geckoName}</td>
                    <td className="py-2 pr-3 text-slate-400">{entry.trackName}</td>
                    <td className="py-2 pr-3 text-purple-300">{entry.tokenSymbol}</td>
                    <td className="py-2 pr-3 font-mono">
                      {entry.distanceM ? `${entry.distanceM}m` : formatElapsedMmSs(entry.timeMs)}
                    </td>
                    <td className="py-2 text-right font-bold text-[#22c55e]">{entry.score}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
