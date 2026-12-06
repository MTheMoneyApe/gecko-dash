export type SandboxMode = 'F2P' | 'NFT_HOLDER';

export type GameMode = 'RACE' | 'TRAINING';

export type TrackId =
  | 'candy_street'
  | 'malecon_caribeno'
  | 'selva_bioluminiscente'
  | 'ruinas_andinas'
  | 'bangkok_night'
  | 'azoteas_nocturnas';

export type GeckoId =
  | 'rookie_house'
  | 'flow_caribeno'
  | 'selva_striker'
  | 'condor_andino'
  | 'bangkok_tokay'
  | 'tarentola_rooftop';

export type GeckoTrait =
  | 'Starter'
  | 'Balanced'
  | 'Tropical'
  | 'Speed'
  | 'Jungle'
  | 'Agility'
  | 'Altitude'
  | 'Nitro'
  | 'Neon'
  | 'Drift'
  | 'Urban'
  | 'Tech';

export type TrainableStatKey =
  | 'topSpeed'
  | 'nitroRegen'
  | 'handling'
  | 'itemLuck';

export interface GeckoStats {
  topSpeed: number;   // 0 - 100+
  nitroRegen: number; // 0 - 100+
  handling: number;   // 0 - 100+
  itemLuck: number;   // 0 - 100+
  weight: number;     // 0 - 100+ (resistance to rocky/rough terrain)
}

export interface GeckoTrainingProgress {
  level: number;
  xp: number;
  bonuses: Record<TrainableStatKey, number>;
}

export interface TrainingSessionResult {
  geckoId: GeckoId;
  landId: TrackId;
  durationMs: number;
  distanceM: number;
  xpGained: number;
  hasAffinityBonus: boolean;
  statGains: Record<TrainableStatKey, number>;
  newLevel: number;
}

export interface GeckoPalette {
  body: string;
  belly: string;
  spots: string;
  accent: string;
  visorFrame: string;
  visorLens: string;
}

export interface Gecko {
  id: GeckoId;
  name: string;
  species: string;
  origin: string;
  isNft: boolean;
  culturalTag: string;
  traits: GeckoTrait[];
  homeLandId: TrackId;
  ability: string;
  portrait?: string;
  baseStats: GeckoStats;
  palette: GeckoPalette;
}

export interface Track {
  id: TrackId;
  name: string;
  subtitle: string;
  description: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  isNftLand: boolean;
  nativeGeckoId: GeckoId;
  nativeGeckoName: string;
  affinityTraits: GeckoTrait[];
  primaryStat: TrainableStatKey;
  secondaryStat: TrainableStatKey;
  landOwner: string;
  bgTop: string;
  bgBottom: string;
  bgImage: string;
  roadColor: string;
  laneLineColor: string;
  accentColor: string;
  obstacleTypes: ('oil' | 'rock' | 'cone' | 'crystal' | 'puddle')[];
  hasRain?: boolean;
  turboFrequency: number; // multiplier for turbo pad spawns
  laneDriftMultiplier: number; // higher = more drift/slide feel
}

export interface TokenFuel {
  symbol: string;
  name: string;
  category: 'BLUECHIP' | 'MEME' | 'LONG_TAIL' | 'RUG_RISK';
  change1hPct: number;
  priceUsd: string;
  marketCap: string;
}

export type TokenDataSource = 'coingecko-analyst' | 'coingecko-onchain' | 'fallback';

export interface LiveTokenData {
  id: string;
  symbol: string;
  name: string;
  address: string;
  image: string;
  priceUsd: number;
  priceChange24h: number;
  volume24h: number;
  source: TokenDataSource;
}

export interface CandyState {
  streakDay: number; // 1..7
  claimedToday: boolean;
  sugarRushActive: boolean;
  sugarRushEndsAt: number | null; // timestamp ms
  redeemedCodes: string[];
  candyBalance: number;
}

export interface RaceResult {
  timeMs: number;
  distanceM: number;
  maxSpeedKmh: number;
  obstaclesHit: number;
  turboPadsHit: number;
  geckoId: GeckoId;
  trackId: TrackId;
  tokenSymbol: string;
  tokenChangePct: number;
  sugarRushUsed: boolean;
  score: number;
}

export interface LeaderboardEntry {
  id: string;
  player: string;
  geckoName: string;
  trackName: string;
  timeMs: number;
  distanceM?: number;
  score: number;
  isNft: boolean;
  tokenSymbol: string;
  verified?: boolean;
  signature?: string;
}
