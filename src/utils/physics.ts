import type { Gecko, GeckoStats, Track } from '../types/game';

export function getDailyCandyBonusPct(streakDay: number): number {
  // Day 1: +15% up to Day 7: +25%
  const clamped = Math.max(1, Math.min(7, streakDay));
  return Math.round(15 + ((clamped - 1) * 10) / 6);
}

export function computeEffectiveStats(
  gecko: Gecko,
  trainedBonus: Partial<GeckoStats> = {}
): GeckoStats {
  return {
    speed: gecko.baseStats.speed + (trainedBonus.speed ?? 0),
    handling: gecko.baseStats.handling + (trainedBonus.handling ?? 0),
    weight: gecko.baseStats.weight + (trainedBonus.weight ?? 0),
  };
}

export function computeRaceModifiers(params: {
  gecko: Gecko;
  effectiveStats: GeckoStats;
  track: Track;
  tokenChange1hPct: number;
  sugarRushActive: boolean;
  streakDay: number;
}) {
  const { gecko, effectiveStats, track, tokenChange1hPct, sugarRushActive, streakDay } = params;

  // Base speed from gecko stat (50 -> 1.0x, 85 -> 1.28x)
  let speedMultiplier = 0.72 + effectiveStats.speed * 0.0065;

  // Track-specific bonuses/penalties
  let trackNote = 'Sin modificadores de pista';
  if (track.id === 'malecon_caribeno' && gecko.id === 'flow_caribeno') {
    speedMultiplier *= 1.1;
    trackNote = '+10% Bono Caribeño';
  } else if (track.id === 'ruinas_neo_andinas') {
    if (gecko.id === 'condor_andino') {
      trackNote = 'Inmune a rocas (Cóndor Andino)';
    } else if (effectiveStats.weight < 65) {
      speedMultiplier *= 0.88;
      trackNote = '-12% por peso ligero en rocas';
    }
  } else if (track.id === 'bangkok_night_market') {
    trackNote = 'Lluvia: +Derrape / +Turbos';
  }

  // Token Fuel Long Tail modifier: clamp between -35% and +50%
  const clampedTokenPct = Math.max(-35, Math.min(50, tokenChange1hPct));
  const tokenMultiplier = 1 + clampedTokenPct / 100;
  speedMultiplier *= tokenMultiplier;

  const isDegenVolatility = tokenChange1hPct < 0;
  const degenScoreMultiplier = isDegenVolatility
    ? Number((1 + Math.min(0.75, Math.abs(tokenChange1hPct) / 35)).toFixed(2))
    : 1;
  const nitroRechargeMultiplier = !isDegenVolatility
    ? Number((1 + Math.min(0.8, tokenChange1hPct / 50)).toFixed(2))
    : 1;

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
    nitroRechargeMultiplier,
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
