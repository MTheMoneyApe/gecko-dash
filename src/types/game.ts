export const TOTAL_LANES = 5;
export const DEFAULT_CENTER_LANE = 2;

export type SandboxMode = 'F2P' | 'NFT_HOLDER';

export type AppTab = 'home' | 'play' | 'garage' | 'pvp' | 'leaderboard' | 'booster';

export type MobileControlMode = 'swipe' | 'buttons';

export type GameMode = 'RACE' | 'TRAINING';

export type InsectType = 'cricket' | 'firefly' | 'beetle';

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

export type CollectibleId =
  | 'golden_pit_vipers'
  | 'solana_jetpack'
  | 'coingecko_crown'
  | 'neon_cyber_scarf'
  | 'diamond_hands_gloves'
  | 'la_familia_fedora';

export type EquipMode = 'BOOST_AND_LOOK' | 'LOOK_ONLY';

export interface CollectibleItem {
  id: CollectibleId;
  name: string;
  description: string;
  statKey?: TrainableStatKey;
  statPct?: number;
  scorePct?: number;
  color: string;
  icon: string;
  socialUrl?: string;
}

export interface EquippedCollectible {
  collectibleId: CollectibleId | null;
  mode: EquipMode;
}

export interface InventoryState {
  unlocked: CollectibleId[];
  equippedByGecko: Partial<Record<GeckoId, EquippedCollectible>>;
}

export type MysteryItemCategory = 'THROWABLE' | 'BOOST' | 'COLLECTIBLE';

export type MysteryItemId =
  | 'red_candle_missile'
  | 'rug_pull_banana'
  | 'gas_fee_shockwave'
  | 'solana_warp_turbo'
  | 'coingecko_shield'
  | 'liquidity_magnet'
  | CollectibleId;

export interface MysteryItem {
  id: MysteryItemId;
  name: string;
  category: MysteryItemCategory;
  description: string;
  shortLabel: string;
  color: string;
  icon?: string;
  isThrowable?: boolean;
  damageLevel?: string;
}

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
  /** Top/bottom of the 5 baked-in lanes as ratio of the source image height (0..1). */
  laneTopRatio: number;
  laneBottomRatio: number;
  roadColor: string;
  laneLineColor: string;
  accentColor: string;
  obstacleTypes: ('oil' | 'rock' | 'cone' | 'crystal' | 'puddle')[];
  hasRain?: boolean;
  turboFrequency: number;
  laneDriftMultiplier: number;
}

export interface TokenFuel {
  symbol: string;
  name: string;
  category: 'BLUECHIP' | 'MEME' | 'LONG_TAIL' | 'RUG_RISK';
  change1hPct: number;
  priceUsd: string;
  marketCap: string;
}

export type TokenDataSource =
  | 'coingecko-public'
  | 'coingecko-analyst'
  | 'coingecko-demo'
  | 'coingecko-onchain'
  | 'fallback';

export interface LiveTokenData {
  cached?: boolean;
  feedStatus?: 'LIVE' | 'CACHÉ' | 'DEMO';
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
  placement?: number;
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

export type PvpDuration = 30 | 60 | 90 | 120;
export type PvpWagerMode = 'friendly' | 'wager';

export interface PvpWagerToken {
  id: string;
  symbol: string;
  name: string;
  mintAddress: string;
  decimals?: number;
  priceUsd: number;
  image: string;
}

export type PvpParticipantRole = 'HOST' | 'RACER' | 'SPECTATOR';

export interface PvpRoomParticipant {
  peerId: string;
  wallet: string;
  geckoId: GeckoId;
  role: PvpParticipantRole;
  signed?: boolean;
}

export interface StreamChatMessage {
  id: string;
  sender: string;
  role: 'HOST' | 'RACER' | 'SPECTATOR' | 'SYSTEM';
  geckoColor: string;
  text: string;
  timestamp: number;
}

export interface PvpRules {
  roomCode: string;
  hostWallet: string;
  guestWallet: string;
  landId: TrackId;
  durationSeconds: PvpDuration;
  allowNitro: boolean;
  allowNftTraits: boolean;
  wagerMode: PvpWagerMode;
  wagerToken?: PvpWagerToken;
  wagerTokenMint?: string; // 'SOL' or SPL Mint Address
  wagerTokenSymbol?: string;
  wagerTokenDecimals?: number;
  platformFeeBps?: number; // 500 = 5%
  wagerAmount: number;
  hostSignature?: string;
  guestSignature?: string;
  escrowEnabled?: boolean;
  escrowPubkey?: string;
  hostDepositSig?: string;
  guestDepositSig?: string;
  participants?: PvpRoomParticipant[];
  fillEmptySlotsWithAi?: boolean;
}

export interface PvpRivalState {
  peerId?: string;
  wallet: string;
  geckoId: GeckoId;
  lane: number;
  distanceM: number;
  score: number;
  isNitro: boolean;
  isSpinning: boolean;
}

export type PvpPacket =
  | { type: 'RULES_SYNC'; rules: PvpRules }
  | {
      type: 'ROOM_ROSTER';
      racers: PvpRoomParticipant[];
      spectatorCount: number;
      assignedRole?: 'racer' | 'spectator';
      matchStarted?: boolean;
      rules?: PvpRules;
    }
  | {
      type: 'GUEST_JOIN';
      peerId?: string;
      guestId?: string;
      nickname?: string;
      wallet: string;
      guestSignature?: string;
      guestDepositSig?: string;
      geckoId: GeckoId;
    }
  | {
      type: 'COUNTDOWN_START';
      startAtMs: number;
      participants?: PvpRoomParticipant[];
      fillEmptySlotsWithAi?: boolean;
    }
  | { type: 'STATE'; state: PvpRivalState }
  | { type: 'ATTACK'; attackId: 'red_candle_missile' | 'rug_pull_banana' | 'gas_fee_shockwave'; lane: number }
  | { type: 'FINISH'; peerId?: string; wallet?: string; distanceM: number; score: number }
  | { type: 'CHAT_MSG'; message: StreamChatMessage };
