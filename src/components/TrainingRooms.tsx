import React, { useState } from 'react';
import type { Gecko, GeckoStats, TrainingRoom } from '../types/game';
import { Dumbbell, Sparkles } from 'lucide-react';

interface TrainingRoomsProps {
  rooms: TrainingRoom[];
  selectedGecko: Gecko;
  sugarRushActive: boolean;
  candyBalance: number;
  onTrainGecko: (room: TrainingRoom) => { ok: boolean; message: string };
}

export const TrainingRooms: React.FC<TrainingRoomsProps> = ({
  rooms,
  selectedGecko,
  sugarRushActive,
  candyBalance,
  onTrainGecko,
}) => {
  const [log, setLog] = useState<string | null>(null);
  const gain = sugarRushActive ? 4 : 2;

  const statLabel = (s: keyof GeckoStats) =>
    s === 'speed' ? 'SPEED' : s === 'handling' ? 'HANDLING' : 'WEIGHT';

  const handleTrain = (room: TrainingRoom) => {
    const res = onTrainGecko(room);
    setLog(res.message);
  };

  return (
    <section className="pixel-box bg-[#0f172a] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-4 w-4 text-[#22c55e]" />
          <h2 className="font-pixel text-xs sm:text-sm text-white">
            SALAS DE TRAINING NFT (LANDS TIPO PIXELS)
          </h2>
        </div>
        <div className="text-[11px] text-slate-300 flex items-center gap-2">
          <span>
            Gecko activo: <strong className="text-[#22c55e]">{selectedGecko.name}</strong>
          </span>
          {sugarRushActive && (
            <span className="bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e] px-1.5 py-0.5 text-[10px] font-bold flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> 2x Sugar Rush (+4)
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {rooms.map((room) => {
          const canAfford = candyBalance >= room.rentCostCandy;
          return (
            <div
              key={room.id}
              className="border-2 border-slate-700 bg-[#090d16] p-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-xs text-white">{room.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 bg-[#9333ea]/25 text-purple-300 border border-[#9333ea]/50">
                    +{gain} {statLabel(room.focusStat)}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Owner: <span className="text-slate-300">{room.owner}</span> • {room.district}
                </div>
                <p className="text-[11px] text-slate-400 mt-2">{room.description}</p>
              </div>

              <button
                type="button"
                onClick={() => handleTrain(room)}
                disabled={!canAfford}
                className={`pixel-btn mt-3 w-full py-2 text-xs font-bold border-2 cursor-pointer ${
                  canAfford
                    ? 'bg-[#22c55e]/15 border-[#22c55e] text-[#22c55e] hover:bg-[#22c55e] hover:text-[#090d16]'
                    : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                Entrenar (+{gain} {statLabel(room.focusStat)}) • 🍬 {room.rentCostCandy}
              </button>
            </div>
          );
        })}
      </div>

      {log && (
        <div className="mt-2.5 text-xs px-3 py-1.5 border border-[#22c55e]/40 bg-[#22c55e]/10 text-[#22c55e]">
          {log}
        </div>
      )}
    </section>
  );
};
