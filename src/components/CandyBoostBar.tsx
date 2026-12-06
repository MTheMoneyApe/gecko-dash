import React, { useEffect, useState } from 'react';
import type { CandyState } from '../types/game';
import type { TranslationDict } from '../i18n/translations';
import { getDailyCandyBonusPct, formatCountdown } from '../utils/physics';
import { Flame, Gift, Timer, CheckCircle2 } from 'lucide-react';

interface CandyBoostBarProps {
  candyState: CandyState;
  onClaimDaily: () => void;
  onRedeemCode: (code: string) => { ok: boolean; message: string };
  t: TranslationDict;
}

export const CandyBoostBar: React.FC<CandyBoostBarProps> = ({
  candyState,
  onClaimDaily,
  onRedeemCode,
  t,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [remainingMs, setRemainingMs] = useState<number>(0);

  useEffect(() => {
    if (!candyState.sugarRushActive || !candyState.sugarRushEndsAt) {
      setRemainingMs(0);
      return;
    }
    const update = () => {
      const diff = Math.max(0, candyState.sugarRushEndsAt! - Date.now());
      setRemainingMs(diff);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [candyState.sugarRushActive, candyState.sugarRushEndsAt]);

  const bonusPct = getDailyCandyBonusPct(candyState.streakDay);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    const res = onRedeemCode(codeInput.trim().toUpperCase());
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setCodeInput('');
  };

  return (
    <section
      className={`p-3 sm:p-4 transition-all ${
        candyState.sugarRushActive ? 'pixel-box-green bg-[#0f1f16]' : 'pixel-box bg-[#0f172a]'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Daily Claim + 7-day Streak */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="button"
            onClick={onClaimDaily}
            disabled={candyState.claimedToday}
            className={`pixel-btn px-4 py-2.5 text-xs sm:text-sm font-bold border-2 flex items-center justify-center gap-2 cursor-pointer ${
              candyState.claimedToday
                ? 'bg-slate-800 border-slate-600 text-slate-400 cursor-not-allowed'
                : 'bg-[#22c55e] border-emerald-300 text-[#090d16] hover:bg-emerald-400'
            }`}
          >
            {candyState.claimedToday ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#22c55e]" />
                <span>{t.candy.dailyClaimed.replace('{pct}', String(bonusPct))}</span>
              </>
            ) : (
              <>
                <span>{t.candy.claimDaily.replace('{pct}', String(bonusPct))}</span>
              </>
            )}
          </button>

          {/* 7-Day Streak Pills */}
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => {
              const active = day <= candyState.streakDay;
              const isCurrent = day === candyState.streakDay;
              return (
                <div
                  key={day}
                  title={`${t.candy.dayPrefix} ${day}: +${getDailyCandyBonusPct(day)}% ${t.candy.speedSuffix}`}
                  className={`w-7 h-7 flex flex-col items-center justify-center text-[9px] font-bold border ${
                    isCurrent
                      ? 'border-[#22c55e] bg-[#22c55e]/20 text-[#22c55e]'
                      : active
                      ? 'border-emerald-700 bg-emerald-950/60 text-emerald-300'
                      : 'border-slate-700 bg-slate-900 text-slate-500'
                  }`}
                >
                  <span>D{day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center: Sugar Rush 24h Status */}
        <div className="flex items-center gap-3">
          {candyState.sugarRushActive ? (
            <div className="flex items-center gap-2 bg-[#22c55e]/15 border border-[#22c55e] px-3 py-1.5">
              <Flame className="h-4 w-4 text-[#22c55e] animate-pulse" />
              <div>
                <div className="font-pixel text-[10px] text-[#22c55e]">
                  {t.candy.sugarRushActive}
                </div>
                <div className="text-[11px] text-emerald-200 flex items-center gap-1">
                  <Timer className="h-3 w-3" />
                  <span>{formatCountdown(remainingMs)}</span>
                  <span className="text-slate-400">• {t.candy.trailLabel} 🍬</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 border border-slate-800 px-3 py-1.5 bg-slate-900/60">
              {t.candy.sugarRushInactive}
            </div>
          )}
        </div>

        {/* Right: CoinGecko Rewards Code Input */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Gift className="h-3.5 w-3.5 text-[#9333ea] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder={t.candy.codePlaceholder}
              className="bg-[#090d16] border-2 border-slate-700 focus:border-[#9333ea] outline-none pl-8 pr-2.5 py-1.5 text-xs text-white w-44 sm:w-48 uppercase"
            />
          </div>
          <button
            type="submit"
            className="pixel-btn bg-[#9333ea] border-2 border-purple-400 text-white px-3 py-1.5 text-xs font-bold hover:bg-purple-600 cursor-pointer"
          >
            {t.candy.redeemBtn}
          </button>
        </form>
      </div>

      {feedback && (
        <div
          className={`mt-2 text-xs px-2.5 py-1 border ${
            feedback.ok
              ? 'border-[#22c55e]/50 bg-[#22c55e]/10 text-[#22c55e]'
              : 'border-rose-500/50 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}
    </section>
  );
};
