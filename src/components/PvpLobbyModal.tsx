import React, { useEffect, useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import type {
  GeckoId,
  PvpDuration,
  PvpPacket,
  PvpRoomParticipant,
  PvpRules,
  PvpWagerMode,
  PvpWagerToken,
  TrackId,
} from '../types/game';
import type { Locale, TranslationDict } from '../i18n/translations';
import { getLocalizedTrack } from '../i18n/gameDataLocale';
import { GECKOS, TRACKS } from '../data/gameData';
import { fetchLiveSolanaToken, formatUsdPrice } from '../services/coingeckoService';
import {
  resolveSolanaDomainsBatch,
  type ResolvedDomain,
} from '../services/domainResolver';
import { useSolanaNetwork } from '../contexts/SolanaNetworkContext';
import {
  MAX_PVP_RACERS,
  PLATFORM_FEE_BPS,
  checkSolanaTokenBalance,
  connectGuestPeer,
  createHostPeer,
  depositToPvpEscrow,
  extractRoomCode,
  fetchEscrowConfig,
  fetchSplTokenDecimals,
  generateRoomCode,
  requestDevnetAirdrop,
  requestEscrowRefund,
  signPvpAgreement,
  type EscrowConfig,
  type PvpPeerSession,
} from '../services/pvpService';
import {
  Swords,
  X,
  Copy,
  Check,
  ShieldCheck,
  Search,
  Coins,
  Zap,
  Sparkles,
  Bot,
  Users,
  Eye,
  Droplets,
  Play,
} from 'lucide-react';

interface PvpLobbyModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRoomCode?: string | null;
  selectedGeckoId: GeckoId;
  onStartPvpMatch: (params: {
    rules: PvpRules;
    role: 'HOST' | 'GUEST' | 'SIMULATED' | 'SPECTATOR';
    peerSession: PvpPeerSession | null;
  }) => void;
  locale: Locale;
  t: TranslationDict;
}

const fmt = (tpl: string, vars: Record<string, string | number>): string =>
  Object.entries(vars).reduce(
    (acc, [k, v]) => acc.split(`{${k}}`).join(String(v)),
    tpl
  );

const DURATIONS: PvpDuration[] = [30, 60, 90, 120];

const DEFAULT_WAGER_TOKEN: PvpWagerToken = {
  id: 'solana',
  symbol: 'SOL',
  name: 'Solana',
  mintAddress: 'So11111111111111111111111111111111111111112',
  decimals: 9,
  priceUsd: 184.2,
  image: 'https://assets.coingecko.com/coins/images/4128/small/solana.png',
};

const QUICK_WAGER_TOKENS: PvpWagerToken[] = [
  DEFAULT_WAGER_TOKEN,
  {
    id: 'usd-coin',
    symbol: 'USDC',
    name: 'USD Coin',
    mintAddress: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    decimals: 6,
    priceUsd: 1.0,
    image: 'https://assets.coingecko.com/coins/images/6319/small/usdc.png',
  },
  {
    id: 'bonk',
    symbol: 'BONK',
    name: 'Bonk',
    mintAddress: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    decimals: 5,
    priceUsd: 0.000028,
    image: 'https://assets.coingecko.com/coins/images/28600/small/bonk.jpg',
  },
  {
    id: 'dogwifcoin',
    symbol: 'WIF',
    name: 'dogwifhat',
    mintAddress: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    decimals: 6,
    priceUsd: 1.85,
    image: 'https://assets.coingecko.com/coins/images/33566/small/dogwifhat.jpg',
  },
  {
    id: 'jupiter-exchange-solana',
    symbol: 'JUP',
    name: 'Jupiter',
    mintAddress: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    decimals: 6,
    priceUsd: 0.92,
    image: 'https://assets.coingecko.com/coins/images/34188/small/jup.png',
  },
];

export const PvpLobbyModal: React.FC<PvpLobbyModalProps> = ({
  isOpen,
  onClose,
  initialRoomCode,
  selectedGeckoId,
  onStartPvpMatch,
  locale,
  t,
}) => {
  const { connection } = useConnection();
  const { connected, publicKey, signMessage, signTransaction, sendTransaction } = useWallet();
  const { network, setNetwork } = useSolanaNetwork();

  const [tab, setTab] = useState<'HOST' | 'JOIN'>(initialRoomCode ? 'JOIN' : 'HOST');
  const [roomCode] = useState<string>(() => generateRoomCode());
  const [landId, setLandId] = useState<TrackId>('candy_street');
  const [durationSeconds, setDurationSeconds] = useState<PvpDuration>(60);
  const [allowNitro, setAllowNitro] = useState<boolean>(true);
  const [allowNftTraits, setAllowNftTraits] = useState<boolean>(true);
  const [fillEmptySlotsWithAi, setFillEmptySlotsWithAi] = useState<boolean>(false);
  const [wagerMode, setWagerMode] = useState<PvpWagerMode>('friendly');

  const [tokenQuery, setTokenQuery] = useState('');
  const [wagerToken, setWagerToken] = useState<PvpWagerToken>(DEFAULT_WAGER_TOKEN);
  const [wagerAmount, setWagerAmount] = useState<number>(0.1);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [checkingBalance, setCheckingBalance] = useState(false);
  const [airdropping, setAirdropping] = useState(false);

  const [hostSignature, setHostSignature] = useState<string | undefined>(undefined);
  const [escrowConfig, setEscrowConfig] = useState<EscrowConfig>({
    enabled: false,
    escrowPubkey: null,
  });
  const hostDepositSigRef = React.useRef<string | undefined>(undefined);
  const guestDepositSigRef = React.useRef<string | undefined>(undefined);
  const matchStartedRef = React.useRef<boolean>(false);
  const [hostRoomActive, setHostRoomActive] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 5-player roster & spectator state
  const [racers, setRacers] = useState<PvpRoomParticipant[]>([]);
  const [spectatorCount, setSpectatorCount] = useState<number>(0);

  // Join tab state
  const [joinInput, setJoinInput] = useState(initialRoomCode ?? '');
  const [joinedRules, setJoinedRules] = useState<PvpRules | null>(null);
  const [guestSignature, setGuestSignature] = useState<string | undefined>(undefined);
  const [guestConfirmed, setGuestConfirmed] = useState(false);
  const [guestJoining, setGuestJoining] = useState(false);
  const [assignedSpectator, setAssignedSpectator] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectProgress, setConnectProgress] = useState<{
    step: 1 | 2 | 3;
    message: string;
  } | null>(null);

  const peerSessionRef = React.useRef<PvpPeerSession | null>(null);
  const joinRetryTimerRef = React.useRef<number | null>(null);
  const racersRef = React.useRef<PvpRoomParticipant[]>([]);
  racersRef.current = racers;

  useEffect(() => {
    if (initialRoomCode) {
      setTab('JOIN');
      setJoinInput(initialRoomCode);
    }
  }, [initialRoomCode]);

  const [resolvedDomains, setResolvedDomains] = useState<Record<string, ResolvedDomain>>({});

  useEffect(() => {
    const wallets = racers.map((r) => r.wallet).filter(Boolean);
    if (wallets.length === 0) return;
    let mounted = true;
    void resolveSolanaDomainsBatch(wallets).then((res) => {
      if (mounted) {
        setResolvedDomains((prev) => ({ ...prev, ...res }));
      }
    });
    return () => {
      mounted = false;
    };
  }, [racers]);

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    void fetchEscrowConfig().then((cfg) => {
      if (mounted) setEscrowConfig(cfg);
    });
    return () => {
      mounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const myWalletStr =
    connected && publicKey ? publicKey.toBase58() : 'DemoPlayer.sol';

  const buildCurrentHostRules = (): PvpRules => {
    const isSol =
      wagerToken.symbol === 'SOL' ||
      wagerToken.mintAddress === DEFAULT_WAGER_TOKEN.mintAddress;
    return {
      roomCode,
      hostWallet: myWalletStr,
      guestWallet: '',
      landId,
      durationSeconds,
      allowNitro,
      allowNftTraits,
      fillEmptySlotsWithAi,
      wagerMode,
      wagerToken: wagerMode === 'wager' ? wagerToken : undefined,
      wagerTokenMint:
        wagerMode === 'wager' ? (isSol ? 'SOL' : wagerToken.mintAddress) : undefined,
      wagerTokenSymbol: wagerMode === 'wager' ? wagerToken.symbol : undefined,
      wagerTokenDecimals:
        wagerMode === 'wager' ? (wagerToken.decimals ?? (isSol ? 9 : 6)) : undefined,
      platformFeeBps: PLATFORM_FEE_BPS,
      wagerAmount: wagerMode === 'wager' ? wagerAmount : 0,
      hostSignature,
      escrowEnabled: escrowConfig.enabled,
      escrowPubkey: escrowConfig.escrowPubkey ?? undefined,
      hostDepositSig: hostDepositSigRef.current,
      guestDepositSig: guestDepositSigRef.current,
    };
  };

  const handleSearchWagerToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawQ = tokenQuery.trim();
    if (!rawQ) return;
    setErrorMsg(null);
    setStatusMsg(t.pvpModal.searchingToken);
    try {
      const live = await fetchLiveSolanaToken(rawQ);
      const mint = live.address || (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(rawQ) ? rawQ : DEFAULT_WAGER_TOKEN.mintAddress);
      const isSol = live.symbol === 'SOL' || mint === DEFAULT_WAGER_TOKEN.mintAddress;
      const decimals = isSol ? 9 : await fetchSplTokenDecimals(connection, mint);
      if (!live.address && live.symbol !== 'SOL' && mint === DEFAULT_WAGER_TOKEN.mintAddress) {
        setErrorMsg(t.pvpModal.tokenNoSplContract);
      }
      setWagerToken({
        id: live.id,
        symbol: live.symbol,
        name: live.name,
        mintAddress: mint,
        decimals,
        priceUsd: live.priceUsd,
        image: live.image,
      });
      setWalletBalance(null);
      setStatusMsg(
        fmt(t.pvpModal.tokenValidated, {
          symbol: live.symbol,
          decimals,
          price: formatUsdPrice(live.priceUsd),
        })
      );
    } catch {
      if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(rawQ)) {
        const decimals = await fetchSplTokenDecimals(connection, rawQ);
        setWagerToken({
          id: rawQ,
          symbol: `${rawQ.slice(0, 4)}..`,
          name: 'Solana SPL Token',
          mintAddress: rawQ,
          decimals,
          priceUsd: 0,
          image: '',
        });
        setWalletBalance(null);
        setStatusMsg(fmt(t.pvpModal.splMintDetected, { decimals }));
      } else {
        setErrorMsg(t.pvpModal.tokenValidationFailed);
        setStatusMsg(null);
      }
    }
  };

  const handleVerifyBalance = async (targetToken: PvpWagerToken, requiredAmount: number) => {
    if (!connected || !publicKey) {
      setErrorMsg(t.pvpModal.connectWalletBalance);
      return false;
    }
    setCheckingBalance(true);
    setErrorMsg(null);
    try {
      const bal = await checkSolanaTokenBalance(
        connection,
        publicKey,
        targetToken.mintAddress
      );
      setWalletBalance(bal);
      if (bal < requiredAmount) {
        setErrorMsg(
          fmt(t.pvpModal.insufficientBalance, {
            balance: bal.toFixed(4),
            symbol: targetToken.symbol,
            required: requiredAmount,
          })
        );
        return false;
      }
      setStatusMsg(
        fmt(t.pvpModal.balanceVerified, {
          balance: bal.toFixed(4),
          symbol: targetToken.symbol,
        })
      );
      return true;
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      setErrorMsg(fmt(t.pvpModal.solanaRpcError, { detail }));
      return false;
    } finally {
      setCheckingBalance(false);
    }
  };

  const triggerCountdownAndStart = (
    finalRules: PvpRules,
    role: 'HOST' | 'GUEST' | 'SIMULATED' | 'SPECTATOR',
    session: PvpPeerSession | null
  ) => {
    setCountdown(3);
    let c = 3;
    const id = window.setInterval(() => {
      c -= 1;
      if (c <= 0) {
        window.clearInterval(id);
        setCountdown(null);
        onStartPvpMatch({ rules: finalRules, role, peerSession: session });
      } else {
        setCountdown(c);
      }
    }, 800);
  };

  const handleDevnetAirdrop = async () => {
    if (!connected || !publicKey) {
      setErrorMsg(t.pvpModal.connectWalletAirdrop);
      return;
    }
    setAirdropping(true);
    setErrorMsg(null);
    try {
      const res = await requestDevnetAirdrop(connection, publicKey);
      if (res.ok) {
        setStatusMsg(t.pvpModal.airdropReceived);
        setWalletBalance(null);
      } else {
        setErrorMsg(t.pvpModal.airdropBusy);
      }
    } catch {
      setErrorMsg(t.network.faucetErr);
    } finally {
      setAirdropping(false);
    }
  };

  const handleCreateHostRoom = async () => {
    setErrorMsg(null);
    let rules = buildCurrentHostRules();
    matchStartedRef.current = false;

    if (wagerMode === 'wager') {
      const okBal = await handleVerifyBalance(wagerToken, wagerAmount);
      if (!okBal) return;
      if (!signMessage) {
        setErrorMsg(t.pvpModal.walletNeedsSignMessage);
        return;
      }
      try {
        const sig = await signPvpAgreement(signMessage, rules, 'HOST');
        setHostSignature(sig);
        rules = { ...rules, hostSignature: sig };
      } catch {
        setErrorMsg(t.pvpModal.signatureCanceled);
        return;
      }

      if (escrowConfig.enabled && escrowConfig.escrowPubkey && wagerAmount > 0) {
        if (!connected || !publicKey) {
          setErrorMsg(t.pvpModal.connectWalletEscrow);
          return;
        }
        try {
          const depSig = await depositToPvpEscrow({
            connection,
            fromPubkey: publicKey,
            escrowPubkey: escrowConfig.escrowPubkey,
            amount: wagerAmount,
            wagerTokenMint: rules.wagerTokenMint,
            decimals: rules.wagerTokenDecimals,
            onStatus: setStatusMsg,
            signTransaction,
            sendTransaction,
          });
          hostDepositSigRef.current = depSig;
          rules = {
            ...rules,
            escrowEnabled: true,
            escrowPubkey: escrowConfig.escrowPubkey,
            hostDepositSig: depSig,
          };
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : t.pvpModal.escrowDepositError
          );
          setStatusMsg(null);
          return;
        }
      }
    } else if (connected && signMessage) {
      try {
        const sig = await signPvpAgreement(signMessage, rules, 'HOST');
        setHostSignature(sig);
        rules = { ...rules, hostSignature: sig };
      } catch {
        // Optional in friendly mode
      }
    }

    peerSessionRef.current?.close();
    const initialHostParticipant: PvpRoomParticipant = {
      peerId: 'host',
      wallet: myWalletStr,
      geckoId: selectedGeckoId,
      role: 'HOST',
      signed: Boolean(rules.hostSignature),
    };
    setRacers([initialHostParticipant]);
    setSpectatorCount(0);

    const session = createHostPeer({
      roomCode: rules.roomCode,
      hostWallet: myWalletStr,
      hostGeckoId: selectedGeckoId,
      getRules: () => ({
        ...rules,
        hostDepositSig: hostDepositSigRef.current ?? rules.hostDepositSig,
        guestDepositSig: guestDepositSigRef.current ?? rules.guestDepositSig,
        participants: racersRef.current,
      }),
      onRosterChange: (nextRacers, nextSpectators) => {
        setRacers(nextRacers);
        setSpectatorCount(nextSpectators);
      },
      onPacket: (packet: PvpPacket) => {
        if (packet.type === 'GUEST_JOIN') {
          if (packet.guestDepositSig) {
            guestDepositSigRef.current = packet.guestDepositSig;
          }
          setStatusMsg(
            fmt(t.pvpModal.racerConnected, {
              count: racersRef.current.length,
              max: MAX_PVP_RACERS,
            })
          );
        }
      },
      onError: (err) => setErrorMsg(err),
    });

    peerSessionRef.current = session;
    setHostRoomActive(true);
    setStatusMsg(fmt(t.pvpModal.roomOpened, { code: rules.roomCode }));
  };

  const handleLaunchHostRace = () => {
    const session = peerSessionRef.current;
    if (!session) return;
    matchStartedRef.current = true;
    const currentRacers = racersRef.current;
    const firstGuest = currentRacers.find((r) => r.role === 'RACER');
    const finalRules: PvpRules = {
      ...buildCurrentHostRules(),
      guestWallet: firstGuest?.wallet ?? '',
      hostDepositSig: hostDepositSigRef.current,
      guestDepositSig: guestDepositSigRef.current,
      participants: currentRacers,
      fillEmptySlotsWithAi,
    };
    session.markMatchStarted?.();
    session.send({
      type: 'COUNTDOWN_START',
      startAtMs: Date.now() + 2400,
      participants: currentRacers,
      fillEmptySlotsWithAi,
    });
    triggerCountdownAndStart(finalRules, 'HOST', session);
  };

  const handleCopyInviteLink = async () => {
    const link = `${window.location.origin}/?pvp=${roomCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setStatusMsg(fmt(t.pvpModal.inviteLinkPrefix, { link }));
    }
  };

  const handleConnectAsGuest = () => {
    const code = extractRoomCode(joinInput);
    if (code.length < 4) {
      setErrorMsg(t.pvpModal.invalidRoomCode);
      return;
    }
    if (joinRetryTimerRef.current) {
      window.clearInterval(joinRetryTimerRef.current);
      joinRetryTimerRef.current = null;
    }
    setErrorMsg(null);
    setAssignedSpectator(false);
    setGuestConfirmed(false);
    setGuestJoining(false);
    setJoinedRules(null);
    setIsConnecting(true);
    setConnectProgress({ step: 1, message: t.pvpModal.connectingStep1 });
    setStatusMsg(fmt(t.pvpModal.connectingToRoom, { code }));
    peerSessionRef.current?.close();

    const session = connectGuestPeer({
      roomCode: code,
      onProgress: (step, message) => {
        setConnectProgress({ step, message });
        setStatusMsg(message);
      },
      onConnected: () => {
        setStatusMsg(t.pvpModal.syncingRoomStep3);
      },
      onPacket: (packet: PvpPacket) => {
        if (packet.type === 'RULES_SYNC') {
          setIsConnecting(false);
          setConnectProgress(null);
          setJoinedRules(packet.rules);
          setStatusMsg((prev) =>
            prev && prev.startsWith('✅')
              ? prev
              : t.pvpModal.rulesReceivedPrompt
          );
        } else if (packet.type === 'ROOM_ROSTER') {
          setIsConnecting(false);
          setConnectProgress(null);
          setRacers(packet.racers);
          setSpectatorCount(packet.spectatorCount);
          if (packet.rules) {
            setJoinedRules(packet.rules);
          }

          const inRoster = packet.racers.some(
            (r) =>
              (session.guestId && r.peerId === session.guestId) ||
              (myWalletStr !== 'DemoPlayer.sol' && r.wallet === myWalletStr)
          );

          if (inRoster) {
            if (joinRetryTimerRef.current) {
              window.clearInterval(joinRetryTimerRef.current);
              joinRetryTimerRef.current = null;
            }
            setGuestJoining(false);
            setGuestConfirmed(true);
            setStatusMsg(
              fmt(t.pvpModal.inRoomWaitingHost, {
                count: packet.racers.length,
                max: MAX_PVP_RACERS,
              })
            );
          } else if (packet.assignedRole === 'spectator') {
            if (joinRetryTimerRef.current) {
              window.clearInterval(joinRetryTimerRef.current);
              joinRetryTimerRef.current = null;
            }
            setGuestJoining(false);
            setAssignedSpectator(true);
            setStatusMsg(
              packet.matchStarted
                ? t.pvpModal.raceStartedSpectator
                : t.pvpModal.roomFullSpectator
            );
          }
        } else if (packet.type === 'COUNTDOWN_START') {
          if (joinRetryTimerRef.current) {
            window.clearInterval(joinRetryTimerRef.current);
            joinRetryTimerRef.current = null;
          }
          setJoinedRules((curr) => {
            if (curr) {
              const updatedRules: PvpRules = {
                ...curr,
                guestWallet: myWalletStr,
                guestSignature,
                guestDepositSig: guestDepositSigRef.current ?? curr.guestDepositSig,
                participants: packet.participants ?? racersRef.current,
                fillEmptySlotsWithAi: packet.fillEmptySlotsWithAi ?? curr.fillEmptySlotsWithAi,
              };
              const isSpec =
                assignedSpectator ||
                !(packet.participants ?? racersRef.current).some(
                  (p) =>
                    ((session.guestId && p.peerId === session.guestId) ||
                      p.wallet === myWalletStr) &&
                    p.role !== 'SPECTATOR'
                );
              triggerCountdownAndStart(
                updatedRules,
                isSpec ? 'SPECTATOR' : 'GUEST',
                session
              );
            }
            return curr;
          });
        }
      },
      onError: (err) => {
        setIsConnecting(false);
        setConnectProgress(null);
        setStatusMsg(null);
        setErrorMsg(err);
      },
    });

    peerSessionRef.current = session;
  };

  const handleEnterSpectatorMode = () => {
    if (!joinedRules || !peerSessionRef.current) return;
    onStartPvpMatch({
      rules: {
        ...joinedRules,
        participants: racersRef.current,
      },
      role: 'SPECTATOR',
      peerSession: peerSessionRef.current,
    });
  };

  const handleConfirmGuestJoin = async () => {
    if (!joinedRules || !peerSessionRef.current) return;
    setErrorMsg(null);
    let sig = guestSignature;
    let depSig = guestDepositSigRef.current;

    if (joinedRules.wagerMode === 'wager' && (joinedRules.wagerToken || joinedRules.wagerTokenMint)) {
      const targetTok: PvpWagerToken = joinedRules.wagerToken ?? {
        id: joinedRules.wagerTokenMint ?? 'solana',
        symbol: joinedRules.wagerTokenSymbol ?? 'SOL',
        name: joinedRules.wagerTokenSymbol ?? 'SOL',
        mintAddress: joinedRules.wagerTokenMint ?? 'SOL',
        decimals: joinedRules.wagerTokenDecimals ?? 9,
        priceUsd: 0,
        image: '',
      };
      const okBal = await handleVerifyBalance(
        {
          ...targetTok,
          mintAddress: joinedRules.wagerTokenMint || targetTok.mintAddress,
          symbol: joinedRules.wagerTokenSymbol || targetTok.symbol,
        },
        joinedRules.wagerAmount
      );
      if (!okBal) return;
      if (!signMessage) {
        setErrorMsg(t.pvpModal.walletNeedsSignMessage);
        return;
      }
      try {
        sig = await signPvpAgreement(signMessage, joinedRules, 'GUEST');
        setGuestSignature(sig);
      } catch {
        setErrorMsg(t.pvpModal.signatureCanceled);
        return;
      }

      if (joinedRules.escrowEnabled && joinedRules.escrowPubkey && joinedRules.wagerAmount > 0 && !depSig) {
        if (!connected || !publicKey) {
          setErrorMsg(t.pvpModal.connectWalletEscrow);
          return;
        }
        try {
          depSig = await depositToPvpEscrow({
            connection,
            fromPubkey: publicKey,
            escrowPubkey: joinedRules.escrowPubkey,
            amount: joinedRules.wagerAmount,
            wagerTokenMint: joinedRules.wagerTokenMint || targetTok.mintAddress,
            decimals: joinedRules.wagerTokenDecimals ?? targetTok.decimals,
            onStatus: setStatusMsg,
            signTransaction,
            sendTransaction,
          });
          guestDepositSigRef.current = depSig;
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : t.pvpModal.escrowDepositError
          );
          setStatusMsg(null);
          return;
        }
      }
    } else if (connected && signMessage) {
      try {
        sig = await signPvpAgreement(signMessage, joinedRules, 'GUEST');
        setGuestSignature(sig);
      } catch {
        // Optional in friendly mode
      }
    }

    const sendJoinPacket = () => {
      peerSessionRef.current?.send({
        type: 'GUEST_JOIN',
        guestId: peerSessionRef.current?.guestId,
        wallet: myWalletStr,
        guestSignature: sig,
        guestDepositSig: depSig,
        geckoId: selectedGeckoId,
      });
    };

    setGuestJoining(true);
    setStatusMsg(t.pvpModal.sendingJoinToHost);
    sendJoinPacket();

    if (joinRetryTimerRef.current) {
      window.clearInterval(joinRetryTimerRef.current);
    }
    joinRetryTimerRef.current = window.setInterval(() => {
      sendJoinPacket();
    }, 1500);
  };

  const handleSimulateSoloDuel = () => {
    const rules: PvpRules = {
      ...buildCurrentHostRules(),
      guestWallet: 'SimRival9xKpSeeker777',
      hostSignature: hostSignature ?? 'sim_host_sig_verified',
      guestSignature: 'sim_guest_sig_verified',
    };
    triggerCountdownAndStart(rules, 'SIMULATED', null);
  };

  const handleClose = () => {
    if (joinRetryTimerRef.current) {
      window.clearInterval(joinRetryTimerRef.current);
      joinRetryTimerRef.current = null;
    }

    if (
      hostRoomActive &&
      !matchStartedRef.current &&
      hostDepositSigRef.current &&
      wagerMode === 'wager' &&
      connected &&
      publicKey
    ) {
      const sigToRefund = hostDepositSigRef.current;
      hostDepositSigRef.current = undefined;
      void requestEscrowRefund({
        roomId: roomCode,
        network,
        tokenMint: buildCurrentHostRules().wagerTokenMint,
        amount: wagerAmount,
        hostWallet: publicKey.toBase58(),
        hostDepositSig: sigToRefund,
      }).catch(() => {});
    }

    peerSessionRef.current?.close();
    peerSessionRef.current = null;
    setHostRoomActive(false);
    setJoinedRules(null);
    setAssignedSpectator(false);
    setGuestConfirmed(false);
    setGuestJoining(false);
    setRacers([]);
    setSpectatorCount(0);
    setCountdown(null);
    onClose();
  };

  const selectedLand = TRACKS.find((track) => track.id === landId) ?? TRACKS[0];
  const selectedLandLoc = getLocalizedTrack(selectedLand, locale);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 overflow-y-auto p-3 sm:p-4 flex items-start sm:items-center justify-center">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto my-auto pixel-box-purple bg-[#0f172a] p-4 sm:p-5 relative space-y-3">
        {/* Header */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] bg-[#090d16] border border-slate-700 px-2 py-1.5">
          <span className="text-emerald-300 font-bold">{t.pvpStrip.step1}</span>
          <span className="text-slate-500">→</span>
          <span className="text-cyan-300 font-bold">{t.pvpStrip.step2}</span>
          <span className="text-slate-500">→</span>
          <span className="text-amber-300 font-bold">{t.pvpStrip.step3}</span>
          <span className={`ml-auto px-1.5 py-0.5 border font-bold ${network === 'devnet' ? 'border-emerald-400 text-emerald-300' : 'border-amber-400 text-amber-300'}`}>
            {network === 'devnet' ? t.pvpStrip.devnetBadge : t.pvpStrip.mainnetBadge}
          </span>
        </div>
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Swords className="h-5 w-5 text-[#22c55e]" />
            <h2 className="font-pixel text-xs sm:text-sm text-white">
              {t.pvpModal.title}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#090d16] border border-slate-700 p-0.5 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setNetwork('devnet')}
                className={`px-2 py-0.5 cursor-pointer ${
                  network === 'devnet'
                    ? 'bg-amber-400 text-[#090d16]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.network.devnet}
              </button>
              <button
                type="button"
                onClick={() => setNetwork('mainnet-beta')}
                className={`px-2 py-0.5 cursor-pointer ${
                  network === 'mainnet-beta'
                    ? 'bg-[#9333ea] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.network.mainnet}
              </button>
            </div>
            {network === 'devnet' && (
              <button
                type="button"
                disabled={airdropping}
                onClick={() => void handleDevnetAirdrop()}
                className="pixel-btn bg-amber-400/15 border border-amber-400 text-amber-300 px-2 py-1 text-[10px] font-bold flex items-center gap-1 hover:bg-amber-400/25 cursor-pointer disabled:opacity-50"
              >
                <Droplets className="h-3 w-3" />
                <span>{airdropping ? t.network.faucetSending : t.network.faucet}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Synchronized Countdown Overlay */}
        {countdown !== null && (
          <div className="my-6 py-8 border-2 border-[#22c55e] bg-[#090d16] text-center">
            <div className="text-xs text-slate-400 mb-2">{t.pvpModal.syncedDuel}</div>
            <div className="font-pixel text-4xl text-[#22c55e] animate-pulse">
              {countdown}
            </div>
          </div>
        )}

        {countdown === null && (
          <>
            {/* Tabs */}
            <div className="grid grid-cols-2 gap-2 my-3">
              <button
                type="button"
                onClick={() => {
                  setTab('HOST');
                  setErrorMsg(null);
                }}
                className={`py-2 text-xs font-bold border-2 cursor-pointer flex items-center justify-center gap-1.5 ${
                  tab === 'HOST'
                    ? 'bg-[#22c55e] border-emerald-300 text-[#090d16]'
                    : 'bg-[#090d16] border-slate-700 text-slate-300'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> {t.pvpModal.tabHost}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('JOIN');
                  setErrorMsg(null);
                }}
                className={`py-2 text-xs font-bold border-2 cursor-pointer flex items-center justify-center gap-1.5 ${
                  tab === 'JOIN'
                    ? 'bg-[#9333ea] border-purple-400 text-white'
                    : 'bg-[#090d16] border-slate-700 text-slate-300'
                }`}
              >
                <Users className="h-3.5 w-3.5" /> {t.pvpModal.tabJoin}
              </button>
            </div>

            {tab === 'HOST' ? (
              <div className="space-y-3 text-xs">
                {/* Land & Duration */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {t.pvpModal.landLabel}
                    </label>
                    <select
                      value={landId}
                      onChange={(e) => setLandId(e.target.value as TrackId)}
                      disabled={hostRoomActive}
                      className="w-full bg-[#090d16] border-2 border-slate-700 px-2.5 py-2 text-xs text-white"
                    >
                      {TRACKS.map((track) => (
                        <option key={track.id} value={track.id}>
                          {getLocalizedTrack(track, locale).name} ({track.difficulty})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {t.pvpModal.durationLabel}
                    </label>
                    <div className="grid grid-cols-4 gap-1">
                      {DURATIONS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          disabled={hostRoomActive}
                          onClick={() => setDurationSeconds(sec)}
                          className={`py-2 border-2 font-bold cursor-pointer ${
                            durationSeconds === sec
                              ? 'border-[#22c55e] bg-[#22c55e]/20 text-[#22c55e]'
                              : 'border-slate-700 bg-[#090d16] text-slate-400'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Nitro & NFTs/Traits Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {t.pvpModal.nitroLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        disabled={hostRoomActive}
                        onClick={() => setAllowNitro(true)}
                        className={`py-1.5 border-2 font-bold cursor-pointer ${
                          allowNitro
                            ? 'border-[#22c55e] bg-[#22c55e]/20 text-[#22c55e]'
                            : 'border-slate-700 bg-[#090d16] text-slate-400'
                        }`}
                      >
                        {t.pvpModal.nitroAllowed}
                      </button>
                      <button
                        type="button"
                        disabled={hostRoomActive}
                        onClick={() => setAllowNitro(false)}
                        className={`py-1.5 border-2 font-bold cursor-pointer ${
                          !allowNitro
                            ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                            : 'border-slate-700 bg-[#090d16] text-slate-400'
                        }`}
                      >
                        {t.pvpModal.nitroDisabled}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {t.pvpModal.nftsTraitsLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        disabled={hostRoomActive}
                        onClick={() => setAllowNftTraits(true)}
                        className={`py-1.5 border-2 font-bold cursor-pointer ${
                          allowNftTraits
                            ? 'border-[#9333ea] bg-[#9333ea]/25 text-purple-200'
                            : 'border-slate-700 bg-[#090d16] text-slate-400'
                        }`}
                      >
                        {t.pvpModal.nftsActive}
                      </button>
                      <button
                        type="button"
                        disabled={hostRoomActive}
                        onClick={() => setAllowNftTraits(false)}
                        className={`py-1.5 border-2 font-bold cursor-pointer ${
                          !allowNftTraits
                            ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                            : 'border-slate-700 bg-[#090d16] text-slate-400'
                        }`}
                      >
                        {t.pvpModal.nftsBalanced}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Friendly vs Wager Mode */}
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    {t.pvpModal.duelModeLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={hostRoomActive}
                      onClick={() => setWagerMode('friendly')}
                      className={`py-2 border-2 font-bold cursor-pointer ${
                        wagerMode === 'friendly'
                          ? 'border-[#22c55e] bg-[#22c55e]/20 text-[#22c55e]'
                          : 'border-slate-700 bg-[#090d16] text-slate-400'
                      }`}
                    >
                      {t.pvpModal.friendlyMode}
                    </button>
                    <button
                      type="button"
                      disabled={hostRoomActive}
                      onClick={() => setWagerMode('wager')}
                      className={`py-2 border-2 font-bold cursor-pointer flex items-center justify-center gap-1.5 ${
                        wagerMode === 'wager'
                          ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                          : 'border-slate-700 bg-[#090d16] text-slate-400'
                      }`}
                    >
                      <Coins className="h-3.5 w-3.5" /> {t.pvpModal.wagerMode}
                    </button>
                  </div>
                </div>

                {/* Wager Token Search & Balance Check */}
                {wagerMode === 'wager' && (
                  <div className="p-3 border-2 border-amber-400/50 bg-[#090d16] grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Left Column: Quick Tokens, Search, Amount & Balance */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10px] text-slate-400 mr-0.5">{t.pvpModal.quickTokensLabel}</span>
                        {QUICK_WAGER_TOKENS.map((qt) => {
                          const active = wagerToken.symbol === qt.symbol;
                          return (
                            <button
                              key={qt.symbol}
                              type="button"
                              disabled={hostRoomActive}
                              onClick={() => {
                                setWagerToken(qt);
                                setWalletBalance(null);
                                setErrorMsg(null);
                              }}
                              className={`px-1.5 py-0.5 text-[10px] font-bold border cursor-pointer ${
                                active
                                  ? 'bg-amber-400 border-amber-200 text-[#090d16]'
                                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-400'
                              }`}
                            >
                              {qt.symbol}
                            </button>
                          );
                        })}
                      </div>

                      <form onSubmit={handleSearchWagerToken} className="flex gap-1.5">
                        <div className="relative flex-1 min-w-0">
                          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={tokenQuery}
                            onChange={(e) => setTokenQuery(e.target.value)}
                            placeholder={t.pvpModal.tokenSearchPlaceholder}
                            className="w-full bg-slate-900 border border-slate-700 pl-7 pr-2 py-1 text-[11px] text-white"
                          />
                        </div>
                        <button
                          type="submit"
                          className="pixel-btn bg-[#9333ea] border border-purple-400 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer shrink-0"
                        >
                          {t.pvpModal.validateBtn}
                        </button>
                      </form>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          {wagerToken.image && (
                            <img
                              src={wagerToken.image}
                              alt={wagerToken.symbol}
                              className="w-5 h-5 border border-slate-700 shrink-0"
                            />
                          )}
                          <div className="truncate text-[11px]">
                            <span className="font-bold text-white">{wagerToken.symbol}</span>{' '}
                            <span className="text-slate-400">
                              ({wagerToken.priceUsd > 0 ? formatUsdPrice(wagerToken.priceUsd) : `${wagerToken.decimals ?? 6} dec`})
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={wagerToken.symbol === 'SOL' ? 0.002 : 0.001}
                            step={0.001}
                            value={wagerAmount}
                            onChange={(e) => setWagerAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                            className="w-20 bg-slate-900 border border-slate-700 px-1.5 py-1 text-white font-bold text-right text-[11px]"
                          />
                          <span className="text-[#22c55e] font-bold text-[10px]">
                            ≈ ${(wagerAmount * wagerToken.priceUsd).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {wagerToken.symbol === 'SOL' && (
                        <div className="text-[9px] text-slate-400">
                          {t.pvpModal.minSolRentNote}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400 truncate">
                          {walletBalance !== null
                            ? `${t.pvpModal.balancePrefix} ${walletBalance.toFixed(4)} ${wagerToken.symbol}`
                            : t.pvpModal.verifyBalanceHint}
                        </span>
                        <button
                          type="button"
                          disabled={checkingBalance}
                          onClick={() => void handleVerifyBalance(wagerToken, wagerAmount)}
                          className="text-cyan-300 underline cursor-pointer shrink-0 ml-2"
                        >
                          {checkingBalance ? t.pvpModal.checkingBalanceBtn : t.pvpModal.verifyBalanceBtn}
                        </button>
                      </div>
                    </div>

                    {/* Right Column: 95%/5% Breakdown & Non-Custodial / Mainnet Notice */}
                    <div className="flex flex-col justify-between gap-2">
                      <div className="p-2 border border-amber-400/30 bg-amber-950/15 text-[11px] space-y-0.5">
                        <div className="flex justify-between text-slate-300">
                          <span>{t.pvpModal.wagerPerPlayer}</span>
                          <strong className="text-white">
                            {wagerAmount} {wagerToken.symbol}
                          </strong>
                        </div>
                        <div className="flex justify-between text-amber-300">
                          <span>{t.pvpModal.platformFee}</span>
                          <strong>
                            {(wagerAmount * 0.05).toFixed(4)} {wagerToken.symbol}
                          </strong>
                        </div>
                        <div className="flex justify-between text-[#22c55e]">
                          <span>{t.pvpModal.winnerNetPrize}</span>
                          <strong>
                            {(wagerAmount * 0.95).toFixed(4)} {wagerToken.symbol}
                          </strong>
                        </div>
                      </div>

                      <div className="p-2 border border-cyan-500/40 bg-cyan-950/25 text-[10px] text-cyan-200 leading-snug space-y-1">
                        <div>
                          <ShieldCheck className="h-3.5 w-3.5 inline mr-1 text-cyan-300" />
                          {t.network.nonCustodialNote}
                        </div>
                        {network === 'mainnet-beta' && (
                          <div className="text-amber-300 font-semibold">
                            {t.pvpModal.mainnetAtomicNote}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Room Code, 5-Slot Roster & Invite Link */}
                {hostRoomActive ? (
                  <div className="p-3 border-2 border-[#22c55e] bg-[#22c55e]/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] text-slate-300">{t.pvpModal.roomCodeLabel}</div>
                        <div className="font-pixel text-base text-[#22c55e]">{roomCode}</div>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-bold">
                        <span className="px-2 py-1 bg-[#090d16] border border-[#22c55e]/60 text-[#22c55e]">
                          {t.spectator.playersCount}: {racers.length}/{MAX_PVP_RACERS}
                        </span>
                        <span className="px-2 py-1 bg-[#090d16] border border-cyan-400/50 text-cyan-300 flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" /> {spectatorCount} {t.spectator.spectatorsCount}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyInviteLink()}
                        className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-3 py-2 font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        <span>{copiedLink ? t.pvpModal.linkCopiedBtn : t.pvpModal.copyInviteLinkBtn}</span>
                      </button>
                    </div>

                    <div className="px-2.5 py-1.5 bg-[#090d16]/85 border border-[#22c55e]/40 text-[11px] text-emerald-200 flex flex-wrap items-center justify-between gap-2">
                      <span>⚡ {t.pvpExtra.noWaitNote}.</span>
                      <a
                        href="https://t.me/geckodashdotfun"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-300 hover:text-sky-200 hover:underline font-bold shrink-0"
                      >
                        {t.community.findRivalsTg} ↗
                      </a>
                    </div>

                    {/* 5 Racer Slots */}
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                      {Array.from({ length: MAX_PVP_RACERS }).map((_, idx) => {
                        const p = racers[idx];
                        const geckoObj = p ? GECKOS.find((g) => g.id === p.geckoId) : null;
                        return (
                          <div
                            key={idx}
                            className={`p-2 border text-[10px] ${
                              p
                                ? 'border-[#22c55e] bg-[#090d16] text-white'
                                : 'border-dashed border-slate-700 bg-[#090d16]/50 text-slate-500'
                            }`}
                          >
                            <div className="font-bold flex items-center justify-between">
                              <span>{t.pvpModal.slotLabel} {idx + 1}</span>
                              {p && (
                                <span className="text-[9px] text-[#22c55e]">
                                  {p.role === 'HOST' ? t.pvpModal.roleHost.toUpperCase() : 'OK'}
                                </span>
                              )}
                            </div>
                            {p ? (
                              <>
                                <div className="truncate font-mono text-[9px] text-slate-300 mt-0.5">
                                  {resolvedDomains[p.wallet]?.domain ? (
                                    <span className="text-cyan-300 font-bold">
                                      {resolvedDomains[p.wallet]?.domain}
                                    </span>
                                  ) : p.wallet.length > 10 ? (
                                    `${p.wallet.slice(0, 4)}...${p.wallet.slice(-4)}`
                                  ) : (
                                    p.wallet
                                  )}
                                </div>
                                <div className="truncate text-[9px] text-purple-300">
                                  {geckoObj?.name ?? p.geckoId}
                                </div>
                              </>
                            ) : (
                              <div className="text-[9px] mt-1">{t.pvpModal.waitingSlot}</div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 p-2 border border-slate-700 bg-[#090d16] text-[11px]">
                      <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                        <input
                          type="checkbox"
                          checked={fillEmptySlotsWithAi}
                          onChange={(e) => setFillEmptySlotsWithAi(e.target.checked)}
                          className="accent-[#22c55e] w-3.5 h-3.5 cursor-pointer"
                        />
                        <span>{t.pvpModal.fillAiBotsLabel}</span>
                      </label>
                      <span className="text-[10px] text-[#22c55e] font-bold">
                        {t.pvpModal.startFromTwoNote}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={racers.length < 2}
                      onClick={handleLaunchHostRace}
                      className="pixel-btn w-full py-2.5 bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] font-pixel text-[11px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                    >
                      <Play className="h-4 w-4" />
                      <span>
                        {racers.length < 2
                          ? t.pvpModal.waitingForRivalBtn
                          : fmt(t.pvpModal.startNowBtn, { count: racers.length, max: MAX_PVP_RACERS })}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleCreateHostRoom()}
                      className="pixel-btn py-2.5 bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] font-pixel text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>{fmt(t.pvpModal.openRoomBtn, { code: roomCode })}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSimulateSoloDuel}
                      className="pixel-btn py-2.5 bg-[#9333ea] border-2 border-purple-400 text-white font-pixel text-[10px] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Bot className="h-4 w-4" />
                      <span>{t.pvpModal.simulateDuelBtn}</span>
                    </button>
                  </div>
                )}

                <div className="text-[10px] text-slate-400">
                  {t.pvpModal.selectedLandLabel}{' '}
                  <strong className="text-white">{selectedLandLoc.name}</strong> •{' '}
                  {allowNitro ? t.pvpModal.summaryNitroAllowed : t.pvpModal.summaryNoNitro} •{' '}
                  {allowNftTraits ? t.pvpModal.summaryNftsActive : t.pvpModal.summaryBalancedMode}
                </div>
              </div>
            ) : (
              /* JOIN TAB */
              <div className="space-y-3 text-xs">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value)}
                    placeholder={t.pvpModal.joinInputPlaceholder}
                    className="flex-1 bg-[#090d16] border-2 border-slate-700 focus:border-[#9333ea] outline-none px-3 py-2 text-white"
                  />
                  <button
                    type="button"
                    disabled={isConnecting}
                    onClick={handleConnectAsGuest}
                    className="pixel-btn bg-[#9333ea] border-2 border-purple-400 text-white px-4 py-2 font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isConnecting ? t.pvpModal.connectingBtn : t.pvpModal.connectBtn}
                  </button>
                </div>

                {isConnecting && connectProgress && (
                  <div className="p-2.5 border border-[#9333ea]/60 bg-[#090d16] space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-purple-200">
                      <span>{connectProgress.message}</span>
                      <span className="text-[#22c55e]">{connectProgress.step}/3</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {[1, 2, 3].map((s) => (
                        <div
                          key={s}
                          className={`h-1.5 ${
                            s <= connectProgress.step
                              ? 'bg-[#22c55e]'
                              : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {joinedRules && (
                  <div className="p-3 border-2 border-[#22c55e] bg-[#090d16] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-pixel text-[11px] text-[#22c55e]">
                        {fmt(t.pvpModal.hostRulesTitle, { code: joinedRules.roomCode })}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-bold">
                        <span className="text-[#22c55e]">
                          {t.spectator.playersCount}: {racers.length}/{MAX_PVP_RACERS}
                        </span>
                        <span className="text-cyan-300 flex items-center gap-1">
                          <Eye className="h-3 w-3" /> {spectatorCount}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        {t.pvpModal.summaryLand}{' '}
                        <strong className="text-white">
                          {(() => {
                            const joinedTrack = TRACKS.find((track) => track.id === joinedRules.landId);
                            return joinedTrack ? getLocalizedTrack(joinedTrack, locale).name : joinedRules.landId;
                          })()}
                        </strong>
                      </div>
                      <div>
                        {t.pvpModal.summaryDuration} <strong className="text-white">{joinedRules.durationSeconds}s</strong>
                      </div>
                      <div>
                        {t.pvpModal.summaryNitro}{' '}
                        <strong className={joinedRules.allowNitro ? 'text-[#22c55e]' : 'text-rose-400'}>
                          {joinedRules.allowNitro ? t.pvpModal.nitroAllowed : t.pvpModal.nitroDisabled}
                        </strong>
                      </div>
                      <div>
                        {t.pvpModal.nftsTraitsLabel}{' '}
                        <strong className="text-purple-300">
                          {joinedRules.allowNftTraits ? t.pvpModal.nftsActive : t.pvpModal.nftsBalanced}
                        </strong>
                      </div>
                      <div className="col-span-2">
                        {t.pvpModal.summaryMode}{' '}
                        <strong className="text-amber-300">
                          {joinedRules.wagerMode === 'wager' && joinedRules.wagerToken
                            ? fmt(t.pvpModal.wagerSummaryValue, {
                                amount: joinedRules.wagerAmount,
                                symbol: joinedRules.wagerToken.symbol,
                                usd: (joinedRules.wagerAmount * joinedRules.wagerToken.priceUsd).toFixed(2),
                              })
                            : t.pvpModal.friendlyMode}
                        </strong>
                      </div>
                    </div>

                    {joinedRules.wagerMode === 'wager' && (
                      <div className="p-2 border border-amber-400/30 bg-amber-950/15 text-[11px] space-y-0.5">
                        <div className="flex justify-between text-slate-300">
                          <span>{t.pvpModal.wagerPerPlayer}</span>
                          <strong className="text-white">
                            {joinedRules.wagerAmount} {joinedRules.wagerTokenSymbol || joinedRules.wagerToken?.symbol || 'SOL'}
                          </strong>
                        </div>
                        <div className="flex justify-between text-amber-300">
                          <span>{t.pvpModal.platformFee}</span>
                          <strong>
                            {(joinedRules.wagerAmount * 0.05).toFixed(4)} {joinedRules.wagerTokenSymbol || joinedRules.wagerToken?.symbol || 'SOL'}
                          </strong>
                        </div>
                        <div className="flex justify-between text-[#22c55e]">
                          <span>{t.pvpModal.winnerNetPrize}</span>
                          <strong>
                            {(joinedRules.wagerAmount * 0.95).toFixed(4)} {joinedRules.wagerTokenSymbol || joinedRules.wagerToken?.symbol || 'SOL'}
                          </strong>
                        </div>
                      </div>
                    )}

                    {/* Connected Racers List (Rival View) */}
                    {racers.length > 0 && (
                      <div className="p-2 border border-slate-700 bg-slate-900/70 space-y-1">
                        <div className="text-[10px] font-bold text-[#22c55e]">
                          {fmt(t.pvpModal.playersInRoom, { count: racers.length, max: MAX_PVP_RACERS })}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                          {racers.map((p, idx) => {
                            const geckoObj = GECKOS.find((g) => g.id === p.geckoId);
                            const resolvedDom = resolvedDomains[p.wallet]?.domain;
                            const shortW =
                              p.wallet.length > 10
                                ? `${p.wallet.slice(0, 4)}...${p.wallet.slice(-4)}`
                                : p.wallet;
                            return (
                              <div
                                key={`${p.peerId}-${idx}`}
                                className="px-2 py-1 border border-[#22c55e]/50 bg-[#090d16] text-[10px] flex items-center justify-between gap-2"
                              >
                                <span className="font-bold text-white truncate">
                                  {idx + 1}. {p.role === 'HOST' ? t.pvpModal.roleHost : t.pvpModal.roleRival} (
                                  {resolvedDom ? (
                                    <span className="text-cyan-300">{resolvedDom}</span>
                                  ) : (
                                    shortW
                                  )}
                                  )
                                </span>
                                <span className="text-[9px] text-purple-300 shrink-0">
                                  {geckoObj?.name ?? p.geckoId}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {joinedRules.wagerMode === 'wager' && (
                      <div className="p-2 border border-cyan-500/40 bg-cyan-950/25 text-[10px] text-cyan-200 space-y-1">
                        <div>{t.network.nonCustodialNote}</div>
                        {network === 'mainnet-beta' && (
                          <div className="text-amber-300 font-semibold">
                            {t.pvpModal.mainnetAtomicNote}
                          </div>
                        )}
                      </div>
                    )}

                    {assignedSpectator ? (
                      <div className="space-y-2">
                        <div className="p-2 border border-cyan-400 bg-cyan-950/40 text-cyan-200 text-[11px] flex items-center gap-2">
                          <Eye className="h-4 w-4 text-cyan-300 shrink-0" />
                          <span>{t.pvpModal.spectatorAssignedNotice}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleEnterSpectatorMode}
                          className="pixel-btn w-full py-2.5 bg-cyan-400 border-2 border-cyan-200 text-[#090d16] font-pixel text-[11px] flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" /> {t.pvpModal.enterSpectatorBtn}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={guestConfirmed || guestJoining}
                        onClick={() => void handleConfirmGuestJoin()}
                        className="pixel-btn w-full py-2.5 bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] font-pixel text-[11px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                      >
                        <Zap className="h-4 w-4" />
                        <span>
                          {guestConfirmed
                            ? fmt(t.pvpModal.inRoomWaitingBtn, {
                                count: racers.length,
                                max: MAX_PVP_RACERS,
                              })
                            : guestJoining
                            ? t.pvpModal.registeringInRoomBtn
                            : t.pvpModal.signAndAcceptBtn}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {statusMsg && (
              <div className="mt-3 px-3 py-1.5 border border-[#22c55e]/50 bg-[#22c55e]/10 text-[#22c55e] text-xs">
                {statusMsg}
              </div>
            )}
            {errorMsg && (
              <div className="mt-2 px-3 py-2 border border-rose-500/60 bg-rose-500/10 text-rose-300 text-xs flex flex-wrap items-center justify-between gap-2">
                <span>{errorMsg}</span>
                {tab === 'JOIN' && (
                  <button
                    type="button"
                    onClick={handleConnectAsGuest}
                    className="pixel-btn bg-rose-500 border border-rose-300 text-white px-3 py-1 text-[10px] font-bold cursor-pointer shrink-0"
                  >
                    {t.pvpModal.retryConnectionBtn}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
