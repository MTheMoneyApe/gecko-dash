import React from 'react';
import type { LeaderboardEntry } from '../types/game';
import type { TranslationDict } from '../i18n/translations';
import { formatElapsedMmSs } from '../utils/physics';
import { Trophy, Play, ShieldCheck } from 'lucide-react';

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
  return (
    <section className="pixel-box-green bg-[#0f172a] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="font-pixel text-xs sm:text-sm text-white">
              {t.leaderboard.title}
            </h2>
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

      <div className="overflow-x-auto border border-slate-800 bg-[#090d16] p-3">
        <table className="w-full text-left text-xs">
          <thead>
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
            {leaderboard.map((entry, idx) => (
              <tr key={entry.id} className="border-b border-slate-800/60">
                <td className="py-2 pr-3 font-bold text-[#22c55e]">{idx + 1}</td>
                <td className="py-2 pr-3 font-semibold text-white">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span>{entry.player}</span>
                    {entry.verified && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e]">
                        <ShieldCheck className="h-3 w-3" />
                        {t.leaderboard.verifiedWallet}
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
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
