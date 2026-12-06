import { useState, useMemo } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import type {
  CandyState,
  GeckoId,
  GeckoStats,
  LeaderboardEntry,
  RaceResult,
  SandboxMode,
  TrackId,
  TrainingRoom,
} from './types/game';
import {
  GECKOS,
  INITIAL_LEADERBOARD,
  TRACKS,
  TRAINING_ROOMS,
  VALID_REWARD_CODES,
} from './data/gameData';
import { computeEffectiveStats, getDailyCandyBonusPct } from './utils/physics';
import { HeaderBar } from './components/HeaderBar';
import { CandyBoostBar } from './components/CandyBoostBar';
import { TrackSelector } from './components/TrackSelector';
import { TokenFuelPanel } from './components/TokenFuelPanel';
import { GeckoGarage } from './components/GeckoGarage';
import { TrainingRooms } from './components/TrainingRooms';
import { RaceCanvas } from './components/RaceCanvas';

export function App() {
  const { connected, publicKey } = useWallet();
  const [sandboxMode, setSandboxMode] = useState<SandboxMode>('NFT_HOLDER');
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId>('candy_street');
  const [selectedGeckoId, setSelectedGeckoId] = useState<GeckoId>('flow_caribeno');
  const [selectedTokenSymbol, setSelectedTokenSymbol] = useState<string>('SOL');
  const [simulatedChangePct, setSimulatedChangePct] = useState<number>(3.4);

  const [candyState, setCandyState] = useState<CandyState>({
    streakDay: 3,
    claimedToday: false,
    sugarRushActive: false,
    sugarRushEndsAt: null,
    redeemedCodes: [],
    candyBalance: 60,
  });

  const [trainedBonuses, setTrainedBonuses] = useState<
    Record<GeckoId, Partial<GeckoStats>>
  >({
    rookie_house: {},
    flow_caribeno: {},
    selva_striker: {},
    condor_andino: {},
    bangkok_tokay: {},
    tarentola_rooftop: {},
  });

  const [leaderboard, setLeaderboard] =
    useState<LeaderboardEntry[]>(INITIAL_LEADERBOARD);

  const handleToggleSandbox = (mode: SandboxMode) => {
    setSandboxMode(mode);
    if (mode === 'F2P') {
      setSelectedGeckoId('rookie_house');
    }
  };

  const selectedGecko = useMemo(
    () => GECKOS.find((g) => g.id === selectedGeckoId) ?? GECKOS[0],
    [selectedGeckoId]
  );

  const selectedTrack = useMemo(
    () => TRACKS.find((t) => t.id === selectedTrackId) ?? TRACKS[0],
    [selectedTrackId]
  );

  const effectiveStats = useMemo(
    () => computeEffectiveStats(selectedGecko, trainedBonuses[selectedGecko.id]),
    [selectedGecko, trainedBonuses]
  );

  const handleClaimDaily = () => {
    if (candyState.claimedToday) return;
    const nextDay = candyState.streakDay >= 7 ? 7 : candyState.streakDay;
    const bonusPct = getDailyCandyBonusPct(nextDay);
    setCandyState((prev) => ({
      ...prev,
      claimedToday: true,
      sugarRushActive: true,
      sugarRushEndsAt: Date.now() + 24 * 60 * 60 * 1000,
      candyBalance: prev.candyBalance + 25,
      streakDay: prev.streakDay < 7 ? prev.streakDay + 1 : 7,
    }));
    void bonusPct;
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

  const handleTrainGecko = (room: TrainingRoom) => {
    if (candyState.candyBalance < room.rentCostCandy) {
      return { ok: false, message: 'No tienes suficientes 🍬 Caramelos.' };
    }
    const gain = candyState.sugarRushActive ? 4 : 2;
    setCandyState((prev) => ({
      ...prev,
      candyBalance: prev.candyBalance - room.rentCostCandy,
    }));
    setTrainedBonuses((prev) => {
      const current = prev[selectedGecko.id] ?? {};
      return {
        ...prev,
        [selectedGecko.id]: {
          ...current,
          [room.focusStat]: (current[room.focusStat] ?? 0) + gain,
        },
      };
    });
    return {
      ok: true,
      message: `¡${selectedGecko.name} entrenó en ${room.name}! +${gain} ${room.focusStat.toUpperCase()} permanente.`,
    };
  };

  const handleRaceComplete = (result: RaceResult) => {
    const shortAddr =
      connected && publicKey
        ? `${publicKey.toBase58().slice(0, 4)}...${publicKey.toBase58().slice(-4)}`
        : sandboxMode === 'NFT_HOLDER'
        ? 'You (Seeker.sol)'
        : 'You (F2P)';
    const newEntry: LeaderboardEntry = {
      id: `${Date.now()}`,
      player: shortAddr,
      geckoName: selectedGecko.name,
      trackName: selectedTrack.name,
      timeMs: result.timeMs,
      score: result.score,
      isNft: selectedGecko.isNft,
      tokenSymbol: result.tokenSymbol,
    };
    setLeaderboard((prev) =>
      [...prev, newEntry].sort((a, b) => b.score - a.score)
    );
    if (result.tokenChangePct >= 0) {
      const candyGain = result.tokenChangePct >= 15 ? 10 : 5;
      setCandyState((prev) => ({
        ...prev,
        candyBalance: prev.candyBalance + candyGain,
      }));
    }
  };

  const handleVerifyRecord = (
    result: RaceResult,
    walletAddress: string,
    signature: string
  ) => {
    const shortAddr = `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`;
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

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 pb-12">
      <HeaderBar
        sandboxMode={sandboxMode}
        onToggleSandbox={handleToggleSandbox}
        candyBalance={candyState.candyBalance}
        sugarRushActive={candyState.sugarRushActive}
      />

      <main className="max-w-7xl mx-auto px-3 sm:px-6 mt-5 space-y-5">
        <CandyBoostBar
          candyState={candyState}
          onClaimDaily={handleClaimDaily}
          onRedeemCode={handleRedeemCode}
        />

        <RaceCanvas
          gecko={selectedGecko}
          effectiveStats={effectiveStats}
          track={selectedTrack}
          tokenSymbol={selectedTokenSymbol}
          tokenChange1hPct={simulatedChangePct}
          sugarRushActive={candyState.sugarRushActive}
          streakDay={candyState.streakDay}
          leaderboard={leaderboard}
          onRaceComplete={handleRaceComplete}
          onVerifyRecord={handleVerifyRecord}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <TokenFuelPanel
            selectedSymbol={selectedTokenSymbol}
            onSelectToken={setSelectedTokenSymbol}
            simulatedChangePct={simulatedChangePct}
            onChangeSimulatedPct={setSimulatedChangePct}
          />
          <TrainingRooms
            rooms={TRAINING_ROOMS}
            selectedGecko={selectedGecko}
            sugarRushActive={candyState.sugarRushActive}
            candyBalance={candyState.candyBalance}
            onTrainGecko={handleTrainGecko}
          />
        </div>

        <TrackSelector
          tracks={TRACKS}
          selectedTrackId={selectedTrackId}
          onSelectTrack={setSelectedTrackId}
        />

        <GeckoGarage
          geckos={GECKOS}
          selectedGeckoId={selectedGeckoId}
          onSelectGecko={setSelectedGeckoId}
          sandboxMode={sandboxMode}
          walletConnected={connected}
          onSwitchToNftHolder={() => handleToggleSandbox('NFT_HOLDER')}
          trainedBonuses={trainedBonuses}
        />
      </main>
    </div>
  );
}

export default App;
