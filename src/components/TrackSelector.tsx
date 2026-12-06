import React from 'react';
import type { Track, TrackId } from '../types/game';
import { MapPin, CloudRain, Zap } from 'lucide-react';

interface TrackSelectorProps {
  tracks: Track[];
  selectedTrackId: TrackId;
  onSelectTrack: (id: TrackId) => void;
}

export const TrackSelector: React.FC<TrackSelectorProps> = ({
  tracks,
  selectedTrackId,
  onSelectTrack,
}) => {
  return (
    <section className="pixel-box bg-[#0f172a] p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#22c55e]" />
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            SELECTOR DE PISTA (4 CIRCUITOS)
          </h2>
        </div>
        <span className="text-[11px] text-slate-400">Paleta & Obstáculos Dinámicos</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {tracks.map((track) => {
          const isSelected = track.id === selectedTrackId;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => onSelectTrack(track.id)}
              className={`text-left p-3 border-2 transition cursor-pointer relative overflow-hidden ${
                isSelected
                  ? 'border-[#22c55e] bg-[#090d16] shadow-[3px_3px_0px_#14532d]'
                  : 'border-slate-700 bg-[#090d16]/70 hover:border-slate-500'
              }`}
            >
              {/* Mini palette preview bar */}
              <div
                className="h-2 w-full mb-2.5 flex"
                style={{
                  background: `linear-gradient(90deg, ${track.bgTop}, ${track.bgBottom}, ${track.accentColor})`,
                }}
              />

              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-xs text-white leading-snug">{track.name}</div>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 shrink-0 ${
                    track.difficulty === 'EASY'
                      ? 'bg-[#22c55e]/20 text-[#22c55e]'
                      : track.difficulty === 'MEDIUM'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {track.difficulty}
                </span>
              </div>

              <div className="text-[11px] text-[#9333ea] font-semibold mt-0.5">
                {track.subtitle}
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                {track.description}
              </p>

              <div className="mt-2.5 flex items-center gap-2 text-[10px] text-slate-300">
                {track.hasRain && (
                  <span className="inline-flex items-center gap-1 bg-cyan-950/70 border border-cyan-700 px-1.5 py-0.5 text-cyan-300">
                    <CloudRain className="h-3 w-3" /> Lluvia
                  </span>
                )}
                {track.turboFrequency > 1.2 && (
                  <span className="inline-flex items-center gap-1 bg-purple-950/70 border border-purple-700 px-1.5 py-0.5 text-purple-300">
                    <Zap className="h-3 w-3" /> +Turbos
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
