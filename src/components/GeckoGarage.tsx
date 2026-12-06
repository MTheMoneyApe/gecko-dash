import React, { useEffect, useRef } from 'react';
import type {
  Gecko,
  GeckoId,
  GeckoTrainingProgress,
  SandboxMode,
  TrainableStatKey,
} from '../types/game';
import { computeEffectiveStats } from '../utils/physics';
import { drawPixelGecko } from '../utils/geckoRenderer';
import { Lock, Sparkles, Check } from 'lucide-react';

interface GeckoPreviewCanvasProps {
  gecko: Gecko;
  isLocked: boolean;
}

const GeckoPreviewCanvas: React.FC<GeckoPreviewCanvasProps> = ({ gecko, isLocked }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = isLocked ? 0.35 : 1;
    drawPixelGecko(ctx, gecko, 36, 28, 3.2, 0, false);
  }, [gecko, isLocked]);

  return (
    <canvas
      ref={canvasRef}
      width={104}
      height={58}
      className="bg-[#090d16] border border-slate-800 shrink-0"
    />
  );
};

interface GeckoGarageProps {
  geckos: Gecko[];
  selectedGeckoId: GeckoId;
  onSelectGecko: (id: GeckoId) => void;
  sandboxMode: SandboxMode;
  walletConnected: boolean;
  onSwitchToNftHolder: () => void;
  trainingProgressMap: Record<GeckoId, GeckoTrainingProgress>;
}

const MINI_STATS: { key: TrainableStatKey; short: string; barColor: string; textColor: string }[] = [
  { key: 'topSpeed', short: 'SPD', barColor: 'bg-[#22c55e]', textColor: 'text-[#22c55e]' },
  { key: 'nitroRegen', short: 'NTR', barColor: 'bg-amber-400', textColor: 'text-amber-300' },
  { key: 'handling', short: 'HND', barColor: 'bg-cyan-400', textColor: 'text-cyan-400' },
  { key: 'itemLuck', short: 'LCK', barColor: 'bg-[#9333ea]', textColor: 'text-purple-300' },
];

export const GeckoGarage: React.FC<GeckoGarageProps> = ({
  geckos,
  selectedGeckoId,
  onSelectGecko,
  sandboxMode,
  walletConnected,
  onSwitchToNftHolder,
  trainingProgressMap,
}) => {
  return (
    <section className="pixel-box bg-[#0f172a] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-pixel text-xs sm:text-sm text-white">
              GARAGE DE GECKOS (F2P vs NFTs CULTURALES)
            </h2>
            {walletConnected && (
              <span className="text-[10px] font-bold px-2 py-0.5 bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e]">
                WALLET PASS ACTIVE
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Cada Gecko tiene traits nativos que otorgan XP x2 en su Tierra natal.
          </p>
        </div>
        {!walletConnected && sandboxMode === 'F2P' && (
          <button
            type="button"
            onClick={onSwitchToNftHolder}
            className="pixel-btn text-[11px] font-bold bg-[#9333ea] border border-purple-400 text-white px-2.5 py-1 flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="h-3 w-3" /> Desbloquear en Demo NFT Holder
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {geckos.map((gecko) => {
          const isLocked = gecko.isNft && !walletConnected && sandboxMode === 'F2P';
          const isSelected = gecko.id === selectedGeckoId;
          const progress = trainingProgressMap[gecko.id];
          const bonuses = progress?.bonuses ?? {
            topSpeed: 0,
            nitroRegen: 0,
            handling: 0,
            itemLuck: 0,
          };
          const stats = computeEffectiveStats(gecko, bonuses);

          return (
            <div
              key={gecko.id}
              onClick={() => !isLocked && onSelectGecko(gecko.id)}
              className={`p-3 border-2 transition relative ${
                isLocked
                  ? 'border-slate-800 bg-[#090d16]/50 opacity-75 cursor-not-allowed'
                  : isSelected
                  ? 'border-[#22c55e] bg-[#090d16] shadow-[3px_3px_0px_#14532d] cursor-pointer'
                  : 'border-slate-700 bg-[#090d16]/80 hover:border-slate-500 cursor-pointer'
              }`}
            >
              <div className="flex items-start gap-3">
                {gecko.portrait ? (
                  <img
                    src={gecko.portrait}
                    alt={gecko.name}
                    style={{ imageRendering: 'pixelated' }}
                    className={`w-[72px] h-[72px] object-cover border border-slate-700 bg-[#090d16] shrink-0 ${
                      isLocked ? 'opacity-35 grayscale' : ''
                    }`}
                  />
                ) : (
                  <GeckoPreviewCanvas gecko={gecko} isLocked={isLocked} />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-xs text-white truncate">
                      {gecko.name}
                    </span>
                    {isLocked ? (
                      <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                    ) : isSelected ? (
                      <Check className="h-4 w-4 text-[#22c55e] shrink-0" />
                    ) : null}
                  </div>
                  <div className="text-[10px] italic text-slate-400 truncate">
                    {gecko.species}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 ${
                        gecko.isNft
                          ? 'bg-[#9333ea]/25 text-purple-300 border border-[#9333ea]/50'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {gecko.culturalTag}
                    </span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 bg-[#22c55e]/15 border border-[#22c55e]/40 text-[#22c55e]">
                      LV.{progress?.level ?? 1}
                    </span>
                    {gecko.traits.map((trait) => (
                      <span
                        key={trait}
                        className="text-[9px] px-1 py-0.5 bg-slate-900 border border-slate-700 text-amber-300"
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-300 mt-2 leading-snug">
                {gecko.ability}
              </p>

              {/* 4 Stats bars: Top Speed, Nitro Regen, Handling, Item Luck */}
              <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-[10px]">
                {MINI_STATS.map((item) => {
                  const val = stats[item.key];
                  const bonus = bonuses[item.key] ?? 0;
                  return (
                    <div key={item.key}>
                      <div className="flex justify-between text-slate-400">
                        <span>{item.short}</span>
                        <span className={`${item.textColor} font-bold`}>
                          {val}
                          {bonus > 0 ? `+` : ''}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-800 mt-0.5">
                        <div
                          className={`h-full ${item.barColor}`}
                          style={{ width: `${Math.min(100, val)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
