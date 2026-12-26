export type BoostTier = 0 | 1 | 2 | 3;

export interface BoostTierBuff {
  tier: BoostTier;
  label: string;
  nitroRegenMult: number;
  scoreMult: number;
  dropRateMult: number;
  minUsdc: number;
  summary: string;
}

export const BOOST_TIERS: Record<BoostTier, BoostTierBuff> = {
  0: {
    tier: 0,
    label: 'Tier 0 · Unboosted',
    nitroRegenMult: 1.0,
    scoreMult: 1.0,
    dropRateMult: 1.0,
    minUsdc: 0,
    summary: 'Base stats (deposit 100+ USDC for Tier 1)',
  },
  1: {
    tier: 1,
    label: 'Tier 1 · Spark',
    nitroRegenMult: 1.1,
    scoreMult: 1.0,
    dropRateMult: 1.0,
    minUsdc: 100,
    summary: '+10% Nitro Regen',
  },
  2: {
    tier: 2,
    label: 'Tier 2 · Surge',
    nitroRegenMult: 1.2,
    scoreMult: 1.05,
    dropRateMult: 1.0,
    minUsdc: 500,
    summary: '+20% Nitro Regen · +5% Score',
  },
  3: {
    tier: 3,
    label: 'Tier 3 · Overdrive',
    nitroRegenMult: 1.3,
    scoreMult: 1.1,
    dropRateMult: 1.25,
    minUsdc: 2000,
    summary: '+30% Nitro Regen · +10% Score · +25% Drop Rate',
  },
};

export function getBoostTierBuff(tier: number): BoostTierBuff {
  if (tier >= 3) return BOOST_TIERS[3];
  if (tier === 2) return BOOST_TIERS[2];
  if (tier === 1) return BOOST_TIERS[1];
  return BOOST_TIERS[0];
}
