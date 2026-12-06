import React from 'react';
import type {
  GameMode,
  Gecko,
  GeckoTrainingProgress,
  Track,
  TrainableStatKey,
} from '../types/game';
import type { Locale, TranslationDict } from '../i18n/translations';
import { getLocalizedTrack } from '../i18n/gameDataLocale';
import { STAT_LABELS } from '../data/gameData';
import { hasLandAffinity, xpForNextLevel } from '../utils/physics';
import { Dumbbell, Sparkles, HardDrive, Play } from 'lucide-react';

interface TrainingStatusPanelProps {
  selectedGecko: Gecko;
  selectedTrack: Track;
  trainingProgress: GeckoTrainingProgress;
  sugarRushActive: boolean;
  walletAddress?: string | null;
  gameMode: GameMode;
  onStartTrainingMode: () => void;
  locale: Locale;
  t: TranslationDict;
}

const STAT_ORDER: TrainableStatKey[] = [
  'topSpeed',
  'nitroRegen',
  'handling',
  'itemLuck',
];

export const TrainingStatusPanel: React.FC<TrainingStatusPanelProps> = ({
  selectedGecko,
  selectedTrack,
  trainingProgress,
  sugarRushActive,
  walletAddress,
  gameMode,
  onStartTrainingMode,
  locale,
  t,
}) => {
  const affinity = hasLandAffinity(selectedGecko, selectedTrack);
  const nextXp = xpForNextLevel(trainingProgress.level);
  const xpPct = Math.min(100, Math.round((trainingProgress.xp / nextXp) * 100));
  const locTrack = getLocalizedTrack(selectedTrack, locale);

  return (
    <section className="pixel-box bg-[#0f172a] p-4 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-4 w-4 text-[#22c55e]" />
            <h2 className="font-pixel text-xs sm:text-sm text-white">
              {t.training.title}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 bg-[#090d16] border border-slate-700 text-slate-300">
            <HardDrive className="h-3 w-3 text-[#22c55e]" />
            {walletAddress
              ? `Sync: ${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
              : t.training.localSession}
          </span>
        </div>

        {/* Active Gecko Level & XP */}
        <div className="p-3 border-2 border-slate-700 bg-[#090d16] mb-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-white">
                {selectedGecko.name}
              </div>
              <div className="text-[10px] text-slate-400">
                Traits: <span className="text-purple-300">{selectedGecko.traits.join(' • ')}</span>
              </div>
            </div>
            <div className="text-right">
              <span className="font-pixel text-xs text-[#22c55e]">
                LV. {trainingProgress.level}
              </span>
              <div className="text-[10px] text-slate-400">
                {trainingProgress.xp}/{nextXp} XP
              </div>
            </div>
          </div>

          <div className="h-2 bg-slate-800 mt-2 border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-[#22c55e] to-[#9333ea] transition-all"
              style={{ width: `${xpPct}%` }}
            />
          </div>

          {/* 4 Trainable Stats */}
          <div className="grid grid-cols-2 gap-2 mt-3">
            {STAT_ORDER.map((statKey) => {
              const base = selectedGecko.baseStats[statKey];
              const bonus = trainingProgress.bonuses[statKey] ?? 0;
              const isFocused =
                selectedTrack.primaryStat === statKey ||
                selectedTrack.secondaryStat === statKey;

              return (
                <div
                  key={statKey}
                  className={`px-2 py-1.5 border ${
                    isFocused
                      ? 'border-[#22c55e]/60 bg-[#22c55e]/5'
                      : 'border-slate-800 bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-300">{STAT_LABELS[statKey]}</span>
                    <span className="font-bold text-white">
                      {base}
                      {bonus > 0 && (
                        <span className="text-[#22c55e] ml-1">+{bonus}</span>
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Land Affinity Info */}
        <div
          className={`p-2.5 border text-xs ${
            affinity
              ? 'border-[#22c55e] bg-[#22c55e]/10 text-emerald-200'
              : 'border-slate-700 bg-[#090d16]/70 text-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-bold">
              {t.training.landLabel} {locTrack.name}
            </span>
            {affinity ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#22c55e]">
                <Sparkles className="h-3 w-3" /> {t.training.xp2Accel}
              </span>
            ) : (
              <span className="text-[10px] text-slate-400">
                {t.training.traitsLabel} {selectedTrack.affinityTraits.join(' / ')}
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {t.training.descPrefix}{' '}
            <strong className="text-cyan-300">
              {STAT_LABELS[selectedTrack.primaryStat]}
            </strong>{' '}
            {t.training.descAnd}{' '}
            <strong className="text-cyan-300">
              {STAT_LABELS[selectedTrack.secondaryStat]}
            </strong>
            {sugarRushActive ? t.training.sugarRushBonus : ''}.
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onStartTrainingMode}
        className={`pixel-btn mt-3 w-full py-2.5 text-xs font-pixel border-2 flex items-center justify-center gap-2 cursor-pointer ${
          gameMode === 'TRAINING'
            ? 'bg-[#9333ea] border-purple-400 text-white hover:bg-purple-600'
            : 'bg-[#22c55e]/15 border-[#22c55e] text-[#22c55e] hover:bg-[#22c55e] hover:text-[#090d16]'
        }`}
      >
        <Play className="h-3.5 w-3.5 fill-current" />
        <span>
          {gameMode === 'TRAINING'
            ? t.training.activeBtn
            : t.training.activateBtn}
        </span>
      </button>
    </section>
  );
};
