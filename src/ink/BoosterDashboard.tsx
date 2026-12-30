import React, { useEffect, useMemo, useState } from 'react';
import { formatUnits, parseUnits, type Address } from 'viem';
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  Clock,
  Coins,
  Droplets,
  ExternalLink,
  Flame,
  Loader2,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import type { Locale } from '../i18n/translations';
import {
  BOOSTER_VAULT,
  INK_SEPOLIA_CHAIN_ID,
  INK_SEPOLIA_EXPLORER,
  MOCK_USDC,
  ORIGINAL_GEAR,
  TYDRO_ATOKEN,
  TYDRO_FORK_POOL,
} from './addresses';
import { BOOST_TIERS, type BoostTier } from './boostTiers';
import {
  RAY_SCALE,
  USDC_DECIMALS,
  useBoosterVault,
  type BoosterVaultAction,
} from './useBoosterVault';

export interface BoosterDashboardProps {
  locale?: Locale;
  onGoToRace?: () => void;
}

const SUBTITLE_BY_LOCALE: Record<Locale, string> = {
  en: 'Stake MockUSDC on Ink Sepolia to unlock live in-race Nitro, Score & Drop buffs.',
  es: 'Deposita MockUSDC en Ink Sepolia para desbloquear mejoras de Nitro, Puntos y Drops.',
  zh: '在 Ink Sepolia 质押 MockUSDC，解锁竞速氮气、分数与掉落率增益。',
};

const ACTION_LABELS: Record<BoosterVaultAction, string> = {
  connect: 'Connecting EVM wallet...',
  switchChain: 'Switching network to Ink Sepolia (763373)...',
  mintTestUsdc: 'Minting 100 MockUSDC from testnet faucet...',
  approve: 'Step 1/2: Approving MockUSDC spend for BoosterVault...',
  deposit: 'Depositing MockUSDC into BoosterVault...',
  requestWithdraw: 'Submitting 0% fee cooldown withdraw request...',
  claimWithdraw: 'Claiming unlocked USDC withdraw...',
  instantWithdraw: 'Executing instant withdraw (0.5% express fee)...',
  harvestYield: 'Harvesting accrued yield to treasury...',
};

const CONTRACT_LINKS: ReadonlyArray<{ label: string; address: Address }> = [
  { label: 'BoosterVault', address: BOOSTER_VAULT },
  { label: 'TydroForkPool', address: TYDRO_FORK_POOL },
  { label: 'TydroForkAToken', address: TYDRO_ATOKEN },
  { label: 'MockUSDC', address: MOCK_USDC },
  { label: 'OriginalGear', address: ORIGINAL_GEAR },
];

function shortHex(hex: string): string {
  if (hex.length <= 12) return hex;
  return `${hex.slice(0, 6)}...${hex.slice(-4)}`;
}

function formatUsdc(raw: bigint, maxFractionDigits = 2): string {
  const numeric = Number(formatUnits(raw, USDC_DECIMALS));
  if (!Number.isFinite(numeric)) return '0.00';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: maxFractionDigits > 0 ? 2 : 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(numeric);
}

function formatUsdcWhole(raw: bigint): string {
  const numeric = Number(formatUnits(raw, USDC_DECIMALS));
  if (!Number.isFinite(numeric)) return '0';
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(numeric);
}

function formatUsdcLive(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '0.000000';
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: 6,
    maximumFractionDigits: 6,
  });
}

function formatRayPercent(rayValue: bigint): string {
  const pct = (Number(rayValue) / RAY_SCALE) * 100;
  if (!Number.isFinite(pct) || pct <= 0) return '0.00%';
  return `${pct.toFixed(2)}%`;
}

function formatBpsPercent(bpsValue: bigint): string {
  const pct = Number(bpsValue) / 100;
  if (!Number.isFinite(pct) || pct <= 0) return '0.00%';
  return `${pct.toFixed(2)}%`;
}

function formatUsdcInput(raw: bigint): string {
  if (raw <= 0n) return '0';
  const str = formatUnits(raw, USDC_DECIMALS);
  if (!str.includes('.')) return str;
  return str.replace(/\.?0+$/, '');
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function parseSafeUsdc(input: string): bigint | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    const parsed = parseUnits(trimmed, USDC_DECIMALS);
    return parsed > 0n ? parsed : null;
  } catch {
    return null;
  }
}

function getTierBadgeStyle(tier: BoostTier): string {
  switch (tier) {
    case 3:
      return 'border-[#facc15] bg-[#facc15] text-[#090d16]';
    case 2:
      return 'border-[#22c55e] bg-[#22c55e] text-[#090d16]';
    case 1:
      return 'border-[#38bdf8] bg-[#38bdf8] text-[#090d16]';
    default:
      return 'border-slate-500 bg-slate-800 text-slate-200';
  }
}

export const BoosterDashboard: React.FC<BoosterDashboardProps> = ({
  locale = 'en',
  onGoToRace,
}) => {
  const {
    address,
    isConnected,
    isConnecting,
    isWrongChain,

    usdcBalance,
    allowance,
    activePrincipal,
    pendingWithdraw,
    unlockTime,
    boostTier,
    boostBuff,

    totalLiability,
    vaultATokenBalance,
    pendingYield,
    livePendingYield,
    maxDepositPerUser,
    cooldownDuration,
    expressFeeBps,
    tier1Min,
    tier2Min,
    tier3Min,

    poolTotalSupplied,
    poolTotalBorrowed,
    poolAvailableLiquidity,
    poolUtilizationBps,
    supplyApyRay,
    borrowApyRay,
    currentLiquidityRate,

    isLoading,
    busyAction,
    error,
    lastTxHash,
    clearError,
    refetchAll,

    connectEvm,
    disconnectEvm,
    switchToInkSepolia,
    mintTestUsdc,
    deposit,
    requestWithdraw,
    claimWithdraw,
    instantWithdraw,
    harvestYield,
  } = useBoosterVault();

  const [depositAmount, setDepositAmount] = useState('100');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [instantAmount, setInstantAmount] = useState('');
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));

  // Live 1-second ticker while a cooldown withdraw is pending
  useEffect(() => {
    setNowSec(Math.floor(Date.now() / 1000));
    if (pendingWithdraw <= 0n) return;
    const timer = window.setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pendingWithdraw, unlockTime]);

  const remainingCooldownSec =
    pendingWithdraw > 0n ? Math.max(0, Number(unlockTime) - nowSec) : 0;
  const isCooldownReady = pendingWithdraw > 0n && remainingCooldownSec === 0;
  const effectiveCooldownSec = cooldownDuration > 0n ? Number(cooldownDuration) : 60;
  const effectiveFeeBps = expressFeeBps > 0n ? expressFeeBps : 50n;
  const expressFeePercentLabel = `${Number(effectiveFeeBps) / 100}%`;

  const remainingDepositCap = useMemo(() => {
    if (maxDepositPerUser <= 0n) return usdcBalance;
    return maxDepositPerUser > activePrincipal
      ? maxDepositPerUser - activePrincipal
      : 0n;
  }, [maxDepositPerUser, activePrincipal, usdcBalance]);

  const maxDepositable =
    usdcBalance < remainingDepositCap ? usdcBalance : remainingDepositCap;

  const parsedDeposit = useMemo(() => parseSafeUsdc(depositAmount), [depositAmount]);
  const needsApproval = parsedDeposit !== null && allowance < parsedDeposit;

  const parsedWithdraw = useMemo(() => parseSafeUsdc(withdrawAmount), [withdrawAmount]);

  const instantBreakdown = useMemo(() => {
    const gross = parseSafeUsdc(instantAmount);
    if (!gross) {
      return { gross: 0n, fee: 0n, net: 0n, valid: false };
    }
    const fee = (gross * effectiveFeeBps) / 10_000n;
    const net = gross - fee;
    return { gross, fee, net, valid: true };
  }, [instantAmount, effectiveFeeBps]);

  const isBusy = busyAction !== null;
  const canTransact = isConnected && !isWrongChain && !isBusy;
  const canClaimWithdraw = canTransact && isCooldownReady;

  const tierSteps = useMemo(
    () => [
      {
        tier: 0 as BoostTier,
        thresholdLabel: '0 USDC',
        perks: 'Base Race Stats',
        reached: true,
      },
      {
        tier: 1 as BoostTier,
        thresholdLabel: `${formatUsdcWhole(tier1Min)} USDC`,
        perks: '+10% Nitro Regen',
        reached: boostTier >= 1,
      },
      {
        tier: 2 as BoostTier,
        thresholdLabel: `${formatUsdcWhole(tier2Min)} USDC`,
        perks: '+20% Nitro + +5% Score',
        reached: boostTier >= 2,
      },
      {
        tier: 3 as BoostTier,
        thresholdLabel: `${formatUsdcWhole(tier3Min)} USDC`,
        perks: '+30% Nitro + +10% Score + +25% Drop Rate',
        reached: boostTier >= 3,
      },
    ],
    [boostTier, tier1Min, tier2Min, tier3Min],
  );

  const runSafe = (fn: () => Promise<unknown>) => {
    void fn().catch(() => {
      // Error state is already captured and surfaced by useBoosterVault
    });
  };

  const setPrincipalFraction = (
    setter: (val: string) => void,
    numerator: bigint,
    denominator: bigint,
  ) => {
    if (activePrincipal <= 0n) {
      setter('0');
      return;
    }
    const value = (activePrincipal * numerator) / denominator;
    setter(formatUsdcInput(value));
  };

  const nitroPct = Math.round((boostBuff.nitroRegenMult - 1) * 100);
  const scorePct = Math.round((boostBuff.scoreMult - 1) * 100);
  const dropPct = Math.round((boostBuff.dropRateMult - 1) * 100);

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-4 py-4 space-y-4 overflow-x-hidden">
      {/* Header Strip */}
      <header className="pixel-box bg-[#0f172a] border-2 border-[#38bdf8] p-3 sm:p-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Zap className="h-4 w-4 text-[#facc15] shrink-0" />
              <h1 className="font-pixel text-xs sm:text-sm md:text-base text-white tracking-wide">
                INK BOOSTER VAULT
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#090d16] border-2 border-[#38bdf8] text-[#38bdf8] font-pixel text-[9px] whitespace-nowrap">
                <span className="h-1.5 w-1.5 bg-[#22c55e] inline-block" />
                INK SEPOLIA ({INK_SEPOLIA_CHAIN_ID})
              </span>
            </div>
            <p className="text-xs text-slate-300 font-mono-retro">
              {SUBTITLE_BY_LOCALE[locale]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isWrongChain && (
              <button
                type="button"
                onClick={() => runSafe(switchToInkSepolia)}
                disabled={isBusy}
                className="pixel-btn inline-flex items-center gap-1.5 bg-[#facc15] text-[#090d16] border-2 border-[#fef08a] px-3 py-2 font-pixel text-[9px] sm:text-[10px] font-bold hover:bg-[#fde047] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {busyAction === 'switchChain'
                    ? 'SWITCHING...'
                    : 'SWITCH TO INK SEPOLIA'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => runSafe(refetchAll)}
              disabled={isLoading || isBusy}
              className="pixel-btn inline-flex items-center justify-center bg-[#090d16] border-2 border-slate-600 text-slate-200 p-2 hover:border-[#38bdf8] hover:text-[#38bdf8] disabled:opacity-50 cursor-pointer"
              title="Refresh vault telemetry"
              aria-label="Refresh vault telemetry"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin text-[#38bdf8]' : ''}`}
              />
            </button>

            {!isConnected ? (
              <button
                type="button"
                onClick={() => runSafe(connectEvm)}
                disabled={isConnecting || isBusy}
                className="pixel-btn inline-flex items-center gap-2 bg-[#22c55e] text-[#090d16] border-2 border-[#86efac] px-3.5 py-2 font-pixel text-[10px] hover:bg-[#4ade80] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Wallet className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isConnecting || busyAction === 'connect'
                    ? 'CONNECTING...'
                    : 'Connect EVM Wallet'}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#090d16] border-2 border-[#22c55e] text-[#22c55e] text-xs font-bold font-mono-retro">
                  <span className="h-2 w-2 bg-[#22c55e] inline-block" />
                  <span>{address ? shortHex(address) : '0x...'}</span>
                </div>
                <button
                  type="button"
                  onClick={disconnectEvm}
                  disabled={isBusy}
                  className="pixel-btn bg-[#090d16] border-2 border-[#ef4444] text-[#ef4444] px-2.5 py-1.5 text-[11px] font-bold hover:bg-[#ef4444] hover:text-[#090d16] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  DISCONNECT
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Transaction Status Banner */}
      {(busyAction || error || lastTxHash) && (
        <div className="space-y-2" role="status" aria-live="polite">
          {busyAction && (
            <div className="pixel-box bg-[#090d16] border-2 border-[#38bdf8] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#38bdf8]">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span className="font-bold">{ACTION_LABELS[busyAction]}</span>
            </div>
          )}

          {error && (
            <div className="pixel-box bg-[#090d16] border-2 border-[#ef4444] px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs text-[#fca5a5]">
              <div className="flex items-start gap-2 min-w-0">
                <AlertTriangle className="h-4 w-4 text-[#ef4444] shrink-0 mt-0.5" />
                <span className="break-words">{error}</span>
              </div>
              <button
                type="button"
                onClick={clearError}
                className="text-[#ef4444] hover:text-white shrink-0 cursor-pointer"
                aria-label="Dismiss error"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {lastTxHash && !busyAction && (
            <div className="pixel-box bg-[#090d16] border-2 border-[#22c55e] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#22c55e]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-bold">TX CONFIRMED:</span>
                <span className="font-mono-retro text-slate-200">
                  {shortHex(lastTxHash)}
                </span>
              </div>
              <a
                href={`${INK_SEPOLIA_EXPLORER}/tx/${lastTxHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline font-bold text-[#38bdf8] hover:text-white whitespace-nowrap"
              >
                <span>View on Ink Explorer</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
      )}

      {/* Boost Tier Banner (Tier 0 -> Tier 3) */}
      <section className="pixel-box-green bg-[#0f172a] p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 border-2 font-pixel text-xs ${getTierBadgeStyle(boostTier)}`}
              >
                <Flame className="h-3.5 w-3.5" />
                TIER {boostTier}
              </span>
              <span className="font-pixel text-[11px] sm:text-xs text-white">
                {boostBuff.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-1 bg-[#090d16] border-2 border-[#38bdf8] text-[#38bdf8] font-bold">
                NITRO REGEN: +{nitroPct}%
              </span>
              <span className="px-2 py-1 bg-[#090d16] border-2 border-[#22c55e] text-[#22c55e] font-bold">
                SCORE BONUS: +{scorePct}%
              </span>
              <span className="px-2 py-1 bg-[#090d16] border-2 border-[#facc15] text-[#facc15] font-bold">
                DROP RATE: +{dropPct}%
              </span>
            </div>
          </div>

          {onGoToRace && (
            <button
              type="button"
              onClick={onGoToRace}
              className="pixel-btn inline-flex items-center justify-center gap-2 bg-[#22c55e] text-[#090d16] border-2 border-[#86efac] px-4 py-2.5 font-pixel text-[10px] sm:text-xs hover:bg-[#4ade80] cursor-pointer whitespace-nowrap self-start md:self-center"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>GO TO RACE</span>
            </button>
          )}
        </div>

        {/* Visual 4-Tier Step Bar */}
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
            {([0, 1, 2, 3] as BoostTier[]).map((step) => {
              const filled = boostTier >= step;
              const barColor =
                step === 3
                  ? 'bg-[#facc15]'
                  : step === 2
                    ? 'bg-[#22c55e]'
                    : step === 1
                      ? 'bg-[#38bdf8]'
                      : 'bg-slate-400';
              return (
                <div
                  key={step}
                  className={`h-2.5 border border-slate-700 ${
                    filled ? barColor : 'bg-[#090d16]'
                  }`}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {tierSteps.map((item) => {
              const isCurrent = boostTier === item.tier;
              const borderClass = isCurrent
                ? item.tier === 3
                  ? 'border-[#facc15] bg-[#090d16]'
                  : item.tier === 2
                    ? 'border-[#22c55e] bg-[#090d16]'
                    : item.tier === 1
                      ? 'border-[#38bdf8] bg-[#090d16]'
                      : 'border-slate-400 bg-[#090d16]'
                : item.reached
                  ? 'border-[#22c55e]/60 bg-[#090d16]'
                  : 'border-slate-700 bg-[#090d16]/80';

              return (
                <div
                  key={item.tier}
                  className={`border-2 p-2.5 space-y-1 ${borderClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[10px] text-white">
                      TIER {item.tier}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 border ${
                        isCurrent
                          ? 'border-[#facc15] text-[#facc15]'
                          : item.reached
                            ? 'border-[#22c55e] text-[#22c55e]'
                            : 'border-slate-600 text-slate-400'
                      }`}
                    >
                      {isCurrent ? 'ACTIVE' : item.reached ? 'UNLOCKED' : item.thresholdLabel}
                    </span>
                  </div>
                  <div className="text-[11px] font-bold text-[#38bdf8]">
                    {item.tier === 0 ? '0 USDC' : `${item.thresholdLabel}+`}
                  </div>
                  <div className="text-[11px] text-slate-300 leading-snug">
                    {item.perks}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {BOOST_TIERS[item.tier].label.split('·')[1]?.trim()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Vault & Wallet Telemetry Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* MockUSDC Wallet + Faucet */}
        <div className="pixel-box bg-[#0f172a] border-2 border-slate-700 p-3.5 flex flex-col justify-between gap-2.5">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase">
              <span>MockUSDC Wallet</span>
              <Coins className="h-3.5 w-3.5 text-[#38bdf8]" />
            </div>
            <div className="mt-1 font-pixel text-sm sm:text-base text-white">
              {formatUsdc(usdcBalance)}{' '}
              <span className="text-[10px] text-[#38bdf8]">USDC</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => runSafe(mintTestUsdc)}
            disabled={!canTransact}
            className="pixel-btn w-full bg-[#38bdf8] text-[#090d16] border-2 border-[#bae6fd] py-1.5 px-2.5 font-pixel text-[9px] hover:bg-[#7dd3fc] disabled:opacity-45 cursor-pointer"
          >
            {busyAction === 'mintTestUsdc' ? 'MINTING...' : 'MINT 100 USDC'}
          </button>
        </div>

        {/* Active Principal + Cap */}
        <div className="pixel-box bg-[#0f172a] border-2 border-slate-700 p-3.5 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase">
              <span>Active Principal</span>
              <Shield className="h-3.5 w-3.5 text-[#22c55e]" />
            </div>
            <div className="mt-1 font-pixel text-sm sm:text-base text-[#22c55e]">
              {formatUsdc(activePrincipal)}{' '}
              <span className="text-[10px] text-slate-300">USDC</span>
            </div>
          </div>
          <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-1.5 flex items-center justify-between">
            <span>Max Cap / User:</span>
            <span className="font-bold text-slate-200">
              {maxDepositPerUser > 0n ? `${formatUsdcWhole(maxDepositPerUser)} USDC` : '--'}
            </span>
          </div>
        </div>

        {/* Pending Withdraw + Live Cooldown */}
        <div className="pixel-box bg-[#0f172a] border-2 border-slate-700 p-3.5 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase">
              <span>Pending Withdraw</span>
              <Clock className="h-3.5 w-3.5 text-[#facc15]" />
            </div>
            <div className="mt-1 font-pixel text-sm sm:text-base text-[#facc15]">
              {formatUsdc(pendingWithdraw)}{' '}
              <span className="text-[10px] text-slate-300">USDC</span>
            </div>
          </div>
          <div className="text-[11px] border-t border-slate-800 pt-1.5 flex items-center justify-between">
            <span className="text-slate-400">Cooldown:</span>
            {pendingWithdraw > 0n ? (
              isCooldownReady ? (
                <span className="font-pixel text-[9px] text-[#22c55e]">
                  00:00 READY
                </span>
              ) : (
                <span className="font-pixel text-[10px] text-[#facc15]">
                  {formatCountdown(remainingCooldownSec)}
                </span>
              )
            ) : (
              <span className="font-bold text-slate-300">
                {effectiveCooldownSec}s (0% Fee)
              </span>
            )}
          </div>
        </div>

        {/* Vault TVL / aToken / Accrued Yield */}
        <div className="pixel-box bg-[#0f172a] border-2 border-slate-700 p-3.5 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase">
            <span>Vault TVL / Liability</span>
            <Sparkles className="h-3.5 w-3.5 text-[#facc15]" />
          </div>
          <div className="font-pixel text-sm text-white">
            {formatUsdc(totalLiability)}{' '}
            <span className="text-[10px] text-slate-300">USDC</span>
          </div>
          <div className="border-t border-slate-800 pt-1.5 space-y-0.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">aToken Balance:</span>
              <span className="font-bold text-[#38bdf8]">
                {formatUsdc(vaultATokenBalance)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Pending Yield:</span>
              <span className="font-bold text-[#facc15] tabular-nums">
                +{formatUsdcLive(livePendingYield)} USDC
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Live TydroForkPool Metrics & Real Yield Accrual */}
      <section className="pixel-box bg-[#0f172a] border-2 border-[#38bdf8] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="h-4 w-4 text-[#22c55e] shrink-0" />
            <h2 className="font-pixel text-[11px] sm:text-xs text-white">
              TYDRO FORK POOL · LIVE YIELD
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#090d16] border border-[#22c55e] text-[#22c55e] font-pixel text-[8px] whitespace-nowrap">
              <span className="h-1.5 w-1.5 bg-[#22c55e] inline-block animate-pulse" />
              AUTO-ACCRUAL
            </span>
          </div>
          <span className="text-[10px] font-mono-retro text-slate-400">
            AAVE V3 RAY MODEL · 15S RPC SYNC
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Live Supply APY */}
          <div className="bg-[#090d16] border-2 border-slate-700 p-3 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase">
              <span>Live Supply APY</span>
              <TrendingUp className="h-3.5 w-3.5 text-[#22c55e]" />
            </div>
            <div className="font-pixel text-base sm:text-lg text-[#22c55e] tabular-nums">
              {formatRayPercent(supplyApyRay > 0n ? supplyApyRay : currentLiquidityRate)}
            </div>
            <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-1.5 flex items-center justify-between">
              <span>Borrow APY:</span>
              <span className="font-bold text-slate-200 tabular-nums">
                {formatRayPercent(borrowApyRay)}
              </span>
            </div>
          </div>

          {/* Pool Utilization */}
          <div className="bg-[#090d16] border-2 border-slate-700 p-3 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase">
              <span>Pool Utilization</span>
              <Activity className="h-3.5 w-3.5 text-[#38bdf8]" />
            </div>
            <div className="font-pixel text-base sm:text-lg text-[#38bdf8] tabular-nums">
              {formatBpsPercent(poolUtilizationBps)}
            </div>
            <div className="space-y-1 pt-0.5">
              <div className="relative h-2 bg-[#0f172a] border border-slate-700">
                <div
                  className="h-full bg-[#38bdf8]"
                  style={{
                    width: `${Math.min(100, Math.max(0, Number(poolUtilizationBps) / 100))}%`,
                  }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#facc15]"
                  style={{ left: '80%' }}
                  title="80% Optimal Kink"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>Borrowed: {formatUsdcWhole(poolTotalBorrowed)}</span>
                <span className="text-[#facc15]">Kink 80%</span>
              </div>
            </div>
          </div>

          {/* Available Liquidity */}
          <div className="bg-[#090d16] border-2 border-slate-700 p-3 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase">
              <span>Available Liquidity</span>
              <Droplets className="h-3.5 w-3.5 text-[#38bdf8]" />
            </div>
            <div className="font-pixel text-sm sm:text-base text-white tabular-nums">
              {formatUsdc(poolAvailableLiquidity)}{' '}
              <span className="text-[10px] text-[#38bdf8]">USDC</span>
            </div>
            <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-1.5 flex items-center justify-between">
              <span>Total Supplied:</span>
              <span className="font-bold text-slate-200 tabular-nums">
                {formatUsdcWhole(poolTotalSupplied)} USDC
              </span>
            </div>
          </div>

          {/* Live Pending Yield + Real Harvest Button */}
          <div className="bg-[#090d16] border-2 border-[#facc15] p-3 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase">
                <span>Pending Yield</span>
                <Sparkles className="h-3.5 w-3.5 text-[#facc15]" />
              </div>
              <div className="mt-1 font-pixel text-xs sm:text-sm text-[#facc15] tabular-nums">
                +{formatUsdcLive(livePendingYield)}{' '}
                <span className="text-[9px] text-slate-300">USDC</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => runSafe(harvestYield)}
              disabled={!canTransact || pendingYield <= 0n}
              className="pixel-btn w-full bg-[#facc15] text-[#090d16] border-2 border-[#fef08a] py-1.5 px-2.5 font-pixel text-[9px] hover:bg-[#fde047] disabled:opacity-45 cursor-pointer"
            >
              {busyAction === 'harvestYield'
                ? 'HARVESTING...'
                : 'HARVEST YIELD'}
            </button>
          </div>
        </div>
      </section>

      {/* Action Panels */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Panel 1: Deposit */}
        <div className="pixel-box bg-[#0f172a] border-2 border-[#22c55e] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ArrowDownToLine className="h-4 w-4 text-[#22c55e]" />
                <h2 className="font-pixel text-[11px] text-white">DEPOSIT</h2>
              </div>
              <span className="px-1.5 py-0.5 bg-[#090d16] border border-[#22c55e] text-[#22c55e] text-[10px] font-bold">
                BOOST TIER
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ink-deposit-input"
                className="block text-[11px] font-bold text-slate-300"
              >
                Amount (MockUSDC)
              </label>
              <div className="flex items-center bg-[#090d16] border-2 border-slate-700 focus-within:border-[#22c55e]">
                <input
                  id="ink-deposit-input"
                  type="text"
                  inputMode="decimal"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder="100"
                  className="w-full bg-transparent px-3 py-2 text-sm font-bold text-white outline-none"
                />
                <span className="pr-3 text-[11px] font-bold text-slate-400">
                  USDC
                </span>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {(['100', '500', '2000'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDepositAmount(preset)}
                  className="pixel-btn bg-[#090d16] border-2 border-slate-700 hover:border-[#22c55e] text-slate-200 py-1 text-[11px] font-bold cursor-pointer"
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setDepositAmount(formatUsdcInput(maxDepositable))}
                className="pixel-btn bg-[#090d16] border-2 border-[#22c55e] text-[#22c55e] py-1 text-[11px] font-bold hover:bg-[#22c55e] hover:text-[#090d16] cursor-pointer"
              >
                MAX
              </button>
            </div>

            <div className="bg-[#090d16] border-2 border-slate-800 p-2.5 text-[11px] space-y-1 text-slate-300">
              <div className="flex items-center justify-between">
                <span>Wallet Balance:</span>
                <span className="font-bold text-white">
                  {formatUsdc(usdcBalance)} USDC
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Approval Flow:</span>
                <span className="font-bold text-[#22c55e]">
                  {needsApproval ? 'Auto Approve + Deposit' : 'Approved'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => runSafe(() => deposit(depositAmount))}
            disabled={!canTransact || parsedDeposit === null}
            className="pixel-btn w-full bg-[#22c55e] text-[#090d16] border-2 border-[#86efac] py-2.5 px-3 font-pixel text-[10px] hover:bg-[#4ade80] disabled:opacity-45 cursor-pointer"
          >
            {busyAction === 'approve'
              ? 'APPROVING USDC...'
              : busyAction === 'deposit'
                ? 'DEPOSITING...'
                : 'APPROVE & DEPOSIT'}
          </button>
        </div>

        {/* Panel 2: Withdraw (Cooldown 0% Fee) */}
        <div className="pixel-box bg-[#0f172a] border-2 border-[#38bdf8] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#38bdf8]" />
                <h2 className="font-pixel text-[11px] text-white">WITHDRAW</h2>
              </div>
              <span className="px-1.5 py-0.5 bg-[#090d16] border border-[#38bdf8] text-[#38bdf8] text-[10px] font-bold">
                0% FEE · {effectiveCooldownSec}S
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ink-withdraw-input"
                className="block text-[11px] font-bold text-slate-300"
              >
                Cooldown Withdraw Amount
              </label>
              <div className="flex items-center bg-[#090d16] border-2 border-slate-700 focus-within:border-[#38bdf8]">
                <input
                  id="ink-withdraw-input"
                  type="text"
                  inputMode="decimal"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent px-3 py-2 text-sm font-bold text-white outline-none"
                />
                <span className="pr-3 text-[11px] font-bold text-slate-400">
                  USDC
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setPrincipalFraction(setWithdrawAmount, 1n, 4n)}
                className="pixel-btn bg-[#090d16] border-2 border-slate-700 hover:border-[#38bdf8] text-slate-200 py-1 text-[11px] font-bold cursor-pointer"
              >
                25%
              </button>
              <button
                type="button"
                onClick={() => setPrincipalFraction(setWithdrawAmount, 1n, 2n)}
                className="pixel-btn bg-[#090d16] border-2 border-slate-700 hover:border-[#38bdf8] text-slate-200 py-1 text-[11px] font-bold cursor-pointer"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => setPrincipalFraction(setWithdrawAmount, 1n, 1n)}
                className="pixel-btn bg-[#090d16] border-2 border-[#38bdf8] text-[#38bdf8] py-1 text-[11px] font-bold hover:bg-[#38bdf8] hover:text-[#090d16] cursor-pointer"
              >
                MAX
              </button>
            </div>

            <button
              type="button"
              onClick={() => runSafe(() => requestWithdraw(withdrawAmount))}
              disabled={!canTransact || parsedWithdraw === null}
              className="pixel-btn w-full bg-[#38bdf8] text-[#090d16] border-2 border-[#bae6fd] py-2 px-3 font-pixel text-[9px] sm:text-[10px] hover:bg-[#7dd3fc] disabled:opacity-45 cursor-pointer"
            >
              {busyAction === 'requestWithdraw'
                ? 'REQUESTING...'
                : 'REQUEST WITHDRAW (0% FEE)'}
            </button>
          </div>

          <div className="bg-[#090d16] border-2 border-slate-800 p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Pending Claim:</span>
              <span className="font-bold text-white">
                {formatUsdc(pendingWithdraw)} USDC
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Unlock Timer:</span>
              <span
                className={`font-pixel text-[10px] ${
                  isCooldownReady ? 'text-[#22c55e]' : 'text-[#facc15]'
                }`}
              >
                {pendingWithdraw > 0n
                  ? formatCountdown(remainingCooldownSec)
                  : '--:--'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => runSafe(claimWithdraw)}
              disabled={!canClaimWithdraw}
              className="pixel-btn w-full bg-[#22c55e] text-[#090d16] border-2 border-[#86efac] py-2 px-3 font-pixel text-[10px] hover:bg-[#4ade80] disabled:opacity-40 cursor-pointer"
            >
              {busyAction === 'claimWithdraw'
                ? 'CLAIMING...'
                : isCooldownReady
                  ? `CLAIM WITHDRAW (${formatUsdc(pendingWithdraw)})`
                  : 'CLAIM WITHDRAW'}
            </button>
          </div>
        </div>

        {/* Panel 3: Instant Withdraw (0.5% Fee) */}
        <div className="pixel-box bg-[#0f172a] border-2 border-[#facc15] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ArrowUpFromLine className="h-4 w-4 text-[#facc15]" />
                <h2 className="font-pixel text-[11px] text-white">
                  INSTANT EXIT
                </h2>
              </div>
              <span className="px-1.5 py-0.5 bg-[#090d16] border border-[#facc15] text-[#facc15] text-[10px] font-bold">
                {expressFeePercentLabel} FEE
              </span>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ink-instant-input"
                className="block text-[11px] font-bold text-slate-300"
              >
                Instant Withdraw Amount
              </label>
              <div className="flex items-center bg-[#090d16] border-2 border-slate-700 focus-within:border-[#facc15]">
                <input
                  id="ink-instant-input"
                  type="text"
                  inputMode="decimal"
                  value={instantAmount}
                  onChange={(e) => setInstantAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent px-3 py-2 text-sm font-bold text-white outline-none"
                />
                <span className="pr-3 text-[11px] font-bold text-slate-400">
                  USDC
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setPrincipalFraction(setInstantAmount, 1n, 4n)}
                className="pixel-btn bg-[#090d16] border-2 border-slate-700 hover:border-[#facc15] text-slate-200 py-1 text-[11px] font-bold cursor-pointer"
              >
                25%
              </button>
              <button
                type="button"
                onClick={() => setPrincipalFraction(setInstantAmount, 1n, 2n)}
                className="pixel-btn bg-[#090d16] border-2 border-slate-700 hover:border-[#facc15] text-slate-200 py-1 text-[11px] font-bold cursor-pointer"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => setPrincipalFraction(setInstantAmount, 1n, 1n)}
                className="pixel-btn bg-[#090d16] border-2 border-[#facc15] text-[#facc15] py-1 text-[11px] font-bold hover:bg-[#facc15] hover:text-[#090d16] cursor-pointer"
              >
                MAX
              </button>
            </div>

            <div className="bg-[#090d16] border-2 border-slate-800 p-2.5 text-[11px] space-y-1.5">
              <div className="flex items-center justify-between text-slate-300">
                <span>Withdraw Gross:</span>
                <span className="font-bold text-white">
                  {formatUsdc(instantBreakdown.gross)} USDC
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Treasury Fee ({expressFeePercentLabel}):</span>
                <span className="font-bold text-[#facc15]">
                  -{formatUsdc(instantBreakdown.fee, 4)} USDC
                </span>
              </div>
              <div className="border-t border-slate-800 pt-1.5 flex items-center justify-between">
                <span className="font-bold text-slate-200">Net Received:</span>
                <span className="font-bold text-[#22c55e]">
                  {formatUsdc(instantBreakdown.net, 4)} USDC
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => runSafe(() => instantWithdraw(instantAmount))}
            disabled={!canTransact || !instantBreakdown.valid}
            className="pixel-btn w-full bg-[#facc15] text-[#090d16] border-2 border-[#fef08a] py-2.5 px-3 font-pixel text-[10px] hover:bg-[#fde047] disabled:opacity-45 cursor-pointer"
          >
            {busyAction === 'instantWithdraw'
              ? 'WITHDRAWING...'
              : 'INSTANT WITHDRAW'}
          </button>
        </div>
      </section>

      {/* Compact Contract Addresses Explorer Footer */}
      <footer className="pixel-box bg-[#0f172a] border-2 border-slate-700 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-pixel text-[9px] sm:text-[10px] text-slate-300">
            INK SEPOLIA CONTRACTS ({INK_SEPOLIA_CHAIN_ID})
          </span>
          <a
            href={INK_SEPOLIA_EXPLORER}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#38bdf8] hover:text-white"
          >
            <span>Block Explorer</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {CONTRACT_LINKS.map((item) => (
            <a
              key={item.label}
              href={`${INK_SEPOLIA_EXPLORER}/address/${item.address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#090d16] border border-slate-700 hover:border-[#38bdf8] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] transition-colors"
            >
              <span className="font-bold text-slate-300 truncate">{item.label}</span>
              <span className="inline-flex items-center gap-1 text-[#38bdf8] font-mono-retro shrink-0">
                <span>{shortHex(item.address)}</span>
                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
              </span>
            </a>
          ))}
        </div>
      </footer>
    </div>
  );
};

export default BoosterDashboard;
