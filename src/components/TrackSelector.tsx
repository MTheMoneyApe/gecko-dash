import React from 'react';
import type { GameMode, Gecko, Track, TrackId } from '../types/game';
import type { Locale, TranslationDict } from '../i18n/translations';
import { getLocalizedTrack } from '../i18n/gameDataLocale';
import { STAT_LABELS } from '../data/gameData';
import { hasLandAffinity } from '../utils/physics';
import { MapPin, CloudRain, Zap, Sparkles, Timer, Dumbbell } from 'lucide-react';

interface TrackSelectorProps {
  tracks: Track[];
  selectedTrackId: TrackId;
  onSelectTrack: (id: TrackId) => void;
  selectedGecko: Gecko;
  gameMode: GameMode;
  onChangeGameMode: (mode: GameMode) => void;
  locale: Locale;
  t: TranslationDict;
}

export const TrackSelector: React.FC<TrackSelectorProps> = ({
  tracks,
  selectedTrackId,
  onSelectTrack,
  selectedGecko,
  gameMode,
  onChangeGameMode,
  locale,
  t,
}) => {
  return (
    <section className="pixel-box bg-[#0f172a] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#22c55e]" />
            <h2 className="font-pixel text-xs sm:text-sm text-white">
              {t.tracks.title}
            </h2>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {t.tracks.subtitle}
          </p>
        </div>

        {/* Mode selector: CARRERA (1:00) vs TRAINING LAND (LIBRE) */}
        <div className="flex items-center gap-1 bg-[#090d16] p-1 border-2 border-slate-700">
          <button
            type="button"
            onClick={() => onChangeGameMode('RACE')}
            className={`px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
              gameMode === 'RACE'
                ? 'bg-[#22c55e] text-[#090d16]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            <span>{t.tracks.modeRace}</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeGameMode('TRAINING')}
            className={`px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
              gameMode === 'TRAINING'
                ? 'bg-[#9333ea] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Dumbbell className="h-3.5 w-3.5" />
            <span>{t.tracks.modeTraining}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tracks.map((track) => {
          const isSelected = track.id === selectedTrackId;
          const affinityMatch = hasLandAffinity(selectedGecko, track);
          const locTrack = getLocalizedTrack(track, locale);

          return (
            <button
              key={track.id}
              type="button"
              onClick={() => onSelectTrack(track.id)}
              className={`text-left p-3.5 border-2 transition cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                isSelected
                  ? 'border-[#22c55e] bg-[#090d16] shadow-[3px_3px_0px_#14532d]'
                  : 'border-slate-700 bg-[#090d16]/75 hover:border-slate-500'
              }`}
            >
              <div>
                {/* Track thumbnail preview */}
                <div className="relative h-24 sm:h-28 w-full mb-2.5 border border-slate-800 overflow-hidden bg-slate-950">
                  <img
                    src={track.bgImage}
                    alt={locTrack.name}
                    style={{ imageRendering: 'pixelated' }}
                    className="h-full w-full object-cover opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090d16]/70 via-transparent to-transparent" />
                </div>

                {/* Non-overlapping Land NFT, Access & Difficulty Badges */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[9px] font-bold px-1.5 py-0.5 bg-[#090d16] border border-[#9333ea] text-purple-200 leading-tight">
                      {t.tracks.landNftTag}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 leading-tight ${
                        track.isNftLand
                          ? 'bg-[#9333ea] text-white'
                          : 'bg-[#22c55e] text-[#090d16]'
                      }`}
                    >
                      {track.isNftLand ? t.tracks.nftLand : t.tracks.f2pBase}
                    </span>
                  </div>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 leading-tight shrink-0 ${
                      track.difficulty === 'EASY'
                        ? 'bg-[#22c55e]/90 text-[#090d16]'
                        : track.difficulty === 'MEDIUM'
                        ? 'bg-amber-400/90 text-[#090d16]'
                        : 'bg-rose-500/90 text-white'
                    }`}
                  >
                    {track.difficulty}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs sm:text-sm text-white leading-snug">
                      {locTrack.name}
                    </div>
                    <div className="text-[11px] text-[#9333ea] font-semibold">
                      {locTrack.subtitle}
                    </div>
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 mt-1">
                  {t.tracks.nativeGecko}{' '}
                  <span className="text-slate-200 font-semibold">{track.nativeGeckoName}</span>
                </div>

                <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                  {locTrack.description}
                </p>
              </div>

              {/* Affinity Traits & Accelerated Stat Training */}
              <div className="mt-3 pt-2 border-t border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className="text-[10px] text-slate-400">
                    {t.tracks.traitsXp}{' '}
                    <strong className="text-amber-300">
                      {track.affinityTraits.join(' / ')}
                    </strong>
                  </span>
                  {affinityMatch && (
                    <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e]">
                      <Sparkles className="h-2.5 w-2.5" /> {t.tracks.xp2Active}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 text-[10px] flex-wrap">
                  <span className="text-cyan-300 font-semibold">
                    {t.tracks.boostLabel} {STAT_LABELS[track.primaryStat]} + {STAT_LABELS[track.secondaryStat]}
                  </span>
                  <div className="flex items-center gap-1">
                    {track.hasRain && (
                      <span className="inline-flex items-center gap-0.5 bg-cyan-950/70 border border-cyan-700 px-1 py-0.5 text-[9px] text-cyan-300">
                        <CloudRain className="h-2.5 w-2.5" /> {t.tracks.rain}
                      </span>
                    )}
                    {track.turboFrequency > 1.2 && (
                      <span className="inline-flex items-center gap-0.5 bg-purple-950/70 border border-purple-700 px-1 py-0.5 text-[9px] text-purple-300">
                        <Zap className="h-2.5 w-2.5" /> {t.tracks.moreTurbos}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
