import {
  TOTAL_LANES,
  type CollectibleId,
  type EquippedCollectible,
  type Gecko,
  type GeckoId,
  type GeckoStats,
  type GeckoTrainingProgress,
  type InventoryState,
  type Track,
  type TrainableStatKey,
} from '../types/game';
import { COLLECTIBLES } from '../data/gameData';

export function getLaneY(laneIndex: number, roadTop = 70, roadHeight = 280): number {
  const clamped = Math.max(0, Math.min(TOTAL_LANES - 1, laneIndex));
  const laneHeight = roadHeight / TOTAL_LANES;
  return Math.round(roadTop + (clamped + 0.5) * laneHeight);
}

export const DEFAULT_TRAINING_PROGRESS: Record<GeckoId, GeckoTrainingProgress> = {
  rookie_house: {
    level: 1,
    xp: 0,
    bonuses: { topSpeed: 0, nitroRegen: 0, handling: 0, itemLuck: 0 },
  },
  flow_caribeno: {
    level: 1,
    xp: 0,
    bonuses: { topSpeed: 0, nitroRegen: 0, handling: 0, itemLuck: 0 },
  },
  selva_striker: {
    level: 1,
    xp: 0,
    bonuses: { topSpeed: 0, nitroRegen: 0, handling: 0, itemLuck: 0 },
  },
  condor_andino: {
    level: 1,
    xp: 0,
    bonuses: { topSpeed: 0, nitroRegen: 0, handling: 0, itemLuck: 0 },
  },
  bangkok_tokay: {
    level: 1,
    xp: 0,
    bonuses: { topSpeed: 0, nitroRegen: 0, handling: 0, itemLuck: 0 },
  },
  tarentola_rooftop: {
    level: 1,
    xp: 0,
    bonuses: { topSpeed: 0, nitroRegen: 0, handling: 0, itemLuck: 0 },
  },
};

export function createEmptyTrainingRecord(): Record<GeckoId, GeckoTrainingProgress> {
  return {
    rookie_house: { level: 1, xp: 0, bonuses: { ...DEFAULT_TRAINING_PROGRESS.rookie_house.bonuses } },
    flow_caribeno: { level: 1, xp: 0, bonuses: { ...DEFAULT_TRAINING_PROGRESS.flow_caribeno.bonuses } },
    selva_striker: { level: 1, xp: 0, bonuses: { ...DEFAULT_TRAINING_PROGRESS.selva_striker.bonuses } },
    condor_andino: { level: 1, xp: 0, bonuses: { ...DEFAULT_TRAINING_PROGRESS.condor_andino.bonuses } },
    bangkok_tokay: { level: 1, xp: 0, bonuses: { ...DEFAULT_TRAINING_PROGRESS.bangkok_tokay.bonuses } },
    tarentola_rooftop: { level: 1, xp: 0, bonuses: { ...DEFAULT_TRAINING_PROGRESS.tarentola_rooftop.bonuses } },
  };
}

export function getTrainingStorageKey(walletAddress?: string | null): string {
  return walletAddress
    ? `gecko-dash:training:${walletAddress}`
    : 'gecko-dash:training:local';
}

export function getInventoryStorageKey(walletAddress?: string | null): string {
  return walletAddress
    ? `gecko-dash:inventory:${walletAddress}`
    : 'gecko-dash:inventory:local';
}

export function loadInventory(storageKey: string): InventoryState {
  const empty: InventoryState = { unlocked: ['la_familia_fedora'], equippedByGecko: {} };
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<InventoryState>;
    const unlockedSet = new Set<CollectibleId>(
      Array.isArray(parsed.unlocked) ? (parsed.unlocked as CollectibleId[]) : []
    );
    unlockedSet.add('la_familia_fedora');
    return {
      unlocked: Array.from(unlockedSet),
      equippedByGecko: parsed.equippedByGecko ?? {},
    };
  } catch {
    return empty;
  }
}

export function saveInventory(storageKey: string, inv: InventoryState): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(inv));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadTrainingProgress(
  storageKey: string
): Record<GeckoId, GeckoTrainingProgress> {
  const base = createEmptyTrainingRecord();
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<GeckoId, Partial<GeckoTrainingProgress>>>;
    (Object.keys(base) as GeckoId[]).forEach((id) => {
      const saved = parsed?.[id];
      if (saved) {
        base[id] = {
          level: typeof saved.level === 'number' && saved.level >= 1 ? saved.level : 1,
          xp: typeof saved.xp === 'number' && saved.xp >= 0 ? saved.xp : 0,
          bonuses: {
            topSpeed: saved.bonuses?.topSpeed ?? 0,
            nitroRegen: saved.bonuses?.nitroRegen ?? 0,
            handling: saved.bonuses?.handling ?? 0,
            itemLuck: saved.bonuses?.itemLuck ?? 0,
          },
        };
      }
    });
  } catch {
    return base;
  }
  return base;
}

export function saveTrainingProgress(
  storageKey: string,
  progress: Record<GeckoId, GeckoTrainingProgress>
): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function xpForNextLevel(level: number): number {
  return level * 100;
}

export function hasLandAffinity(gecko: Gecko, track: Track): boolean {
  if (gecko.homeLandId === track.id) return true;
  return gecko.traits.some((t) => track.affinityTraits.includes(t));
}

export function getDailyCandyBonusPct(streakDay: number): number {
  // Day 1: +15% up to Day 7: +25%
  const clamped = Math.max(1, Math.min(7, streakDay));
  return Math.round(15 + ((clamped - 1) * 10) / 6);
}

export function computeEffectiveStats(
  gecko: Gecko,
  trainedBonus: Partial<Record<TrainableStatKey, number>> = {},
  equipped?: EquippedCollectible | null
): GeckoStats {
  const stats: GeckoStats = {
    topSpeed: gecko.baseStats.topSpeed + (trainedBonus.topSpeed ?? 0),
    nitroRegen: gecko.baseStats.nitroRegen + (trainedBonus.nitroRegen ?? 0),
    handling: gecko.baseStats.handling + (trainedBonus.handling ?? 0),
    itemLuck: gecko.baseStats.itemLuck + (trainedBonus.itemLuck ?? 0),
    weight: gecko.baseStats.weight,
  };

  if (equipped?.collectibleId && equipped.mode === 'BOOST_AND_LOOK') {
    const col = COLLECTIBLES.find((c) => c.id === equipped.collectibleId);
    if (col?.statKey && col.statPct) {
      stats[col.statKey] = Math.round(stats[col.statKey] * (1 + col.statPct / 100));
    }
  }

  return stats;
}

export function computeRaceModifiers(params: {
  gecko: Gecko;
  effectiveStats: GeckoStats;
  track: Track;
  tokenChange1hPct: number;
  sugarRushActive: boolean;
  streakDay: number;
  equippedCollectible?: EquippedCollectible | null;
}) {
  const {
    gecko,
    effectiveStats,
    track,
    tokenChange1hPct,
    sugarRushActive,
    streakDay,
    equippedCollectible,
  } = params;

  // Base speed from gecko topSpeed stat (50 -> 1.045x, 85 -> 1.27x)
  let speedMultiplier = 0.72 + effectiveStats.topSpeed * 0.0065;

  // Track-specific bonuses/penalties
  let trackNote = 'Pista estándar';
  if (track.id === 'malecon_caribeno' && gecko.id === 'flow_caribeno') {
    speedMultiplier *= 1.1;
    trackNote = '+10% Bono Caribeño';
  } else if (track.id === 'selva_bioluminiscente' && gecko.id === 'selva_striker') {
    speedMultiplier *= 1.07;
    trackNote = '+7% Agilidad Amazónica';
  } else if (track.id === 'ruinas_andinas') {
    if (gecko.id === 'condor_andino') {
      trackNote = 'Inmune a rocas (Cóndor Andino)';
    } else if (effectiveStats.weight < 65) {
      speedMultiplier *= 0.88;
      trackNote = '-12% por peso ligero en rocas';
    }
  } else if (track.id === 'bangkok_night') {
    trackNote = 'Lluvia: +Derrape / +Turbos';
  } else if (track.id === 'azoteas_nocturnas') {
    trackNote = gecko.id === 'tarentola_rooftop' ? '+15% Tech Item Luck' : 'Azoteas +Tech Pads';
  }

  // Token Fuel Long Tail modifier: clamp between -35% and +50%
  const clampedTokenPct = Math.max(-35, Math.min(50, tokenChange1hPct));
  const tokenMultiplier = 1 + clampedTokenPct / 100;
  speedMultiplier *= tokenMultiplier;

  const isDegenVolatility = tokenChange1hPct < 0;
  const degenScoreMultiplier = isDegenVolatility
    ? Number((1 + Math.min(0.75, Math.abs(tokenChange1hPct) / 35)).toFixed(2))
    : 1;

  // Collectible score multiplier (CoinGecko Crown or La Familia Fedora)
  let collectibleScoreMultiplier = 1;
  if (
    (equippedCollectible?.collectibleId === 'coingecko_crown' ||
      equippedCollectible?.collectibleId === 'la_familia_fedora') &&
    equippedCollectible.mode === 'BOOST_AND_LOOK'
  ) {
    collectibleScoreMultiplier = 1.05;
  }

  // Nitro regen combines gecko nitroRegen stat and green token boost
  const statNitroMult = 0.75 + effectiveStats.nitroRegen * 0.006;
  const tokenNitroMult = !isDegenVolatility
    ? 1 + Math.min(0.8, tokenChange1hPct / 50)
    : 1;
  const nitroRechargeMultiplier = Number((statNitroMult * tokenNitroMult).toFixed(2));

  // Item luck affects spawn bonus for turbo & candy orbs + mystery box weights
  const itemLuckMultiplier = Number((0.8 + effectiveStats.itemLuck * 0.006).toFixed(2));

  // Sugar Rush Candy Boost
  const candyBonusPct = sugarRushActive ? getDailyCandyBonusPct(streakDay) : 0;
  if (sugarRushActive) {
    speedMultiplier *= 1 + candyBonusPct / 100;
  }

  return {
    speedMultiplier,
    candyBonusPct,
    tokenMultiplier,
    trackNote,
    isDegenVolatility,
    degenScoreMultiplier,
    collectibleScoreMultiplier,
    nitroRechargeMultiplier,
    itemLuckMultiplier,
  };
}

export function formatTimeMs(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const centis = Math.floor((ms % 1000) / 10);
  return `${minutes.toString().padStart(2, '0')}:${seconds
    .toString()
    .padStart(2, '0')}.${centis.toString().padStart(2, '0')}`;
}

export function formatClockMmSs(ms: number): string {
  const safe = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds
    .toString()
    .padStart(2, '0')}`;
}

export function formatElapsedMmSs(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds
    .toString()
    .padStart(2, '0')}`;
}

export function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return '00:00:00';
  const totalSec = Math.floor(msRemaining / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s
    .toString()
    .padStart(2, '0')}`;
}
