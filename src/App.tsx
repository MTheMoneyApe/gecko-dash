import { buyRush, expireRush, FEDORA_COST, raceCandies } from './utils/rewards';
import { feedLabel } from './utils/feed';
import { useTokenFuel } from './useTokenFuel';
import { useState, useMemo, useEffect, useRef } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import type {
  AppTab,
  CandyState,
  CollectibleId,
  EquipMode,
  GameMode,
  MobileControlMode,
  GeckoId,
  GeckoTrainingProgress,
  InventoryState,
  LeaderboardEntry,
  PvpPacket,
  PvpRules,
  RaceResult,
  SandboxMode,
  StreamChatMessage,
  TrackId,
  TrainableStatKey,
  TrainingSessionResult,
} from './types/game';
import {
  detectBrowserLocale,
  TRANSLATIONS,
  type Locale,
} from './i18n/translations';
import type { PvpPeerSession } from './services/pvpService';
import {
  GECKOS,
  INITIAL_LEADERBOARD,
  TRACKS,
  VALID_REWARD_CODES,
} from './data/gameData';
import {
  computeEffectiveStats,
  createEmptyTrainingRecord,
  getInventoryStorageKey,
  getTrainingStorageKey,
  loadInventory,
  loadTrainingProgress,
  saveInventory,
  saveTrainingProgress,
  xpForNextLevel,
} from './utils/physics';
import { HeaderBar } from './components/HeaderBar';
import { CandyBoostBar } from './components/CandyBoostBar';
import { CandyClaimCard, DAILY_CANDY_REWARD } from './components/CandyClaimCard';
import { TrackSelector } from './components/TrackSelector';
import { TokenFuelPanel } from './components/TokenFuelPanel';
import { GeckoGarage } from './components/GeckoGarage';
import { TrainingStatusPanel } from './components/TrainingStatusPanel';
import { RaceCanvas } from './components/RaceCanvas';
import { PvpLobbyModal } from './components/PvpLobbyModal';
import { LandingPage } from './components/LandingPage';
import { LeaderboardPanel } from './components/LeaderboardPanel';
import { StreamChatBox } from './components/StreamChatBox';
import {
  AudioSettingsModal,
  PersistentMediaPlayer,
  type MediaEmbed,
} from './components/AudioSettingsModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { BoosterDashboard } from './ink/BoosterDashboard';
import { useBoosterVault } from './ink/useBoosterVault';
import { validateLeaderboardSubmission } from './utils/security';
import { soundEngine } from './utils/soundEngine';
import { Swords, Eye } from 'lucide-react';

const MOBILE_CONTROLS_KEY = 'gecko_mobile_control_mode';
const VALID_TABS: AppTab[] = ['home', 'play', 'garage', 'pvp', 'leaderboard', 'booster'];

function getInitialTab(hasPvpParam: boolean): AppTab {
  if (hasPvpParam) return 'pvp';
  try {
    const tabParam = new URLSearchParams(window.location.search).get('tab') as AppTab | null;
    if (tabParam && VALID_TABS.includes(tabParam)) {
      return tabParam;
    }
  } catch {
    // ignore
  }
  return 'home';
}

export function App() {
  const { connected, publicKey } = useWallet();
  const { boostTier } = useBoosterVault();
  const walletAddress = connected && publicKey ? publicKey.toBase58() : null;
  const trainingStorageKey = getTrainingStorageKey(walletAddress);
  const inventoryStorageKey = getInventoryStorageKey(walletAddress);

  const [locale, setLocale] = useState<Locale>(() => detectBrowserLocale());
  const t = TRANSLATIONS[locale];

  const [initialPvpCode] = useState<string | null>(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('pvp');
      return code ? code.trim().toUpperCase().slice(0, 6) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<AppTab>(() =>
    getInitialTab(Boolean(initialPvpCode))
  );
  const [pvpLobbyOpen, setPvpLobbyOpen] = useState<boolean>(() => Boolean(initialPvpCode));
  const [audioModalOpen, setAudioModalOpen] = useState<boolean>(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState<boolean>(false);
  const [activeMedia, setActiveMedia] = useState<MediaEmbed | null>(null);
  const [pvpMatch, setPvpMatch] = useState<{
    rules: PvpRules;
    role: 'HOST' | 'GUEST' | 'SIMULATED' | 'SPECTATOR';
    peerSession: PvpPeerSession | null;
  } | null>(null);
  const [chatMessages, setChatMessages] = useState<StreamChatMessage[]>([
    {
      id: 'welcome-feed',
      sender: 'GECKO FEED',
      role: 'SYSTEM',
      geckoColor: '#22c55e',
      text: '🦎 Welcome to Gecko Dash Live! Drop reactions or join a 5-player PvP room.',
      timestamp: Date.now(),
    },
  ]);
  const [pvpRacersCount, setPvpRacersCount] = useState<number>(1);
  const [pvpSpectatorsCount, setPvpSpectatorsCount] = useState<number>(0);

  useEffect(() => {
    const unlock = () => soundEngine.unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const [sandboxMode, setSandboxMode] = useState<SandboxMode>('NFT_HOLDER');
  const [mobileControls, setMobileControls] = useState<MobileControlMode>(() => {
    try {
      return localStorage.getItem(MOBILE_CONTROLS_KEY) === 'buttons' ? 'buttons' : 'swipe';
    } catch {
      return 'swipe';
    }
  });
  const changeMobileControls = (mode: MobileControlMode) => {
    setMobileControls(mode);
    try {
      localStorage.setItem(MOBILE_CONTROLS_KEY, mode);
    } catch {
      // WebViews with storage disabled still support changes for this session.
    }
  };
  const [gameMode, setGameMode] = useState<GameMode>('RACE');
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId>('candy_street');
  const [selectedGeckoId, setSelectedGeckoId] = useState<GeckoId>('flow_caribeno');
  const fuel = useTokenFuel();
  const selectedTokenSymbol = fuel.activeToken?.symbol ?? 'SOL';
  const liveTokenChangePct = fuel.activeToken?.priceChange24h ?? 0;

  const CANDY_KEY = 'gecko_dash_candy_v1';
  const [candyState, setCandyState] = useState<CandyState>(() => {
    const base: CandyState = {
      streakDay: 1,
      claimedToday: false,
      sugarRushActive: false,
      sugarRushEndsAt: null,
      redeemedCodes: [],
      candyBalance: 0,
    };
    try {
      const raw = window.localStorage.getItem(CANDY_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        const rushOn = p.sugarRushEndsAt && p.sugarRushEndsAt > Date.now();
        return {
          ...base,
          ...p.state,
          sugarRushActive: Boolean(rushOn),
          sugarRushEndsAt: rushOn ? p.sugarRushEndsAt : null,
        };
      }
    } catch {
      // ignore
    }
    return { ...base, candyBalance: 10 };
  });
  useEffect(() => {
    const end = candyState.sugarRushEndsAt;
    if (!end) return;
    const sync = () => {
      const now = Date.now();
      setCandyState(prev => expireRush(prev, now));
    };
    const timer = window.setTimeout(sync, Math.max(0, end - Date.now()));
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [candyState.sugarRushEndsAt]);

  const [lastClaimAt, setLastClaimAt] = useState<number | null>(() => {
    try {
      const raw = window.localStorage.getItem(CANDY_KEY);
      return raw ? (JSON.parse(raw).lastClaimAt ?? null) : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(
        CANDY_KEY,
        JSON.stringify({ state: candyState, lastClaimAt, sugarRushEndsAt: candyState.sugarRushEndsAt })
      );
    } catch {
      // ignore
    }
  }, [candyState, lastClaimAt]);

  const [trainingProgressMap, setTrainingProgressMap] = useState<
    Record<GeckoId, GeckoTrainingProgress>
  >(() => loadTrainingProgress(trainingStorageKey));

  const [inventory, setInventory] = useState<InventoryState>(() =>
    loadInventory(inventoryStorageKey)
  );

  const loadedTrainingKeyRef = useRef<string>(trainingStorageKey);
  const loadedInventoryKeyRef = useRef<string>(inventoryStorageKey);

  // Sync activeTab with URL ?tab=...
  const selectTab = (nextTab: AppTab) => {
    setActiveTab(nextTab);
    window.scrollTo({ top: 0, behavior: 'instant' });
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', nextTab);
      url.hash = '';
      if (nextTab !== 'pvp') {
        url.searchParams.delete('pvp');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const loadedTraining = loadTrainingProgress(trainingStorageKey);
    loadedTrainingKeyRef.current = trainingStorageKey;
    setTrainingProgressMap(loadedTraining);

    const loadedInv = loadInventory(inventoryStorageKey);
    loadedInventoryKeyRef.current = inventoryStorageKey;
    setInventory(loadedInv);
  }, [trainingStorageKey, inventoryStorageKey]);

  useEffect(() => {
    if (loadedTrainingKeyRef.current === trainingStorageKey) {
      saveTrainingProgress(trainingStorageKey, trainingProgressMap);
    }
  }, [trainingProgressMap, trainingStorageKey]);

  useEffect(() => {
    if (loadedInventoryKeyRef.current === inventoryStorageKey) {
      saveInventory(inventoryStorageKey, inventory);
    }
  }, [inventory, inventoryStorageKey]);

  const [leaderboard, setLeaderboard] =
    useState<LeaderboardEntry[]>(INITIAL_LEADERBOARD);

  const handleToggleSandbox = (mode: SandboxMode) => {
    setSandboxMode(mode);
    if (mode === 'F2P' && !connected) {
      setSelectedGeckoId('rookie_house');
    }
  };

  const selectedGecko = useMemo(
    () => GECKOS.find((g) => g.id === selectedGeckoId) ?? GECKOS[0],
    [selectedGeckoId]
  );

  const selectedTrack = useMemo(
    () => TRACKS.find((tr) => tr.id === selectedTrackId) ?? TRACKS[0],
    [selectedTrackId]
  );

  const activeTrainingProgress = useMemo(
    () =>
      trainingProgressMap[selectedGecko.id] ??
      createEmptyTrainingRecord()[selectedGecko.id],
    [trainingProgressMap, selectedGecko.id]
  );

  const activeEquipped = useMemo(
    () => inventory.equippedByGecko[selectedGecko.id] ?? null,
    [inventory.equippedByGecko, selectedGecko.id]
  );

  const effectiveStats = useMemo(
    () =>
      computeEffectiveStats(
        selectedGecko,
        activeTrainingProgress.bonuses,
        activeEquipped
      ),
    [selectedGecko, activeTrainingProgress, activeEquipped]
  );

  const handleClaimDaily = () => {
    const now = Date.now();
    if (lastClaimAt && now - lastClaimAt < 24 * 60 * 60 * 1000) return;
    const keepStreak = lastClaimAt !== null && now - lastClaimAt < 48 * 60 * 60 * 1000;
    setLastClaimAt(now);
    setCandyState((prev) => ({
      ...prev,
      claimedToday: true,
      candyBalance: prev.candyBalance + DAILY_CANDY_REWARD,
      streakDay: keepStreak ? Math.min(7, prev.streakDay + 1) : 1,
    }));
  };

  const lastRushTap = useRef(-Infinity);
  const handleSpendSugarRush = () => {
    const tap = performance.now();
    if (tap - lastRushTap.current < 400) return;
    lastRushTap.current = tap;
    const now = Date.now();
    setCandyState(prev => buyRush(prev, now));
  };

  const handleSpendFedora = () => {
    if (candyState.candyBalance < FEDORA_COST) return;
    if (!handleUnlockCollectible('la_familia_fedora')) return;
    setCandyState((prev) => ({ ...prev, candyBalance: prev.candyBalance - FEDORA_COST }));
  };

  const openCandies = () => {
    selectTab('garage');
    window.history.replaceState({}, '', '#candy-claim');
    window.setTimeout(() => {
      document.getElementById('candy-claim')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  };

  const handleRedeemCode = (code: string) => {
    const reward = VALID_REWARD_CODES[code];
    if (!reward) {
      return { ok: false, message: `Código "${code}" inválido. Prueba con GECKO2026.` };
    }
    if (candyState.redeemedCodes.includes(code)) {
      return { ok: false, message: `El código "${code}" ya fue canjeado.` };
    }
    setCandyState((prev) => ({
      ...prev,
      redeemedCodes: [...prev.redeemedCodes, code],
      candyBalance: prev.candyBalance + reward.candy,
      sugarRushActive: true,
      sugarRushEndsAt: Date.now() + 24 * 60 * 60 * 1000,
    }));
    return {
      ok: true,
      message: `¡Canjeado! +${reward.candy} 🍬 (${reward.label}) y Sugar Rush 24h activado.`,
    };
  };

  const handleUnlockCollectible = (collectibleId: CollectibleId): boolean => {
    if (inventory.unlocked.includes(collectibleId)) {
      return false;
    }
    const nextInv: InventoryState = {
      ...inventory,
      unlocked: [...inventory.unlocked, collectibleId],
    };
    setInventory(nextInv);
    saveInventory(inventoryStorageKey, nextInv);
    return true;
  };

  const handleEquipCollectible = (
    geckoId: GeckoId,
    collectibleId: CollectibleId | null
  ) => {
    setInventory((prev) => {
      const current = prev.equippedByGecko[geckoId] ?? {
        collectibleId: null,
        mode: 'BOOST_AND_LOOK' as EquipMode,
      };
      return {
        ...prev,
        equippedByGecko: {
          ...prev.equippedByGecko,
          [geckoId]: {
            ...current,
            collectibleId,
          },
        },
      };
    });
  };

  const handleChangeEquipMode = (geckoId: GeckoId, mode: EquipMode) => {
    setInventory((prev) => {
      const current = prev.equippedByGecko[geckoId] ?? {
        collectibleId: null,
        mode: 'BOOST_AND_LOOK' as EquipMode,
      };
      return {
        ...prev,
        equippedByGecko: {
          ...prev.equippedByGecko,
          [geckoId]: {
            ...current,
            mode,
          },
        },
      };
    });
  };

  const handleTrainingComplete = (session: {
    geckoId: GeckoId;
    landId: TrackId;
    durationMs: number;
    distanceM: number;
    xpGained: number;
    hasAffinityBonus: boolean;
    statGains: Record<TrainableStatKey, number>;
  }): TrainingSessionResult => {
    const current =
      trainingProgressMap[session.geckoId] ??
      createEmptyTrainingRecord()[session.geckoId];

    let totalXp = current.xp + session.xpGained;
    let level = current.level;
    while (totalXp >= xpForNextLevel(level)) {
      totalXp -= xpForNextLevel(level);
      level += 1;
    }

    const nextEntry: GeckoTrainingProgress = {
      level,
      xp: totalXp,
      bonuses: {
        topSpeed: current.bonuses.topSpeed + session.statGains.topSpeed,
        nitroRegen: current.bonuses.nitroRegen + session.statGains.nitroRegen,
        handling: current.bonuses.handling + session.statGains.handling,
        itemLuck: current.bonuses.itemLuck + session.statGains.itemLuck,
      },
    };

    const nextMap = {
      ...trainingProgressMap,
      [session.geckoId]: nextEntry,
    };
    setTrainingProgressMap(nextMap);
    saveTrainingProgress(trainingStorageKey, nextMap);

    return {
      geckoId: session.geckoId,
      landId: session.landId,
      durationMs: session.durationMs,
      distanceM: session.distanceM,
      xpGained: session.xpGained,
      hasAffinityBonus: session.hasAffinityBonus,
      statGains: session.statGains,
      newLevel: level,
    };
  };

  const handleRaceComplete = (result: RaceResult) => {
    const shortAddr = walletAddress
      ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
      : sandboxMode === 'NFT_HOLDER'
      ? 'You (Seeker.sol)'
      : 'You (F2P)';
    const newEntry: LeaderboardEntry = {
      id: `${Date.now()}`,
      player: shortAddr,
      geckoName: selectedGecko.name,
      trackName: selectedTrack.name,
      timeMs: result.timeMs,
      distanceM: result.distanceM,
      score: result.score,
      isNft: selectedGecko.isNft,
      tokenSymbol: result.tokenSymbol,
    };
    setLeaderboard((prev) =>
      [...prev, newEntry].sort((a, b) => b.score - a.score)
    );
    if (result.tokenChangePct >= 0) {
      const candyGain = raceCandies(result.tokenChangePct);
      setCandyState((prev) => ({
        ...prev,
        candyBalance: prev.candyBalance + candyGain,
      }));
    }
  };

  const handleVerifyRecord = (
    result: RaceResult,
    addr: string,
    signature: string
  ) => {
    const check = validateLeaderboardSubmission({
      player: addr,
      score: result.score,
      distanceM: result.distanceM,
      timeMs: result.timeMs,
      verified: true,
      signature,
    });
    if (!check.ok) return;
    const shortAddr = `${addr.slice(0, 4)}...${addr.slice(-4)}`;
    setLeaderboard((prev) => {
      let updated = false;
      const next = prev.map((entry) => {
        if (
          !updated &&
          !entry.verified &&
          entry.timeMs === result.timeMs &&
          entry.score === result.score &&
          entry.tokenSymbol === result.tokenSymbol
        ) {
          updated = true;
          return {
            ...entry,
            player: shortAddr,
            verified: true,
            signature,
          };
        }
        return entry;
      });
      if (!updated) {
        next.push({
          id: `${Date.now()}-verified`,
          player: shortAddr,
          geckoName: selectedGecko.name,
          trackName: selectedTrack.name,
          timeMs: result.timeMs,
          distanceM: result.distanceM,
          score: result.score,
          isNft: selectedGecko.isNft,
          tokenSymbol: result.tokenSymbol,
          verified: true,
          signature,
        });
      }
      return next.sort((a, b) => b.score - a.score);
    });
  };

  const handleActivateTrainingMode = () => {
    setGameMode('TRAINING');
    selectTab('play');
  };

  const handleStartPvpMatch = (match: {
    rules: PvpRules;
    role: 'HOST' | 'GUEST' | 'SIMULATED' | 'SPECTATOR';
    peerSession: PvpPeerSession | null;
  }) => {
    setSelectedTrackId(match.rules.landId);
    setGameMode('RACE');
    setPvpLobbyOpen(false);
    setPvpMatch(match);
    setPvpRacersCount(match.rules.participants?.length ?? 2);
    selectTab('play');
  };

  useEffect(() => {
    const session = pvpMatch?.peerSession;
    if (!session) return;
    const unsub = session.subscribe((packet: PvpPacket) => {
      if (packet.type === 'CHAT_MSG') {
        setChatMessages((prev) => [...prev.slice(-49), packet.message]);
      } else if (packet.type === 'ROOM_ROSTER') {
        setPvpRacersCount(packet.racers.length);
        setPvpSpectatorsCount(packet.spectatorCount);
      }
    });
    return () => {
      unsub();
    };
  }, [pvpMatch]);

  const handleSendChat = (text: string) => {
    const shortSender = walletAddress
      ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
      : selectedGecko.name;
    const role: StreamChatMessage['role'] = pvpMatch
      ? pvpMatch.role === 'HOST'
        ? 'HOST'
        : pvpMatch.role === 'SPECTATOR'
        ? 'SPECTATOR'
        : 'RACER'
      : 'RACER';
    const msg: StreamChatMessage = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: shortSender,
      role,
      geckoColor: selectedGecko.palette.body,
      text,
      timestamp: Date.now(),
    };
    setChatMessages((prev) => [...prev.slice(-49), msg]);
    pvpMatch?.peerSession?.send({ type: 'CHAT_MSG', message: msg });
  };

  const handleStreamEvent = (text: string) => {
    const msg: StreamChatMessage = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'LIVE FEED',
      role: 'SYSTEM',
      geckoColor: '#f59e0b',
      text,
      timestamp: Date.now(),
    };
    setChatMessages((prev) => [...prev.slice(-49), msg]);
  };

  const handleExitPvp = () => {
    pvpMatch?.peerSession?.close();
    setPvpMatch(null);
  };

  const handleSelectGeckoFromLanding = (geckoId: GeckoId) => {
    setSelectedGeckoId(geckoId);
    setSandboxMode('NFT_HOLDER');
    selectTab('play');
  };

  const handleSelectTrackFromLanding = (trackId: TrackId) => {
    setSelectedTrackId(trackId);
    selectTab('play');
  };

  const ownsFedora = inventory.unlocked.includes('la_familia_fedora');
  const handleEquipLaFamiliaFedora = (navigateToPlay = false) => {
    if (!ownsFedora) {
      openCandies();
      return;
    }
    setInventory(prev => ({
      ...prev,
      equippedByGecko: {
        ...prev.equippedByGecko,
        [selectedGeckoId]: { collectibleId: 'la_familia_fedora', mode: 'BOOST_AND_LOOK' },
      },
    }));
    if (navigateToPlay) selectTab('play');
  };

  const handleSelectTokenAndPlay = (token: Parameters<typeof fuel.selectQuick>[0]) => {
    fuel.selectQuick(token);
    selectTab('play');
  };

  // HOME TAB: 16-bit Landing Page
  if (activeTab === 'home') {
    return (
      <>
        <LandingPage
          liveTokens={fuel.quickTokens}
          ownsFedora={ownsFedora}
          onStartGame={() => selectTab('play')}
          onOpenGarage={() => selectTab('garage')}
          onOpenPvp={() => {
            selectTab('pvp');
            setPvpLobbyOpen(true);
          }}
          onOpenLeaderboard={() => selectTab('leaderboard')}
          onOpenHowToPlay={() => setHowToPlayOpen(true)}
          onSelectTokenAndPlay={handleSelectTokenAndPlay}
          onSelectGeckoAndPlay={handleSelectGeckoFromLanding}
          onSelectTrackAndPlay={handleSelectTrackFromLanding}
          onEquipLaFamiliaFedora={() => handleEquipLaFamiliaFedora(true)}
          locale={locale}
          onChangeLocale={setLocale}
          t={t}
        />
        <PvpLobbyModal
          isOpen={pvpLobbyOpen}
          onClose={() => setPvpLobbyOpen(false)}
          initialRoomCode={initialPvpCode}
          selectedGeckoId={selectedGeckoId}
          onStartPvpMatch={handleStartPvpMatch}
          locale={locale}
          t={t}
        />
        <AudioSettingsModal
          isOpen={audioModalOpen}
          onClose={() => setAudioModalOpen(false)}
          activeMedia={activeMedia}
          onSelectMedia={setActiveMedia}
          t={t}
        />
        <HowToPlayModal
          isOpen={howToPlayOpen}
          onClose={() => setHowToPlayOpen(false)}
          onStartPlay={() => selectTab('play')}
          t={t}
        />
        <PersistentMediaPlayer
          media={activeMedia}
          modalOpen={audioModalOpen}
          onClose={() => setActiveMedia(null)}
          t={t}
        />
      </>
    );
  }

  return (
    <div
      className={`min-h-screen bg-[#090d16] text-slate-100 overflow-x-hidden flex flex-col ${
        activeTab === 'play' ? 'pb-24 lg:pb-8' : 'pb-24'
      }`}
    >
      <HeaderBar
        mobileControls={mobileControls}
        onChangeMobileControls={changeMobileControls}
        liveTokens={fuel.quickTokens}
        sandboxMode={sandboxMode}
        onToggleSandbox={handleToggleSandbox}
        candyBalance={candyState.candyBalance}
        onOpenCandies={openCandies}
        sugarRushActive={candyState.sugarRushActive}
        activeTab={activeTab}
        onSelectTab={selectTab}
        selectedTokenSymbol={selectedTokenSymbol}
        onSelectTokenAndPlay={handleSelectTokenAndPlay}
        locale={locale}
        onChangeLocale={setLocale}
        onOpenAudio={() => setAudioModalOpen(true)}
        onOpenHowToPlay={() => setHowToPlayOpen(true)}
        activeMedia={activeMedia}
        onStopMedia={() => setActiveMedia(null)}
        t={t}
      />

      <main
        className={
          activeTab === 'play'
            ? 'max-w-[1440px] w-full mx-auto px-3 sm:px-4 lg:px-6 mt-3 space-y-4 flex flex-col'
            : 'max-w-7xl mx-auto px-3 sm:px-6 mt-5 space-y-5'
        }
      >
        {activeTab === 'play' && (
          <>
            <div className="w-full flex flex-col">
              <RaceCanvas
                mobileControls={mobileControls}
                locale={locale}
                gecko={selectedGecko}
                effectiveStats={effectiveStats}
                track={selectedTrack}
                gameMode={gameMode}
                onChangeGameMode={setGameMode}
                trainingProgress={activeTrainingProgress}
                equippedCollectible={activeEquipped}
                unlockedCollectibles={inventory.unlocked}
                feedStatus={feedLabel(fuel.activeToken ? [fuel.activeToken] : [])}
                tokenSymbol={selectedTokenSymbol}
                tokenChange1hPct={liveTokenChangePct}
                sugarRushActive={candyState.sugarRushActive}
                streakDay={candyState.streakDay}
                leaderboard={leaderboard}
                onRaceComplete={handleRaceComplete}
                onTrainingComplete={handleTrainingComplete}
                onUnlockCollectible={handleUnlockCollectible}
                onVerifyRecord={handleVerifyRecord}
                onOpenGarage={() => selectTab('garage')}
                onOpenRanking={() => selectTab('leaderboard')}
                pvpMatch={pvpMatch}
                onExitPvp={handleExitPvp}
                onStreamEvent={handleStreamEvent}
                inkBoostTier={boostTier}
                t={t}
              />
            </div>

            <div className="lg:hidden space-y-4">
              <div className="pixel-box bg-[#0f172a] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 bg-gradient-to-r from-amber-400 to-rose-500 text-[#090d16] font-pixel text-[9px]">
                    {t.landing.officialCollab}
                  </span>
                  <span className="text-slate-300">
                    {selectedGecko.name} •{' '}
                    {activeEquipped?.collectibleId === 'la_familia_fedora' &&
                    activeEquipped?.mode === 'BOOST_AND_LOOK'
                      ? t.appBar.fedoraEquipped
                      : t.appBar.fedoraPrompt}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleEquipLaFamiliaFedora(false)}
                  className={`pixel-btn px-3 py-1.5 border-2 font-pixel text-[10px] cursor-pointer ${
                    activeEquipped?.collectibleId === 'la_familia_fedora' &&
                    activeEquipped?.mode === 'BOOST_AND_LOOK'
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                      : 'bg-gradient-to-r from-amber-500 to-rose-600 border-amber-300 text-white hover:brightness-110'
                  }`}
                >
                  {ownsFedora ? t.appBar.equipFedora : '🎩 La Familia Fedora · 50 🍬'}
                </button>
              </div>

              <CandyBoostBar
                candyState={{ ...candyState, claimedToday: Boolean(lastClaimAt && Date.now() - lastClaimAt < 86400000) }}
                onClaimDaily={handleClaimDaily}
                onRedeemCode={handleRedeemCode}
                t={t}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2 w-full">
              <StreamChatBox
                messages={chatMessages}
                onSendMessage={handleSendChat}
                pvpActive={Boolean(pvpMatch)}
                racersCount={pvpRacersCount}
                spectatorsCount={pvpSpectatorsCount}
                t={t}
              />

              <TokenFuelPanel
                fuel={fuel}
                t={t}
              />

              <div className="col-span-full lg:col-span-2 w-full">
                <TrackSelector
                  tracks={TRACKS}
                  selectedTrackId={selectedTrackId}
                  onSelectTrack={setSelectedTrackId}
                  selectedGecko={selectedGecko}
                  gameMode={gameMode}
                  onChangeGameMode={setGameMode}
                  locale={locale}
                  t={t}
                />
              </div>
            </div>
          </>
        )}

        {activeTab === 'garage' && (
          <div className="space-y-5">
            <CandyClaimCard
              candyState={candyState}
              lastClaimAt={lastClaimAt}
              locale={locale}
              fedoraUnlocked={inventory.unlocked.includes('la_familia_fedora')}
              onClaim={handleClaimDaily}
              onSpendSugarRush={handleSpendSugarRush}
              onSpendFedora={handleSpendFedora}
            />
            <TrainingStatusPanel
              selectedGecko={selectedGecko}
              selectedTrack={selectedTrack}
              trainingProgress={activeTrainingProgress}
              sugarRushActive={candyState.sugarRushActive}
              walletAddress={walletAddress}
              gameMode={gameMode}
              onStartTrainingMode={handleActivateTrainingMode}
              locale={locale}
              t={t}
            />
            <GeckoGarage
              geckos={GECKOS}
              selectedGeckoId={selectedGeckoId}
              onSelectGecko={setSelectedGeckoId}
              sandboxMode={sandboxMode}
              walletConnected={connected}
              onSwitchToNftHolder={() => handleToggleSandbox('NFT_HOLDER')}
              trainingProgressMap={trainingProgressMap}
              inventory={inventory}
              onEquipCollectible={handleEquipCollectible}
              onChangeEquipMode={handleChangeEquipMode}
              locale={locale}
              t={t}
            />
          </div>
        )}

        {activeTab === 'pvp' && (
          <section className="pixel-box-purple bg-[#0f172a] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Swords className="h-5 w-5 text-[#22c55e]" />
                  <h2 className="font-pixel text-xs sm:text-sm text-white">
                    {t.pvpView.title}
                  </h2>
                </div>
                <p className="text-xs text-slate-300 mt-1">{t.pvpView.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setPvpLobbyOpen(true)}
                className="pixel-btn bg-[#22c55e] border-2 border-emerald-300 text-[#090d16] px-5 py-2.5 font-pixel text-xs flex items-center gap-2 hover:bg-emerald-400 cursor-pointer"
              >
                <Swords className="h-4 w-4" />
                <span>{t.pvpView.openLobby}</span>
              </button>
            </div>

            <div className="p-3 border border-slate-700 bg-[#090d16] text-xs text-slate-300 flex items-center gap-2">
              <Eye className="h-4 w-4 text-cyan-300 shrink-0" />
              <span>{t.pvpView.spectatorNote}</span>
            </div>

            <StreamChatBox
              messages={chatMessages}
              onSendMessage={handleSendChat}
              pvpActive={Boolean(pvpMatch)}
              racersCount={pvpRacersCount}
              spectatorsCount={pvpSpectatorsCount}
              t={t}
            />
          </section>
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardPanel
            leaderboard={leaderboard}
            onGoToPlay={() => selectTab('play')}
            t={t}
          />
        )}

        {activeTab === 'booster' && (
          <BoosterDashboard
            locale={locale}
            onGoToRace={() => selectTab('play')}
          />
        )}
      </main>

      <footer className="max-w-7xl w-full mx-auto px-3 sm:px-6 mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div>
          <strong className="text-[#22c55e]">GECKO DASH</strong> • Solana × CoinGecko
        </div>
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#22c55e]/50 bg-[#22c55e]/10 text-[10px] font-bold text-[#22c55e] hover:bg-[#22c55e]/20 hover:border-[#22c55e] transition whitespace-nowrap"
        >
          <span>Powered by CoinGecko API</span>
          <span aria-hidden="true">↗</span>
        </a>
      </footer>

      <PvpLobbyModal
        isOpen={pvpLobbyOpen}
        onClose={() => setPvpLobbyOpen(false)}
        initialRoomCode={initialPvpCode}
        selectedGeckoId={selectedGeckoId}
        onStartPvpMatch={handleStartPvpMatch}
        locale={locale}
        t={t}
      />

      <AudioSettingsModal
        isOpen={audioModalOpen}
        onClose={() => setAudioModalOpen(false)}
        activeMedia={activeMedia}
        onSelectMedia={setActiveMedia}
        t={t}
      />

      <HowToPlayModal
        isOpen={howToPlayOpen}
        onClose={() => setHowToPlayOpen(false)}
        onStartPlay={() => selectTab('play')}
        t={t}
      />

      <PersistentMediaPlayer
        media={activeMedia}
        modalOpen={audioModalOpen}
        onClose={() => setActiveMedia(null)}
        t={t}
      />
    </div>
  );
}

export default App;
