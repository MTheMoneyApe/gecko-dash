import React, { useEffect, useState } from 'react';
import type { CandyState } from '../types/game';
import type { Locale } from '../i18n/translations';

export const DAILY_CANDY_REWARD = 10;
import { SUGAR_RUSH_COST, FEDORA_COST, DAY_MS } from '../utils/rewards';
import { formatCountdown } from '../utils/physics';

const COPY: Record<Locale, Record<string, string>> = {
  es: {
    title: '🍬 CANDIES',
    claim: '🍬 RECLAMAR CANDIES',
    claimed: 'Reclamado · vuelve en',
    reward: `+${DAILY_CANDY_REWARD} Candies al día`,
    streak: 'Racha',
    use: 'En qué se gastan',
    rush: `Sugar Rush 24h (velocidad, XP y puntuación)`,
    hat: 'Sombrero La Familia Fedora',
    owned: 'Desbloqueado',
    noFunds: 'Candies insuficientes',
    hint: 'Gana Candies aquí cada día, al terminar carreras con mercado verde o con códigos.',
  },
  en: {
    title: '🍬 CANDIES',
    claim: '🍬 CLAIM CANDIES',
    claimed: 'Claimed · come back in',
    reward: `+${DAILY_CANDY_REWARD} Candies per day`,
    streak: 'Streak',
    use: 'What to spend them on',
    rush: 'Sugar Rush 24h (speed, XP and score)',
    hat: 'La Familia Fedora hat',
    owned: 'Unlocked',
    noFunds: 'Not enough Candies',
    hint: 'Earn Candies here every day, after races on green markets, or with codes.',
  },
  zh: {
    title: '🍬 糖果',
    claim: '🍬 领取糖果',
    claimed: '已领取 · 剩余',
    reward: `每日 +${DAILY_CANDY_REWARD} 糖果`,
    streak: '连续',
    use: '用途',
    rush: 'Sugar Rush 24 小时（速度、经验和积分加成）',
    hat: 'La Familia Fedora 帽子',
    owned: '已解锁',
    noFunds: '糖果不足',
    hint: '每天在此领取，或在绿色行情赛后、使用兑换码获得。',
  },
};

interface Props {
  candyState: CandyState;
  lastClaimAt: number | null;
  locale: Locale;
  fedoraUnlocked: boolean;
  onClaim: () => void;
  onSpendSugarRush: () => void;
  onSpendFedora: () => void;
}

export const CandyClaimCard: React.FC<Props> = ({
  candyState,
  lastClaimAt,
  locale,
  fedoraUnlocked,
  onClaim,
  onSpendSugarRush,
  onSpendFedora,
}) => {
  const c = COPY[locale];
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const left = lastClaimAt ? Math.max(0, lastClaimAt + DAY_MS - now) : 0;
  const canClaim = left === 0;
  const hh = String(Math.floor(left / 3600000)).padStart(2, '0');
  const mm = String(Math.floor((left % 3600000) / 60000)).padStart(2, '0');
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
  const bal = candyState.candyBalance;

  return (
    <section id="candy-claim" className="pixel-box bg-[#0f172a] p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-pixel text-xs text-pink-300">
          {c.title} · <span className="text-[#22c55e]">{bal}</span>
        </h2>
        <span className="text-[10px] text-slate-400">
          {c.streak}: {candyState.streakDay}/7 · {c.reward}
        </span>
      </div>
      <button
        type="button"
        onClick={onClaim}
        disabled={!canClaim}
        className={`pixel-btn w-full px-4 py-3 font-pixel text-[11px] border-2 ${
          canClaim
            ? 'bg-pink-500 border-pink-300 text-white hover:bg-pink-400 cursor-pointer animate-pulse'
            : 'bg-slate-900 border-slate-700 text-slate-400 cursor-default'
        }`}
      >
        {canClaim ? c.claim : `${c.claimed} ${hh}:${mm}:${ss}`}
      </button>
      <p className="text-[11px] text-slate-400">{c.hint}</p>
      <div>
        <div className="text-[10px] font-bold text-slate-300 mb-1.5">{c.use}</div>
        <div className="grid sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSpendSugarRush}
            disabled={candyState.sugarRushActive || bal < SUGAR_RUSH_COST}
            className="pixel-btn text-left px-3 py-2 border border-amber-400/70 bg-[#090d16] text-[11px] text-amber-200 disabled:opacity-50 cursor-pointer"
          >
            ⚡ {c.rush} — {candyState.sugarRushActive ? formatCountdown((candyState.sugarRushEndsAt ?? now) - now) : `${SUGAR_RUSH_COST} 🍬`}
            {!candyState.sugarRushActive && bal < SUGAR_RUSH_COST && <div className="text-[9px] text-slate-500">{c.noFunds}</div>}
          </button>
          <button
            type="button"
            onClick={onSpendFedora}
            disabled={fedoraUnlocked || bal < FEDORA_COST}
            className="pixel-btn text-left px-3 py-2 border border-purple-400/70 bg-[#090d16] text-[11px] text-purple-200 disabled:opacity-50 cursor-pointer"
          >
            🎩 {c.hat} — {fedoraUnlocked ? c.owned : `${FEDORA_COST} 🍬`}
            {!fedoraUnlocked && bal < FEDORA_COST && (
              <div className="text-[9px] text-slate-500">{c.noFunds}</div>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
