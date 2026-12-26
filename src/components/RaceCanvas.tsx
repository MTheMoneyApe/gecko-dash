import { raceCandies } from '../utils/rewards';
import { createTrackTile } from '../utils/trackTile';
import { fitTrack, podItems, raceElapsed, resolveAttack } from '../utils/race';
import React, { useLayoutEffect, useEffect, useRef, useState, useCallback } from 'react';
import {
  TOTAL_LANES,
  DEFAULT_CENTER_LANE,
  type CollectibleId,
  type EquippedCollectible,
  type GameMode,
  type MobileControlMode,
  type Gecko,
  type GeckoStats,
  type GeckoTrainingProgress,
  type InsectType,
  type LeaderboardEntry,
  type MysteryItem,
  type PvpPacket,
  type PvpRules,
  type RaceResult,
  type Track,
  type TrainableStatKey,
  type TrainingSessionResult,
} from '../types/game';
import { getLocalizedMysteryItem } from '../i18n/gameDataLocale';
import type { Locale, TranslationDict } from '../i18n/translations';
import { getBoostTierBuff, type BoostTier } from '../ink/boostTiers';
import {
  computeRaceModifiers,
  formatClockMmSs,
  formatElapsedMmSs,
  getLaneY,
  hasLandAffinity,
} from '../utils/physics';
import {
  drawAnimatedGecko,
  type GeckoAnimState,
} from '../utils/geckoRenderer';
import {
  GRAPHICS_PRESETS,
  loadGraphicsTier,
  loadShowFps,
  loadShowItemToasts,
  markItemToastsFirstRunDone,
  saveGraphicsTier,
  subscribeGraphicsTier,
  subscribeShowFps,
  subscribeShowItemToasts,
  type GraphicsTier,
} from '../utils/graphicsQuality';
import { sanitizePvpStatePacket } from '../utils/security';
import { soundEngine } from '../utils/soundEngine';
import { GECKOS, MYSTERY_ITEMS, STAT_LABELS, TRACKS } from '../data/gameData';
import {
  TREASURY_WALLET,
  isValidSolanaPublicKey,
  requestEscrowPayout,
  settlePvpWager,
  type PvpPeerSession,
} from '../services/pvpService';
import { useSolanaNetwork } from '../contexts/SolanaNetworkContext';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import {
  Play,
  RotateCcw,
  Trophy,
  Gauge,
  ShieldCheck,
  Timer,
  Dumbbell,
  Square,
  Sparkles,
  Box,
  Swords,
  Coins,
  Eye,
  Maximize2,
  Minimize2,
} from 'lucide-react';

function itemKindStyle(item: { id: string } | null | undefined) {
  if (!item) return { color: '#475569', glow: 'rgba(71,85,105,0.3)', kind: 'none' as const };
  if (item.id === 'red_candle_missile' || item.id === 'gas_fee_shockwave')
    return { color: '#ef4444', glow: 'rgba(239,68,68,0.55)', kind: 'aim' as const };
  if (item.id === 'rug_pull_banana')
    return { color: '#facc15', glow: 'rgba(250,204,21,0.55)', kind: 'drop' as const };
  return { color: '#22d3ee', glow: 'rgba(34,211,238,0.55)', kind: 'activate' as const };
}

interface RaceCanvasProps {
  gecko: Gecko;
  effectiveStats: GeckoStats;
  track: Track;
  mobileControls: MobileControlMode;
  gameMode: GameMode;
  onChangeGameMode: (mode: GameMode) => void;
  trainingProgress: GeckoTrainingProgress;
  equippedCollectible?: EquippedCollectible | null;
  unlockedCollectibles: CollectibleId[];
  feedStatus: string;
  tokenSymbol: string;
  tokenChange1hPct: number;
  sugarRushActive: boolean;
  streakDay: number;
  leaderboard: LeaderboardEntry[];
  onRaceComplete: (result: RaceResult) => void;
  onTrainingComplete: (session: {
    geckoId: Gecko['id'];
    landId: Track['id'];
    durationMs: number;
    distanceM: number;
    xpGained: number;
    hasAffinityBonus: boolean;
    statGains: Record<TrainableStatKey, number>;
  }) => TrainingSessionResult;
  onUnlockCollectible: (collectibleId: CollectibleId) => boolean;
  onVerifyRecord: (result: RaceResult, walletAddress: string, signature: string) => void;
  onOpenGarage?: () => void;
  onOpenRanking?: () => void;
  pvpMatch?: {
    rules: PvpRules;
    role: 'HOST' | 'GUEST' | 'SIMULATED' | 'SPECTATOR';
    peerSession: PvpPeerSession | null;
  } | null;
  onExitPvp?: () => void;
  onStreamEvent?: (text: string) => void;
  inkBoostTier?: BoostTier;
  locale: Locale;
  t: TranslationDict;
}

interface Obstacle {
  x: number;
  lane: number;
  type:
    | 'oil'
    | 'rock'
    | 'cone'
    | 'crystal'
    | 'puddle'
    | 'turbo'
    | 'insect'
    | 'alpha_pod'
    | 'banana_trap';
  insectType?: InsectType;
  hit?: boolean;
}

interface AiRival {
  id: string;
  name: string;
  gecko: Gecko;
  lane: number;
  y: number;
  distanceM: number;
  baseSpeedMps: number;
  spinTimer: number;
  slowTimer: number;
  laneDecisionTimer: number;
  isPvpRival?: boolean;
  label?: string;
  nitroTimer?: number;
  nitroCooldown?: number;
  hasShield?: boolean;
  heldBotItem?: 'red_candle_missile' | 'gas_fee_shockwave' | null;
  attackDelayTimer?: number;
}

interface Projectile {
  x: number;
  y: number;
  lane: number;
  vx: number;
  type: 'red_candle';
  targetRivalId?: string;
  fromBot?: boolean;
  sourceName?: string;
  active: boolean;
}

interface IncomingWarning {
  lane: number;
  timer: number;
  attackerName: string;
  itemType: 'red_candle_missile' | 'gas_fee_shockwave';
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface CandyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

interface HitEffect {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  sparks: { vx: number; vy: number; color: string }[];
}

interface ImpactToastData {
  icon: string;
  title: string;
  subtitle: string;
  tone: 'hit' | 'blocked';
}

const RACE_DURATION_MS = 60_000;
const STANDARD_STATS: GeckoStats = {
  topSpeed: 60, nitroRegen: 60, handling: 60, itemLuck: 60, weight: 65,
};
const CANVAS_W = 860;
const CANVAS_H = 350;
const ROAD_TOP = 70;
const LANE_Y = Array.from({ length: TOTAL_LANES }, (_, i) =>
  getLaneY(i, ROAD_TOP, CANVAS_H - ROAD_TOP)
);
// Track art is 16:9; cover-framed into the canvas, bottom-anchored so baked lanes stay visible.
const SRC_ASPECT_W = 16;
const SRC_ASPECT_H = 9;
/** Map a ratio of source image height to canvas Y under bottom-anchored cover framing. */
function srcRatioToCanvasY(ratio: number): number {
  const drawnH = CANVAS_W * (SRC_ASPECT_H / SRC_ASPECT_W); // image height when width fills canvas
  const offsetY = CANVAS_H - drawnH; // negative: top is cropped
  return offsetY + ratio * drawnH;
}
/** Re-derive the 5 lane-center Ys in place from the track's baked lane bounds. */
function applyTrackLanes(track: { laneTopRatio?: number; laneBottomRatio?: number }): void {
  const tr = Number.isFinite(track.laneTopRatio) ? (track.laneTopRatio as number) : NaN;
  const br = Number.isFinite(track.laneBottomRatio) ? (track.laneBottomRatio as number) : NaN;
  let top = ROAD_TOP;
  let bottom = CANVAS_H;
  if (Number.isFinite(tr) && Number.isFinite(br) && br > tr) {
    top = Math.max(0, srcRatioToCanvasY(tr));
    bottom = Math.min(CANVAS_H, srcRatioToCanvasY(br));
  }
  const h = (bottom - top) / TOTAL_LANES;
  for (let i = 0; i < TOTAL_LANES; i++) LANE_Y[i] = top + (i + 0.5) * h;
}

export const RaceCanvas: React.FC<RaceCanvasProps> = ({
  gecko,
  effectiveStats,
  track,
  mobileControls,
  gameMode,
  onChangeGameMode,
  trainingProgress,
  equippedCollectible,
  unlockedCollectibles,
  tokenSymbol,
  feedStatus,
  tokenChange1hPct,
  sugarRushActive,
  streakDay,
  leaderboard,
  onRaceComplete,
  onTrainingComplete,
  onUnlockCollectible,
  onVerifyRecord,
  onOpenGarage,
  onOpenRanking,
  pvpMatch = null,
  onExitPvp,
  onStreamEvent,
  inkBoostTier = 0,
  locale,
  t,
}) => {
  const inkBuff = getBoostTierBuff(inkBoostTier ?? 0);
  const { connection } = useConnection();
  const { connected, publicKey, signMessage, signTransaction, sendTransaction } = useWallet();
  const { network } = useSolanaNetwork();
  const raceContainerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [raceStatus, setRaceStatus] = useState<'IDLE' | 'COUNTDOWN' | 'RACING' | 'FINISHED'>('IDLE');
  const [countdownStep, setCountdownStep] = useState<3 | 2 | 1 | 'GO' | null>(null);
  const [awaitingRotation, setAwaitingRotation] = useState<boolean>(false);
  const portraitFallbackRef = useRef<boolean>(false);
  const countdownTimersRef = useRef<number[]>([]);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>(() =>
    typeof window !== 'undefined'
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1280, height: 720 }
  );
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0
    );
  });
  const isMobileViewport = viewportSize.width < 768;
  const isMobileLandscape =
    viewportSize.width > viewportSize.height &&
    (viewportSize.height <= 480 || (isTouchDevice && viewportSize.width <= 1024));
  const isMobileOrTouch = isTouchDevice || isMobileViewport || isMobileLandscape;
  const isMobileOrTouchRef = useRef<boolean>(isMobileOrTouch);
  useLayoutEffect(() => {
    isMobileOrTouchRef.current = isMobileOrTouch;
  }, [isMobileOrTouch]);
  const activeViewW = isMobileViewport && !isMobileLandscape ? 520 : CANVAS_W;
  const frameRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [landscapeMenuOpen, setLandscapeMenuOpen] = useState(false);
  const [fps, setFps] = useState<number>(60);
  const [graphicsTier, setGraphicsTier] = useState<GraphicsTier>(() => loadGraphicsTier());

  useEffect(() => {
    const syncViewport = () => {
      setViewportSize({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  useEffect(() => {
    return subscribeGraphicsTier(setGraphicsTier);
  }, []);

  const handleSelectGraphicsTier = useCallback((tier: GraphicsTier) => {
    setGraphicsTier(tier);
    saveGraphicsTier(tier);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(
        document.fullscreenElement &&
          document.fullscreenElement === raceContainerRef.current
      );
      setIsFullscreen(active);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = raceContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
        setIsFullscreen(false);
        return;
      } catch {
        // fall through to theater toggle
      }
    }
    if (isTheaterMode) {
      setIsTheaterMode(false);
      return;
    }
    if (typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen();
        setIsFullscreen(true);
        return;
      } catch {
        // fallback to theater mode when requestFullscreen is unavailable/blocked
      }
    }
    setIsTheaterMode(true);
  }, [isTheaterMode]);
  const isSpectator = pvpMatch?.role === 'SPECTATOR';
  const [spectatorStandings, setSpectatorStandings] = useState<
    { id: string; name: string; distanceM: number }[]
  >([]);

  const activeDurationMs = pvpMatch
    ? pvpMatch.rules.durationSeconds * 1000
    : RACE_DURATION_MS;
  const activeTrack = pvpMatch
    ? TRACKS.find((tItem) => tItem.id === pvpMatch.rules.landId) ?? track
    : track;
  // Lane centers follow the active track's baked-in lanes (synchronous so initial state uses them)
  applyTrackLanes(activeTrack);
  const nitroAllowed = pvpMatch ? pvpMatch.rules.allowNitro : true;
  const activeStats: GeckoStats =
    pvpMatch && !pvpMatch.rules.allowNftTraits
      ? STANDARD_STATS
      : effectiveStats;
  const activeEquipForStats =
    pvpMatch && !pvpMatch.rules.allowNftTraits ? null : equippedCollectible;

  const [hud, setHud] = useState({
    elapsedMs: 0,
    remainingMs: activeDurationMs,
    distanceM: 0,
    speedKmh: 0,
    nitro: 100,
    sessionXp: 0,
    placement: 1,
    hasShield: false,
    magnetSec: 0,
    warpSec: 0,
    insectsCaught: 0,
  });

  const [heldItem, setHeldItem] = useState<MysteryItem | null>(null);
  const [rouletteLabel, setRouletteLabel] = useState<string | null>(null);
  const [showFps, setShowFps] = useState<boolean>(() => loadShowFps());
  useEffect(() => subscribeShowFps(setShowFps), []);
  const [showItemToasts, setShowItemToasts] = useState<boolean>(() => loadShowItemToasts());
  const showItemToastsRef = useRef<boolean>(showItemToasts);
  useEffect(() => {
    showItemToastsRef.current = showItemToasts;
    if (!showItemToasts) {
      setItemToast(null);
    }
  }, [showItemToasts]);
  useEffect(() => subscribeShowItemToasts(setShowItemToasts), []);
  const [rouletteIcon, setRouletteIcon] = useState<string | null>(null);
  const [rouletteLanded, setRouletteLanded] = useState(false);
  const [unlockedBanner, setUnlockedBanner] = useState<string | null>(null);
  const [impactToast, setImpactToast] = useState<ImpactToastData | null>(null);
  const impactTimerRef = useRef<number | null>(null);
  const showImpactToast = useCallback((toast: ImpactToastData) => {
    if (impactTimerRef.current !== null) window.clearTimeout(impactTimerRef.current);
    setImpactToast(toast);
    impactTimerRef.current = window.setTimeout(() => {
      impactTimerRef.current = null;
      setImpactToast(null);
    }, 2400);
  }, []);
  const showImpact = useCallback(
    (message: string, options?: { penaltyKmh?: number; tone?: 'hit' | 'blocked'; subtitle?: string }) => {
      const tone = options?.tone ?? (options?.penaltyKmh ? 'hit' : 'blocked');
      const penaltyKmh = options?.penaltyKmh;
      const prefix =
        localeRef.current === 'es'
          ? 'IMPACTO'
          : localeRef.current === 'zh'
          ? '命中'
          : 'IMPACT';
      const title =
        tone === 'hit' && penaltyKmh
          ? `${prefix}: -${penaltyKmh} km/h`
          : message;
      const subtitle =
        options?.subtitle ??
        (tone === 'hit' && penaltyKmh ? message : tRef.current.race.you);
      showImpactToast({
        icon: tone === 'hit' ? '💥' : '🛡️',
        title,
        subtitle,
        tone,
      });
    },
    [showImpactToast]
  );
  const triggerImpactBanner = useCallback(
    (rivalName: string, penaltyKmh: number) => {
      const messages = tRef.current.race;
      const upperName = rivalName.toUpperCase();
      if (penaltyKmh > 0) {
        const prefix =
          localeRef.current === 'es'
            ? 'IMPACTO'
            : localeRef.current === 'zh'
            ? '命中'
            : 'IMPACT';
        showImpactToast({
          icon: '💥',
          title: `${prefix}: -${penaltyKmh} km/h`,
          subtitle: messages.hit
            .replace('{name}', upperName)
            .replace('{speed}', String(penaltyKmh)),
          tone: 'hit',
        });
      } else {
        showImpactToast({
          icon: '🛡️',
          title: upperName,
          subtitle: messages.blockedBy.replace('{name}', upperName),
          tone: 'blocked',
        });
      }
    },
    [showImpactToast]
  );
  const [pvpRivalScore, setPvpRivalScore] = useState<{
    distanceM: number;
    score: number;
    wallet?: string;
  }>({
    distanceM: 0,
    score: 0,
  });
  const [settlingTx, setSettlingTx] = useState(false);
  const [settleStatus, setSettleStatus] = useState<string | null>(null);
  const [settledTxSig, setSettledTxSig] = useState<string | null>(null);
  const [settledAmounts, setSettledAmounts] = useState<{
    winnerAmount: number;
    feeAmount: number;
  } | null>(null);
  const [settleError, setSettleError] = useState<string | null>(null);
  const autoSettleTriggeredRef = useRef(false);

  const [lastResult, setLastResult] = useState<RaceResult | null>(null);
  const [lastTrainingResult, setLastTrainingResult] = useState<TrainingSessionResult | null>(null);
  const [signing, setSigning] = useState(false);
  const [signedDone, setSignedDone] = useState(false);

  const affinityActive = hasLandAffinity(gecko, activeTrack);

  const modifiers = computeRaceModifiers({
    gecko,
    effectiveStats: activeStats,
    track: activeTrack,
    tokenChange1hPct,
    sugarRushActive,
    streakDay,
    equippedCollectible: activeEquipForStats,
  });

  const localeRef = useRef(locale);
  const tRef = useRef(t);
  useLayoutEffect(() => {
    localeRef.current = locale;
    tRef.current = t;
  }, [locale, t]);

  const stateRef = useRef({
    lane: DEFAULT_CENTER_LANE,
    y: LANE_Y[DEFAULT_CENTER_LANE],
    nitro: 100,
    isNitro: false,
    distanceM: 0,
    elapsedMs: 0,
    maxSpeedKmh: 0,
    obstaclesHit: 0,
    turboPadsHit: 0,
    orbsCollected: 0,
    bonusScore: 0,
    slowTimer: 0,
    turboTimer: 0,
    warpTimer: 0,
    magnetTimer: 0,
    hasShield: false,
    spinTimer: 0,
    roadOffset: 0,
    bgOffset: 0,
    animFrame: 0,
    runPhase: 0,
    obstacles: [] as Obstacle[],
    particles: [] as CandyParticle[],
    rivals: [] as AiRival[],
    projectiles: [] as Projectile[],
    shockwaves: [] as Shockwave[],
    incomingWarnings: [] as IncomingWarning[],
    hitEffects: [] as HitEffect[],
    cameraShakeTimer: 0,
    spawnTimer: 0,
    boxSpawnTimer: 3.5,
    finishedTriggered: false,
  });

  const spawnHitEffect = useCallback(
    (x: number, y: number, text: string, isBlocked = false) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const palette = isBlocked
        ? ['#34d399', '#22d3ee', '#a7f3d0']
        : ['#fb7185', '#facc15', '#f97316', '#ffffff'];
      const sparks = Array.from({ length: 8 }, (_, idx) => {
        const angle = (Math.PI * 2 * idx) / 8 + (idx % 2) * 0.2;
        const speed = 0.75 + (idx % 3) * 0.25;
        return {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: palette[idx % palette.length],
        };
      });
      stateRef.current.hitEffects.push({
        x: Math.max(36, Math.min(CANVAS_W - 36, x)),
        y: Math.max(46, Math.min(CANVAS_H - 20, y)),
        text,
        color: isBlocked ? '#6ee7b7' : '#fda4af',
        life: 0.9,
        maxLife: 0.9,
        sparks,
      });
      if (stateRef.current.hitEffects.length > 8) {
        stateRef.current.hitEffects = stateRef.current.hitEffects.slice(-8);
      }
    },
    []
  );

  const [touchHalo, setTouchHalo] = useState<{ x: number; y: number } | null>(null);
  const [itemToast, setItemToast] = useState<MysteryItem | null>(null);
  const itemToastTimerRef = useRef<number | null>(null);
  const showItemToast = useCallback((item: MysteryItem) => {
    if (!showItemToastsRef.current) return;
    setItemToast(item);
    if (itemToastTimerRef.current) {
      window.clearTimeout(itemToastTimerRef.current);
    }
    itemToastTimerRef.current = window.setTimeout(() => {
      setItemToast(null);
      itemToastTimerRef.current = null;
    }, 3500);
  }, []);

  const swipeConsumedRef = useRef<boolean>(false);
  const touchStateRef = useRef<{
    active: boolean;
    anchorY: number;
    swiped: boolean;
    holdTimer: number | null;
    clientX: number;
    clientY: number;
  }>({
    active: false,
    anchorY: 0,
    swiped: false,
    holdTimer: null,
    clientX: 0,
    clientY: 0,
  });

  const heldItemRef = useRef<MysteryItem | null>(null);
  const timeScaleRef = useRef<number>(1.0);
  const [bulletTimeActive, setBulletTimeActive] = useState(false);
  const [rivalSnapshots, setRivalSnapshots] = useState<
    { id: string; name: string; position: number; relMeters: number; lane: number }[]
  >([]);
  const rouletteTimerRef = useRef<number | null>(null);
  const trackTiles = useRef(new Map<string, NonNullable<ReturnType<typeof createTrackTile>>>());

  useEffect(() => {
    const { id, bgImage } = activeTrack;
    if (trackTiles.current.has(id)) return;
    const image = new Image();
    image.onload = () => {
      const tile = createTrackTile(image, CANVAS_W);
      if (tile) trackTiles.current.set(id, tile);
    };
    image.src = bgImage;
    return () => { image.onload = null; };
  }, [activeTrack]);

  const landedTimer = useRef<number | null>(null);
  const unlockTimer = useRef<number | null>(null);
  const startedAt = useRef(0);
  const lastHudUpdate = useRef(0);
  const clearCountdownTimers = useCallback(() => {
    for (const id of countdownTimersRef.current) {
      window.clearTimeout(id);
    }
    countdownTimersRef.current = [];
    setCountdownStep(null);
    soundEngine.stopCountdownAudio();
  }, []);

  const clearRaceTimers = useCallback(() => {
    for (const timer of [rouletteTimerRef, landedTimer, unlockTimer, impactTimerRef, itemToastTimerRef]) {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
    }
    const touch = touchStateRef.current;
    if (touch.holdTimer !== null) window.clearTimeout(touch.holdTimer);
    touch.holdTimer = null;
    touch.active = false;
  }, []);
  useEffect(() => {
    return () => {
      clearRaceTimers();
      clearCountdownTimers();
    };
  }, [clearRaceTimers, clearCountdownTimers]);

  useEffect(() => {
    clearCountdownTimers();
    setAwaitingRotation(false);
    if (raceStatus === 'FINISHED' || raceStatus === 'COUNTDOWN') {
      setRaceStatus('IDLE');
      setLastResult(null);
      setLastTrainingResult(null);
    }
    timeScaleRef.current = 1.0;
    setBulletTimeActive(false);
    setHeldItem(null);
    heldItemRef.current = null;
    setRouletteLabel(null);
    setItemToast(null);
    setTouchHalo(null);
    setHud((prev) => ({
      ...prev,
      elapsedMs: 0,
      remainingMs: RACE_DURATION_MS,
      distanceM: 0,
      sessionXp: 0,
      hasShield: false,
      magnetSec: 0,
      warpSec: 0,
      insectsCaught: 0,
    }));
  }, [gameMode, track.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const moveLane = useCallback((delta: -1 | 1) => {
    const st = stateRef.current;
    const prev = st.lane;
    st.lane = Math.max(0, Math.min(TOTAL_LANES - 1, st.lane + delta));
    if (st.lane !== prev) {
      soundEngine.playJump();
    }
  }, []);

  const activateNitro = useCallback(
    (active: boolean) => {
      if (!nitroAllowed) {
        stateRef.current.isNitro = false;
        return;
      }
      if (active && !stateRef.current.isNitro && stateRef.current.nitro > 5) {
        soundEngine.playNitro();
      }
      stateRef.current.isNitro = active;
    },
    [nitroAllowed]
  );

  const handleCanvasTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      setIsTouchDevice(true);
      if (raceStatus !== 'RACING' || isSpectator || (e.target as Element).closest('button')) return;
      e.preventDefault();
      const touch = e.touches[0];
      if (!touch) return;
      const ts = touchStateRef.current;
      if (ts.holdTimer) {
        window.clearTimeout(ts.holdTimer);
        ts.holdTimer = null;
      }
      swipeConsumedRef.current = false;
      ts.active = true;
      ts.anchorY = touch.clientY;
      ts.swiped = false;
      ts.clientX = touch.clientX;
      ts.clientY = touch.clientY;
      ts.holdTimer = window.setTimeout(() => {
        if (touchStateRef.current.active && !swipeConsumedRef.current) {
          activateNitro(true);
          const rect = frameRef.current?.getBoundingClientRect();
          if (rect) {
            setTouchHalo({
              x: touchStateRef.current.clientX - rect.left,
              y: touchStateRef.current.clientY - rect.top,
            });
          }
        }
      }, 140);
    },
    [raceStatus, isSpectator, activateNitro]
  );

  const handleCanvasTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (raceStatus !== 'RACING' || isSpectator || (e.target as Element).closest('button')) return;
      e.preventDefault();
      const touch = e.touches[0];
      const ts = touchStateRef.current;
      if (!touch || !ts.active) return;
      ts.clientX = touch.clientX;
      ts.clientY = touch.clientY;
      const dy = touch.clientY - ts.anchorY;
      const SWIPE_THRESHOLD = 28;
      if (!swipeConsumedRef.current && Math.abs(dy) >= SWIPE_THRESHOLD) {
        swipeConsumedRef.current = true;
        ts.swiped = true;
        if (ts.holdTimer) {
          window.clearTimeout(ts.holdTimer);
          ts.holdTimer = null;
        }
        activateNitro(false);
        setTouchHalo(null);
        moveLane(dy > 0 ? 1 : -1);
      } else if (!swipeConsumedRef.current && stateRef.current.isNitro) {
        const rect = frameRef.current?.getBoundingClientRect();
        if (rect) {
          setTouchHalo({
            x: touch.clientX - rect.left,
            y: touch.clientY - rect.top,
          });
        }
      }
    },
    [raceStatus, isSpectator, activateNitro, moveLane]
  );

  const handleCanvasTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if ((e.target as Element).closest('button')) return;
      if (raceStatus === 'RACING' && !isSpectator) {
        e.preventDefault();
      }
      const ts = touchStateRef.current;
      ts.active = false;
      swipeConsumedRef.current = false;
      if (ts.holdTimer) {
        window.clearTimeout(ts.holdTimer);
        ts.holdTimer = null;
      }
      activateNitro(false);
      setTouchHalo(null);
    },
    [raceStatus, isSpectator, activateNitro]
  );

  const openBulletTimeSelector = useCallback(() => {
    const st = stateRef.current;
    if (st.rivals.length === 0) return;

    const allRacers = [
      { id: 'player', dist: st.distanceM },
      ...st.rivals.map((r) => ({ id: r.id, dist: r.distanceM })),
    ].sort((a, b) => b.dist - a.dist);

    const snaps = st.rivals
      .map((r) => {
        const pos = allRacers.findIndex((x) => x.id === r.id) + 1;
        return {
          id: r.id,
          name: r.name,
          position: pos,
          relMeters: Math.round(r.distanceM - st.distanceM),
          lane: r.lane,
        };
      })
      .sort((a, b) => a.position - b.position);

    setRivalSnapshots(snaps);
    timeScaleRef.current = 0.25;
    setBulletTimeActive(true);
    soundEngine.playSlowMo();
    onStreamEvent?.(tRef.current.race.aiming);
  }, [onStreamEvent]);

  const dismissBulletTime = useCallback(() => {
    timeScaleRef.current = 1.0;
    setBulletTimeActive(false);
  }, []);

  const rollMysteryItem = useCallback((items: readonly MysteryItem[]): MysteryItem => {
    const luckBoost = Math.max(0, (activeStats.itemLuck - 50) * 0.35);
    const lockedCollectibles = items.filter(
      (i) => i.category === 'COLLECTIBLE' && !unlockedCollectibles.includes(i.id as CollectibleId)
    );

    const pool: { item: MysteryItem; weight: number }[] = [];
    for (const item of items) {
      if (item.category === 'THROWABLE') {
        pool.push({ item, weight: 22 });
      } else if (item.category === 'BOOST') {
        pool.push({ item, weight: 20 + luckBoost * 0.4 });
      } else if (item.category === 'COLLECTIBLE') {
        const isNew = lockedCollectibles.some((c) => c.id === item.id);
        pool.push({ item, weight: isNew ? 10 + luckBoost * 0.5 : 3 });
      }
    }

    const total = pool.reduce((acc, p) => acc + p.weight, 0);
    let r = Math.random() * total;
    for (const entry of pool) {
      r -= entry.weight;
      if (r <= 0) return entry.item;
    }
    return items[0];
  }, [activeStats.itemLuck, unlockedCollectibles]);

  const triggerMysteryRoulette = useCallback(() => {
    soundEngine.playPodPickup();
    if (rouletteTimerRef.current) {
      window.clearTimeout(rouletteTimerRef.current);
      rouletteTimerRef.current = null;
    }
    const items = podItems(MYSTERY_ITEMS, gameMode, stateRef.current.rivals.length);
    const rolled = rollMysteryItem(items);
    const chosen = { ...rolled, ...getLocalizedMysteryItem(rolled, localeRef.current) };
    let elapsed = 0;
    setRouletteLanded(false);
    const step = () => {
      const delay = 50 + (elapsed / 1000) * 170;
      elapsed += delay;
      if (elapsed < 1000) {
        const rand = items[Math.floor(Math.random() * items.length)];
        setRouletteLabel(rand.shortLabel);
        setRouletteIcon(rand.icon ?? '❓');
        rouletteTimerRef.current = window.setTimeout(step, delay);
        return;
      }
      rouletteTimerRef.current = null;
      setRouletteIcon(chosen.icon ?? '❓');
      setRouletteLanded(true);
      if (landedTimer.current) window.clearTimeout(landedTimer.current);
      landedTimer.current = window.setTimeout(() => setRouletteLanded(false), 700);
      {
        setRouletteLabel(null);
        showItemToast(chosen);
        if (chosen.category === 'COLLECTIBLE') {
          const newlyUnlocked = onUnlockCollectible(chosen.id as CollectibleId);
          setUnlockedBanner(
            newlyUnlocked
              ? `${tRef.current.race.unlocked}: ${chosen.name.toUpperCase()}!`
              : `ALPHA POD: ${chosen.name} (+200 PTS)`
          );
          stateRef.current.bonusScore += 200;
          if (unlockTimer.current) window.clearTimeout(unlockTimer.current);
          unlockTimer.current = window.setTimeout(() => setUnlockedBanner(null), 4000);
        } else {
          setHeldItem(chosen);
          heldItemRef.current = chosen;
          if (
            chosen.category === 'THROWABLE' &&
            (chosen.id === 'red_candle_missile' || chosen.id === 'gas_fee_shockwave') &&
            stateRef.current.rivals.length > 0
          ) {
            openBulletTimeSelector();
          }
        }
      }
    };
    rouletteTimerRef.current = window.setTimeout(step, 50);
  }, [gameMode, rollMysteryItem, onUnlockCollectible, openBulletTimeSelector, showItemToast]);

  const fireThrowableAtTarget = useCallback(
    (targetRivalId?: string) => {
      const item = heldItemRef.current;
      if (!item) return;

      const st = stateRef.current;
      setHeldItem(null);
      heldItemRef.current = null;
      timeScaleRef.current = 1.0;
      setBulletTimeActive(false);
      soundEngine.playThrow();

      if (
        pvpMatch?.peerSession &&
        (item.id === 'red_candle_missile' ||
          item.id === 'rug_pull_banana' ||
          item.id === 'gas_fee_shockwave')
      ) {
        pvpMatch.peerSession.send({
          type: 'ATTACK',
          attackId: item.id,
          lane: st.lane,
        });
      }

      const targetRival = st.rivals.find((r) => r.id === targetRivalId) ?? st.rivals[0];
      if (item.id === 'rug_pull_banana') {
        onStreamEvent?.(tRef.current.race.drop.replace('{item}', item.name));
      } else {
        onStreamEvent?.(tRef.current.race.throwAt.replace('{item}', item.name).replace('{name}', targetRival?.name ?? tRef.current.race.rival));
      }

      if (item.id === 'red_candle_missile') {
        const isTargetBehind = targetRival ? targetRival.distanceM < st.distanceM : false;
        st.projectiles.push({
          x: isTargetBehind ? 95 : 135,
          y: st.y,
          lane: st.lane,
          vx: isTargetBehind ? -540 : 540,
          type: 'red_candle',
          targetRivalId: targetRival?.id,
          active: true,
        });
      } else if (item.id === 'rug_pull_banana') {
        st.obstacles.push({
          x: 70,
          lane: st.lane,
          type: 'banana_trap',
        });
      } else if (item.id === 'gas_fee_shockwave') {
        st.shockwaves.push({
          x: 115,
          y: st.y,
          radius: 16,
          maxRadius: 320,
          alpha: 1,
        });
        st.obstacles = st.obstacles.filter(
          (o) =>
            o.x < 90 ||
            o.x > 460 ||
            o.type === 'turbo' ||
            o.type === 'insect' ||
            o.type === 'alpha_pod'
        );
        if (targetRival) {
          const rvScreenX = Math.max(40, Math.min(CANVAS_W - 40, 115 + (targetRival.distanceM - st.distanceM) * 4.5));
          st.shockwaves.push({
            x: rvScreenX,
            y: targetRival.y,
            radius: 12,
            maxRadius: 150,
            alpha: 1,
          });
          if (resolveAttack(targetRival, 2.2, 1.1) === 'blocked') {
            spawnHitEffect(rvScreenX, targetRival.y, '🛡️ BLOCKED', true);
            triggerImpactBanner(targetRival.name, 0);
            return;
          }
          st.bonusScore += 180;
          spawnHitEffect(rvScreenX, targetRival.y, '-25 km/h', false);
          triggerImpactBanner(targetRival.name, 25);
        }
      }
    },
    [pvpMatch, onStreamEvent, triggerImpactBanner, spawnHitEffect]
  );

  const activateHeldItem = useCallback(() => {
    if (raceStatus !== 'RACING') return;
    const item = heldItemRef.current;
    if (!item) return;

    if (item.category === 'THROWABLE') {
      const isHomingThrowable =
        item.id === 'red_candle_missile' || item.id === 'gas_fee_shockwave';
      if (isHomingThrowable && stateRef.current.rivals.length > 0) {
        openBulletTimeSelector();
      } else {
        fireThrowableAtTarget();
      }
      return;
    }

    const st = stateRef.current;
    setHeldItem(null);
    heldItemRef.current = null;
    soundEngine.playPodPickup();

    if (item.id === 'solana_warp_turbo') {
      st.warpTimer = 3.2;
      st.nitro = Math.min(100, st.nitro + 40);
    } else if (item.id === 'coingecko_shield') {
      st.hasShield = true;
    } else if (item.id === 'liquidity_magnet') {
      st.magnetTimer = 6.0;
    }
  }, [raceStatus, openBulletTimeSelector, fireThrowableAtTarget]);

  const computeSessionXp = useCallback(
    (distanceM: number, turboPadsHit: number, orbsCollected: number, elapsedMs: number) => {
      const baseXp =
        Math.floor(distanceM / 22) +
        turboPadsHit * 14 +
        orbsCollected * 12 +
        Math.floor(elapsedMs / 3000) * 4;
      const affinityMult = affinityActive ? 2 : 1;
      const sugarMult = sugarRushActive ? 1.5 : 1;
      return Math.max(10, Math.round(baseXp * affinityMult * sugarMult));
    },
    [affinityActive, sugarRushActive]
  );

  const launchRaceOrCountdown = useCallback(() => {
    clearRaceTimers();
    clearCountdownTimers();
    setImpactToast(null);
    setUnlockedBanner(null);
    setRouletteLanded(false);
    setRouletteIcon(null);
    startedAt.current = performance.now();
    lastHudUpdate.current = 0;
    const rivalPool = GECKOS.filter((g) => g.id !== gecko.id);
    const rival1 = rivalPool[0] ?? GECKOS[0];
    const rival2 = rivalPool[1] ?? GECKOS[1];

    const myWalletAddr = publicKey?.toBase58() ?? 'DemoPlayer.sol';
    const participants = pvpMatch?.rules.participants ?? [];

    let pvpRivals: AiRival[] = [];
    if (pvpMatch) {
      if (participants.length > 0) {
        const filtered =
          pvpMatch.role === 'SPECTATOR'
            ? participants
            : participants.filter((p) => {
                if (pvpMatch.role === 'HOST') return p.role !== 'HOST';
                return p.wallet !== myWalletAddr;
              });

        pvpRivals = filtered.map((p, idx) => {
          const gObj = GECKOS.find((g) => g.id === p.geckoId) ?? rival1;
          const shortW =
            p.wallet.length > 10
              ? `${p.wallet.slice(0, 4)}...${p.wallet.slice(-4)}`
              : p.wallet;
          const laneIdx = idx >= DEFAULT_CENTER_LANE ? (idx + 1) % TOTAL_LANES : idx % TOTAL_LANES;
          return {
            id: p.wallet,
            name: shortW,
            gecko: gObj,
            lane: laneIdx,
            y: LANE_Y[laneIdx],
            distanceM: 0,
            baseSpeedMps: 48 * modifiers.speedMultiplier * 0.98,
            spinTimer: 0,
            slowTimer: 0,
            laneDecisionTimer: 1.2,
            isPvpRival: true,
            label: shortW,
          };
        });
      }

      if (pvpRivals.length === 0) {
        const pvpRivalAddr =
          pvpMatch.role === 'HOST'
            ? pvpMatch.rules.guestWallet
            : pvpMatch.rules.hostWallet;
        const pvpRivalName = pvpRivalAddr
          ? `${pvpRivalAddr.slice(0, 4)}...${pvpRivalAddr.slice(-4)}`
          : '1V1 RIVAL';
        pvpRivals = [
          {
            id: pvpRivalAddr || 'pvp-rival-1',
            name: pvpRivalName,
            gecko: rival1,
            lane: 0,
            y: LANE_Y[0],
            distanceM: 0,
            baseSpeedMps: 48 * modifiers.speedMultiplier * 0.98,
            spinTimer: 0,
            slowTimer: 0,
            laneDecisionTimer: 1.2,
            isPvpRival: true,
            label: pvpRivalName,
          },
        ];
      }

      if (pvpMatch.rules.fillEmptySlotsWithAi) {
        const currentTotal =
          pvpMatch.role === 'SPECTATOR' ? pvpRivals.length : 1 + pvpRivals.length;
        const botsNeeded = Math.max(0, 5 - currentTotal);
        for (let b = 0; b < botsNeeded; b++) {
          const botGecko = rivalPool[(b + 1) % rivalPool.length] ?? rival1;
          const laneIdx = (pvpRivals.length + b) % TOTAL_LANES;
          pvpRivals.push({
            id: `pvp-bot-${b + 1}`,
            name: `${botGecko.name} (IA)`,
            gecko: botGecko,
            lane: laneIdx,
            y: LANE_Y[laneIdx],
            distanceM: 2 + b * 2,
            baseSpeedMps: 47 + botGecko.baseStats.topSpeed * 0.18,
            spinTimer: 0,
            slowTimer: 0,
            laneDecisionTimer: 1.1 + b * 0.25,
            isPvpRival: false,
            label: 'BOT IA',
          });
        }
      }
    }

    const rivals: AiRival[] = pvpMatch
      ? pvpRivals
      : gameMode === 'RACE'
      ? [
          {
            id: 'cpu-1',
            name: rival1.name,
            gecko: rival1,
            lane: 0,
            y: LANE_Y[0],
            distanceM: 6,
            baseSpeedMps: 49 + rival1.baseStats.topSpeed * 0.2,
            spinTimer: 0,
            slowTimer: 0,
            laneDecisionTimer: 1.2,
            label: 'CPU',
          },
          {
            id: 'cpu-2',
            name: rival2.name,
            gecko: rival2,
            lane: 4,
            y: LANE_Y[4],
            distanceM: 3,
            baseSpeedMps: 47 + rival2.baseStats.topSpeed * 0.18,
            spinTimer: 0,
            slowTimer: 0,
            laneDecisionTimer: 1.5,
            label: 'CPU',
          },
        ]
      : [];

    timeScaleRef.current = 1.0;
    setBulletTimeActive(false);
    setItemToast(null);
    setTouchHalo(null);

    stateRef.current = {
      lane: DEFAULT_CENTER_LANE,
      y: LANE_Y[DEFAULT_CENTER_LANE],
      nitro: 100,
      isNitro: false,
      distanceM: 0,
      elapsedMs: 0,
      maxSpeedKmh: 0,
      obstaclesHit: 0,
      turboPadsHit: 0,
      orbsCollected: 0,
      bonusScore: 0,
      slowTimer: 0,
      turboTimer: 0,
      warpTimer: 0,
      magnetTimer: 0,
      hasShield: false,
      spinTimer: 0,
      roadOffset: 0,
      bgOffset: 0,
      animFrame: 0,
      runPhase: 0,
      obstacles: [],
      particles: [],
      rivals,
      projectiles: [],
      shockwaves: [],
      incomingWarnings: [],
      hitEffects: [],
      cameraShakeTimer: 0,
      spawnTimer: 0,
      boxSpawnTimer: 2.2,
      finishedTriggered: false,
    };
    setHeldItem(null);
    heldItemRef.current = null;
    setRouletteLabel(null);
    setLastResult(null);
    setLastTrainingResult(null);
    setSignedDone(false);
    setHud({
      elapsedMs: 0,
      remainingMs: activeDurationMs,
      distanceM: 0,
      speedKmh: 0,
      nitro: 100,
      sessionXp: 0,
      placement: 1,
      hasShield: false,
      magnetSec: 0,
      warpSec: 0,
      insectsCaught: 0,
    });
    setSettledTxSig(null);
    setSettledAmounts(null);
    setSettleStatus(null);
    setSettleError(null);
    autoSettleTriggeredRef.current = false;

    const shouldUseCountdown = gameMode === 'RACE' || Boolean(pvpMatch);
    if (!shouldUseCountdown) {
      startedAt.current = performance.now();
      lastHudUpdate.current = 0;
      setCountdownStep(null);
      setRaceStatus('RACING');
      canvasRef.current?.focus({ preventScroll: true });
      return;
    }

    setRaceStatus('COUNTDOWN');
    setCountdownStep(3);
    soundEngine.playCountdownBeep(3);

    const t2 = window.setTimeout(() => {
      setCountdownStep(2);
      soundEngine.playCountdownBeep(2);
    }, 850);

    const t1 = window.setTimeout(() => {
      setCountdownStep(1);
      soundEngine.playRacingWhistle();
    }, 1700);

    const tGo = window.setTimeout(() => {
      setCountdownStep('GO');
      soundEngine.playStartingGunshot();
      startedAt.current = performance.now();
      lastHudUpdate.current = 0;
      setRaceStatus('RACING');
      canvasRef.current?.focus({ preventScroll: true });
    }, 2550);

    const tClearGo = window.setTimeout(() => {
      setCountdownStep(null);
    }, 3100);

    countdownTimersRef.current = [t2, t1, tGo, tClearGo];
  }, [
    gecko,
    gameMode,
    pvpMatch,
    activeDurationMs,
    modifiers.speedMultiplier,
    publicKey,
    clearRaceTimers,
    clearCountdownTimers,
  ]);

  const startRace = useCallback(() => {
    soundEngine.unlock();
    clearCountdownTimers();
    setLandscapeMenuOpen(false);

    if (isTouchDevice || isMobileViewport) {
      try {
        const fsPromise = raceContainerRef.current?.requestFullscreen?.();
        if (fsPromise && typeof fsPromise.catch === 'function') {
          void fsPromise.catch(() => {});
        }
      } catch {
        // Ignore fullscreen rejection on restricted WebViews
      }
      try {
        const orientationApi = (
          screen as Screen & { orientation?: { lock?: (orientation: string) => Promise<void> } }
        )?.orientation;
        const lockPromise = orientationApi?.lock?.('landscape');
        if (lockPromise && typeof lockPromise.catch === 'function') {
          void lockPromise.catch(() => {});
        }
      } catch {
        // Ignore orientation lock rejection
      }

      const isCurrentlyPortrait =
        typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
      if (isCurrentlyPortrait && !portraitFallbackRef.current) {
        setAwaitingRotation(true);
        return;
      }
    }

    setAwaitingRotation(false);
    launchRaceOrCountdown();
  }, [clearCountdownTimers, isTouchDevice, isMobileViewport, launchRaceOrCountdown]);

  useEffect(() => {
    if (!awaitingRotation) return;
    const checkLandscape = () => {
      if (window.innerWidth > window.innerHeight) {
        setAwaitingRotation(false);
        launchRaceOrCountdown();
      }
    };
    checkLandscape();
    window.addEventListener('resize', checkLandscape);
    window.addEventListener('orientationchange', checkLandscape);
    return () => {
      window.removeEventListener('resize', checkLandscape);
      window.removeEventListener('orientationchange', checkLandscape);
    };
  }, [awaitingRotation, launchRaceOrCountdown]);

  const handlePlayInPortrait = useCallback(() => {
    soundEngine.unlock();
    portraitFallbackRef.current = true;
    setAwaitingRotation(false);
    launchRaceOrCountdown();
  }, [launchRaceOrCountdown]);

  const handleCancelRotationGate = useCallback(() => {
    setAwaitingRotation(false);
    clearCountdownTimers();
  }, [clearCountdownTimers]);

  // A new quote changes launchRaceOrCountdown, but only a new match should reset the track.
  const startedMatch = useRef<typeof pvpMatch>(null);
  useEffect(() => {
    if (startedMatch.current === pvpMatch) return;
    startedMatch.current = pvpMatch;
    if (pvpMatch) {
      if (
        isMobileOrTouchRef.current &&
        typeof window !== 'undefined' &&
        window.innerHeight > window.innerWidth &&
        !portraitFallbackRef.current
      ) {
        setAwaitingRotation(true);
      } else {
        launchRaceOrCountdown();
      }
    }
  }, [pvpMatch, launchRaceOrCountdown]);

  useEffect(() => {
    const session = pvpMatch?.peerSession;
    if (!session) return;

    const unsubscribe = session.subscribe((packet: PvpPacket) => {
      const st = stateRef.current;

      if (packet.type === 'STATE') {
        const rival =
          st.rivals.find((r) => r.id === packet.state.wallet) ?? st.rivals[0];
        if (!rival) return;
        const safeState = sanitizePvpStatePacket(
          packet.state,
          rival.isPvpRival ? rival.id : undefined
        );
        if (!safeState) return;
        rival.lane = safeState.lane;
        rival.distanceM = safeState.distanceM;
        rival.spinTimer = safeState.isSpinning ? 0.6 : 0;
        const foundGecko = GECKOS.find((g) => g.id === safeState.geckoId);
        if (foundGecko) rival.gecko = foundGecko;
        setPvpRivalScore({
          distanceM: safeState.distanceM,
          score: safeState.score,
          wallet: safeState.wallet,
        });
      } else if (packet.type === 'ATTACK') {
        if (!isSpectator && st.warpTimer <= 0) {
          if (resolveAttack(st, 1.4, 0.8) === 'blocked') {
            st.bonusScore += 150;
            spawnHitEffect(115, st.y, '🛡️ BLOCKED', true);
            showImpact(tRef.current.race.blocked, { tone: 'blocked' });
          } else {
            spawnHitEffect(115, st.y, '-25 km/h', false);
            showImpact(
              tRef.current.race.hitBy.replace('{name}', tRef.current.race.rival),
              { penaltyKmh: 25, tone: 'hit' }
            );
          }
        }
      } else if (packet.type === 'FINISH') {
        setPvpRivalScore((prev) => ({
          distanceM: packet.distanceM,
          score: packet.score,
          wallet: packet.wallet ?? prev.wallet,
        }));
      }
    });

    return () => {
      unsubscribe();
    };
  }, [pvpMatch, isSpectator, showImpact, spawnHitEffect]);

  const resolvedWinnerWallet = (() => {
    if (!pvpMatch) return '';
    if (pvpRivalScore.wallet && isValidSolanaPublicKey(pvpRivalScore.wallet)) {
      return pvpRivalScore.wallet;
    }
    if (pvpMatch.role === 'HOST') {
      const firstRacer = pvpMatch.rules.participants?.find(
        (p) => p.role === 'RACER' && isValidSolanaPublicKey(p.wallet)
      );
      return firstRacer?.wallet || pvpMatch.rules.guestWallet;
    }
    const hostParticipant = pvpMatch.rules.participants?.find(
      (p) => p.role === 'HOST' && isValidSolanaPublicKey(p.wallet)
    );
    return hostParticipant?.wallet || pvpMatch.rules.hostWallet;
  })();

  const isPracticePvp = Boolean(
    pvpMatch &&
      (pvpMatch.role === 'SIMULATED' || !isValidSolanaPublicKey(resolvedWinnerWallet))
  );

  const isEscrowMatch = Boolean(
    pvpMatch?.rules.escrowEnabled &&
      pvpMatch.rules.hostDepositSig &&
      pvpMatch.rules.guestDepositSig
  );

  const handleSettleWager = useCallback(async () => {
    if (!pvpMatch || isPracticePvp) return;
    if (!isValidSolanaPublicKey(resolvedWinnerWallet)) {
      setSettleError('El ganador no tiene una dirección Solana válida.');
      return;
    }

    if (isEscrowMatch && pvpMatch.rules.hostDepositSig && pvpMatch.rules.guestDepositSig) {
      setSettlingTx(true);
      setSettleError(null);
      setSettleStatus('Liquidando premio automáticamente...');
      try {
        const res = await requestEscrowPayout({
          roomId: pvpMatch.rules.roomCode,
          network,
          tokenMint:
            pvpMatch.rules.wagerTokenMint || pvpMatch.rules.wagerToken?.mintAddress,
          amount: pvpMatch.rules.wagerAmount,
          winnerWallet: resolvedWinnerWallet,
          hostDepositSig: pvpMatch.rules.hostDepositSig,
          guestDepositSig: pvpMatch.rules.guestDepositSig,
        });
        setSettledTxSig(res.signature);
        setSettledAmounts({
          winnerAmount: res.winnerAmount,
          feeAmount: res.feeAmount,
        });
        setSettleStatus(null);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setSettleError(msg || 'Error liquidando premio Escrow.');
        setSettleStatus(null);
      } finally {
        setSettlingTx(false);
      }
      return;
    }

    if (
      (!pvpMatch.rules.wagerToken && !pvpMatch.rules.wagerTokenMint) ||
      !connected ||
      !publicKey
    ) {
      setSettleError('Conecta tu wallet Solana para firmar y pagar la apuesta.');
      return;
    }
    setSettlingTx(true);
    setSettleError(null);
    setSettleStatus('Esperando firma en tu wallet...');
    try {
      const res = await settlePvpWager({
        connection,
        fromPubkey: publicKey,
        winnerAddress: resolvedWinnerWallet,
        amount: pvpMatch.rules.wagerAmount,
        wagerTokenMint:
          pvpMatch.rules.wagerTokenMint || pvpMatch.rules.wagerToken?.mintAddress,
        decimals:
          pvpMatch.rules.wagerTokenDecimals ?? pvpMatch.rules.wagerToken?.decimals,
        platformFeeBps: pvpMatch.rules.platformFeeBps,
        onStatus: setSettleStatus,
        signTransaction,
        sendTransaction,
      });
      setSettledTxSig(res.signature);
      setSettledAmounts({
        winnerAmount: res.winnerAmount,
        feeAmount: res.feeAmount,
      });
      setSettleStatus(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSettleError(msg || 'Transacción cancelada o rechazada por la wallet.');
      setSettleStatus(null);
    } finally {
      setSettlingTx(false);
    }
  }, [
    pvpMatch,
    isPracticePvp,
    isEscrowMatch,
    network,
    connected,
    publicKey,
    resolvedWinnerWallet,
    connection,
    signTransaction,
    sendTransaction,
  ]);

  // Auto-trigger Escrow payout (for both) or wallet approval popup (fallback mode when loser)
  useEffect(() => {
    const shouldAutoSettle = isEscrowMatch
      ? Boolean(lastResult)
      : Boolean(lastResult && lastResult.score < pvpRivalScore.score);

    if (
      raceStatus === 'FINISHED' &&
      pvpMatch &&
      !isPracticePvp &&
      !isSpectator &&
      pvpMatch.rules.wagerMode === 'wager' &&
      shouldAutoSettle &&
      !settledTxSig &&
      !settlingTx &&
      !autoSettleTriggeredRef.current
    ) {
      autoSettleTriggeredRef.current = true;
      void handleSettleWager();
    }
  }, [
    raceStatus,
    pvpMatch,
    isPracticePvp,
    isEscrowMatch,
    isSpectator,
    lastResult,
    pvpRivalScore.score,
    settledTxSig,
    settlingTx,
    handleSettleWager,
  ]);

  const finishTrainingSession = useCallback(() => {
    if (raceStatus !== 'RACING' || gameMode !== 'TRAINING') return;
    const st = stateRef.current;
    if (st.finishedTriggered) return;
    clearRaceTimers();
    setBulletTimeActive(false);
    setItemToast(null);
    setImpactToast(null);
    setUnlockedBanner(null);
    st.finishedTriggered = true;
    st.isNitro = false;
    markItemToastsFirstRunDone();

    const xpGained = computeSessionXp(
      st.distanceM,
      st.turboPadsHit,
      st.orbsCollected,
      st.elapsedMs
    );

    const tier = Math.max(1, Math.min(4, Math.floor(xpGained / 45) + 1));
    const affinityMult = affinityActive ? 2 : 1;
    const statGains: Record<TrainableStatKey, number> = {
      topSpeed: 0,
      nitroRegen: 0,
      handling: 0,
      itemLuck: 0,
    };
    statGains[track.primaryStat] = tier * affinityMult;
    statGains[track.secondaryStat] = Math.max(1, Math.floor((tier * affinityMult) / 2));

    const consolidated = onTrainingComplete({
      geckoId: gecko.id,
      landId: track.id,
      durationMs: Math.round(st.elapsedMs),
      distanceM: Math.round(st.distanceM),
      xpGained,
      hasAffinityBonus: affinityActive,
      statGains,
    });

    setLastTrainingResult(consolidated);
    setRaceStatus('FINISHED');
  }, [
    raceStatus,
    gameMode,
    computeSessionXp,
    affinityActive,
    track.primaryStat,
    track.secondaryStat,
    track.id,
    gecko.id,
    onTrainingComplete,
    clearRaceTimers,
  ]);

  const handleSignRecord = async () => {
    if (!lastResult || !connected || !publicKey || !signMessage || signedDone) return;
    setSigning(true);
    try {
      const msg = `Gecko Dash Run | Score: ${lastResult.score} | Fuel: ${lastResult.tokenSymbol} | ${new Date().toISOString()}`;
      const encoded = new TextEncoder().encode(msg);
      const sigBytes = await signMessage(encoded);
      const sigB64 = btoa(String.fromCharCode(...sigBytes));
      onVerifyRecord(lastResult, publicKey.toBase58(), sigB64);
      setSignedDone(true);
    } catch {
      // User cancelled
    } finally {
      setSigning(false);
    }
  };

  // Keyboard controls: Arrows/WS for lanes, Shift for Nitro, E/Enter for Alpha Pod, 1-4/Esc for Bullet Time, plus global scroll lock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const activeTag = activeEl?.tagName?.toUpperCase();
      const isTyping =
        activeTag === 'INPUT' ||
        activeTag === 'TEXTAREA' ||
        activeTag === 'SELECT' ||
        (activeEl instanceof HTMLElement && activeEl.isContentEditable);

      if (
        !isTyping &&
        (e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight' ||
          e.key === ' ' ||
          e.code === 'Space')
      ) {
        e.preventDefault();
      }

      if (isTyping) return;

      if (e.key === 'Escape' && isTheaterMode && !bulletTimeActive) {
        e.preventDefault();
        setIsTheaterMode(false);
        return;
      }

      if (raceStatus !== 'RACING' || isSpectator) return;

      if (bulletTimeActive) {
        if (e.key === 'Escape') {
          e.preventDefault();
          dismissBulletTime();
          return;
        }
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1 && rivalSnapshots[idx]) {
          e.preventDefault();
          fireThrowableAtTarget(rivalSnapshots[idx].id);
          return;
        }
      }

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        moveLane(1);
      } else if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.key === 'Shift'
      ) {
        e.preventDefault();
        activateNitro(true);
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') {
        e.preventDefault();
        activateHeldItem();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.key === 'Shift'
      ) {
        activateNitro(false);
      }
    };
    const onBlur = () => activateNitro(false);
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    raceStatus,
    isSpectator,
    isTheaterMode,
    bulletTimeActive,
    rivalSnapshots,
    dismissBulletTime,
    fireThrowableAtTarget,
    moveLane,
    activateNitro,
    activateHeldItem,
  ]);

  const graphicsPreset = GRAPHICS_PRESETS[graphicsTier];
  const deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  // Both logical widths and the height are multiples of ten. A shared
  // tenth-step DPR keeps both backing dimensions integral on fractional-DPR WebViews.
  const effectiveDpr = Math.max(0.1, Math.floor(Math.min(deviceDpr, graphicsPreset.maxDpr) * 10) / 10);

  // Main 60 FPS Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let fpsFrames = 0;
    let fpsLast = lastTime;

    const candyColors = ['#22c55e', '#9333ea', '#facc15', '#ec4899', '#38bdf8'];

    const loop = (now: number) => {
      fpsFrames += 1;
      if (now - fpsLast >= 500) {
        const measured = Math.round((fpsFrames * 1000) / (now - fpsLast));
        setFps(measured);
        fpsFrames = 0;
        fpsLast = now;
      }

      const deltaSec = (now - lastTime) / 1000;
      const rawDt = Number.isFinite(deltaSec) && deltaSec >= 0 ? Math.min(0.05, deltaSec) : 0.016;
      const safeTimeScale = Number.isFinite(timeScaleRef.current)
        ? Math.max(0.25, timeScaleRef.current)
        : 1.0;
      const dt = rawDt * safeTimeScale;
      lastTime = now;
      const st = stateRef.current;

      try {
      if (!Number.isFinite(st.lane)) st.lane = DEFAULT_CENTER_LANE;
      st.lane = Math.max(0, Math.min(TOTAL_LANES - 1, Math.round(st.lane)));
      if (!Number.isFinite(st.y)) st.y = LANE_Y[st.lane] ?? LANE_Y[DEFAULT_CENTER_LANE];
      if (!Number.isFinite(st.distanceM)) st.distanceM = 0;
      if (!Number.isFinite(st.runPhase)) st.runPhase = 0;

      if (raceStatus === 'RACING' && !st.finishedTriggered) {
        st.elapsedMs = gameMode === 'TRAINING' && !pvpMatch
          ? st.elapsedMs + dt * 1000
          : raceElapsed(startedAt.current, now, st.elapsedMs);
        st.animFrame += dt * 24;

        // Nitro logic
        const usingNitro = st.isNitro && st.nitro > 1;
        if (usingNitro) {
          const drainRate = gecko.id === 'bangkok_tokay' ? 28 : 34;
          st.nitro = Math.max(0, st.nitro - drainRate * dt);
        } else {
          st.nitro = Math.min(
            100,
            st.nitro + 12 * modifiers.nitroRechargeMultiplier * inkBuff.nitroRegenMult * dt
          );
        }

        if (st.slowTimer > 0) st.slowTimer = Math.max(0, st.slowTimer - dt);
        if (st.turboTimer > 0) st.turboTimer = Math.max(0, st.turboTimer - dt);
        if (st.warpTimer > 0) st.warpTimer = Math.max(0, st.warpTimer - dt);
        if (st.magnetTimer > 0) st.magnetTimer = Math.max(0, st.magnetTimer - dt);
        if (st.spinTimer > 0) st.spinTimer = Math.max(0, st.spinTimer - dt);

        // Speed calculation
        let baseMps = 48 * modifiers.speedMultiplier;
        if (usingNitro) baseMps *= 1.42;
        if (st.turboTimer > 0) baseMps *= 1.3;
        if (st.warpTimer > 0) baseMps *= 1.48;
        if (st.slowTimer > 0 && st.warpTimer <= 0) baseMps *= 0.55;
        if (!Number.isFinite(baseMps) || baseMps <= 0) baseMps = 48;

        const speedKmh = Math.round(baseMps * 3.6);
        if (speedKmh > st.maxSpeedKmh) st.maxSpeedKmh = speedKmh;
        st.runPhase += Math.max(0.1, baseMps / 3.4) * dt;

        st.distanceM += baseMps * dt;
        st.roadOffset = (st.roadOffset + baseMps * 7 * dt) % 64;
        st.bgOffset += baseMps * 2.5 * dt;

        // Smooth lane interpolation
        const targetY = LANE_Y[st.lane] ?? LANE_Y[DEFAULT_CENTER_LANE];
        const rawLerp = (10 + effectiveStats.handling * 0.08) / Math.max(0.2, track.laneDriftMultiplier || 1);
        const laneLerp = Number.isFinite(rawLerp) ? rawLerp : 12;
        const nextY = st.y + (targetY - st.y) * Math.min(1, laneLerp * dt);
        st.y = Number.isFinite(nextY) ? nextY : targetY;

        // Spawn obstacles, turbo pads & animated insects
        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          st.spawnTimer = 0.54 + Math.random() * 0.5;
          const lane = Math.floor(Math.random() * TOTAL_LANES);
          const roll = Math.random();
          const turboThreshold = 0.18 * activeTrack.turboFrequency;
          const insectThreshold = turboThreshold + 0.22 * modifiers.itemLuckMultiplier;

          if (roll < turboThreshold) {
            st.obstacles.push({ x: CANVAS_W + 40, lane, type: 'turbo' });
          } else if (roll < insectThreshold) {
            const insectRoll = Math.random();
            const insectType: InsectType =
              insectRoll < 0.55 ? 'cricket' : insectRoll < 0.85 ? 'firefly' : 'beetle';
            st.obstacles.push({
              x: CANVAS_W + 40,
              lane,
              type: 'insect',
              insectType,
            });
          } else {
            const obsType =
              activeTrack.obstacleTypes[
                Math.floor(Math.random() * activeTrack.obstacleTypes.length)
              ];
            st.obstacles.push({ x: CANVAS_W + 40, lane, type: obsType });
          }
        }

        // Spawn CoinGecko Alpha Pods
        st.boxSpawnTimer -= dt * inkBuff.dropRateMult;
        if (st.boxSpawnTimer <= 0) {
          st.boxSpawnTimer = 4.2 + Math.random() * 2.5;
          const lane = Math.floor(Math.random() * TOTAL_LANES);
          st.obstacles.push({ x: CANVAS_W + 40, lane, type: 'alpha_pod' });
        }

        const px = 115;

        // Move obstacles & check player collisions (with Liquidity Magnet)
        for (const obs of st.obstacles) {
          if (obs.type === 'banana_trap') {
            obs.x -= baseMps * 2.5 * dt;
          } else {
            obs.x -= baseMps * 7 * dt;
          }

          // Liquidity Magnet pulls insects toward player lane
          if (
            st.magnetTimer > 0 &&
            obs.type === 'insect' &&
            obs.x < 340 &&
            obs.x > 60
          ) {
            obs.x += (px - obs.x) * Math.min(1, 7 * dt);
            if (obs.lane !== st.lane) {
              obs.lane = st.lane;
            }
          }

          if (
            !obs.hit &&
            obs.type !== 'banana_trap' &&
            Math.abs(obs.x - px) < 30 &&
            Math.abs(LANE_Y[obs.lane] - st.y) < Math.min(26, Math.abs(LANE_Y[1] - LANE_Y[0]) * 0.6)
          ) {
            obs.hit = true;
            if (obs.type === 'turbo') {
              st.turboTimer = 1.4;
              st.nitro = Math.min(100, st.nitro + 25);
              st.turboPadsHit += 1;
            } else if (obs.type === 'insect') {
              st.orbsCollected += 1;
              soundEngine.playInsect(obs.insectType);
              if (obs.insectType === 'beetle') {
                st.bonusScore += 50;
                st.nitro = Math.min(100, st.nitro + 10);
                onStreamEvent?.(tRef.current.race.beetle);
              } else if (obs.insectType === 'firefly') {
                st.bonusScore += 25;
                st.nitro = Math.min(100, st.nitro + 22);
              } else {
                st.bonusScore += 10;
                st.nitro = Math.min(100, st.nitro + 8);
              }
            } else if (obs.type === 'alpha_pod') {
              triggerMysteryRoulette();
            } else {
              // Hazard obstacle
              if (st.warpTimer > 0) {
                st.bonusScore += 50;
              } else if (st.hasShield) {
                st.hasShield = false;
                st.bonusScore += 250;
                soundEngine.playHit();
              } else {
                st.slowTimer = 1.0;
                st.spinTimer = 0.5;
                st.obstaclesHit += 1;
                soundEngine.playHit();
              }
            }
          }
        }

        if (st.cameraShakeTimer > 0) {
          st.cameraShakeTimer = Math.max(0, st.cameraShakeTimer - dt);
        }

        // Update AI Rivals (skip autonomous distance for live PeerJS rival, keep for SIMULATED or CPU)
        for (const rv of st.rivals) {
          if (rv.spinTimer > 0) rv.spinTimer = Math.max(0, rv.spinTimer - dt);
          if (rv.slowTimer > 0) rv.slowTimer = Math.max(0, rv.slowTimer - dt);
          if ((rv.nitroTimer ?? 0) > 0) rv.nitroTimer = Math.max(0, (rv.nitroTimer ?? 0) - dt);

          const isLiveRemote = Boolean(pvpMatch?.peerSession && rv.isPvpRival);
          if (!isLiveRemote) {
            if (!Number.isFinite(rv.distanceM)) rv.distanceM = st.distanceM;
            const deltaM = rv.distanceM - st.distanceM;

            // Periodic bot Nitro bursts (+25% speed for 2s)
            rv.nitroCooldown = (rv.nitroCooldown ?? 3.0 + Math.random() * 4.5) - dt;
            if (rv.nitroCooldown <= 0) {
              rv.nitroTimer = 2.0;
              rv.nitroCooldown = 5.5 + Math.random() * 4.5;
            }
            if (deltaM < -60) {
              rv.nitroTimer = Math.max(rv.nitroTimer ?? 0, 1.8);
            }

            const refSpeed =
              Number.isFinite(baseMps) && baseMps > 0
                ? baseMps * 0.6 + rv.baseSpeedMps * 0.4
                : rv.baseSpeedMps;
            let rvSpeed = refSpeed + Math.sin(st.elapsedMs * 0.0015 + rv.lane) * 4;
            if ((rv.nitroTimer ?? 0) > 0) rvSpeed *= 1.25;
            if (deltaM < -60) {
              rvSpeed = Math.max(rvSpeed, baseMps * 1.24);
            } else if (deltaM > 50) {
              rvSpeed = Math.min(rvSpeed, baseMps * 0.84);
            }
            if (rv.slowTimer > 0) rvSpeed *= 0.45;
            if (!Number.isFinite(rvSpeed) || rvSpeed <= 0) rvSpeed = rv.baseSpeedMps;
            rv.distanceM += rvSpeed * dt;

            if (!Number.isFinite(rv.distanceM)) rv.distanceM = st.distanceM;
            if (rv.distanceM - st.distanceM < -80) {
              rv.distanceM = Math.max(rv.distanceM, st.distanceM - 80);
            } else if (deltaM > 50 || rv.distanceM - st.distanceM > 60) {
              rv.distanceM = Math.min(rv.distanceM, st.distanceM + 60);
            }

            rv.laneDecisionTimer -= dt;
            if (rv.laneDecisionTimer <= 0) {
              rv.laneDecisionTimer = 1.1 + Math.random() * 1.4;
              if (Math.random() < 0.45) {
                rv.lane = Math.max(0, Math.min(TOTAL_LANES - 1, rv.lane + (Math.random() < 0.5 ? -1 : 1)));
              }
            }

            // Fire held offensive item after 1.5s–3.0s delay with 0.9s dodge warning
            if (rv.heldBotItem) {
              rv.attackDelayTimer = (rv.attackDelayTimer ?? 1.8) - dt;
              if (rv.attackDelayTimer <= 0) {
                const targetLane = Math.max(0, Math.min(TOTAL_LANES - 1, st.lane));
                st.incomingWarnings.push({
                  lane: targetLane,
                  timer: 0.9,
                  attackerName: rv.name,
                  itemType: rv.heldBotItem,
                });
                rv.heldBotItem = null;
                rv.attackDelayTimer = 0;
              }
            }
          }
          const rvTargetY = LANE_Y[rv.lane] ?? LANE_Y[DEFAULT_CENTER_LANE];
          const nextRvY = rv.y + (rvTargetY - rv.y) * Math.min(1, 8 * dt);
          rv.y = Number.isFinite(nextRvY) ? nextRvY : rvTargetY;

          // Check banana trap & Alpha Pod (?) collisions with rivals
          const rvScreenX = px + (rv.distanceM - st.distanceM) * 4.5;
          for (const obs of st.obstacles) {
            if (obs.hit || obs.lane !== rv.lane) continue;
            if (obs.type === 'banana_trap' && Math.abs(obs.x - rvScreenX) < 28) {
              obs.hit = true;
              if (resolveAttack(rv, 2.2, 1) === 'blocked') {
                spawnHitEffect(rvScreenX, rv.y, '🛡️ BLOCKED', true);
                triggerImpactBanner(rv.name, 0);
              } else {
                st.bonusScore += 150;
                spawnHitEffect(rvScreenX, rv.y, '-25 km/h', false);
                triggerImpactBanner(rv.name, 25);
              }
            } else if (!isLiveRemote && obs.type === 'alpha_pod' && Math.abs(obs.x - rvScreenX) < 30) {
              obs.hit = true;
              const picked = MYSTERY_ITEMS[Math.floor(Math.random() * MYSTERY_ITEMS.length)];
              if (picked.id === 'coingecko_shield') {
                rv.hasShield = true;
              } else if (picked.id === 'solana_warp_turbo' || picked.id === 'liquidity_magnet') {
                rv.nitroTimer = 2.0;
              } else if (picked.category === 'THROWABLE' || picked.isThrowable) {
                rv.heldBotItem =
                  picked.id === 'gas_fee_shockwave' ? 'gas_fee_shockwave' : 'red_candle_missile';
                rv.attackDelayTimer = 1.5 + Math.random() * 1.5;
              } else {
                rv.nitroTimer = 2.0;
              }
            }
          }
        }

        // Update Telegraphed Incoming Attack Warnings (0.9s before enemy projectile enters)
        for (const warn of st.incomingWarnings) {
          warn.timer -= dt;
          if (warn.timer <= 0) {
            const wy = LANE_Y[warn.lane] ?? LANE_Y[DEFAULT_CENTER_LANE];
            st.projectiles.push({
              x: CANVAS_W - 10,
              y: wy,
              lane: warn.lane,
              vx: -540,
              type: 'red_candle',
              fromBot: true,
              sourceName: warn.attackerName,
              active: true,
            });
            if (warn.itemType === 'gas_fee_shockwave') {
              st.shockwaves.push({
                x: CANVAS_W - 20,
                y: wy,
                radius: 14,
                maxRadius: 160,
                alpha: 1,
              });
            }
          }
        }
        st.incomingWarnings = st.incomingWarnings.filter((w) => w.timer > 0);

        // Update Projectiles (Player & Bot Red Candle Missiles)
        for (const proj of st.projectiles) {
          if (!proj.active) continue;
          if (!Number.isFinite(proj.x) || !Number.isFinite(proj.y) || !Number.isFinite(proj.vx)) {
            proj.active = false;
            continue;
          }

          if (proj.fromBot) {
            proj.x += proj.vx * dt;
            if (!isSpectator && Math.abs(proj.x - px) < 30 && Math.abs(proj.y - st.y) < 28) {
              proj.active = false;
              if (st.hasShield || st.warpTimer > 0) {
                if (st.hasShield) st.hasShield = false;
                st.bonusScore += 120;
                soundEngine.playPodPickup();
                spawnHitEffect(px, st.y, '🛡️ BLOCKED', true);
                showImpact(tRef.current.race.blocked, { tone: 'blocked' });
              } else {
                st.slowTimer = Math.max(st.slowTimer, 1.5);
                st.spinTimer = Math.max(st.spinTimer, 0.55);
                st.cameraShakeTimer = 0.45;
                soundEngine.playHit();
                spawnHitEffect(px, st.y, '-25 km/h', false);
                showImpact(
                  tRef.current.race.hitBy.replace('{name}', proj.sourceName ?? tRef.current.race.rival),
                  { penaltyKmh: 25, tone: 'hit' }
                );
              }
            }
            if (proj.x < -40 || proj.x > CANVAS_W + 40) proj.active = false;
            continue;
          }

          const explicitTarget = proj.targetRivalId
            ? st.rivals.find((r) => r.id === proj.targetRivalId)
            : undefined;
          const targetRival =
            explicitTarget ||
            st.rivals
              .filter((r) => Number.isFinite(r.distanceM) && px + (r.distanceM - st.distanceM) * 4.5 > proj.x - 20)
              .sort((a, b) => a.distanceM - b.distanceM)[0];
          let targetScreenX: number | null = null;
          if (targetRival && Number.isFinite(targetRival.distanceM) && Number.isFinite(targetRival.y)) {
            targetScreenX = px + (targetRival.distanceM - st.distanceM) * 4.5;
            if (Number.isFinite(targetScreenX)) {
              const dx = targetScreenX - proj.x;
              if (Math.abs(dx) < 18) {
                proj.vx = dx * 18;
              } else {
                proj.vx = dx < 0 ? -560 : 560;
              }
            }
            const nextProjY = proj.y + (targetRival.y - proj.y) * Math.min(1, 14 * dt);
            if (Number.isFinite(nextProjY)) proj.y = nextProjY;
          }
          proj.x += proj.vx * dt;

          for (const rv of st.rivals) {
            if (!Number.isFinite(rv.distanceM) || !Number.isFinite(rv.y)) continue;
            const rvX = px + (rv.distanceM - st.distanceM) * 4.5;
            if (Math.abs(proj.x - rvX) < 34 && Math.abs(proj.y - rv.y) < 32) {
              proj.active = false;
              if (resolveAttack(rv, 2.5, 1.2) === 'blocked') {
                spawnHitEffect(rvX, rv.y, '🛡️ BLOCKED', true);
                triggerImpactBanner(rv.name, 0);
              } else {
                st.bonusScore += 220;
                soundEngine.playHit();
                spawnHitEffect(rvX, rv.y, '-35 km/h', false);
                triggerImpactBanner(rv.name, 35);
              }
              break;
            }
          }
          const minBoundX = targetScreenX !== null ? Math.min(-40, targetScreenX - 60) : -40;
          const maxBoundX = targetScreenX !== null ? Math.max(CANVAS_W + 40, targetScreenX + 60) : CANVAS_W + 40;
          if (proj.x < minBoundX || proj.x > maxBoundX) proj.active = false;
        }
        st.projectiles = st.projectiles.filter((p) => p.active);

        // Update Shockwaves
        for (const sw of st.shockwaves) {
          sw.radius += 520 * dt;
          sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
        }
        st.shockwaves = st.shockwaves.filter((sw) => sw.alpha > 0);

        // Update floating hit sparks & penalty text
        for (const fx of st.hitEffects) {
          fx.life -= dt;
          fx.y -= 34 * dt;
        }
        st.hitEffects = st.hitEffects.filter((fx) => fx.life > 0);

        st.obstacles = st.obstacles.filter((o) => o.x > -60 && !o.hit);

        // Sugar Rush candy trail particles
        if (
          (sugarRushActive || st.warpTimer > 0) &&
          st.particles.length < graphicsPreset.maxParticles &&
          Math.random() < 0.75
        ) {
          st.particles.push({
            x: px - 22,
            y: st.y + (Math.random() * 14 - 7),
            vx: -120 - Math.random() * 80,
            vy: Math.random() * 30 - 15,
            color: candyColors[Math.floor(Math.random() * candyColors.length)],
            life: 0.65,
          });
        }
        if (st.particles.length > graphicsPreset.maxParticles) {
          st.particles = st.particles.slice(-graphicsPreset.maxParticles);
        }
        for (const pt of st.particles) {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
        }
        st.particles = st.particles.filter((p) => p.life > 0);

        const placement =
          1 + st.rivals.filter((r) => r.distanceM > st.distanceM).length;

        const remainingMs = Math.max(0, activeDurationMs - st.elapsedMs);
        const sessionXp =
          gameMode === 'TRAINING'
            ? computeSessionXp(
                st.distanceM,
                st.turboPadsHit,
                st.orbsCollected,
                st.elapsedMs
              )
            : 0;

        if (isSpectator && st.rivals.length > 0) {
          const sorted = [...st.rivals].sort((a, b) => b.distanceM - a.distanceM);
          st.distanceM = Math.max(st.distanceM, sorted[0].distanceM);
          if (Math.floor(st.animFrame) % 6 === 0) {
            setSpectatorStandings(
              sorted.map((r) => ({
                id: r.id,
                name: r.name,
                distanceM: Math.floor(r.distanceM),
              }))
            );
          }
        }

        // Broadcast PvP state periodically (racers only)
        if (!isSpectator && pvpMatch?.peerSession && Math.floor(st.animFrame) % 3 === 0) {
          pvpMatch.peerSession.send({
            type: 'STATE',
            state: {
              wallet: publicKey?.toBase58() ?? 'DemoPlayer.sol',
              geckoId: gecko.id,
              lane: st.lane,
              distanceM: Math.floor(st.distanceM),
              score: Math.floor((st.distanceM * 1.15 + st.bonusScore) * inkBuff.scoreMult),
              isNitro: st.isNitro && st.nitro > 1,
              isSpinning: st.spinTimer > 0,
            },
          });
        }

        if (now - lastHudUpdate.current >= 50 || remainingMs === 0) {
          lastHudUpdate.current = now;
          setHud({
            elapsedMs: st.elapsedMs,
            remainingMs,
            distanceM: Math.floor(st.distanceM),
            speedKmh,
            nitro: Math.round(st.nitro),
            sessionXp,
            placement,
            hasShield: st.hasShield,
            magnetSec: Math.ceil(st.magnetTimer),
            warpSec: Math.ceil(st.warpTimer),
            insectsCaught: st.orbsCollected,
          });
        }

        // Finish when countdown reaches 00:00 in RACE or PvP mode
        if ((gameMode === 'RACE' || pvpMatch) && remainingMs <= 0) {
          clearRaceTimers();
          setBulletTimeActive(false);
          setTouchHalo(null);
          setRouletteLabel(null);
          setItemToast(null);
          setUnlockedBanner(null);
          setImpactToast(null);
          st.finishedTriggered = true;
          st.isNitro = false;
          markItemToastsFirstRunDone();
          soundEngine.playVictory();
          const placementBonus = placement === 1 ? 500 : placement === 2 ? 250 : 0;
          const rawScore = Math.max(
            500,
            Math.round(
              st.distanceM * 1.15 +
                st.turboPadsHit * 180 +
                st.orbsCollected * 140 +
                st.bonusScore +
                placementBonus -
                st.obstaclesHit * 180 +
                (sugarRushActive ? 400 : 0)
            )
          );
          const score = Math.round(
            rawScore *
              modifiers.degenScoreMultiplier *
              modifiers.collectibleScoreMultiplier *
              inkBuff.scoreMult
          );
          if (pvpMatch) {
            const rv = st.rivals[0];
            if (pvpMatch.role === 'SIMULATED' && rv) {
              setPvpRivalScore({
                distanceM: Math.floor(rv.distanceM),
                score: Math.max(500, Math.round(rv.distanceM * 1.15 + 250)),
              });
            }
            pvpMatch.peerSession?.send({
              type: 'FINISH',
              wallet: publicKey?.toBase58(),
              distanceM: Math.floor(st.distanceM),
              score,
            });
          }
          const result: RaceResult = {
            timeMs: activeDurationMs,
            distanceM: Math.floor(st.distanceM),
            maxSpeedKmh: st.maxSpeedKmh,
            obstaclesHit: st.obstaclesHit,
            turboPadsHit: st.turboPadsHit,
            geckoId: gecko.id,
            trackId: activeTrack.id,
            tokenSymbol,
            tokenChangePct: tokenChange1hPct,
            sugarRushUsed: sugarRushActive,
            score,
            placement,
          };
          setLastResult(result);
          setRaceStatus('FINISHED');
          onRaceComplete(result);
        }
      }

      // --- RENDER ---
      const shakeAmp = st.cameraShakeTimer > 0 ? Math.min(6, st.cameraShakeTimer * 14) : 0;
      const shakeX = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp * 2 : 0;
      const shakeY = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp * 2 : 0;
      ctx.setTransform(effectiveDpr, 0, 0, effectiveDpr, shakeX * effectiveDpr, shakeY * effectiveDpr);
      ctx.imageSmoothingEnabled = false;

      const background = trackTiles.current.get(activeTrack.id);
      if (background) {
        const { tile, period, height } = background;
        const bgX = Math.floor(st.bgOffset) % period;
        for (let x = -bgX; x < activeViewW; x += period) {
          ctx.drawImage(tile, x, CANVAS_H - height, period, height);
        }
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, 70);
        grad.addColorStop(0, activeTrack.bgTop);
        grad.addColorStop(1, activeTrack.bgBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, 70);

        ctx.fillStyle = activeTrack.roadColor;
        ctx.fillRect(0, 70, CANVAS_W, CANVAS_H - 70);
        // Fallback lane dividers only when the baked-lane art isn't loaded
        ctx.fillStyle = activeTrack.laneLineColor;
        for (let k = 0; k < TOTAL_LANES - 1; k++) {
          const ly = Math.round((LANE_Y[k] + LANE_Y[k + 1]) / 2);
          for (let lx = -st.roadOffset; lx < CANVAS_W; lx += 64) {
            ctx.fillRect(lx, ly, 34, 3);
          }
        }
      }

      // Obstacles, Turbo Pads, Animated Insects, CoinGecko Alpha Pods, Banana Traps
      const wingUp = Math.sin(now * 0.028) > 0;
      for (const obs of st.obstacles) {
        const oy = LANE_Y[obs.lane];
        if (obs.type === 'alpha_pod') {
          // CoinGecko Alpha Pod: pulsing/rotating emerald-green & gold capsule with gecko/leaf emblem
          const floatY = Math.sin(now * 0.008 + obs.x * 0.05) * 4;
          const pulse = Math.sin(now * 0.012) > 0 ? 1 : 0;
          ctx.fillStyle = '#facc15'; // gold outer rim
          ctx.fillRect(obs.x - 14 - pulse, oy - 14 - pulse + floatY, 28 + pulse * 2, 28 + pulse * 2);
          ctx.fillStyle = '#065f46'; // deep emerald pod body
          ctx.fillRect(obs.x - 11, oy - 11 + floatY, 22, 22);
          ctx.fillStyle = '#22c55e'; // bright CoinGecko green core
          ctx.fillRect(obs.x - 8, oy - 8 + floatY, 16, 16);
          // Gecko/leaf emblem inside
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(obs.x - 4, oy - 4 + floatY, 8, 5);
          ctx.fillRect(obs.x - 2, oy + 1 + floatY, 4, 4);
          ctx.fillStyle = '#090d16';
          ctx.fillRect(obs.x + 1, oy - 3 + floatY, 2, 2);
        } else if (obs.type === 'banana_trap') {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(obs.x - 10, oy - 6, 20, 12);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(obs.x - 4, oy - 8, 8, 4);
        } else if (obs.type === 'turbo') {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(obs.x - 16, oy - 10, 32, 20);
          ctx.fillStyle = '#090d16';
          ctx.fillRect(obs.x - 10, oy - 5, 20, 10);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(obs.x - 4, oy - 2, 8, 4);
        } else if (obs.type === 'insect') {
          const flutter = Math.sin(now * 0.02 + obs.x * 0.1) * 3;
          const wy = wingUp ? -7 : -3;
          if (obs.insectType === 'beetle') {
            // Escarabajo Esmeralda (+50 pts)
            ctx.fillStyle = '#a7f3d0';
            ctx.fillRect(obs.x - 6, oy + wy + flutter, 10, 4); // wings
            ctx.fillStyle = '#10b981';
            ctx.fillRect(obs.x - 9, oy - 5 + flutter, 18, 10); // emerald shell
            ctx.fillStyle = '#facc15';
            ctx.fillRect(obs.x + 6, oy - 3 + flutter, 5, 5); // gold horn/head
          } else if (obs.insectType === 'firefly') {
            // Luciérnaga Neón (+25 pts + Nitro)
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(obs.x - 5, oy + wy + flutter, 9, 4); // wings
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(obs.x - 7, oy - 4 + flutter, 14, 8); // body
            ctx.fillStyle = wingUp ? '#22d3ee' : '#a3e635';
            ctx.fillRect(obs.x - 10, oy - 3 + flutter, 6, 6); // neon tail glow
          } else {
            // Grillo Dorado (+10 pts)
            ctx.fillStyle = '#fef9c3';
            ctx.fillRect(obs.x - 5, oy + wy + flutter, 9, 4); // wings
            ctx.fillStyle = '#eab308';
            ctx.fillRect(obs.x - 8, oy - 4 + flutter, 16, 8); // golden body
            ctx.fillStyle = '#ca8a04';
            ctx.fillRect(obs.x - 9, oy + 2 + flutter, 6, 4); // hind jumping leg
          }
        } else if (obs.type === 'oil' || obs.type === 'puddle') {
          ctx.fillStyle = obs.type === 'oil' ? '#020617' : '#0284c7';
          ctx.fillRect(obs.x - 16, oy - 8, 32, 16);
          ctx.fillStyle = obs.type === 'oil' ? '#9333ea' : '#7dd3fc';
          ctx.fillRect(obs.x - 8, oy - 3, 12, 4);
        } else if (obs.type === 'rock' || obs.type === 'crystal') {
          ctx.fillStyle = obs.type === 'crystal' ? '#a855f7' : '#78716c';
          ctx.fillRect(obs.x - 12, oy - 12, 24, 24);
          ctx.fillStyle = obs.type === 'crystal' ? '#e9d5ff' : '#a8a29e';
          ctx.fillRect(obs.x - 6, oy - 8, 8, 8);
        } else {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(obs.x - 10, oy - 10, 20, 20);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(obs.x - 6, oy - 2, 12, 4);
        }
      }

      // Draw Shockwaves
      for (const sw of st.shockwaves) {
        ctx.save();
        ctx.strokeStyle = `rgba(168, 85, 247, ${sw.alpha})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw Telegraphed Enemy Attack Warnings on right edge of attacked lane
      for (const warn of st.incomingWarnings) {
        const wy = LANE_Y[warn.lane] ?? LANE_Y[DEFAULT_CENTER_LANE];
        const pulse = Math.floor(now / 110) % 2 === 0;
        ctx.save();
        ctx.fillStyle = pulse ? 'rgba(239, 68, 68, 0.35)' : 'rgba(245, 158, 11, 0.25)';
        ctx.fillRect(activeViewW - 188, wy - 15, 182, 30);
        ctx.strokeStyle = pulse ? '#ef4444' : '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(activeViewW - 188, wy - 15, 182, 30);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(tRef.current.race.incoming, activeViewW - 178, wy + 4);
        ctx.restore();
      }

      // Draw Red Candle Missiles (Player & Bot)
      for (const proj of st.projectiles) {
        ctx.fillStyle = proj.fromBot ? '#f97316' : '#ef4444';
        ctx.fillRect(proj.x - 12, proj.y - 5, 24, 10);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(proj.fromBot ? proj.x + 10 : proj.x - 16, proj.y - 2, 6, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(proj.fromBot ? proj.x - 10 : proj.x + 4, proj.y - 2, 6, 4);
      }

      // Sugar Rush Candy Particles
      for (const pt of st.particles) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 6, 6);
      }

      // Draw AI / PvP Rivals
      const px = 115;
      for (let rvIdx = 0; rvIdx < st.rivals.length; rvIdx++) {
        const rv = st.rivals[rvIdx];
        if (!Number.isFinite(rv.lane)) rv.lane = DEFAULT_CENTER_LANE;
        rv.lane = Math.max(0, Math.min(TOTAL_LANES - 1, Math.round(rv.lane)));
        if (!Number.isFinite(rv.y)) rv.y = LANE_Y[rv.lane] ?? LANE_Y[DEFAULT_CENTER_LANE];
        if (!Number.isFinite(rv.distanceM)) rv.distanceM = st.distanceM;
        const rvScreenX = px + (rv.distanceM - st.distanceM) * 4.5;
        if (Number.isFinite(rvScreenX) && rvScreenX > -70 && rvScreenX < CANVAS_W + 70) {
          const rvDrifting = Math.abs(LANE_Y[rv.lane] - rv.y) > 6;
          const rvDriftDir: -1 | 0 | 1 =
            LANE_Y[rv.lane] > rv.y + 6 ? 1 : LANE_Y[rv.lane] < rv.y - 6 ? -1 : 0;
          const rvIsNitro = (rv.nitroTimer ?? 0) > 0;
          const rvState: GeckoAnimState =
            raceStatus !== 'RACING'
              ? 'IDLE'
              : rv.spinTimer > 0
              ? 'HIT'
              : rvIsNitro
              ? 'NITRO'
              : rvDrifting
              ? 'DRIFT'
              : 'RUN';
          drawAnimatedGecko(ctx, {
            gecko: rv.gecko,
            x: rvScreenX,
            y: rv.y - 6,
            scale: 0.92,
            timeMs: now,
            speedRatio: rv.slowTimer > 0 ? 0.5 : rvIsNitro ? 1.25 : 1.0,
            runPhase: st.runPhase * (rv.slowTimer > 0 ? 0.55 : rvIsNitro ? 1.18 : 0.94),
            phaseOffset: (rvIdx + 1) * 1.37,
            state: rvState,
            driftDir: rvDriftDir,
            hasShield: Boolean(rv.hasShield),
          });
          const label = rv.label ?? 'CPU';
          const boxW = rv.isPvpRival ? 64 : 36;
          ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
          ctx.fillRect(rvScreenX - boxW / 2, rv.y - 36, boxW, 12);
          ctx.fillStyle = rv.isPvpRival ? '#22c55e' : '#facc15';
          ctx.font = 'bold 9px monospace';
          ctx.fillText(label, rvScreenX - boxW / 2 + 5, rv.y - 27);
        }
      }

      // Draw Player Gecko with articulated rig + equipped collectible
      if (!isSpectator) {
        const playerIsNitro = (st.isNitro && st.nitro > 1) || st.warpTimer > 0;
        const playerIsDrifting = Math.abs(LANE_Y[st.lane] - st.y) > 6;
        const playerDriftDir: -1 | 0 | 1 =
          LANE_Y[st.lane] > st.y + 6 ? 1 : LANE_Y[st.lane] < st.y - 6 ? -1 : 0;
        const playerState: GeckoAnimState =
          raceStatus === 'FINISHED'
            ? 'WIN'
            : raceStatus !== 'RACING'
            ? 'IDLE'
            : st.spinTimer > 0
            ? 'HIT'
            : playerIsNitro
            ? 'NITRO'
            : playerIsDrifting
            ? 'DRIFT'
            : 'RUN';

        drawAnimatedGecko(ctx, {
          gecko,
          x: px,
          y: st.y - 6,
          scale: 1.05,
          timeMs: now,
          speedRatio: modifiers.speedMultiplier,
          runPhase: st.runPhase,
          phaseOffset: 0,
          state: playerState,
          driftDir: playerDriftDir,
          hasShield: st.hasShield,
          hasMagnet: st.magnetTimer > 0,
          equippedCollectibleId: equippedCollectible?.collectibleId ?? null,
        });
      }

      // Draw lightweight hit sparks & floating penalty text above impacted geckos
      for (const fx of st.hitEffects) {
        const progress = 1 - fx.life / fx.maxLife;
        const alpha = Math.max(0, Math.min(1, fx.life / (fx.maxLife * 0.45)));
        ctx.save();
        ctx.globalAlpha = alpha;
        const sparkDist = progress * 30;
        for (const sp of fx.sparks) {
          const sx = fx.x + sp.vx * sparkDist;
          const sy = fx.y + 12 + sp.vy * sparkDist;
          ctx.fillStyle = sp.color;
          ctx.fillRect(Math.round(sx) - 2, Math.round(sy) - 2, 4, 4);
        }
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        const tx = Math.round(fx.x);
        const ty = Math.round(fx.y - 18);
        ctx.fillStyle = '#020617';
        ctx.fillText(fx.text, tx + 1, ty + 1);
        ctx.fillText(fx.text, tx - 1, ty - 1);
        ctx.fillStyle = fx.color;
        ctx.fillText(fx.text, tx, ty);
        ctx.restore();
      }

      // Bangkok Rain Effect
      if (activeTrack.hasRain) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        for (let r = 0; r < 28; r++) {
          const rx = (r * 73 + now * 0.45) % CANVAS_W;
          const ry = (r * 41 + now * 0.65) % CANVAS_H;
          ctx.fillRect(rx, ry, 2, 10);
        }
      }

      const elapsedSec = st.elapsedMs / 1000;
      const curT = tRef.current;

      // 1. 3.5s Pixel-Art In-Canvas Visual Guide next to player (desktop only)
      if (!isSpectator && !isMobileOrTouchRef.current && raceStatus === 'RACING' && elapsedSec < 3.5) {
        const hintAlpha = elapsedSec > 2.8 ? Math.max(0, (3.5 - elapsedSec) / 0.7) : 1;
        ctx.save();
        ctx.globalAlpha = hintAlpha;
        ctx.font = 'bold 10px monospace';
        const hints = [
          { text: curT.race.canvasHintLanes, border: '#22c55e', color: '#86efac' },
          { text: curT.race.canvasHintInsects, border: '#fbbf24', color: '#fde68a' },
          { text: curT.race.canvasHintPod, border: '#c084fc', color: '#e9d5ff' },
        ];
        const baseX = Math.min(CANVAS_W - 190, px + 52);
        const baseY = Math.max(76, Math.min(CANVAS_H - 78, st.y - 34));
        hints.forEach((h, idx) => {
          const hy = baseY + idx * 23;
          const w = ctx.measureText(h.text).width + 14;
          ctx.fillStyle = 'rgba(9, 13, 22, 0.84)';
          ctx.fillRect(baseX, hy, w, 18);
          ctx.strokeStyle = h.border;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(baseX, hy, w, 18);
          ctx.fillStyle = h.color;
          ctx.fillText(h.text, baseX + 7, hy + 12);
        });
        ctx.restore();
      }

      // 2. 4s CoinGecko Live Impact Banner at top of canvas
      if (elapsedSec < 4.0) {
        const bannerAlpha = elapsedSec > 3.4 ? Math.max(0, (4.0 - elapsedSec) / 0.6) : 1;
        ctx.save();
        ctx.globalAlpha = bannerAlpha;
        const sign = tokenChange1hPct >= 0 ? '+' : '';
        const pctStr = `${sign}${tokenChange1hPct.toFixed(1)}%`;
        const isPos = tokenChange1hPct >= 0;
        const speedBoostPct = Math.round((modifiers.tokenMultiplier - 1) * 100);
        const impactText = isPos
          ? `CG ${feedStatus} • ${tokenSymbol.toUpperCase()} (${pctStr}): +${speedBoostPct}% ${curT.race.coinGeckoImpactPos}`
          : `CG ${feedStatus} • ${tokenSymbol.toUpperCase()} (${pctStr}): ${curT.race.coinGeckoImpactNeg.replace(
              '{mult}',
              modifiers.degenScoreMultiplier.toFixed(2)
            )}`;
        ctx.font = 'bold 11px monospace';
        const textW = ctx.measureText(impactText).width;
        const boxW = Math.min(activeViewW - 24, textW + 34);
        const boxX = Math.round((activeViewW - boxW) / 2);
        const boxY = 42;
        ctx.fillStyle = 'rgba(5, 8, 15, 0.88)';
        ctx.fillRect(boxX, boxY, boxW, 24);
        ctx.strokeStyle = isPos ? '#22c55e' : '#f43f5e';
        ctx.lineWidth = 2;
        ctx.strokeRect(boxX, boxY, boxW, 24);
        // Live dot
        ctx.fillStyle = isPos ? '#22c55e' : '#f43f5e';
        ctx.fillRect(boxX + 9, boxY + 9, 6, 6);
        ctx.fillStyle = isPos ? '#86efac' : '#fda4af';
        ctx.fillText(impactText, boxX + 21, boxY + 16, boxW - 28);
        ctx.restore();
      }
      } catch {
        // Recover cleanly on next animation frame
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    raceStatus,
    gameMode,
    pvpMatch,
    gecko,
    activeStats,
    activeTrack,
    activeDurationMs,
    equippedCollectible,
    publicKey,
    modifiers.speedMultiplier,
    modifiers.nitroRechargeMultiplier,
    modifiers.itemLuckMultiplier,
    modifiers.degenScoreMultiplier,
    modifiers.collectibleScoreMultiplier,
    inkBuff.nitroRegenMult,
    inkBuff.scoreMult,
    inkBuff.dropRateMult,
    sugarRushActive,
    tokenSymbol,
    feedStatus,
    tokenChange1hPct,
    computeSessionXp,
    triggerMysteryRoulette,
    onRaceComplete,
    onStreamEvent,
    modifiers.tokenMultiplier,
    track.laneDriftMultiplier,
    triggerImpactBanner,
    showImpact,
    spawnHitEffect,
    effectiveStats.handling,
    isSpectator,
    clearRaceTimers,
    graphicsTier,
    effectiveDpr,
    activeViewW,
    graphicsPreset,
  ]);

  const raceTimePct = Math.min(
    100,
    ((activeDurationMs - hud.remainingMs) / activeDurationMs) * 100
  );
  const trainingBarPct = Math.min(
    100,
    hud.sessionXp % 100 || (hud.sessionXp > 0 ? 100 : 0)
  );
  const lowTimeWarning =
    (gameMode === 'RACE' || Boolean(pvpMatch)) &&
    raceStatus === 'RACING' &&
    hud.remainingMs <= 10_000;

  const isActiveRun = raceStatus === 'RACING' || raceStatus === 'COUNTDOWN';
  const isMobileLandscapeFocus = isMobileLandscape && (isActiveRun || !landscapeMenuOpen);
  const isMobileFocus = isMobileLandscapeFocus || (isActiveRun && isMobileViewport);

  const showTouchControls = isActiveRun && !isSpectator && isMobileOrTouch;
  const buttonsMode = mobileControls === 'buttons';
  const laneInstruction = buttonsMode
    ? `▲ ${t.race.laneUp} / ▼ ${t.race.laneDown}`
    : t.controlsGuide.swipeTitle;
  const compactStage = isMobileFocus && !isSpectator && !isMobileLandscape;
  const isExpanded = isFullscreen || isTheaterMode;

  useLayoutEffect(() => {
    const section = raceContainerRef.current;
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!section || !frame || !canvas) return;
    const resize = () => {
      const ratio = activeViewW / CANVAS_H;
      if (!isExpanded && !isMobileFocus) {
        if (isMobileViewport && !isMobileLandscape) {
          const top = section.getBoundingClientRect().top + window.scrollY;
          const available = window.innerHeight - top - 12;
          section.style.height = `${Math.max(420, available)}px`;
          frame.style.removeProperty('height');
        } else {
          // Desktop / landscape: let the race canvas fill the full available width of the game frame
          // up to a generous max height of min(70vh, 640px), eliminating side pillarboxing.
          section.style.removeProperty('height');
          const frameRect = frame.getBoundingClientRect();
          const innerW = Math.max(320, frameRect.width - 2 * frame.clientLeft);
          const maxDesktopH = Math.min(window.innerHeight * 0.7, 640);
          const idealH = innerW / ratio;
          const minFrameH = isMobileLandscape
            ? Math.min(260, Math.max(200, window.innerHeight - 110))
            : 340;
          const targetInnerH = Math.max(minFrameH, Math.min(idealH, maxDesktopH));
          const targetOuterH = `${Math.ceil(targetInnerH + 2 * frame.clientTop)}px`;
          if (frame.style.height !== targetOuterH) {
            frame.style.height = targetOuterH;
          }
        }
      } else {
        section.style.removeProperty('height');
        frame.style.removeProperty('height');
      }
      // clientWidth/Height round fractional WebView pixels independently.
      const bounds = frame.getBoundingClientRect();
      const size = fitTrack(
        bounds.width - 2 * frame.clientLeft,
        bounds.height - 2 * frame.clientTop,
        ratio
      );
      canvas.style.width = `${size.width}px`;
      canvas.style.height = `${size.height}px`;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    const header = document.querySelector('header');
    if (header) observer.observe(header);
    window.addEventListener('resize', resize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, [activeViewW, isExpanded, isMobileFocus, isMobileViewport, isMobileLandscape]);

  return (
    <>
    <section
      ref={raceContainerRef}
      onContextMenu={event => {
        if (showTouchControls) event.preventDefault();
      }}
      data-compact-stage={compactStage || undefined}
      data-mobile-landscape={isMobileLandscape || undefined}
      className={
        isTheaterMode || isMobileFocus || isFullscreen
          ? isMobileLandscapeFocus
            ? 'h-dvh w-screen fixed inset-0 z-50 bg-[#090D16] flex flex-col p-0 overflow-hidden'
            : 'h-dvh w-screen fixed inset-0 z-50 bg-[#090D16] flex flex-col pl-[max(8px,env(safe-area-inset-left))] pr-[max(8px,env(safe-area-inset-right))] pt-[max(8px,env(safe-area-inset-top))] pb-[max(8px,env(safe-area-inset-bottom))] overflow-hidden'
          : 'pixel-box-green bg-[#0f172a] p-2 sm:p-3 flex flex-col'
      }
    >
      {/* Slim Mobile Racing HUD (Portrait stacked bar; Mobile Landscape uses floating pill overlay inside frame) */}
      {isMobileFocus && !isMobileLandscape && (
        <div
          data-mobile-hud
          style={{
            paddingLeft: 'max(8px, env(safe-area-inset-left))',
            paddingRight: 'max(8px, env(safe-area-inset-right))',
          }}
          className="flex items-center justify-between gap-1.5 py-1 mb-1 bg-[#090d16]/95 border border-slate-700 text-[10px] font-bold shrink-0"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {(gameMode === 'RACE' || pvpMatch) && !isSpectator && (
              <span className="px-1.5 py-0.5 bg-amber-400/20 border border-amber-400 text-amber-300 shrink-0">
                {hud.placement}°/{pvpMatch ? Math.max(2, pvpMatch.rules.participants?.length ?? 2) : 3}
              </span>
            )}
            <span className="text-amber-300 shrink-0">
              🦗 {hud.insectsCaught}
            </span>
            <span
              className={`font-pixel text-[9px] px-1.5 py-0.5 border shrink-0 ${
                lowTimeWarning
                  ? 'border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse'
                  : 'border-[#9333ea] text-[#22c55e]'
              }`}
            >
              ⏱ {gameMode === 'RACE' || pvpMatch ? formatClockMmSs(hud.remainingMs) : formatElapsedMmSs(hud.elapsedMs)}
            </span>
            {hud.hasShield && (
              <span className="px-1 py-0.5 bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e] shrink-0">
                🛡️
              </span>
            )}
            {hud.magnetSec > 0 && (
              <span className="px-1 py-0.5 bg-cyan-500/20 border border-cyan-400 text-cyan-300 shrink-0">
                🧲{hud.magnetSec}s
              </span>
            )}
            {hud.warpSec > 0 && (
              <span className="px-1 py-0.5 bg-[#9333ea]/30 border border-purple-400 text-purple-200 shrink-0">
                ⚡{hud.warpSec}s
              </span>
            )}
            {inkBoostTier > 0 && (
              <span
                data-ink-boost-badge
                title={inkBuff.summary}
                className={`font-pixel text-[8px] px-1 py-0.5 border shrink-0 whitespace-nowrap ${
                  inkBoostTier >= 3
                    ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                    : 'bg-[#22c55e]/20 border-[#22c55e] text-[#22c55e]'
                }`}
              >
                ⚡ T{inkBoostTier}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-cyan-400 shrink-0">
              ⚡{nitroAllowed ? `${hud.nitro}%` : 'LOCK'}
            </span>
            {/* Integrated [?] active-item badge inside slim mobile HUD */}
            {(() => {
              const k = itemKindStyle(rouletteIcon && !heldItem ? null : heldItem);
              const spinning = rouletteLabel !== null;
              return (
                <span
                  data-mobile-item-badge
                  style={{
                    borderColor: spinning ? '#fbbf24' : k.color,
                  }}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 border bg-[#0f172a] max-w-[96px] truncate ${
                    spinning ? 'text-amber-300 animate-pulse' : heldItem ? 'text-[#22c55e]' : 'text-slate-400'
                  } ${rouletteLanded ? 'animate-bounce' : ''}`}
                >
                  <span className="shrink-0">
                    {spinning ? rouletteIcon ?? '?' : heldItem ? heldItem.icon ?? '📦' : '[?]'}
                  </span>
                  <span className="truncate">
                    {spinning ? rouletteLabel : heldItem ? heldItem.shortLabel : '—'}
                  </span>
                </span>
              );
            })()}
            {gameMode === 'TRAINING' && !pvpMatch ? (
              <button
                type="button"
                onClick={finishTrainingSession}
                className="pixel-btn select-none no-touch-callout bg-amber-400 border border-amber-200 text-[#090d16] px-1.5 py-0.5 text-[9px] font-pixel flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                <span>FIN</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  clearCountdownTimers();
                  if (pvpMatch && onExitPvp) onExitPvp();
                  else setRaceStatus('IDLE');
                }}
                className="select-none no-touch-callout px-1.5 py-0.5 border border-slate-600 text-slate-300 hover:text-white text-[10px] shrink-0 cursor-pointer"
                title="Salir"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {/* Compact Single-Bar Top Race HUD (Desktop, or Mobile when IDLE/FINISHED) */}
      <div
        className={`${
          isMobileFocus ? 'hidden' : 'flex flex-wrap md:flex-nowrap'
        } items-center justify-between gap-2 mb-1.5 px-2 py-1 bg-[#090d16]/80 border border-slate-800 shrink-0`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {gecko.portrait && (
            <img
              src={gecko.portrait}
              alt={gecko.name}
              style={{ imageRendering: 'pixelated' }}
              className="w-7 h-7 object-cover border border-[#22c55e] bg-[#090d16] shrink-0"
            />
          )}
          <h2 className="font-pixel text-[10px] sm:text-xs text-[#22c55e] leading-snug md:truncate">
            {pvpMatch
              ? isSpectator
                ? `👁️ ${t.spectator.liveBanner} (${pvpMatch.rules.durationSeconds}s)`
                : `PVP (${pvpMatch.rules.durationSeconds}s)`
              : gameMode === 'RACE'
              ? t.race.titleRace
              : t.race.titleTraining}
          </h2>
          <span className="hidden lg:inline text-[10px] bg-[#0f172a] border border-slate-700 px-1.5 py-0.5 text-slate-300 truncate max-w-[260px]">
            {gecko.name} (LV.{trainingProgress.level}) • {activeTrack.name}
          </span>
          {pvpMatch && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#9333ea]/30 border border-purple-400 text-purple-200 flex items-center gap-1 shrink-0">
              <Swords className="h-3 w-3" /> {pvpMatch.rules.roomCode}
            </span>
          )}
          {(gameMode === 'RACE' || pvpMatch) && raceStatus === 'RACING' && !isSpectator && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-amber-400/20 border border-amber-400 text-amber-300 shrink-0">
              {hud.placement}°/{pvpMatch ? Math.max(2, pvpMatch.rules.participants?.length ?? 2) : 3}
            </span>
          )}
          {hud.hasShield && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e] shrink-0">
              🛡️
            </span>
          )}
          {hud.magnetSec > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-cyan-500/20 border border-cyan-400 text-cyan-300 shrink-0">
              🧲 {hud.magnetSec}s
            </span>
          )}
          {hud.warpSec > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#9333ea]/30 border border-purple-400 text-purple-200 shrink-0">
              ⚡ {hud.warpSec}s
            </span>
          )}
          {inkBoostTier > 0 && (
            <span
              data-ink-boost-badge
              title={inkBuff.summary}
              className={`font-pixel text-[9px] px-1.5 py-0.5 border shrink-0 whitespace-nowrap ${
                inkBoostTier >= 3
                  ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                  : 'bg-[#22c55e]/20 border-[#22c55e] text-[#22c55e]'
              }`}
            >
              ⚡ TIER {inkBoostTier}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 text-[11px] font-bold shrink-0">
          <div className="flex items-center gap-1 text-amber-300 bg-[#0f172a] border border-amber-400/40 px-1.5 py-0.5">
            <span>🦗</span>
            <span>{hud.insectsCaught}</span>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-slate-200">
            <Gauge className="h-3.5 w-3.5 text-[#22c55e]" />
            <span>{hud.speedKmh} km/h</span>
          </div>

          {gameMode === 'RACE' || pvpMatch ? (
            <div
              className={`font-pixel text-[11px] px-2 py-0.5 border ${
                lowTimeWarning
                  ? 'border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse'
                  : 'border-[#9333ea] bg-[#0f172a] text-[#22c55e]'
              }`}
            >
              ⏱ {formatClockMmSs(hud.remainingMs)}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="font-pixel text-[10px] px-2 py-0.5 border border-[#9333ea] bg-[#0f172a] text-purple-300">
                {formatElapsedMmSs(hud.elapsedMs)}
              </span>
              {raceStatus === 'RACING' && (
                <button
                  type="button"
                  onClick={finishTrainingSession}
                  className="pixel-btn bg-amber-400 border border-amber-200 text-[#090d16] px-2 py-0.5 text-[9px] font-pixel flex items-center gap-1 hover:bg-amber-300 cursor-pointer"
                >
                  <Square className="h-2.5 w-2.5 fill-current" />
                  <span>{t.race.endTraining}</span>
                </button>
              )}
            </div>
          )}

          <div className="text-slate-300 font-mono text-[11px]">{hud.distanceM}m</div>

          <span
            className="hidden sm:inline font-mono text-[10px] text-slate-400 px-1.5 py-0.5 border border-slate-800 bg-[#0f172a]"
            title="Frames Per Second"
          >
            {fps} FPS
          </span>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="px-2 py-1 border border-slate-600 hover:border-[#22c55e] bg-[#0f172a] text-slate-200 hover:text-[#22c55e] text-[10px] font-mono flex items-center gap-1 cursor-pointer shrink-0"
            title={isExpanded ? t.graphics.exitFullscreen : t.graphics.fullscreen}
            aria-label={isExpanded ? t.graphics.exitFullscreen : t.graphics.fullscreen}
          >
            {isExpanded ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden xl:inline">[⛶]</span>
          </button>
        </div>
      </div>

      {/* Progress, Nitro & CoinGecko Alpha Pod Slot */}
      <div
        className={`${
          isMobileFocus || (isMobileLandscape && !isExpanded) ? 'hidden' : 'grid'
        } grid-cols-1 sm:grid-cols-3 gap-2 mb-1.5 shrink-0`}
      >
        <div>
          {gameMode === 'RACE' || pvpMatch ? (
            <>
              <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                <span>
                  ({pvpMatch ? pvpMatch.rules.durationSeconds : 60}s) • DIST: {hud.distanceM}m
                </span>
                <span>{Math.round(raceTimePct)}%</span>
              </div>
              <div className="h-2 bg-[#090d16] border border-slate-700">
                <div
                  className="h-full bg-[#22c55e] transition-all duration-75"
                  style={{ width: `${raceTimePct}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                <span>
                  TRAINING XP: <strong className="text-[#22c55e]">+{hud.sessionXp} XP</strong>
                </span>
                <span className="text-purple-300">
                  {affinityActive ? 'XP x2 AFFINITY' : 'XP x1'}
                </span>
              </div>
              <div className="h-2 bg-[#090d16] border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-[#22c55e] to-[#9333ea] transition-all duration-75"
                  style={{ width: `${trainingBarPct}%` }}
                />
              </div>
            </>
          )}
        </div>

        <div>
          <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
            <span>{nitroAllowed ? (isMobileOrTouch ? t.race.nitroBtn : '[SHIFT] NITRO') : t.race.lockedNitro}</span>
            <span className="text-cyan-400">{nitroAllowed ? `${hud.nitro}%` : 'LOCKED'}</span>
          </div>
          <div className="h-2 bg-[#090d16] border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-[#9333ea] to-cyan-400 transition-all duration-75"
              style={{ width: `${nitroAllowed ? hud.nitro : 0}%` }}
            />
          </div>
        </div>

        {/* CoinGecko Alpha Pod Item Slot */}
        <div className="flex items-center justify-between gap-2 bg-[#090d16] border border-slate-700 px-2 py-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Box className="h-3.5 w-3.5 text-[#22c55e] shrink-0" />
            <div className="truncate text-[10px]">
              {rouletteLabel ? (
                <span className="font-pixel text-[9px] text-amber-300 animate-pulse">
                  🦎 {rouletteLabel}
                </span>
              ) : heldItem ? (
                <span className="font-bold text-[#22c55e]">{heldItem.name}</span>
              ) : (
                <span className="text-slate-500">{t.race.alphaPodEmpty}</span>
              )}
            </div>
          </div>
          {!isMobileOrTouch && <span className="text-[9px] text-slate-400 shrink-0">[E]</span>}
        </div>
      </div>

      {/* The frame takes the remaining height after both HUD and controls. */}
      <div
        ref={frameRef}
        onTouchStart={buttonsMode ? undefined : handleCanvasTouchStart}
        onTouchMove={buttonsMode ? undefined : handleCanvasTouchMove}
        onTouchEnd={handleCanvasTouchEnd}
        onTouchCancel={handleCanvasTouchEnd}
        onContextMenu={event => event.preventDefault()}
        style={{
          maxHeight: compactStage
            ? `calc((100vw - 20px) * ${CANVAS_H} / ${activeViewW} + 132px)`
            : undefined,
        }}
        className={`race-touch relative ${
          isExpanded || isMobileFocus || isMobileViewport ? 'flex-1 min-h-0' : 'flex-none'
        } w-full overflow-hidden ${
          isMobileLandscapeFocus ? 'border-0' : 'border-2 border-slate-700'
        } bg-[#0B101B] flex items-center justify-center`}
      >
        {/* Floating Mobile Landscape Top HUD Pills (position: absolute, pointer-events-none, 0px vertical chrome) */}
        {isMobileLandscape && isActiveRun && (
          <div
            data-mobile-hud
            style={{
              paddingLeft: 'max(8px, env(safe-area-inset-left))',
              paddingRight: 'max(8px, env(safe-area-inset-right))',
              top: 'max(4px, env(safe-area-inset-top))',
            }}
            className="pointer-events-none absolute inset-x-0 z-30 flex items-center justify-between gap-1.5 text-[10px] font-bold"
          >
            <div className="flex items-center gap-1 min-w-0 px-1.5 py-0.5 bg-[#090d16]/70 backdrop-blur-[2px] border border-slate-700/80 shadow-[2px_2px_0px_#020617]">
              {(gameMode === 'RACE' || pvpMatch) && !isSpectator && (
                <span className="px-1 py-0.5 bg-amber-400/20 border border-amber-400/80 text-amber-300 shrink-0 leading-none">
                  {hud.placement}°/{pvpMatch ? Math.max(2, pvpMatch.rules.participants?.length ?? 2) : 3}
                </span>
              )}
              <span
                className={`font-pixel text-[9px] px-1.5 py-0.5 border shrink-0 leading-none ${
                  lowTimeWarning
                    ? 'border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse'
                    : 'border-[#9333ea]/90 text-[#22c55e]'
                }`}
              >
                ⏱ {gameMode === 'RACE' || pvpMatch ? formatClockMmSs(hud.remainingMs) : formatElapsedMmSs(hud.elapsedMs)}
              </span>
              <span className="text-amber-300 shrink-0 leading-none">
                🦗{hud.insectsCaught}
              </span>
              {hud.hasShield && (
                <span className="px-1 py-0.5 bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e] shrink-0 leading-none">
                  🛡️
                </span>
              )}
              {hud.magnetSec > 0 && (
                <span className="px-1 py-0.5 bg-cyan-500/20 border border-cyan-400 text-cyan-300 shrink-0 leading-none">
                  🧲{hud.magnetSec}s
                </span>
              )}
              {hud.warpSec > 0 && (
                <span className="px-1 py-0.5 bg-[#9333ea]/30 border border-purple-400 text-purple-200 shrink-0 leading-none">
                  ⚡{hud.warpSec}s
                </span>
              )}
              {inkBoostTier > 0 && (
                <span
                  data-ink-boost-badge
                  title={inkBuff.summary}
                  className={`font-pixel text-[8px] px-1 py-0.5 border shrink-0 leading-none whitespace-nowrap ${
                    inkBoostTier >= 3
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                      : 'bg-[#22c55e]/20 border-[#22c55e] text-[#22c55e]'
                  }`}
                >
                  ⚡T{inkBoostTier}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0 px-1.5 py-0.5 bg-[#090d16]/70 backdrop-blur-[2px] border border-slate-700/80 shadow-[2px_2px_0px_#020617]">
              <span className="text-cyan-300 shrink-0 leading-none">
                ⚡{nitroAllowed ? `${hud.nitro}%` : 'LOCK'}
              </span>
              {(() => {
                const k = itemKindStyle(rouletteIcon && !heldItem ? null : heldItem);
                const spinning = rouletteLabel !== null;
                return (
                  <span
                    data-mobile-item-badge
                    style={{
                      borderColor: spinning ? '#fbbf24' : k.color,
                    }}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 border bg-[#0f172a]/85 max-w-[92px] truncate leading-none ${
                      spinning ? 'text-amber-300 animate-pulse' : heldItem ? 'text-[#22c55e]' : 'text-slate-400'
                    } ${rouletteLanded ? 'animate-bounce' : ''}`}
                  >
                    <span className="shrink-0">
                      {spinning ? rouletteIcon ?? '?' : heldItem ? heldItem.icon ?? '📦' : '[?]'}
                    </span>
                    <span className="truncate">
                      {spinning ? rouletteLabel : heldItem ? heldItem.shortLabel : '—'}
                    </span>
                  </span>
                );
              })()}
              {gameMode === 'TRAINING' && !pvpMatch ? (
                <button
                  type="button"
                  onClick={finishTrainingSession}
                  className="pointer-events-auto pixel-btn select-none no-touch-callout bg-amber-400 border border-amber-200 text-[#090d16] px-1.5 py-0.5 text-[9px] font-pixel flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Square className="h-2.5 w-2.5 fill-current" />
                  <span>FIN</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    clearCountdownTimers();
                    if (pvpMatch && onExitPvp) onExitPvp();
                    else setRaceStatus('IDLE');
                  }}
                  className="pointer-events-auto select-none no-touch-callout px-1.5 py-0.5 border border-slate-600 bg-[#090d16]/85 text-slate-300 hover:text-white text-[10px] leading-none shrink-0 cursor-pointer"
                  title="Salir"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        )}

        {/* Unlocked Collectible / Alpha Pod Floating Pill (position: absolute -> 0px canvas height shift) */}
        {unlockedBanner && (
          <div
            data-unlocked-banner
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 max-w-[calc(100%-1.5rem)] px-2.5 py-1 border border-amber-400/90 bg-[#090d16]/80 backdrop-blur-[2px] text-amber-300 font-pixel text-[9px] sm:text-[10px] flex items-center gap-1.5 shadow-[2px_2px_0px_#020617] animate-pulse ${
              isMobileLandscape && isActiveRun ? 'top-9' : 'top-2'
            }`}
          >
            <Sparkles className="h-3 w-3 shrink-0" />
            <span className="truncate">{unlockedBanner}</span>
          </div>
        )}

        {/* Desktop Floating [?] Roulette Box (hidden on mobile/touch where it is integrated into HUD & OBJETO button) */}
        <div
          data-desktop-roulette-box
          className={
            raceStatus === 'RACING' && !isMobileOrTouch
              ? 'absolute top-2 right-2 z-20 pointer-events-none flex flex-col items-center'
              : 'hidden'
          }
        >
          {(() => {
            const k = itemKindStyle(rouletteIcon && !heldItem ? null : heldItem);
            const spinning = rouletteLabel !== null;
            return (
              <div
                className={`w-[52px] h-[52px] md:w-16 md:h-16 bg-[#090d16]/90 flex items-center justify-center text-2xl md:text-3xl ${rouletteLanded ? 'animate-bounce' : ''} ${spinning ? 'animate-pulse' : ''}`}
                style={{
                  border: `4px solid ${spinning ? '#fbbf24' : k.color}`,
                  boxShadow: `3px 3px 0 #020617, 0 0 14px ${spinning ? 'rgba(251,191,36,0.5)' : k.glow}`,
                  imageRendering: 'pixelated',
                }}
              >
                {spinning ? (
                  rouletteIcon
                ) : heldItem ? (
                  heldItem.icon ?? '📦'
                ) : (
                  <span className="font-pixel text-slate-600 opacity-40">?</span>
                )}
              </div>
            );
          })()}
        </div>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          width={Math.round(activeViewW * effectiveDpr)}
          height={Math.round(CANVAS_H * effectiveDpr)}
          style={{ touchAction: 'none', imageRendering: 'pixelated' }}
          className="absolute max-w-full max-h-full object-contain block touch-none outline-none"
        />

        {/* Touch-Hold Nitro Halo Indicator (suppressed whenever touch controls are active so no duplicate circular NITRO blocks the road) */}
        {raceStatus === 'RACING' && !isSpectator && !showTouchControls && touchHalo && (
          <div
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{ left: touchHalo.x, top: touchHalo.y }}
          >
            <div className="w-16 h-16 rounded-full border-2 border-cyan-300/90 bg-purple-500/25 shadow-[0_0_24px_rgba(34,211,238,0.65)] animate-ping absolute" />
            <div className="w-12 h-12 rounded-full border-2 border-purple-300 bg-cyan-400/20 flex items-center justify-center">
              <span className="font-pixel text-[8px] text-cyan-200 drop-shadow">NITRO</span>
            </div>
          </div>
        )}

        {/* Minecraft-style Achievement Item Toast (Top-Right, First-Run / Settings Toggle, 3.5s) */}
        <div
          style={isMobileOrTouch ? { right: 'max(12px, env(safe-area-inset-right))' } : undefined}
          className={`pointer-events-none absolute z-30 transition-all duration-300 ease-out ${
            isMobileLandscape ? 'top-10' : 'top-2'
          } ${
            isMobileOrTouch
              ? 'right-3 max-w-[min(200px,calc(100%-1.5rem))]'
              : 'right-[68px] md:right-[84px] max-w-[250px] sm:max-w-[330px]'
          } ${
            showItemToasts && itemToast && !bulletTimeActive && raceStatus === 'RACING'
              ? 'translate-x-0 opacity-100'
              : 'translate-x-[120%] opacity-0'
          }`}
        >
          {showItemToasts && itemToast && (
            <div
              className={`bg-[#1E1E24] border-2 border-[#555555] ring-2 ring-[#FACC15] shadow-[4px_4px_0px_#020617] flex items-start text-left overflow-hidden ${
                isMobileOrTouch ? 'px-2 py-1.5 gap-2' : 'px-3 py-2 gap-2.5'
              }`}
            >
              <div
                className={`shrink-0 bg-[#090d16] border-2 border-[#555555] flex items-center justify-center ${
                  isMobileOrTouch ? 'w-7 h-7 text-base' : 'w-10 h-10 text-xl'
                }`}
              >
                <span>{itemToast.icon ?? '📦'}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-pixel text-[8px] sm:text-[9px] text-[#FACC15] tracking-wide mb-0.5 truncate">
                  {t.itemToast.obtained}
                </div>
                <div className="text-[11px] sm:text-xs font-bold text-white leading-tight break-words line-clamp-1">
                  {itemToast.name}
                </div>
                <div className="text-[10px] text-slate-300 leading-snug mt-0.5 break-words line-clamp-2">
                  {itemToast.description}
                </div>
                <div className="mt-1">
                  {itemToast.isThrowable || itemToast.category === 'THROWABLE' ? (
                    <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold bg-rose-500/20 border border-rose-400 text-rose-200">
                      {t.itemToast.damagePrefix} {itemToast.damageLevel?.split(' · ').at(-1)}
                    </span>
                  ) : (
                    <span className="inline-block px-1.5 py-0.5 text-[9px] font-bold bg-emerald-500/20 border border-emerald-400 text-emerald-200">
                      🛡️ {t.race.utility}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Minecraft-style Damage / Impact Toast Overlay (Top-Right, strictly inside viewport, zero right-edge clipping) */}
        <div
          data-impact-toast
          style={{ right: 'max(12px, env(safe-area-inset-right))' }}
          className={`pointer-events-none absolute right-3 z-30 transition-all duration-300 ease-out ${
            isMobileOrTouch
              ? 'max-w-[min(200px,calc(100%-1.5rem))] text-[10px]'
              : 'max-w-[min(260px,calc(100%-1.5rem))]'
          } ${
            isMobileLandscape
              ? showItemToasts && itemToast && !bulletTimeActive
                ? 'top-[116px]'
                : 'top-10'
              : isMobileOrTouch
              ? showItemToasts && itemToast && !bulletTimeActive
                ? 'top-[90px]'
                : 'top-10'
              : showItemToasts && itemToast && !bulletTimeActive
              ? 'top-[108px] md:top-[116px]'
              : 'top-[68px] md:top-[80px]'
          } ${
            impactToast && !bulletTimeActive && raceStatus === 'RACING'
              ? 'translate-x-0 opacity-100'
              : 'translate-x-[120%] opacity-0'
          }`}
        >
          {impactToast && (
            <div
              className={`bg-[#1E1E24] border-2 border-[#555555] ring-2 overflow-hidden ${
                impactToast.tone === 'hit' ? 'ring-rose-500' : 'ring-emerald-400'
              } ${
                isMobileOrTouch ? 'px-2 py-1 gap-1.5' : 'px-2.5 py-1.5 gap-2'
              } shadow-[4px_4px_0px_#020617] flex items-center text-left`}
            >
              <div
                className={`shrink-0 bg-[#090d16] border-2 border-[#555555] flex items-center justify-center ${
                  isMobileOrTouch ? 'w-6 h-6 text-sm' : 'w-8 h-8 text-base'
                }`}
              >
                <span>{impactToast.icon}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className={`font-pixel ${
                    isMobileOrTouch ? 'text-[8px]' : 'text-[9px]'
                  } tracking-wide leading-tight break-words line-clamp-1 ${
                    impactToast.tone === 'hit' ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {impactToast.title}
                </div>
                <div className="text-[10px] text-slate-200 leading-snug break-words line-clamp-2 mt-0.5">
                  {impactToast.subtitle}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* In-Game Quick Instructions Overlay (First 3.5s of racing, smooth fade, non-blocking) */}
        {raceStatus === 'RACING' && !isSpectator && !bulletTimeActive && !itemToast && hud.elapsedMs < 3500 && (
          <div
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 transition-opacity duration-500 ${
              isMobileLandscape ? 'bottom-[78px] w-[62%] max-w-[440px]' : 'bottom-2 w-[94%] md:w-max max-w-full'
            }`}
            style={{
              opacity:
                hud.elapsedMs > 2700
                  ? Math.max(0, (3500 - hud.elapsedMs) / 800)
                  : 1,
            }}
          >
            <div className="bg-[#090d16]/90 border-2 border-[#22c55e]/80 px-3 py-1.5 sm:py-2 shadow-[3px_3px_0px_#020617] text-center">
              {isMobileOrTouch ? (
                <div className="grid grid-cols-3 items-center gap-2 text-[10px] sm:text-[11px]">
                  <span className="font-bold text-[#22c55e]">
                    {laneInstruction}{' '}
                    <span className="hidden sm:inline text-slate-300 font-normal">({t.controlsGuide.swipeDesc})</span>
                  </span>
                  <span className="font-bold text-cyan-300">
                    {t.controlsGuide.holdTitle}{' '}
                    <span className="hidden sm:inline text-slate-300 font-normal">({t.controlsGuide.holdDesc})</span>
                  </span>
                  <span className="font-bold text-amber-300">
                    {t.controlsGuide.tapTitle}{' '}
                    <span className="hidden sm:inline text-slate-300 font-normal">({t.controlsGuide.tapDesc})</span>
                  </span>
                </div>
              ) : (
                <div className="text-[11px] font-mono font-bold text-slate-100">
                  {t.controlsGuide.desktopLine}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Arcade 3, 2, 1, GO! Countdown Overlay (2D Race & PvP only) */}
        {countdownStep !== null && (
          <div
            data-testid="race-countdown-overlay"
            className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#090d16]/25"
          >
            <div
              key={String(countdownStep)}
              className={`animate-countdown-pop font-pixel text-center select-none px-6 py-4 border-4 bg-[#090d16]/85 shadow-[6px_6px_0px_#020617] ${
                countdownStep === 'GO'
                  ? 'text-4xl sm:text-6xl text-[#22c55e] border-[#22c55e]'
                  : countdownStep === 1
                  ? 'text-5xl sm:text-7xl text-rose-400 border-rose-400'
                  : countdownStep === 2
                  ? 'text-5xl sm:text-7xl text-orange-400 border-orange-400'
                  : 'text-5xl sm:text-7xl text-amber-300 border-amber-300'
              }`}
              style={{
                textShadow: '3px 3px 0px #020617',
              }}
            >
              {countdownStep === 'GO' ? t.mobileFlow.countdownGo : String(countdownStep)}
            </div>
          </div>
        )}

        {/* Side-Mounted Mobile Landscape Thumb Controls (Left/Right edges above 72px Backpack bottom pill clearance) */}
        {isMobileLandscape && showTouchControls && (
          <div
            data-race-controls="landscape"
            onContextMenu={event => event.preventDefault()}
            style={{
              top: '36px',
              bottom: 'max(76px, calc(env(safe-area-inset-bottom) + 72px))',
              paddingLeft: 'max(8px, env(safe-area-inset-left))',
              paddingRight: 'max(8px, env(safe-area-inset-right))',
            }}
            className="race-touch pointer-events-none absolute inset-x-0 z-30 flex items-center justify-between gap-2"
          >
            {/* Left-Edge Thumb Cluster */}
            <div className="pointer-events-auto flex flex-col items-start gap-2">
              {buttonsMode ? (
                <>
                  <button
                    type="button"
                    disabled={raceStatus !== 'RACING'}
                    onContextMenu={event => event.preventDefault()}
                    onClick={() => moveLane(-1)}
                    className="select-none no-touch-callout min-w-[84px] px-3 py-2 border-2 border-slate-400/90 bg-[#090d16]/75 backdrop-blur-[2px] text-slate-100 active:bg-slate-700 font-pixel text-[9px] shadow-[2px_2px_0px_#020617] disabled:opacity-50"
                  >
                    ▲ {t.race.laneUp}
                  </button>
                  <button
                    type="button"
                    disabled={raceStatus !== 'RACING'}
                    onContextMenu={event => event.preventDefault()}
                    onClick={() => moveLane(1)}
                    className="select-none no-touch-callout min-w-[84px] px-3 py-2 border-2 border-slate-400/90 bg-[#090d16]/75 backdrop-blur-[2px] text-slate-100 active:bg-slate-700 font-pixel text-[9px] shadow-[2px_2px_0px_#020617] disabled:opacity-50"
                  >
                    ▼ {t.race.laneDown}
                  </button>
                </>
              ) : (
                (() => {
                  const k = itemKindStyle(rouletteIcon && !heldItem ? null : heldItem);
                  const spinning = rouletteLabel !== null;
                  return (
                    <button
                      type="button"
                      disabled={raceStatus !== 'RACING' || !heldItem}
                      onContextMenu={event => event.preventDefault()}
                      onClick={activateHeldItem}
                      style={{
                        borderColor: spinning ? '#fbbf24' : heldItem ? k.color : '#64748b',
                      }}
                      className={`select-none no-touch-callout min-w-[92px] px-3 py-2.5 border-2 bg-[#090d16]/75 backdrop-blur-[2px] text-amber-200 active:bg-amber-900/80 font-pixel text-[9px] shadow-[2px_2px_0px_#020617] flex items-center justify-center gap-1.5 disabled:opacity-65 ${
                        spinning ? 'animate-pulse' : ''
                      } ${rouletteLanded ? 'animate-bounce' : ''}`}
                    >
                      <span className="text-sm leading-none">
                        {spinning ? rouletteIcon ?? '?' : heldItem ? heldItem.icon ?? '📦' : '[?]'}
                      </span>
                      <span>{t.mobileFlow.objectBtn}</span>
                    </button>
                  );
                })()
              )}
            </div>

            {/* Right-Edge Thumb Cluster */}
            <div className="pointer-events-auto flex flex-col items-end gap-2">
              {buttonsMode && (() => {
                const k = itemKindStyle(rouletteIcon && !heldItem ? null : heldItem);
                const spinning = rouletteLabel !== null;
                return (
                  <button
                    type="button"
                    disabled={raceStatus !== 'RACING' || !heldItem}
                    onContextMenu={event => event.preventDefault()}
                    onClick={activateHeldItem}
                    style={{
                      borderColor: spinning ? '#fbbf24' : heldItem ? k.color : '#64748b',
                    }}
                    className={`select-none no-touch-callout min-w-[92px] px-3 py-2 border-2 bg-[#090d16]/75 backdrop-blur-[2px] text-amber-200 active:bg-amber-900/80 font-pixel text-[9px] shadow-[2px_2px_0px_#020617] flex items-center justify-center gap-1.5 disabled:opacity-65 ${
                      spinning ? 'animate-pulse' : ''
                    } ${rouletteLanded ? 'animate-bounce' : ''}`}
                  >
                    <span className="text-sm leading-none">
                      {spinning ? rouletteIcon ?? '?' : heldItem ? heldItem.icon ?? '📦' : '[?]'}
                    </span>
                    <span>{t.mobileFlow.objectBtn}</span>
                  </button>
                );
              })()}
              <button
                type="button"
                disabled={!nitroAllowed || raceStatus !== 'RACING'}
                onContextMenu={event => event.preventDefault()}
                onPointerDown={event => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  activateNitro(true);
                }}
                onPointerUp={() => activateNitro(false)}
                onLostPointerCapture={() => activateNitro(false)}
                onPointerCancel={() => activateNitro(false)}
                className="select-none no-touch-callout min-w-[92px] px-3 py-2.5 border-2 border-cyan-400 bg-cyan-950/80 backdrop-blur-[2px] text-cyan-200 active:bg-cyan-800 font-pixel text-[9px] shadow-[2px_2px_0px_#020617] disabled:opacity-50"
              >
                ⚡ {t.race.nitroBtn} {hud.nitro}%
              </button>
            </div>
          </div>
        )}

        {/* Mobile Landscape Rotation Gate Overlay (Portrait touch/mobile before race/countdown starts) */}
        {awaitingRotation && (
          <div
            data-testid="mobile-rotation-gate"
            className="absolute inset-0 z-50 max-h-full bg-[#090d16]/95 flex flex-col overflow-y-auto p-3 text-center"
          >
            <div className="my-auto mx-auto flex flex-col items-center w-full max-w-sm py-2 relative">
              <button
                type="button"
                onClick={handleCancelRotationGate}
                aria-label="Close"
                className="self-end mb-1 px-2 py-0.5 border border-slate-700 text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
              <div className="mb-3 flex items-center justify-center w-16 h-16 border-2 border-[#22c55e]/60 bg-slate-900/90 shadow-[3px_3px_0px_#020617]">
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  className="w-10 h-10 text-[#22c55e] animate-phone-rotate"
                  aria-hidden="true"
                >
                  <rect
                    x="10"
                    y="4"
                    width="16"
                    height="28"
                    rx="2"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    fill="#0f172a"
                  />
                  <line x1="15" y1="28" x2="21" y2="28" stroke="#facc15" strokeWidth="2" />
                  <rect x="13" y="8" width="10" height="16" fill="#22c55e" fillOpacity="0.22" />
                </svg>
              </div>
              <div className="font-pixel text-xs sm:text-sm text-[#22c55e] mb-2 leading-relaxed">
                {t.mobileFlow.rotateTitle}
              </div>
              <p className="text-[11px] text-slate-300 mb-4 leading-relaxed">
                {t.mobileFlow.rotateSubtitle}
              </p>
              <button
                type="button"
                data-testid="play-in-portrait-btn"
                onClick={handlePlayInPortrait}
                className="px-3 py-1.5 border border-slate-600 hover:border-slate-400 bg-slate-900/90 text-slate-300 hover:text-white text-[11px] font-mono underline cursor-pointer"
              >
                {t.mobileFlow.playInPortrait}
              </button>
            </div>
          </div>
        )}

        {bulletTimeActive && heldItem && (
          <div
            className={`absolute inset-0 z-40 max-h-full overflow-y-auto bg-[#050811]/80 backdrop-blur-[1px] flex flex-col ${
              isMobileLandscape ? 'pt-2 px-3 pb-[76px]' : 'p-2 sm:p-3'
            }`}
          >
            <div
              className={`${
                isMobileLandscape ? 'mt-0' : 'my-auto'
              } mx-auto w-full max-w-lg border-2 border-[#06b6d4] bg-[#090d16]/95 p-2.5 sm:p-3 shadow-[0_0_24px_rgba(6,182,212,0.35)]`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-base">🎯</span>
                  <div>
                    <p className="text-[11px] font-black tracking-wider text-[#06b6d4] uppercase">
                      {t.bulletTime.activeTitle}
                    </p>
                    <p className="text-[10px] text-amber-300 font-bold">
                      {heldItem.name}
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-950/80 border border-[#22c55e]/60 text-[#22c55e]">
                  👥 {1 + rivalSnapshots.length} {t.bulletTime.racersOnTrack}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                {rivalSnapshots.slice(0, 4).map((rv, idx) => (
                  <button
                    key={rv.id}
                    type="button"
                    onClick={() => fireThrowableAtTarget(rv.id)}
                    className="flex items-center justify-between gap-2 p-2 border-2 border-slate-700 hover:border-[#22c55e] bg-slate-900/90 hover:bg-emerald-950/40 text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {!isMobileOrTouch && (
                        <span className="px-1.5 py-0.5 text-[10px] font-black bg-[#06b6d4] text-[#090d16] shrink-0">
                          [{idx + 1}]
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-white truncate group-hover:text-[#22c55e]">
                          {rv.position}° • {rv.name}
                        </p>
                        <p
                          className={`text-[10px] font-mono ${
                            rv.relMeters >= 0 ? 'text-amber-400' : 'text-cyan-400'
                          }`}
                        >
                          {rv.relMeters >= 0
                            ? `+${rv.relMeters}m ${t.bulletTime.ahead}`
                            : `${rv.relMeters}m ${t.bulletTime.behind}`}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 group-hover:text-[#22c55e] shrink-0">
                      🎯
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={dismissBulletTime}
                  className="px-3 py-1 text-[10px] font-bold border border-slate-600 text-slate-300 hover:text-white hover:border-slate-400 bg-slate-900 cursor-pointer"
                >
                  {t.bulletTime.saveForLater}
                </button>
              </div>
            </div>
          </div>
        )}

        {raceStatus === 'IDLE' && !pvpMatch && !awaitingRotation && (
          isMobileLandscape ? (
            <div
              data-landscape-card="pre-race"
              style={{
                paddingLeft: 'max(12px, env(safe-area-inset-left))',
                paddingRight: 'max(12px, env(safe-area-inset-right))',
              }}
              className="absolute inset-0 max-h-full bg-[#090d16]/85 flex items-start justify-center overflow-y-auto pt-2 pb-[76px]"
            >
              <div className="w-full max-w-[680px] border-2 border-[#22c55e]/60 bg-[#090d16]/95 p-2.5 shadow-[4px_4px_0px_#020617] grid grid-cols-12 gap-2.5 items-center text-left">
                {/* Left Column: Track, Mode, Controls & Graphics */}
                <div className="col-span-7 space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="inline-flex items-center gap-0.5 bg-slate-900 p-0.5 border border-slate-700">
                      <button
                        type="button"
                        onClick={() => onChangeGameMode('RACE')}
                        className={`px-2 py-0.5 text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                          gameMode === 'RACE'
                            ? 'bg-[#22c55e] text-[#090d16]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Timer className="h-3 w-3" /> {t.race.titleRace}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeGameMode('TRAINING')}
                        className={`px-2 py-0.5 text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                          gameMode === 'TRAINING'
                            ? 'bg-[#9333ea] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Dumbbell className="h-3 w-3" /> {t.race.titleTraining}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLandscapeMenuOpen((prev) => !prev)}
                      className="px-1.5 py-0.5 border border-slate-700 bg-slate-900 text-slate-300 hover:text-white text-[10px] font-mono shrink-0 cursor-pointer"
                      title={landscapeMenuOpen ? 'Fullscreen' : 'Menu'}
                    >
                      {landscapeMenuOpen ? '⛶' : '☰'}
                    </button>
                  </div>

                  <div className="font-pixel text-[10px] text-[#22c55e] truncate">
                    {t.race.ready} • {activeTrack.name.toUpperCase()}
                  </div>

                  <div className="px-2 py-1 bg-slate-900/90 border border-slate-700 text-[9px]">
                    <div className="grid grid-cols-3 gap-1 text-center leading-tight">
                      <div className="font-bold text-[#22c55e] truncate">{laneInstruction}</div>
                      <div className="font-bold text-cyan-300 truncate">{t.controlsGuide.holdTitle}</div>
                      <div className="font-bold text-amber-300 truncate">{t.controlsGuide.tapTitle}</div>
                    </div>
                    {gameMode === 'TRAINING' && (
                      <div className="mt-1 pt-1 border-t border-slate-800 text-[9px] text-slate-300 truncate">
                        <strong className="text-cyan-300">{STAT_LABELS[activeTrack.primaryStat]}</strong> +{' '}
                        <strong className="text-cyan-300">{STAT_LABELS[activeTrack.secondaryStat]}</strong>
                        {affinityActive && (
                          <span className="text-[#22c55e] font-bold ml-1">• XP x2!</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-700 px-2 py-0.5 w-fit">
                    <span className="text-[9px] font-mono text-slate-400 mr-0.5">
                      {t.graphics.label}:
                    </span>
                    {(['16bit', '32bit', '64bit'] as GraphicsTier[]).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => handleSelectGraphicsTier(tier)}
                        className={`px-1.5 py-0.5 font-pixel text-[8px] border cursor-pointer transition-colors ${
                          graphicsTier === tier
                            ? 'bg-[#22c55e] border-emerald-300 text-[#090d16]'
                            : 'bg-[#090d16] border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        {GRAPHICS_PRESETS[tier].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Right Column: Primary Action CTA + Quick Links */}
                <div className="col-span-5 flex flex-col justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={startRace}
                    className={`pixel-btn w-full border-2 px-3 py-2.5 font-pixel text-[10px] flex items-center justify-center gap-1.5 cursor-pointer ${
                      gameMode === 'RACE'
                        ? 'bg-[#22c55e] border-emerald-300 text-[#090d16] hover:bg-emerald-400'
                        : 'bg-[#9333ea] border-purple-300 text-white hover:bg-purple-600'
                    }`}
                  >
                    <Play className="h-3.5 w-3.5 fill-current shrink-0" />
                    <span className="truncate">
                      {gameMode === 'RACE' ? t.race.startRace : t.race.startTraining}
                    </span>
                  </button>
                  {(onOpenGarage || onOpenRanking) && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {onOpenGarage && (
                        <button
                          type="button"
                          onClick={onOpenGarage}
                          className="pixel-btn bg-slate-900 border border-slate-600 text-slate-200 px-2 py-1 text-[9px] truncate cursor-pointer"
                        >
                          {t.finishBridge.goToGarage}
                        </button>
                      )}
                      {onOpenRanking && (
                        <button
                          type="button"
                          onClick={onOpenRanking}
                          className="pixel-btn bg-slate-900 border border-slate-600 text-slate-200 px-2 py-1 text-[9px] truncate cursor-pointer"
                        >
                          {t.finishBridge.viewRanking}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 max-h-full bg-[#090d16]/85 flex flex-col overflow-y-auto p-2 sm:p-3 text-center">
              <div className="my-auto mx-auto flex flex-col items-center w-full max-w-lg py-1">
                <div className="flex items-center gap-1 bg-slate-900 p-1 border border-slate-700 mb-2 sm:mb-3">
                  <button
                    type="button"
                    onClick={() => onChangeGameMode('RACE')}
                    className={`px-2.5 sm:px-3 py-1 text-[10px] sm:text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                      gameMode === 'RACE'
                        ? 'bg-[#22c55e] text-[#090d16]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Timer className="h-3.5 w-3.5" /> {t.race.titleRace}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeGameMode('TRAINING')}
                    className={`px-2.5 sm:px-3 py-1 text-[10px] sm:text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                      gameMode === 'TRAINING'
                        ? 'bg-[#9333ea] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Dumbbell className="h-3.5 w-3.5" /> {t.race.titleTraining}
                  </button>
                </div>

                <div className="font-pixel text-xs sm:text-base text-[#22c55e] mb-1.5">
                  {t.race.ready} • {activeTrack.name.toUpperCase()}
                </div>

                {/* Pre-Race Quick Controls Card */}
                <div className="mb-2 sm:mb-3 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-slate-900/90 border border-slate-700 w-full max-w-lg text-[10px] sm:text-[11px]">
                  {isMobileOrTouch ? (
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div>
                        <div className="font-bold text-[#22c55e]">{laneInstruction}</div>
                        <div className="text-[10px] text-slate-300">{t.controlsGuide.swipeDesc}</div>
                      </div>
                      <div>
                        <div className="font-bold text-cyan-300">{t.controlsGuide.holdTitle}</div>
                        <div className="text-[10px] text-slate-300">{t.controlsGuide.holdDesc}</div>
                      </div>
                      <div>
                        <div className="font-bold text-amber-300">{t.controlsGuide.tapTitle}</div>
                        <div className="text-[10px] text-slate-300">{t.controlsGuide.tapDesc}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="font-mono font-bold text-slate-200">
                      {t.controlsGuide.desktopLine}
                    </div>
                  )}
                  {gameMode === 'TRAINING' && (
                    <div className="mt-1 pt-1 border-t border-slate-800 text-[10px] text-slate-300">
                      <strong className="text-cyan-300">{STAT_LABELS[activeTrack.primaryStat]}</strong> +{' '}
                      <strong className="text-cyan-300">{STAT_LABELS[activeTrack.secondaryStat]}</strong>
                      {affinityActive && (
                        <span className="text-[#22c55e] font-bold ml-1.5">
                          • XP x2 Affinity!
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 mb-2 sm:mb-3 bg-slate-900/90 border border-slate-700 px-2 py-1">
                  <span className="text-[10px] font-mono text-slate-400 mr-1">
                    {t.graphics.label}:
                  </span>
                  {(['16bit', '32bit', '64bit'] as GraphicsTier[]).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => handleSelectGraphicsTier(tier)}
                      className={`px-2 py-0.5 font-pixel text-[9px] border cursor-pointer transition-colors ${
                        graphicsTier === tier
                          ? 'bg-[#22c55e] border-emerald-300 text-[#090d16]'
                          : 'bg-[#090d16] border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      {GRAPHICS_PRESETS[tier].label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={startRace}
                  className={`pixel-btn border-2 px-5 sm:px-6 py-2 sm:py-3 font-pixel text-[11px] sm:text-xs flex items-center gap-2 cursor-pointer ${
                    gameMode === 'RACE'
                      ? 'bg-[#22c55e] border-emerald-300 text-[#090d16] hover:bg-emerald-400'
                      : 'bg-[#9333ea] border-purple-300 text-white hover:bg-purple-600'
                  }`}
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {gameMode === 'RACE' ? t.race.startRace : t.race.startTraining}
                  </span>
                </button>
              </div>
            </div>
          )
        )}

        {/* PvP 1v1 Result Overlay */}
        {raceStatus === 'FINISHED' && pvpMatch && lastResult && !awaitingRotation && (
          isMobileLandscape ? (
            <div
              data-landscape-card="pvp-finish"
              style={{
                paddingLeft: 'max(12px, env(safe-area-inset-left))',
                paddingRight: 'max(12px, env(safe-area-inset-right))',
              }}
              className="absolute inset-0 max-h-full bg-[#090d16]/95 flex items-start justify-center overflow-y-auto pt-2 pb-[76px]"
            >
              <div className="w-full max-w-[680px] border-2 border-purple-500/70 bg-[#090d16]/95 p-2.5 shadow-[4px_4px_0px_#020617] grid grid-cols-12 gap-2.5 items-center text-left">
                {/* Left Column: Match Result & Wager Info */}
                <div className="col-span-7 space-y-1.5 min-w-0">
                  <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#22c55e]">
                    <Swords className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">
                      {lastResult.score >= pvpRivalScore.score ? t.race.pvpWon : t.race.pvpLost}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-900/90 border border-slate-700 px-2.5 py-1.5">
                    <div>
                      <div className="text-slate-400 text-[9px]">{t.race.you} ({lastResult.distanceM}m)</div>
                      <div className="font-bold text-[#22c55e]">{lastResult.score} PTS</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[9px]">{t.race.rival} ({pvpRivalScore.distanceM}m)</div>
                      <div className="font-bold text-purple-300">{pvpRivalScore.score} PTS</div>
                    </div>
                  </div>

                  <div className="text-[9px] text-slate-400 truncate">
                    {t.race.signatures} · Host {pvpMatch.rules.hostSignature ? '✅' : '—'} • {t.race.rival}{' '}
                    {pvpMatch.rules.guestSignature ? '✅' : '—'}
                  </div>

                  {isPracticePvp ? (
                    <div className="px-2 py-1 border border-slate-600 bg-slate-900/90 text-[10px] text-slate-300 line-clamp-2">
                      🤖 <strong>{t.race.practiceModeTitle}</strong> — {t.race.practiceModeDesc}
                    </div>
                  ) : (
                    pvpMatch.rules.wagerMode === 'wager' &&
                    (pvpMatch.rules.wagerToken || pvpMatch.rules.wagerTokenMint) && (
                      <div className="px-2 py-1 border border-amber-400/50 bg-amber-400/10 text-[10px] text-amber-200 space-y-0.5">
                        <div className="truncate">
                          {t.race.wager}{' '}
                          <strong>
                            {pvpMatch.rules.wagerAmount}{' '}
                            {pvpMatch.rules.wagerTokenSymbol ||
                              pvpMatch.rules.wagerToken?.symbol ||
                              'SOL'}
                          </strong>
                        </div>
                        {settleStatus && (
                          <div className="text-cyan-300 font-bold text-[9px] animate-pulse truncate">
                            ⏳ {settleStatus}
                          </div>
                        )}
                        {settledTxSig && (
                          <div className="text-[#22c55e] flex flex-wrap items-center gap-2 text-[9px]">
                            <span>✅ {t.race.paid} 95%/5%</span>
                            <a
                              href={`https://solscan.io/tx/${settledTxSig}${
                                network === 'devnet' ? '?cluster=devnet' : ''
                              }`}
                              target="_blank"
                              rel="noreferrer"
                              className="underline text-cyan-300"
                            >
                              TX ↗
                            </a>
                            <a
                              href={`https://solscan.io/account/${TREASURY_WALLET}${
                                network === 'devnet' ? '?cluster=devnet' : ''
                              }`}
                              target="_blank"
                              rel="noreferrer"
                              className="underline text-amber-300"
                            >
                              Treasury ↗
                            </a>
                          </div>
                        )}
                        {settleError && (
                          <div className="text-rose-400 font-bold text-[9px] break-words">{settleError}</div>
                        )}
                      </div>
                    )
                  )}
                </div>

                {/* Right Column: Action Buttons */}
                <div className="col-span-5 flex flex-col justify-center gap-1.5">
                  {!isPracticePvp &&
                    pvpMatch.rules.wagerMode === 'wager' &&
                    (pvpMatch.rules.wagerToken || pvpMatch.rules.wagerTokenMint) &&
                    lastResult.score < pvpRivalScore.score &&
                    !settledTxSig && (
                      <button
                        type="button"
                        disabled={settlingTx}
                        onClick={() => void handleSettleWager()}
                        className={`pixel-btn w-full border-2 px-3 py-2 font-pixel text-[9px] flex items-center justify-center gap-1.5 cursor-pointer ${
                          settleError
                            ? 'bg-rose-500 border-rose-300 text-white'
                            : 'bg-amber-400 border-amber-200 text-[#090d16]'
                        }`}
                      >
                        <Coins className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {settlingTx
                            ? settleStatus || t.race.signing
                            : settleError
                            ? t.race.retryPayment
                            : `${t.race.payWager} (${pvpMatch.rules.wagerAmount} ${
                                pvpMatch.rules.wagerTokenSymbol ||
                                pvpMatch.rules.wagerToken?.symbol ||
                                'SOL'
                              })`}
                        </span>
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={onExitPvp}
                    className="pixel-btn w-full bg-[#9333ea] border-2 border-purple-400 text-white px-3 py-2 font-pixel text-[10px] cursor-pointer"
                  >
                    {t.race.exitPvp}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 max-h-full bg-[#090d16]/95 flex flex-col overflow-y-auto p-2 sm:p-3 text-center">
              <div className="my-auto mx-auto flex flex-col items-center w-full max-w-lg py-1">
                <div className="flex items-center gap-2 font-pixel text-xs sm:text-base text-[#22c55e] mb-1.5 sm:mb-2">
                  <Swords className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400" />
                  <span>
                    {lastResult.score >= pvpRivalScore.score
                      ? t.race.pvpWon
                      : t.race.pvpLost}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 my-1.5 sm:my-2 text-xs bg-slate-900/90 border border-slate-700 px-4 py-2">
                  <div>
                    <div className="text-slate-400 text-[10px]">{t.race.you} ({lastResult.distanceM}m)</div>
                    <div className="font-bold text-[#22c55e]">{lastResult.score} PTS</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px]">{t.race.rival} ({pvpRivalScore.distanceM}m)</div>
                    <div className="font-bold text-purple-300">{pvpRivalScore.score} PTS</div>
                  </div>
                </div>

                <div className="text-[10px] text-slate-400 mb-1.5 sm:mb-2">
                  {t.race.signatures} · Host {pvpMatch.rules.hostSignature ? '✅' : '—'} • {t.race.rival}{' '}
                  {pvpMatch.rules.guestSignature ? '✅' : '—'}
                </div>

                {isPracticePvp ? (
                  <div className="mb-1.5 sm:mb-2 px-3 py-1.5 border border-slate-600 bg-slate-900/90 text-[11px] text-slate-300">
                    🤖 <strong>{t.race.practiceModeTitle}</strong> — {t.race.practiceModeDesc}
                  </div>
                ) : (
                  pvpMatch.rules.wagerMode === 'wager' &&
                  (pvpMatch.rules.wagerToken || pvpMatch.rules.wagerTokenMint) && (
                    <div className="mb-1.5 sm:mb-2 px-3 py-1.5 border border-amber-400/50 bg-amber-400/10 text-[11px] text-amber-200 space-y-1">
                      <div>
                        {t.race.wager}{' '}
                        <strong>
                          {pvpMatch.rules.wagerAmount}{' '}
                          {pvpMatch.rules.wagerTokenSymbol ||
                            pvpMatch.rules.wagerToken?.symbol ||
                            'SOL'}
                        </strong>{' '}
                        <span className="text-[10px] text-slate-300">
                          (95% {t.race.winner} / 5% Treasury)
                        </span>
                      </div>
                      {settleStatus && (
                        <div className="text-cyan-300 font-bold text-[10px] animate-pulse">
                          ⏳ {settleStatus}
                        </div>
                      )}
                      {settledTxSig && (
                        <div className="text-[#22c55e] space-y-0.5 text-[10px]">
                          <div>
                            ✅ {t.race.paid} 95% / 5%{' '}
                            {settledAmounts
                              ? `${settledAmounts.winnerAmount.toFixed(4)} ${t.race.winner} + ${settledAmounts.feeAmount.toFixed(4)} fee`
                              : `${settledTxSig.slice(0, 10)}...`}
                          </div>
                          <div className="flex flex-wrap items-center justify-center gap-3">
                            <a
                              href={`https://solscan.io/tx/${settledTxSig}${
                                network === 'devnet' ? '?cluster=devnet' : ''
                              }`}
                              target="_blank"
                              rel="noreferrer"
                              className="underline text-cyan-300 hover:text-cyan-200"
                            >
                              TX 95% (Solscan) ↗
                            </a>
                            <a
                              href={`https://solscan.io/account/${TREASURY_WALLET}${
                                network === 'devnet' ? '?cluster=devnet' : ''
                              }`}
                              target="_blank"
                              rel="noreferrer"
                              className="underline text-amber-300 hover:text-amber-200"
                            >
                              Treasury 5% (Solscan) ↗
                            </a>
                          </div>
                        </div>
                      )}
                      {settleError && (
                        <div className="text-rose-400 font-bold mt-0.5">{settleError}</div>
                      )}
                    </div>
                  )
                )}

                <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                  {!isPracticePvp &&
                    pvpMatch.rules.wagerMode === 'wager' &&
                    (pvpMatch.rules.wagerToken || pvpMatch.rules.wagerTokenMint) &&
                    lastResult.score < pvpRivalScore.score &&
                    !settledTxSig && (
                      <button
                        type="button"
                        disabled={settlingTx}
                        onClick={() => void handleSettleWager()}
                        className={`pixel-btn border-2 px-4 py-2 font-pixel text-[10px] flex items-center gap-1.5 cursor-pointer ${
                          settleError
                            ? 'bg-rose-500 border-rose-300 text-white'
                            : 'bg-amber-400 border-amber-200 text-[#090d16]'
                        }`}
                      >
                        <Coins className="h-3.5 w-3.5" />
                        <span>
                          {settlingTx
                            ? settleStatus || t.race.signing
                            : settleError
                            ? t.race.retryPayment
                            : `${t.race.payWager} (${pvpMatch.rules.wagerAmount} ${
                                pvpMatch.rules.wagerTokenSymbol ||
                                pvpMatch.rules.wagerToken?.symbol ||
                                'SOL'
                              })`}
                        </span>
                      </button>
                    )}

                  <button
                    type="button"
                    onClick={onExitPvp}
                    className="pixel-btn bg-[#9333ea] border-2 border-purple-400 text-white px-5 py-2 font-pixel text-[11px] cursor-pointer"
                  >
                    {t.race.exitPvp}
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {raceStatus === 'FINISHED' && !pvpMatch && gameMode === 'RACE' && lastResult && !awaitingRotation && (
          isMobileLandscape ? (
            <div
              data-landscape-card="race-finish"
              style={{
                paddingLeft: 'max(12px, env(safe-area-inset-left))',
                paddingRight: 'max(12px, env(safe-area-inset-right))',
              }}
              className="absolute inset-0 max-h-full bg-[#090d16]/90 flex items-start justify-center overflow-y-auto pt-2 pb-[76px]"
            >
              <div className="w-full max-w-[680px] border-2 border-[#22c55e]/60 bg-[#090d16]/95 p-2.5 shadow-[4px_4px_0px_#020617] grid grid-cols-12 gap-2.5 items-center text-left">
                {/* Left Column: Rank, Stats & Earned Rewards */}
                <div className="col-span-7 space-y-1.5 min-w-0">
                  <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#22c55e]">
                    <Trophy className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">
                      {t.race.finishTitle} · {t.race.place} {lastResult.placement ?? 1}/3
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] bg-slate-900/90 border border-slate-700 px-2.5 py-1.5">
                    <div>
                      <div className="text-slate-400 text-[9px] truncate">{t.leaderboard.distance}</div>
                      <div className="font-bold text-white">{lastResult.distanceM} m</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[9px] truncate">{t.race.maxSpeed}</div>
                      <div className="font-bold text-cyan-400">{lastResult.maxSpeedKmh} km/h</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[9px] truncate">{t.leaderboard.score}</div>
                      <div className="font-bold text-[#22c55e]">{lastResult.score}</div>
                    </div>
                  </div>
                  <div className="text-[11px] text-emerald-300 font-bold flex flex-wrap items-center gap-x-3 gap-y-0.5">
                    <span>🪲 {hud.insectsCaught} {t.finishBridge.insectsEarned}</span>
                    {(lastResult.tokenChangePct ?? 0) >= 0 && (
                      <span className="text-pink-300">
                        🍬 +{raceCandies(lastResult.tokenChangePct)} {t.howToPlay.candiesName}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Column: Primary Action Buttons + Garage/Ranking */}
                <div className="col-span-5 flex flex-col justify-center gap-1.5">
                  {connected && signMessage && (
                    <button
                      type="button"
                      onClick={() => void handleSignRecord()}
                      disabled={signing || signedDone}
                      className={`pixel-btn w-full px-2.5 py-2 font-pixel text-[9px] border-2 flex items-center justify-center gap-1.5 cursor-pointer ${
                        signedDone
                          ? 'bg-[#22c55e]/20 border-[#22c55e] text-[#22c55e] cursor-default'
                          : 'bg-[#22c55e] border-emerald-300 text-[#090d16] hover:bg-emerald-400'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {signedDone
                          ? t.race.recordVerified
                          : signing
                          ? t.race.signing
                          : t.race.signRecord}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startRace}
                    className="pixel-btn w-full bg-[#9333ea] border-2 border-purple-400 text-white px-3 py-2 font-pixel text-[10px] flex items-center justify-center gap-1.5 hover:bg-purple-600 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.race.runAgain}</span>
                  </button>
                  {(onOpenGarage || onOpenRanking) && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {onOpenGarage && (
                        <button
                          type="button"
                          onClick={onOpenGarage}
                          className="pixel-btn bg-slate-900 border border-slate-600 text-slate-200 px-2 py-1 text-[9px] truncate cursor-pointer"
                        >
                          {t.finishBridge.goToGarage}
                        </button>
                      )}
                      {onOpenRanking && (
                        <button
                          type="button"
                          onClick={onOpenRanking}
                          className="pixel-btn bg-slate-900 border border-slate-600 text-slate-200 px-2 py-1 text-[9px] truncate cursor-pointer"
                        >
                          {t.finishBridge.viewRanking}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 max-h-full bg-[#090d16]/90 flex flex-col overflow-y-auto p-2 sm:p-3 text-center">
              <div className="my-auto mx-auto flex flex-col items-center w-full max-w-lg py-1">
                <div className="flex items-center gap-2 font-pixel text-xs sm:text-base text-[#22c55e] mb-1.5 sm:mb-2">
                  <Trophy className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400" />
                  <span>{t.race.finishTitle} · {t.race.place} {lastResult.placement ?? 1}/3</span>
                </div>
                <div className="grid grid-cols-3 gap-3 sm:gap-4 my-1.5 sm:my-2 text-xs bg-slate-900/90 border border-slate-700 px-4 sm:px-5 py-2 sm:py-3">
                  <div>
                    <div className="text-slate-400 text-[10px]">{t.leaderboard.distance}</div>
                    <div className="font-bold text-white">{lastResult.distanceM} m</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px]">{t.race.maxSpeed}</div>
                    <div className="font-bold text-cyan-400">{lastResult.maxSpeedKmh} km/h</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px]">{t.leaderboard.score}</div>
                    <div className="font-bold text-[#22c55e]">{lastResult.score}</div>
                  </div>
                </div>
                <div className="text-xs text-emerald-300 font-bold mt-1">
                  🪲 {hud.insectsCaught} {t.finishBridge.insectsEarned}
                  {(lastResult.tokenChangePct ?? 0) >= 0 && (
                    <span className="ml-3 text-pink-300">🍬 +{raceCandies(lastResult.tokenChangePct)} {t.howToPlay.candiesName}</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-1.5 sm:mt-2">
                  {onOpenGarage && (
                    <button type="button" onClick={onOpenGarage} className="pixel-btn bg-slate-900 border border-slate-600 text-slate-200 px-3 py-1.5 sm:py-2 text-[10px] cursor-pointer">
                      {t.finishBridge.goToGarage}
                    </button>
                  )}
                  {onOpenRanking && (
                    <button type="button" onClick={onOpenRanking} className="pixel-btn bg-slate-900 border border-slate-600 text-slate-200 px-3 py-1.5 sm:py-2 text-[10px] cursor-pointer">
                      {t.finishBridge.viewRanking}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-1.5 sm:mt-2">
                  {connected && signMessage && (
                    <button
                      type="button"
                      onClick={() => void handleSignRecord()}
                      disabled={signing || signedDone}
                      className={`pixel-btn px-3.5 sm:px-4 py-2 sm:py-2.5 font-pixel text-[10px] sm:text-[11px] border-2 flex items-center gap-2 cursor-pointer ${
                        signedDone
                          ? 'bg-[#22c55e]/20 border-[#22c55e] text-[#22c55e] cursor-default'
                          : 'bg-[#22c55e] border-emerald-300 text-[#090d16] hover:bg-emerald-400'
                      }`}
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>
                        {signedDone
                          ? t.race.recordVerified
                          : signing
                          ? t.race.signing
                          : t.race.signRecord}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startRace}
                    className="pixel-btn bg-[#9333ea] border-2 border-purple-400 text-white px-4 sm:px-5 py-2 sm:py-2.5 font-pixel text-[11px] sm:text-xs flex items-center gap-2 hover:bg-purple-600 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" /> {t.race.runAgain}
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {raceStatus === 'FINISHED' && !pvpMatch && gameMode === 'TRAINING' && lastTrainingResult && !awaitingRotation && (
          isMobileLandscape ? (
            <div
              data-landscape-card="training-finish"
              style={{
                paddingLeft: 'max(12px, env(safe-area-inset-left))',
                paddingRight: 'max(12px, env(safe-area-inset-right))',
              }}
              className="absolute inset-0 max-h-full bg-[#090d16]/90 flex items-start justify-center overflow-y-auto pt-2 pb-[76px]"
            >
              <div className="w-full max-w-[680px] border-2 border-purple-500/70 bg-[#090d16]/95 p-2.5 shadow-[4px_4px_0px_#020617] grid grid-cols-12 gap-2.5 items-center text-left">
                {/* Left Column: Training XP & Stat Gains */}
                <div className="col-span-7 space-y-1.5 min-w-0">
                  <div className="flex items-center gap-1.5 font-pixel text-[10px] text-[#22c55e]">
                    <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">{t.race.trainingDone}</span>
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {gecko.name} · <strong className="text-[#22c55e]">LV.{lastTrainingResult.newLevel}</strong> •{' '}
                    +{lastTrainingResult.xpGained} XP{' '}
                    {lastTrainingResult.hasAffinityBonus && (
                      <span className="text-amber-300 font-bold">(XP x2!)</span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-[10px] bg-slate-900/90 border border-slate-700 px-2 py-1.5 text-center">
                    {(['topSpeed', 'nitroRegen', 'handling', 'itemLuck'] as TrainableStatKey[]).map(
                      (key) => (
                        <div key={key}>
                          <div className="text-slate-400 text-[9px] truncate">{STAT_LABELS[key]}</div>
                          <div
                            className={`font-bold ${
                              lastTrainingResult.statGains[key] > 0
                                ? 'text-[#22c55e]'
                                : 'text-slate-500'
                            }`}
                          >
                            +{lastTrainingResult.statGains[key]}
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>

                {/* Right Column: Action Buttons */}
                <div className="col-span-5 flex flex-col justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={startRace}
                    className="pixel-btn w-full bg-[#9333ea] border-2 border-purple-400 text-white px-3 py-2 font-pixel text-[9px] flex items-center justify-center gap-1.5 hover:bg-purple-600 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.race.trainAgain}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeGameMode('RACE')}
                    className="pixel-btn w-full bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-3 py-2 font-pixel text-[9px] flex items-center justify-center gap-1.5 hover:bg-emerald-400 cursor-pointer"
                  >
                    <Timer className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.race.raceNow} (1:00)</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 max-h-full bg-[#090d16]/90 flex flex-col overflow-y-auto p-2 sm:p-3 text-center">
              <div className="my-auto mx-auto flex flex-col items-center w-full max-w-lg py-1">
                <div className="flex items-center gap-2 font-pixel text-xs sm:text-base text-[#22c55e] mb-1.5 sm:mb-2">
                  <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400" />
                  <span>{t.race.trainingDone}</span>
                </div>
                <div className="text-xs text-slate-300 mb-1.5 sm:mb-2">
                  {gecko.name} · <strong className="text-[#22c55e]">LV.{lastTrainingResult.newLevel}</strong> •{' '}
                  +{lastTrainingResult.xpGained} XP{' '}
                  {lastTrainingResult.hasAffinityBonus && (
                    <span className="text-amber-300 font-bold">(XP x2 Affinity!)</span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-1.5 sm:my-2 text-xs bg-slate-900/90 border border-slate-700 px-4 py-2">
                  {(['topSpeed', 'nitroRegen', 'handling', 'itemLuck'] as TrainableStatKey[]).map(
                    (key) => (
                      <div key={key}>
                        <div className="text-slate-400 text-[10px]">{STAT_LABELS[key]}</div>
                        <div
                          className={`font-bold ${
                            lastTrainingResult.statGains[key] > 0
                              ? 'text-[#22c55e]'
                              : 'text-slate-500'
                          }`}
                        >
                          +{lastTrainingResult.statGains[key]}
                        </div>
                      </div>
                    )
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-1.5 sm:mt-2">
                  <button
                    type="button"
                    onClick={startRace}
                    className="pixel-btn bg-[#9333ea] border-2 border-purple-400 text-white px-4 py-2 font-pixel text-[10px] sm:text-[11px] flex items-center gap-2 hover:bg-purple-600 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> {t.race.trainAgain}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeGameMode('RACE')}
                    className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-4 py-2 font-pixel text-[10px] sm:text-[11px] flex items-center gap-2 hover:bg-emerald-400 cursor-pointer"
                  >
                    <Timer className="h-3.5 w-3.5" /> {t.race.raceNow} (1:00)
                  </button>
                </div>
              </div>
            </div>
          )
        )}
      </div>

      {/* Spectator Mode Live Standings OR Portrait Touch Controls / Desktop Shortcut Bar */}
      {isSpectator ? (
        <div className={isMobileLandscapeFocus ? 'hidden' : 'mt-3 p-3 border-2 border-cyan-400 bg-[#090d16] space-y-2'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-cyan-300 font-pixel text-[11px]">
              <Eye className="h-4 w-4 animate-pulse" />
              <span>{t.spectator.liveBanner}</span>
            </div>
            <span className="text-[10px] text-slate-400">{t.spectator.controlsHidden}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {spectatorStandings.map((racer, idx) => (
              <div
                key={racer.id}
                className="p-2 border border-slate-700 bg-slate-900/90 flex items-center justify-between text-xs"
              >
                <span className="font-bold text-[#22c55e] truncate">
                  {idx + 1}° {racer.name}
                </span>
                <span className="font-mono text-cyan-300 text-[11px]">
                  {racer.distanceM}m
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {showTouchControls && !isMobileLandscape && (
            <div
              data-race-controls="portrait"
              onContextMenu={event => event.preventDefault()}
              style={{
                paddingLeft: 'env(safe-area-inset-left)',
                paddingRight: 'env(safe-area-inset-right)',
                paddingBottom: 'env(safe-area-inset-bottom)',
              }}
              className="race-touch grid grid-cols-2 gap-2 mt-2 shrink-0 text-sm font-bold"
            >
              {buttonsMode && ([-1, 1] as const).map(direction => (
                <button
                  key={direction}
                  type="button"
                  disabled={raceStatus !== 'RACING'}
                  onContextMenu={event => event.preventDefault()}
                  className="select-none no-touch-callout border-2 border-slate-500 bg-slate-900 active:bg-slate-700 disabled:opacity-50"
                  onClick={() => moveLane(direction)}
                >
                  {direction === -1 ? '▲ ' + t.race.laneUp : '▼ ' + t.race.laneDown}
                </button>
              ))}
              {(() => {
                const k = itemKindStyle(rouletteIcon && !heldItem ? null : heldItem);
                const spinning = rouletteLabel !== null;
                return (
                  <button
                    type="button"
                    disabled={raceStatus !== 'RACING' || !heldItem}
                    onContextMenu={event => event.preventDefault()}
                    onClick={activateHeldItem}
                    style={{
                      borderColor: spinning ? '#fbbf24' : heldItem ? k.color : '#f59e0b',
                    }}
                    className={`select-none no-touch-callout border-2 bg-amber-950 text-amber-200 active:bg-amber-800 disabled:opacity-60 flex items-center justify-center gap-1.5 ${
                      spinning ? 'animate-pulse' : ''
                    } ${rouletteLanded ? 'animate-bounce' : ''}`}
                  >
                    <span>
                      {spinning ? rouletteIcon ?? '?' : heldItem ? heldItem.icon ?? '📦' : '[?]'}
                    </span>
                    <span>{t.mobileFlow.objectBtn}</span>
                  </button>
                );
              })()}
              <button
                type="button"
                disabled={!nitroAllowed || raceStatus !== 'RACING'}
                onContextMenu={event => event.preventDefault()}
                className="select-none no-touch-callout border-2 border-cyan-400 bg-cyan-950 text-cyan-200 active:bg-cyan-800 disabled:opacity-50"
                onPointerDown={event => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  activateNitro(true);
                }}
                onPointerUp={() => activateNitro(false)}
                onLostPointerCapture={() => activateNitro(false)}
                onPointerCancel={() => activateNitro(false)}
              >
                {t.race.nitroBtn} · {hud.nitro}%
              </button>
            </div>
          )}

          {/* Desktop Compact Keyboard Shortcut Bar (always hidden on touch/mobile viewports) */}
          <div data-race-controls className={`${isMobileOrTouch ? 'hidden' : 'hidden md:flex'} items-center justify-between gap-3 mt-1 px-3 py-1 bg-[#090d16] border border-slate-800 text-[11px] shrink-0`}>
            <div className="flex items-center gap-3 text-slate-300">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-[10px] font-mono text-white">
                  ▲ / W
                </kbd>
                <span>{t.race.laneUp}</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-[10px] font-mono text-white">
                  ▼ / S
                </kbd>
                <span>{t.race.laneDown}</span>
              </span>
              <span className="flex items-center gap-1 text-purple-300">
                <kbd className="px-1.5 py-0.5 bg-[#9333ea]/30 border border-purple-500 text-[10px] font-mono text-purple-200">
                  SHIFT
                </kbd>
                <span>{t.race.nitroBtn}</span>
              </span>
              <button
                type="button"
                onClick={activateHeldItem}
                disabled={raceStatus !== 'RACING' || !heldItem}
                style={heldItem && raceStatus === 'RACING' ? { backgroundColor: itemKindStyle(heldItem).color, borderColor: itemKindStyle(heldItem).color } : undefined}
                className={`flex items-center gap-1 px-2 py-0.5 border text-[10px] font-mono transition-colors ${
                  heldItem && raceStatus === 'RACING'
                    ? 'text-[#090d16] font-bold cursor-pointer'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                <span>[E / ENTER]</span>
                <span>{heldItem ? (() => { const kd = itemKindStyle(heldItem).kind; return kd === 'aim' ? t.roulette.aimBtn : kd === 'drop' ? t.roulette.dropBtn : t.roulette.activateBtn; })() : t.race.useItem}</span>
              </button>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
              <span>{GRAPHICS_PRESETS[graphicsTier].label}</span>
              <span>•</span>
              {showFps && <span>{fps} FPS</span>}
            </div>
          </div>
        </>
      )}

    </section>
      {/* Secondary ranking sits outside the height-constrained cockpit. */}
      <div className={isMobileFocus || isExpanded ? 'hidden' : 'lg:hidden mt-4 pt-3 border-t border-slate-800'}>
        <div className="flex items-center gap-2 mb-2">
          <Trophy className="h-4 w-4 text-amber-400" />
          <h3 className="font-pixel text-[11px] text-white">LEADERBOARD (60s RUN)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[10px] text-slate-400 border-b border-slate-800">
                <th className="py-1.5 pr-3">#</th>
                <th className="py-1.5 pr-3">JUGADOR</th>
                <th className="py-1.5 pr-3">GECKO</th>
                <th className="py-1.5 pr-3">TIERRA</th>
                <th className="py-1.5 pr-3">TOKEN</th>
                <th className="py-1.5 pr-3">{t.leaderboard.distance}</th>
                <th className="py-1.5 text-right">{t.leaderboard.score}</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.slice(0, 6).map((entry, idx) => (
                <tr key={entry.id} className="border-b border-slate-800/60">
                  <td className="py-1.5 pr-3 font-bold text-[#22c55e]">{idx + 1}</td>
                  <td className="py-1.5 pr-3 font-semibold text-white">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span>{entry.player}</span>
                      {entry.verified && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 bg-[#22c55e]/20 border border-[#22c55e] text-[#22c55e]">
                          VERIFIED WALLET
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-1.5 pr-3 text-slate-300">{entry.geckoName}</td>
                  <td className="py-1.5 pr-3 text-slate-400">{entry.trackName}</td>
                  <td className="py-1.5 pr-3 text-purple-300">{entry.tokenSymbol}</td>
                  <td className="py-1.5 pr-3 font-mono">
                    {entry.distanceM ? `${entry.distanceM}m` : formatElapsedMmSs(entry.timeMs)}
                  </td>
                  <td className="py-1.5 text-right font-bold text-[#22c55e]">{entry.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
