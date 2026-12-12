import React, { useEffect, useRef } from 'react';
import type {
  CollectibleId,
  EquipMode,
  EquippedCollectible,
  Gecko,
  GeckoId,
  GeckoTrainingProgress,
  InventoryState,
  SandboxMode,
  TrainableStatKey,
} from '../types/game';
import type { Locale, TranslationDict } from '../i18n/translations';
import {
  getLocalizedCollectible,
  getLocalizedGecko,
} from '../i18n/gameDataLocale';
import { COLLECTIBLES } from '../data/gameData';
import { computeEffectiveStats } from '../utils/physics';
import {
  drawAnimatedGecko,
  type GeckoAnimState,
} from '../utils/geckoRenderer';
import { Lock, Sparkles, Check, Package, Eye, Zap } from 'lucide-react';

interface GeckoPreviewCanvasProps {
  gecko: Gecko;
  isLocked: boolean;
  isSelected?: boolean;
  equippedCollectibleId?: CollectibleId | null;
}

const GeckoPreviewCanvas: React.FC<GeckoPreviewCanvasProps> = ({
  gecko,
  isLocked,
  isSelected = false,
  equippedCollectibleId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const render = (now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.globalAlpha = isLocked ? 0.35 : 1;
      const animState: GeckoAnimState = isLocked
        ? 'IDLE'
        : isSelected
        ? 'RUN'
        : 'IDLE';
      drawAnimatedGecko(ctx, {
        gecko,
        x: 44,
        y: 44,
        scale: 1.05,
        timeMs: now,
        speedRatio: isSelected ? 1.15 : 0.85,
        state: animState,
        equippedCollectibleId,
      });
      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [gecko, isLocked, isSelected, equippedCollectibleId]);

  return (
    <canvas
      ref={canvasRef}
      width={88}
      height={72}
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
  inventory: InventoryState;
  onEquipCollectible: (geckoId: GeckoId, collectibleId: CollectibleId | null) => void;
  onChangeEquipMode: (geckoId: GeckoId, mode: EquipMode) => void;
  locale: Locale;
  t: TranslationDict;
}

const MINI_STATS: {
  key: TrainableStatKey;
  short: string;
  barColor: string;
  textColor: string;
}[] = [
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
  inventory,
  onEquipCollectible,
  onChangeEquipMode,
  locale,
  t,
}) => {
  const activeGecko = geckos.find((g) => g.id === selectedGeckoId) ?? geckos[0];
  const activeEquip: EquippedCollectible = inventory.equippedByGecko[selectedGeckoId] ?? {
    collectibleId: null,
    mode: 'BOOST_AND_LOOK',
  };

  return (
    <section className="pixel-box bg-[#0f172a] p-4 space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-pixel text-xs sm:text-sm text-white">
                {t.garage.title}
              </h2>
              {walletConnected && (
                <span className="text-[10px] font-bold px-2 py-0.5 bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e]">
                  WALLET PASS ACTIVE
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {t.garage.subtitle}
            </p>
          </div>
          {!walletConnected && sandboxMode === 'F2P' && (
            <button
              type="button"
              onClick={onSwitchToNftHolder}
              className="pixel-btn text-[11px] font-bold bg-[#9333ea] border border-purple-400 text-white px-2.5 py-1 flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="h-3 w-3" /> {t.garageExtra.unlockDemoBtn}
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
            const equipped = inventory.equippedByGecko[gecko.id];
            const equippedItem = COLLECTIBLES.find((c) => c.id === equipped?.collectibleId);
            const locEquipped = equippedItem ? getLocalizedCollectible(equippedItem, locale) : null;
            const locGecko = getLocalizedGecko(gecko, locale);
            const stats = computeEffectiveStats(gecko, bonuses, equipped);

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
                  <div className="relative shrink-0">
                    {gecko.portrait ? (
                      <img
                        src={gecko.portrait}
                        alt={gecko.name}
                        style={{ imageRendering: 'pixelated' }}
                        className={`w-[72px] h-[72px] object-cover border border-slate-700 bg-[#090d16] ${
                          isLocked ? 'opacity-35 grayscale' : ''
                        }`}
                      />
                    ) : (
                      <GeckoPreviewCanvas
                        gecko={gecko}
                        isLocked={isLocked}
                        isSelected={isSelected}
                        equippedCollectibleId={equipped?.collectibleId}
                      />
                    )}
                    {equippedItem && (
                      <span
                        title={`${t.garageExtra.equippedPrefix} ${locEquipped?.name ?? equippedItem.name}`}
                        className="absolute -bottom-1.5 -right-1.5 bg-[#090d16] border border-[#22c55e] px-1 text-xs leading-tight"
                      >
                        {equippedItem.icon}
                      </span>
                    )}
                  </div>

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

                {gecko.portrait && (
                  <div className="mt-2 flex items-center gap-2 bg-slate-900/70 border border-slate-800 px-2 py-1">
                    <GeckoPreviewCanvas
                      gecko={gecko}
                      isLocked={isLocked}
                      isSelected={isSelected}
                      equippedCollectibleId={equipped?.collectibleId}
                    />
                    <div className="text-[10px]">
                      {equippedItem ? (
                        <>
                          <div className="text-[#22c55e] font-bold">
                            {equippedItem.icon} {locEquipped?.name ?? equippedItem.name}
                          </div>
                          <div className="text-slate-400">
                            {equipped?.mode === 'LOOK_ONLY'
                              ? t.garage.lookOnly
                              : t.garage.boostAndLook}
                          </div>
                        </>
                      ) : (
                        <div className="text-slate-400">
                          {isSelected ? 'RUN • LIVE RIG' : 'IDLE • LIVE RIG'}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-slate-300 mt-2 leading-snug">
                  {locGecko.ability}
                </p>

                {/* 4 Stats bars */}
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
      </div>

      {/* WEARABLES & COLLECTIBLES */}
      <div className="pt-4 border-t-2 border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#9333ea]" />
              <h3 className="font-pixel text-xs sm:text-sm text-white">
                {t.garage.wearablesTitle} ({inventory.unlocked.length}/{COLLECTIBLES.length})
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {t.garage.wearablesDesc}{' '}
              <strong className="text-[#22c55e]">{activeGecko.name}</strong>.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[#090d16] p-1 border-2 border-slate-700">
            <button
              type="button"
              onClick={() => onChangeEquipMode(selectedGeckoId, 'BOOST_AND_LOOK')}
              className={`px-2.5 py-1 text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                activeEquip.mode === 'BOOST_AND_LOOK'
                  ? 'bg-[#22c55e] text-[#090d16]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Zap className="h-3 w-3" /> {t.garage.boostAndLook}
            </button>
            <button
              type="button"
              onClick={() => onChangeEquipMode(selectedGeckoId, 'LOOK_ONLY')}
              className={`px-2.5 py-1 text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                activeEquip.mode === 'LOOK_ONLY'
                  ? 'bg-[#9333ea] text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye className="h-3 w-3" /> {t.garage.lookOnly}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {COLLECTIBLES.map((item) => {
            const isUnlocked = inventory.unlocked.includes(item.id);
            const isEquipped = activeEquip.collectibleId === item.id;
            const isCollab = item.id === 'la_familia_fedora';
            const locItem = getLocalizedCollectible(item, locale);

            return (
              <div
                key={item.id}
                className={`p-2.5 border-2 flex flex-col justify-between ${
                  !isUnlocked
                    ? 'border-slate-800 bg-[#090d16]/40 opacity-65'
                    : isEquipped
                    ? 'border-[#22c55e] bg-[#090d16] shadow-[2px_2px_0px_#14532d]'
                    : isCollab
                    ? 'border-amber-400/80 bg-gradient-to-br from-amber-500/10 via-[#090d16] to-red-600/10 shadow-[2px_2px_0px_#7f1d1d]'
                    : 'border-slate-700 bg-[#090d16]/80'
                }`}
              >
                <div>
                  {isCollab && (
                    <div className="mb-1.5 inline-block px-1.5 py-0.5 text-[9px] font-bold tracking-wide bg-gradient-to-r from-amber-500/30 to-red-600/35 border border-amber-400 text-amber-300">
                      {t.landing.officialCollab}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-base">{isUnlocked ? item.icon : '🔒'}</span>
                    <div className="flex items-center gap-1">
                      {item.socialUrl && (
                        <a
                          href={item.socialUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[9px] font-bold px-1.5 py-0.5 bg-cyan-500/15 border border-cyan-400 text-cyan-300 hover:underline"
                        >
                          𝕏 @LaFamilia_so
                        </a>
                      )}
                      {isEquipped && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 bg-[#22c55e]/20 text-[#22c55e] border border-[#22c55e]">
                          {t.garage.equipped}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="font-bold text-xs text-white mt-1">{locItem.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                    {locItem.description}
                  </div>
                </div>

                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() =>
                      onEquipCollectible(selectedGeckoId, isEquipped ? null : item.id)
                    }
                    className={`pixel-btn mt-2.5 w-full py-1.5 text-[10px] font-bold border cursor-pointer ${
                      isEquipped
                        ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                        : 'bg-[#9333ea] border-purple-400 text-white hover:bg-purple-600'
                    }`}
                  >
                    {isEquipped ? t.garage.unequip : t.garage.equip}
                  </button>
                ) : (
                  <div className="mt-2.5 text-center text-[10px] text-slate-500 border border-slate-800 py-1">
                    {isCollab ? '50 🍬' : t.garage.unlockInPods}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
