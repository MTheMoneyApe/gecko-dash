import React, { useEffect, useRef, useState, useCallback } from 'react';
import type {
  Gecko,
  GeckoStats,
  LeaderboardEntry,
  RaceResult,
  Track,
} from '../types/game';
import { computeRaceModifiers, formatTimeMs } from '../utils/physics';
import { drawPixelGecko } from '../utils/geckoRenderer';
import { TRACKS } from '../data/gameData';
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
} from 'lucide-react';

interface RaceCanvasProps {
  gecko: Gecko;
  effectiveStats: GeckoStats;
  track: Track;
  tokenSymbol: string;
  tokenChange1hPct: number;
  sugarRushActive: boolean;
  streakDay: number;
  leaderboard: LeaderboardEntry[];
  onRaceComplete: (result: RaceResult) => void;
  onVerifyRecord: (result: RaceResult, walletAddress: string, signature: string) => void;
}

interface Obstacle {
  x: number;
  lane: number;
  type: 'oil' | 'rock' | 'cone' | 'crystal' | 'puddle' | 'turbo';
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

const RACE_DISTANCE_M = 1500;
const CANVAS_W = 860;
const CANVAS_H = 300;
const LANE_Y = [98, 168, 238];

export const RaceCanvas: React.FC<RaceCanvasProps> = ({
  gecko,
  effectiveStats,
  track,
  tokenSymbol,
  tokenChange1hPct,
  sugarRushActive,
  streakDay,
  leaderboard,
  onRaceComplete,
  onVerifyRecord,
}) => {
  const { connected, publicKey, signMessage } = useWallet();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [raceStatus, setRaceStatus] = useState<'IDLE' | 'RACING' | 'FINISHED'>('IDLE');
  const [hud, setHud] = useState({
    timeMs: 0,
    distanceM: 0,
    speedKmh: 0,
    nitro: 100,
  });
  const [lastResult, setLastResult] = useState<RaceResult | null>(null);
  const [signing, setSigning] = useState(false);
  const [signedDone, setSignedDone] = useState(false);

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
    slowTimer: 0,
    turboTimer: 0,
    roadOffset: 0,
    bgOffset: 0,
    animFrame: 0,
    obstacles: [] as Obstacle[],
    particles: [] as CandyParticle[],
    spawnTimer: 0,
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

  const moveLane = useCallback((delta: -1 | 1) => {
    const st = stateRef.current;
    st.lane = Math.max(0, Math.min(2, st.lane + delta));
  }, []);

  const activateNitro = useCallback((active: boolean) => {
    stateRef.current.isNitro = active;
  }, []);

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
      slowTimer: 0,
      turboTimer: 0,
      roadOffset: 0,
      bgOffset: 0,
      animFrame: 0,
      obstacles: [],
      particles: [],
      spawnTimer: 0,
    };
    setLastResult(null);
    setSignedDone(false);
    setRaceStatus('RACING');
  }, []);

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

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (raceStatus !== 'RACING') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        moveLane(1);
      } else if (e.key === ' ') {
        e.preventDefault();
        activateNitro(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        activateNitro(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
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
      if (raceStatus === 'RACING') {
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

        // Spawn obstacles & turbo pads
        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0) {
          st.spawnTimer = 0.55 + Math.random() * 0.55;
          const lane = Math.floor(Math.random() * 3);
          const isTurbo = Math.random() < 0.22 * track.turboFrequency;
          const obsType = isTurbo
            ? 'turbo'
            : track.obstacleTypes[
                Math.floor(Math.random() * track.obstacleTypes.length)
              ];
          st.obstacles.push({ x: CANVAS_W + 40, lane, type: obsType });
        }

        // Move obstacles & check collisions
        const px = 115;
        for (const obs of st.obstacles) {
          obs.x -= baseMps * 7 * dt;
          if (!obs.hit && Math.abs(obs.x - px) < 30 && Math.abs(LANE_Y[obs.lane] - st.y) < 26) {
            obs.hit = true;
            if (obs.type === 'turbo') {
              st.turboTimer = 1.4;
              st.nitro = Math.min(100, st.nitro + 25);
              st.turboPadsHit += 1;
            } else {
              st.slowTimer = 1.0;
              st.obstaclesHit += 1;
            }
          }
        }
        st.obstacles = st.obstacles.filter((o) => o.x > -60);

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

        setHud({
          timeMs: st.elapsedMs,
          distanceM: Math.min(RACE_DISTANCE_M, Math.floor(st.distanceM)),
          speedKmh,
          nitro: Math.round(st.nitro),
        });

        // Check finish
        if (st.distanceM >= RACE_DISTANCE_M) {
          const rawScore = Math.max(
            500,
            Math.round(
              5500 -
                st.elapsedMs * 0.06 +
                st.turboPadsHit * 180 -
                st.obstaclesHit * 220 +
                (sugarRushActive ? 350 : 0)
            )
          );
          const score = Math.round(rawScore * modifiers.degenScoreMultiplier);
          const result: RaceResult = {
            timeMs: Math.round(st.elapsedMs),
            distanceM: RACE_DISTANCE_M,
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
        // Subtle dark overlay so lanes, obstacles, and gecko stay crisp
        ctx.fillStyle = 'rgba(9, 13, 22, 0.35)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      } else {
        // Fallback Sky / Cityscape background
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

      // Obstacles & Turbo Pads
      for (const obs of st.obstacles) {
        const oy = LANE_Y[obs.lane];
        if (obs.type === 'turbo') {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(obs.x - 16, oy - 10, 32, 20);
          ctx.fillStyle = '#090d16';
          ctx.fillRect(obs.x - 10, oy - 5, 20, 10);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(obs.x - 4, oy - 2, 8, 4);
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
          // cone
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
          const rx = ((r * 73 + now * 0.45) % CANVAS_W);
          const ry = ((r * 41 + now * 0.65) % CANVAS_H);
          ctx.fillRect(rx, ry, 2, 10);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    raceStatus,
    gecko,
    effectiveStats,
    track,
    modifiers.speedMultiplier,
    sugarRushActive,
    tokenSymbol,
    tokenChange1hPct,
    onRaceComplete,
  ]);

  const progressPct = Math.min(100, (hud.distanceM / RACE_DISTANCE_M) * 100);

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
            PISTA 2D (60 FPS)
          </h2>
          <span className="text-[11px] bg-[#090d16] border border-slate-700 px-2 py-0.5 text-slate-300">
            {gecko.name} • {track.name} • {modifiers.trackNote}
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

        <div className="flex items-center gap-4 text-xs font-bold">
          <div className="flex items-center gap-1 text-slate-200">
            <Gauge className="h-4 w-4 text-[#22c55e]" />
            <span>{hud.speedKmh} km/h</span>
          </div>
          <div className="text-[#9333ea] font-pixel text-xs">
            {formatTimeMs(hud.timeMs)}
          </div>
          <div className="text-slate-300">
            {hud.distanceM}/{RACE_DISTANCE_M}m
          </div>
        </div>
      </div>

      {/* Progress & Nitro Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        <div>
          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
            <span>META ({RACE_DISTANCE_M}m)</span>
            <span>{Math.round(progressPct)}%</span>
          </div>
          <div className="h-2.5 bg-[#090d16] border border-slate-700">
            <div
              className="h-full bg-[#22c55e] transition-all duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-[10px] text-slate-400 mb-1">
            <span>NITRO (ESPACIO)</span>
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
          <div className="absolute inset-0 bg-[#090d16]/80 flex flex-col items-center justify-center p-4 text-center">
            <div className="font-pixel text-sm sm:text-base text-[#22c55e] mb-2">
              LISTO PARA CORRER
            </div>
            <p className="text-xs text-slate-300 max-w-md mb-4">
              Usa <strong>Flechas ▲/▼</strong> para cambiar de carril y{' '}
              <strong>Espacio</strong> para Nitro. En móvil usa los botones táctiles abajo.
            </p>
            <button
              type="button"
              onClick={startRace}
              className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-6 py-3 font-pixel text-xs flex items-center gap-2 hover:bg-emerald-400 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" /> START RACE
            </button>
          </div>
        )}

        {raceStatus === 'FINISHED' && lastResult && (
          <div className="absolute inset-0 bg-[#090d16]/90 flex flex-col items-center justify-center p-4 text-center">
            <div className="flex items-center gap-2 font-pixel text-sm sm:text-base text-[#22c55e] mb-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <span>¡META ALCANZADA!</span>
            </div>
            <div className="grid grid-cols-3 gap-4 my-2 text-xs bg-slate-900/90 border border-slate-700 px-5 py-3">
              <div>
                <div className="text-slate-400 text-[10px]">TIEMPO</div>
                <div className="font-bold text-white">{formatTimeMs(lastResult.timeMs)}</div>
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
      </div>

      {/* Large Touch Controls for Solana Seeker Mobile */}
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
          className="pixel-btn py-3.5 bg-[#9333ea] border-2 border-purple-400 text-white font-pixel text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
        >
          <Zap className="h-4 w-4 fill-current" /> NITRO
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
          <h3 className="font-pixel text-[11px] text-white">LEADERBOARD</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[10px] text-slate-400 border-b border-slate-800">
                <th className="py-1.5 pr-3">#</th>
                <th className="py-1.5 pr-3">JUGADOR</th>
                <th className="py-1.5 pr-3">GECKO</th>
                <th className="py-1.5 pr-3">PISTA</th>
                <th className="py-1.5 pr-3">TOKEN</th>
                <th className="py-1.5 pr-3">TIEMPO</th>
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
                  <td className="py-1.5 pr-3 font-mono">{formatTimeMs(entry.timeMs)}</td>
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
