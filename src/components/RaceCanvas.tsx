import React, { useEffect, useRef, useState, useCallback } from 'react';
import type {
  GameMode,
  Gecko,
  GeckoStats,
  GeckoTrainingProgress,
  LeaderboardEntry,
  RaceResult,
  Track,
  TrainableStatKey,
  TrainingSessionResult,
} from '../types/game';
import {
  computeRaceModifiers,
  formatClockMmSs,
  formatElapsedMmSs,
  hasLandAffinity,
} from '../utils/physics';
import { drawPixelGecko } from '../utils/geckoRenderer';
import { STAT_LABELS, TRACKS } from '../data/gameData';
import { useWallet } from '@solana/wallet-adapter-react';
import {
  Play,
  RotateCcw,
  Zap,
  ChevronUp,
  ChevronDown,
  Trophy,
  Gauge,
  ShieldCheck,
  Timer,
  Dumbbell,
  Square,
  Sparkles,
} from 'lucide-react';

interface RaceCanvasProps {
  gecko: Gecko;
  effectiveStats: GeckoStats;
  track: Track;
  gameMode: GameMode;
  onChangeGameMode: (mode: GameMode) => void;
  trainingProgress: GeckoTrainingProgress;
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
  onVerifyRecord: (result: RaceResult, walletAddress: string, signature: string) => void;
}

interface Obstacle {
  x: number;
  lane: number;
  type: 'oil' | 'rock' | 'cone' | 'crystal' | 'puddle' | 'turbo' | 'candy_orb';
  hit?: boolean;
}

interface CandyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

const RACE_DURATION_MS = 60_000; // 01:00 countdown
const CANVAS_W = 860;
const CANVAS_H = 300;
const LANE_Y = [98, 168, 238];

export const RaceCanvas: React.FC<RaceCanvasProps> = ({
  gecko,
  effectiveStats,
  track,
  gameMode,
  onChangeGameMode,
  trainingProgress,
  tokenSymbol,
  tokenChange1hPct,
  sugarRushActive,
  streakDay,
  leaderboard,
  onRaceComplete,
  onTrainingComplete,
  onVerifyRecord,
}) => {
  const { connected, publicKey, signMessage } = useWallet();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [raceStatus, setRaceStatus] = useState<'IDLE' | 'RACING' | 'FINISHED'>('IDLE');
  const [hud, setHud] = useState({
    elapsedMs: 0,
    remainingMs: RACE_DURATION_MS,
    distanceM: 0,
    speedKmh: 0,
    nitro: 100,
    sessionXp: 0,
  });
  const [lastResult, setLastResult] = useState<RaceResult | null>(null);
  const [lastTrainingResult, setLastTrainingResult] = useState<TrainingSessionResult | null>(null);
  const [signing, setSigning] = useState(false);
  const [signedDone, setSignedDone] = useState(false);

  const affinityActive = hasLandAffinity(gecko, track);

  const modifiers = computeRaceModifiers({
    gecko,
    effectiveStats,
    track,
    tokenChange1hPct,
    sugarRushActive,
    streakDay,
  });

  // Mutable game state in ref for 60fps loop
  const stateRef = useRef({
    lane: 1,
    y: LANE_Y[1],
    nitro: 100,
    isNitro: false,
    distanceM: 0,
    elapsedMs: 0,
    maxSpeedKmh: 0,
    obstaclesHit: 0,
    turboPadsHit: 0,
    orbsCollected: 0,
    slowTimer: 0,
    turboTimer: 0,
    roadOffset: 0,
    bgOffset: 0,
    animFrame: 0,
    obstacles: [] as Obstacle[],
    particles: [] as CandyParticle[],
    spawnTimer: 0,
    finishedTriggered: false,
  });

  const trackImagesRef = useRef<Record<string, HTMLImageElement>>({});

  useEffect(() => {
    TRACKS.forEach((t) => {
      if (!trackImagesRef.current[t.id]) {
        const img = new Image();
        img.src = t.bgImage;
        trackImagesRef.current[t.id] = img;
      }
    });
  }, []);

  // Reset to IDLE if user switches gameMode when not actively racing
  useEffect(() => {
    if (raceStatus === 'FINISHED') {
      setRaceStatus('IDLE');
      setLastResult(null);
      setLastTrainingResult(null);
    }
    setHud((prev) => ({
      ...prev,
      elapsedMs: 0,
      remainingMs: RACE_DURATION_MS,
      distanceM: 0,
      sessionXp: 0,
    }));
  }, [gameMode, track.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const moveLane = useCallback((delta: -1 | 1) => {
    const st = stateRef.current;
    st.lane = Math.max(0, Math.min(2, st.lane + delta));
  }, []);

  const activateNitro = useCallback((active: boolean) => {
    stateRef.current.isNitro = active;
  }, []);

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

  const startRace = useCallback(() => {
    stateRef.current = {
      lane: 1,
      y: LANE_Y[1],
      nitro: 100,
      isNitro: false,
      distanceM: 0,
      elapsedMs: 0,
      maxSpeedKmh: 0,
      obstaclesHit: 0,
      turboPadsHit: 0,
      orbsCollected: 0,
      slowTimer: 0,
      turboTimer: 0,
      roadOffset: 0,
      bgOffset: 0,
      animFrame: 0,
      obstacles: [],
      particles: [],
      spawnTimer: 0,
      finishedTriggered: false,
    };
    setLastResult(null);
    setLastTrainingResult(null);
    setSignedDone(false);
    setHud({
      elapsedMs: 0,
      remainingMs: RACE_DURATION_MS,
      distanceM: 0,
      speedKmh: 0,
      nitro: 100,
      sessionXp: 0,
    });
    setRaceStatus('RACING');
  }, []);

  const finishTrainingSession = useCallback(() => {
    if (raceStatus !== 'RACING' || gameMode !== 'TRAINING') return;
    const st = stateRef.current;
    if (st.finishedTriggered) return;
    st.finishedTriggered = true;
    st.isNitro = false;

    const xpGained = computeSessionXp(
      st.distanceM,
      st.turboPadsHit,
      st.orbsCollected,
      st.elapsedMs
    );

    // Accelerated stat gains based on XP and Land affinity (x2)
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
      // User cancelled or wallet rejected signature
    } finally {
      setSigning(false);
    }
  };

  // Keyboard controls: ArrowUp/ArrowDown (or W/S) for lanes, ShiftLeft/ShiftRight for Nitro
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (raceStatus !== 'RACING') return;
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
    const onBlur = () => {
      activateNitro(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [raceStatus, moveLane, activateNitro]);

  // Main 60 FPS Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const candyColors = ['#22c55e', '#9333ea', '#facc15', '#ec4899', '#38bdf8'];

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const st = stateRef.current;

      // Update physics if RACING
      if (raceStatus === 'RACING' && !st.finishedTriggered) {
        st.elapsedMs += dt * 1000;
        st.animFrame += dt * 24;

        // Nitro logic
        const usingNitro = st.isNitro && st.nitro > 1;
        if (usingNitro) {
          const drainRate = gecko.id === 'bangkok_tokay' ? 28 : 34;
          st.nitro = Math.max(0, st.nitro - drainRate * dt);
        } else {
          st.nitro = Math.min(
            100,
            st.nitro + 12 * modifiers.nitroRechargeMultiplier * dt
          );
        }

        if (st.slowTimer > 0) st.slowTimer = Math.max(0, st.slowTimer - dt);
        if (st.turboTimer > 0) st.turboTimer = Math.max(0, st.turboTimer - dt);

        // Speed calculation (meters per second)
        let baseMps = 48 * modifiers.speedMultiplier;
        if (usingNitro) baseMps *= 1.42;
        if (st.turboTimer > 0) baseMps *= 1.3;
        if (st.slowTimer > 0) baseMps *= 0.55;

        const speedKmh = Math.round(baseMps * 3.6);
        if (speedKmh > st.maxSpeedKmh) st.maxSpeedKmh = speedKmh;

        st.distanceM += baseMps * dt;
        st.roadOffset = (st.roadOffset + baseMps * 7 * dt) % 64;
        st.bgOffset = (st.bgOffset + baseMps * 2.5 * dt) % CANVAS_W;

        // Smooth lane interpolation
        const targetY = LANE_Y[st.lane];
        const laneLerp =
          (10 + effectiveStats.handling * 0.08) / track.laneDriftMultiplier;
        st.y += (targetY - st.y) * Math.min(1, laneLerp * dt);

        // Spawn obstacles, turbo pads & item-luck candy orbs
        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          st.spawnTimer = 0.52 + Math.random() * 0.52;
          const lane = Math.floor(Math.random() * 3);
          const roll = Math.random();
          const turboThreshold = 0.2 * track.turboFrequency;
          const orbThreshold = turboThreshold + 0.16 * modifiers.itemLuckMultiplier;

          const obsType: Obstacle['type'] =
            roll < turboThreshold
              ? 'turbo'
              : roll < orbThreshold
              ? 'candy_orb'
              : track.obstacleTypes[
                  Math.floor(Math.random() * track.obstacleTypes.length)
                ];
          st.obstacles.push({ x: CANVAS_W + 40, lane, type: obsType });
        }

        // Move obstacles & check collisions
        const px = 115;
        for (const obs of st.obstacles) {
          obs.x -= baseMps * 7 * dt;
          if (
            !obs.hit &&
            Math.abs(obs.x - px) < 30 &&
            Math.abs(LANE_Y[obs.lane] - st.y) < 26
          ) {
            obs.hit = true;
            if (obs.type === 'turbo') {
              st.turboTimer = 1.4;
              st.nitro = Math.min(100, st.nitro + 25);
              st.turboPadsHit += 1;
            } else if (obs.type === 'candy_orb') {
              st.nitro = Math.min(100, st.nitro + 18);
              st.orbsCollected += 1;
            } else {
              st.slowTimer = 1.0;
              st.obstaclesHit += 1;
            }
          }
        }
        st.obstacles = st.obstacles.filter((o) => o.x > -60 && !o.hit);

        // Sugar Rush candy trail particles
        if (sugarRushActive && Math.random() < 0.75) {
          st.particles.push({
            x: px - 22,
            y: st.y + (Math.random() * 14 - 7),
            vx: -120 - Math.random() * 80,
            vy: Math.random() * 30 - 15,
            color: candyColors[Math.floor(Math.random() * candyColors.length)],
            life: 0.65,
          });
        }
        for (const pt of st.particles) {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
        }
        st.particles = st.particles.filter((p) => p.life > 0);

        const remainingMs = Math.max(0, RACE_DURATION_MS - st.elapsedMs);
        const sessionXp =
          gameMode === 'TRAINING'
            ? computeSessionXp(
                st.distanceM,
                st.turboPadsHit,
                st.orbsCollected,
                st.elapsedMs
              )
            : 0;

        setHud({
          elapsedMs: st.elapsedMs,
          remainingMs,
          distanceM: Math.floor(st.distanceM),
          speedKmh,
          nitro: Math.round(st.nitro),
          sessionXp,
        });

        // In RACE mode, automatically finish when 01:00 countdown reaches 00:00
        if (gameMode === 'RACE' && remainingMs <= 0) {
          st.finishedTriggered = true;
          st.isNitro = false;
          const rawScore = Math.max(
            500,
            Math.round(
              st.distanceM * 1.15 +
                st.turboPadsHit * 180 +
                st.orbsCollected * 140 -
                st.obstaclesHit * 180 +
                (sugarRushActive ? 400 : 0)
            )
          );
          const score = Math.round(rawScore * modifiers.degenScoreMultiplier);
          const result: RaceResult = {
            timeMs: RACE_DURATION_MS,
            distanceM: Math.floor(st.distanceM),
            maxSpeedKmh: st.maxSpeedKmh,
            obstaclesHit: st.obstaclesHit,
            turboPadsHit: st.turboPadsHit,
            geckoId: gecko.id,
            trackId: track.id,
            tokenSymbol,
            tokenChangePct: tokenChange1hPct,
            sugarRushUsed: sugarRushActive,
            score,
          };
          setLastResult(result);
          setRaceStatus('FINISHED');
          onRaceComplete(result);
        }
      }

      // --- RENDER ---
      ctx.imageSmoothingEnabled = false;

      const bgImg = trackImagesRef.current[track.id];
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        const bgX = Math.floor(st.bgOffset);
        ctx.drawImage(bgImg, -bgX, 0, CANVAS_W, CANVAS_H);
        ctx.drawImage(bgImg, CANVAS_W - bgX, 0, CANVAS_W, CANVAS_H);
        ctx.fillStyle = 'rgba(9, 13, 22, 0.35)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, 70);
        grad.addColorStop(0, track.bgTop);
        grad.addColorStop(1, track.bgBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, 70);

        ctx.fillStyle = 'rgba(9, 13, 22, 0.55)';
        for (let bx = 0; bx < CANVAS_W; bx += 44) {
          const bh = 18 + ((bx * 17) % 34);
          ctx.fillRect(bx, 70 - bh, 34, bh);
        }

        ctx.fillStyle = track.roadColor;
        ctx.fillRect(0, 70, CANVAS_W, CANVAS_H - 70);
      }

      // Semi-transparent road lane band for clear 3-lane visibility
      ctx.fillStyle = 'rgba(9, 13, 22, 0.45)';
      ctx.fillRect(0, 70, CANVAS_W, CANVAS_H - 70);

      // Top & Bottom Neon Curbs
      ctx.fillStyle = track.accentColor;
      ctx.fillRect(0, 68, CANVAS_W, 4);
      ctx.fillRect(0, CANVAS_H - 4, CANVAS_W, 4);

      // Dashed Lane Lines
      ctx.fillStyle = track.laneLineColor;
      for (const ly of [133, 203]) {
        for (let lx = -st.roadOffset; lx < CANVAS_W; lx += 64) {
          ctx.fillRect(lx, ly, 34, 3);
        }
      }

      // Obstacles, Turbo Pads & Candy Orbs
      for (const obs of st.obstacles) {
        const oy = LANE_Y[obs.lane];
        if (obs.type === 'turbo') {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(obs.x - 16, oy - 10, 32, 20);
          ctx.fillStyle = '#090d16';
          ctx.fillRect(obs.x - 10, oy - 5, 20, 10);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(obs.x - 4, oy - 2, 8, 4);
        } else if (obs.type === 'candy_orb') {
          ctx.fillStyle = '#ec4899';
          ctx.fillRect(obs.x - 9, oy - 9, 18, 18);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(obs.x - 5, oy - 5, 10, 10);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(obs.x - 2, oy - 2, 4, 4);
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

      // Sugar Rush Candy Particles
      for (const pt of st.particles) {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 6, 6);
      }

      // Draw Player Gecko
      drawPixelGecko(
        ctx,
        gecko,
        115,
        st.y - 8,
        3.2,
        st.animFrame,
        st.isNitro && st.nitro > 1
      );

      // Bangkok Rain Effect
      if (track.hasRain) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        for (let r = 0; r < 28; r++) {
          const rx = (r * 73 + now * 0.45) % CANVAS_W;
          const ry = (r * 41 + now * 0.65) % CANVAS_H;
          ctx.fillRect(rx, ry, 2, 10);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    raceStatus,
    gameMode,
    gecko,
    effectiveStats,
    track,
    modifiers.speedMultiplier,
    modifiers.nitroRechargeMultiplier,
    modifiers.itemLuckMultiplier,
    modifiers.degenScoreMultiplier,
    sugarRushActive,
    tokenSymbol,
    tokenChange1hPct,
    computeSessionXp,
    onRaceComplete,
  ]);

  const raceTimePct = Math.min(
    100,
    ((RACE_DURATION_MS - hud.remainingMs) / RACE_DURATION_MS) * 100
  );
  const trainingBarPct = Math.min(100, (hud.sessionXp % 100) || (hud.sessionXp > 0 ? 100 : 0));
  const lowTimeWarning = gameMode === 'RACE' && raceStatus === 'RACING' && hud.remainingMs <= 10_000;

  return (
    <section className="pixel-box-green bg-[#0f172a] p-4">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {gecko.portrait && (
            <img
              src={gecko.portrait}
              alt={gecko.name}
              style={{ imageRendering: 'pixelated' }}
              className="w-9 h-9 object-cover border-2 border-[#22c55e] bg-[#090d16] shrink-0"
            />
          )}
          <h2 className="font-pixel text-xs sm:text-sm text-[#22c55e]">
            {gameMode === 'RACE' ? 'CARRERA 2D (01:00)' : 'TRAINING LAND (LIBRE)'}
          </h2>
          <span className="text-[11px] bg-[#090d16] border border-slate-700 px-2 py-0.5 text-slate-300">
            {gecko.name} (LV.{trainingProgress.level}) • {track.name} • {modifiers.trackNote}
          </span>
          {modifiers.isDegenVolatility ? (
            <span className="text-[10px] font-bold bg-rose-500/20 border border-rose-500 px-2 py-0.5 text-rose-300">
              🔥 DEGEN VOLATILITY x{modifiers.degenScoreMultiplier} SCORE
            </span>
          ) : (
            <span className="text-[10px] font-bold bg-[#22c55e]/15 border border-[#22c55e] px-2 py-0.5 text-[#22c55e]">
              ⚡ {tokenSymbol} +SPEED & CANDY RECHARGE
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
          <div className="flex items-center gap-1 text-slate-200">
            <Gauge className="h-4 w-4 text-[#22c55e]" />
            <span>{hud.speedKmh} km/h</span>
          </div>

          {gameMode === 'RACE' ? (
            <div
              className={`font-pixel text-xs px-2.5 py-1 border ${
                lowTimeWarning
                  ? 'border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse'
                  : 'border-[#9333ea] bg-[#090d16] text-[#22c55e]'
              }`}
            >
              ⏱ {formatClockMmSs(hud.remainingMs)}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="font-pixel text-[11px] px-2.5 py-1 border border-[#9333ea] bg-[#090d16] text-purple-300">
                TRAINING: {formatElapsedMmSs(hud.elapsedMs)}
              </span>
              {raceStatus === 'RACING' && (
                <button
                  type="button"
                  onClick={finishTrainingSession}
                  className="pixel-btn bg-amber-400 border-2 border-amber-200 text-[#090d16] px-2.5 py-1 text-[10px] font-pixel flex items-center gap-1 hover:bg-amber-300 cursor-pointer"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>TERMINAR ENTRENAMIENTO</span>
                </button>
              )}
            </div>
          )}

          <div className="text-slate-300">{hud.distanceM}m</div>
        </div>
      </div>

      {/* Progress & Nitro Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <div>
          {gameMode === 'RACE' ? (
            <>
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>TIEMPO DE CARRERA (60s) • DISTANCIA: {hud.distanceM}m</span>
                <span>{Math.round(raceTimePct)}%</span>
              </div>
              <div className="h-2.5 bg-[#090d16] border border-slate-700">
                <div
                  className="h-full bg-[#22c55e] transition-all duration-75"
                  style={{ width: `${raceTimePct}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>
                  TRAINING XP EN SESIÓN: <strong className="text-[#22c55e]">+{hud.sessionXp} XP</strong>
                </span>
                <span className="text-purple-300">
                  {affinityActive ? 'XP x2 AFFINITY ACTIVO' : 'XP x1'}
                </span>
              </div>
              <div className="h-2.5 bg-[#090d16] border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-[#22c55e] to-[#9333ea] transition-all duration-75"
                  style={{ width: `${trainingBarPct}%` }}
                />
              </div>
            </>
          )}
        </div>

        <div>
          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
            <span>[SHIFT] NITRO</span>
            <span className="text-cyan-400">{hud.nitro}%</span>
          </div>
          <div className="h-2.5 bg-[#090d16] border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-[#9333ea] to-cyan-400 transition-all duration-75"
              style={{ width: `${hud.nitro}%` }}
            />
          </div>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="relative w-full overflow-hidden border-2 border-slate-700 bg-[#090d16]">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="w-full h-auto block"
        />

        {raceStatus === 'IDLE' && (
          <div className="absolute inset-0 bg-[#090d16]/85 flex flex-col items-center justify-center p-4 text-center">
            {/* Mode Switch inside Canvas Overlay */}
            <div className="flex items-center gap-1 bg-slate-900 p-1 border border-slate-700 mb-3">
              <button
                type="button"
                onClick={() => onChangeGameMode('RACE')}
                className={`px-3 py-1 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                  gameMode === 'RACE'
                    ? 'bg-[#22c55e] text-[#090d16]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Timer className="h-3.5 w-3.5" /> CARRERA (1:00)
              </button>
              <button
                type="button"
                onClick={() => onChangeGameMode('TRAINING')}
                className={`px-3 py-1 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                  gameMode === 'TRAINING'
                    ? 'bg-[#9333ea] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Dumbbell className="h-3.5 w-3.5" /> TRAINING LAND (LIBRE)
              </button>
            </div>

            <div className="font-pixel text-sm sm:text-base text-[#22c55e] mb-1.5">
              {gameMode === 'RACE'
                ? `CARRERA 60s — ${track.name.toUpperCase()}`
                : `TRAINING LAND — ${track.name.toUpperCase()}`}
            </div>

            <p className="text-xs text-slate-300 max-w-lg mb-3">
              {gameMode === 'RACE' ? (
                <>
                  Usa <strong>Flechas ▲/▼</strong> para cambiar de carril y{' '}
                  <strong className="text-cyan-300">[SHIFT] NITRO</strong> en PC (o los botones
                  táctiles en móvil). Recorre la mayor distancia en <strong>01:00</strong>.
                </>
              ) : (
                <>
                  Entrenamiento libre sin límite de tiempo para subir{' '}
                  <strong className="text-cyan-300">{STAT_LABELS[track.primaryStat]}</strong> y{' '}
                  <strong className="text-cyan-300">{STAT_LABELS[track.secondaryStat]}</strong>.{' '}
                  {affinityActive && (
                    <span className="text-[#22c55e] font-bold">
                      ¡Affinity XP x2 activa para {gecko.name}!
                    </span>
                  )}
                </>
              )}
            </p>

            <button
              type="button"
              onClick={startRace}
              className={`pixel-btn border-2 px-6 py-3 font-pixel text-xs flex items-center gap-2 cursor-pointer ${
                gameMode === 'RACE'
                  ? 'bg-[#22c55e] border-emerald-300 text-[#090d16] hover:bg-emerald-400'
                  : 'bg-[#9333ea] border-purple-300 text-white hover:bg-purple-600'
              }`}
            >
              <Play className="h-4 w-4 fill-current" />
              <span>
                {gameMode === 'RACE' ? 'START RACE (01:00)' : 'INICIAR TRAINING LAND'}
              </span>
            </button>
          </div>
        )}

        {raceStatus === 'FINISHED' && gameMode === 'RACE' && lastResult && (
          <div className="absolute inset-0 bg-[#090d16]/90 flex flex-col items-center justify-center p-4 text-center">
            <div className="flex items-center gap-2 font-pixel text-sm sm:text-base text-[#22c55e] mb-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <span>¡TIEMPO COMPLETADO (00:00)!</span>
            </div>
            <div className="grid grid-cols-3 gap-4 my-2 text-xs bg-slate-900/90 border border-slate-700 px-5 py-3">
              <div>
                <div className="text-slate-400 text-[10px]">DISTANCIA</div>
                <div className="font-bold text-white">{lastResult.distanceM} m</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px]">MAX SPEED</div>
                <div className="font-bold text-cyan-400">{lastResult.maxSpeedKmh} km/h</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px]">SCORE</div>
                <div className="font-bold text-[#22c55e]">{lastResult.score}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
              {connected && signMessage && (
                <button
                  type="button"
                  onClick={() => void handleSignRecord()}
                  disabled={signing || signedDone}
                  className={`pixel-btn px-4 py-2.5 font-pixel text-[11px] border-2 flex items-center gap-2 cursor-pointer ${
                    signedDone
                      ? 'bg-[#22c55e]/20 border-[#22c55e] text-[#22c55e] cursor-default'
                      : 'bg-[#22c55e] border-emerald-300 text-[#090d16] hover:bg-emerald-400'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {signedDone
                      ? 'RÉCORD VERIFICADO'
                      : signing
                      ? 'FIRMANDO...'
                      : 'FIRMAR RÉCORD ONCHAIN'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={startRace}
                className="pixel-btn bg-[#9333ea] border-2 border-purple-400 text-white px-5 py-2.5 font-pixel text-xs flex items-center gap-2 hover:bg-purple-600 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" /> CORRER DE NUEVO
              </button>
            </div>
          </div>
        )}

        {raceStatus === 'FINISHED' && gameMode === 'TRAINING' && lastTrainingResult && (
          <div className="absolute inset-0 bg-[#090d16]/90 flex flex-col items-center justify-center p-4 text-center">
            <div className="flex items-center gap-2 font-pixel text-sm sm:text-base text-[#22c55e] mb-2">
              <Sparkles className="h-5 w-5 text-amber-400" />
              <span>¡ENTRENAMIENTO CONSOLIDADO!</span>
            </div>
            <div className="text-xs text-slate-300 mb-2">
              {gecko.name} alcanzó <strong className="text-[#22c55e]">LV.{lastTrainingResult.newLevel}</strong> •{' '}
              +{lastTrainingResult.xpGained} XP{' '}
              {lastTrainingResult.hasAffinityBonus && (
                <span className="text-amber-300 font-bold">(XP x2 Affinity!)</span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-2 text-xs bg-slate-900/90 border border-slate-700 px-4 py-2.5">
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
            <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
              <button
                type="button"
                onClick={startRace}
                className="pixel-btn bg-[#9333ea] border-2 border-purple-400 text-white px-4 py-2 font-pixel text-[11px] flex items-center gap-2 hover:bg-purple-600 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> SEGUIR ENTRENANDO
              </button>
              <button
                type="button"
                onClick={() => onChangeGameMode('RACE')}
                className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-4 py-2 font-pixel text-[11px] flex items-center gap-2 hover:bg-emerald-400 cursor-pointer"
              >
                <Timer className="h-3.5 w-3.5" /> IR A CARRERA (1:00)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Large Touch Controls for Solana Seeker Mobile + [SHIFT] NITRO indicator */}
      <div className="mt-3 grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => moveLane(-1)}
          disabled={raceStatus !== 'RACING'}
          className="pixel-btn py-3.5 bg-slate-800 border-2 border-slate-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:bg-[#22c55e] active:text-[#090d16] disabled:opacity-40 cursor-pointer"
        >
          <ChevronUp className="h-5 w-5" /> SUBIR
        </button>

        <button
          type="button"
          onMouseDown={() => activateNitro(true)}
          onMouseUp={() => activateNitro(false)}
          onMouseLeave={() => activateNitro(false)}
          onTouchStart={(e) => {
            e.preventDefault();
            activateNitro(true);
          }}
          onTouchEnd={() => activateNitro(false)}
          disabled={raceStatus !== 'RACING'}
          className="pixel-btn py-3.5 bg-[#9333ea] border-2 border-purple-400 text-white font-pixel text-[10px] sm:text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
        >
          <Zap className="h-4 w-4 fill-current" /> [SHIFT] NITRO
        </button>

        <button
          type="button"
          onClick={() => moveLane(1)}
          disabled={raceStatus !== 'RACING'}
          className="pixel-btn py-3.5 bg-slate-800 border-2 border-slate-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:bg-[#22c55e] active:text-[#090d16] disabled:opacity-40 cursor-pointer"
        >
          <ChevronDown className="h-5 w-5" /> BAJAR
        </button>
      </div>

      {/* Leaderboard */}
      <div className="mt-4 pt-3 border-t border-slate-800">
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
                <th className="py-1.5 pr-3">DISTANCIA</th>
                <th className="py-1.5 text-right">SCORE</th>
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
    </section>
  );
};
