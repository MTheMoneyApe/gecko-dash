import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { PixelBlockWipe } from '../components/PixelBlockWipe';
import { SafeClip } from '../components/SafeClip';
import { SlidingItemMosaic } from '../components/SlidingItemMosaic';
import { TitleSlamCard } from '../components/TitleSlamCard';
import { SFX } from '../manifest';
import {
  CREAM,
  FONT_MONO,
  FONT_PIXEL,
  GECKO_GREEN,
  GOLD,
  HARD_SHADOW,
  NEON_GREEN,
  OBSIDIAN,
} from '../theme';

const CALLOUT_PILLS: ReadonlyArray<{
  label: string;
  accent: string;
  delay: number;
}> = [
  { label: 'ANY SOLANA TOKEN', accent: NEON_GREEN, delay: 8 },
  { label: 'LIVE 24H DATA', accent: GOLD, delay: 24 },
  { label: '🟢 LIVE / 🟡 CACHED / 🟠 DEMO', accent: GECKO_GREEN, delay: 42 },
];

const TokenFuelView: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OBSIDIAN,
        padding: 28,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          border: `6px solid ${GOLD}`,
          outline: '6px solid #000000',
          boxShadow: '10px 10px 0 #000000',
          overflow: 'hidden',
        }}
      >
        <SafeClip
          clipKey="tokenFuel"
          startFrom={60}
          muted
          volume={0}
          fallbackLabel="COINGECKO TOKEN FUEL • 02-token-fuel.mp4"
          accentColor={GOLD}
          style={{ border: 'none', boxShadow: 'none' }}
        />

        {/* Snappy staggered callout pills along the bottom */}
        <div
          style={{
            position: 'absolute',
            bottom: 32,
            left: 32,
            right: 32,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 18,
            zIndex: 10,
          }}
        >
          {CALLOUT_PILLS.map((pill) => {
            const pop = spring({
              frame: Math.max(0, frame - pill.delay),
              fps,
              config: { damping: 12, stiffness: 250, mass: 0.65 },
            });
            return (
              <div
                key={pill.label}
                style={{
                  transform: `translateY(${(1 - pop) * 28}px) scale(${0.88 + pop * 0.12})`,
                  opacity: pop,
                  backgroundColor: OBSIDIAN,
                  border: `5px solid ${pill.accent}`,
                  boxShadow: HARD_SHADOW,
                  padding: '15px 24px',
                  fontFamily: FONT_PIXEL,
                  fontSize: 18,
                  color: CREAM,
                  letterSpacing: 1.5,
                  textShadow: '2px 2px 0 #000000',
                  whiteSpace: 'nowrap',
                }}
              >
                {pill.label}
              </div>
            );
          })}
        </div>

        {/* Top-left CoinGecko API badge */}
        <div
          style={{
            position: 'absolute',
            top: 28,
            left: 28,
            backgroundColor: GOLD,
            border: '4px solid #000000',
            boxShadow: HARD_SHADOW,
            padding: '10px 20px',
            fontFamily: FONT_MONO,
            fontWeight: 800,
            fontSize: 18,
            color: OBSIDIAN,
            letterSpacing: 1.5,
            zIndex: 10,
          }}
        >
          COINGECKO API • REAL-TIME TOKEN FEED
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Scene3TokenFuel: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: OBSIDIAN }}>
      {/* 0–45f: Slam title card */}
      <Sequence from={0} durationInFrames={48}>
        <TitleSlamCard
          text="PICK YOUR FUEL"
          bgColor={GOLD}
          textColor={OBSIDIAN}
          sublabel="POWERED BY COINGECKO API"
        />
      </Sequence>
      <Sequence from={0} durationInFrames={20}>
        <Audio src={staticFile(SFX.wipeWhoosh)} volume={0.34} />
      </Sequence>

      {/* 45–285f: Token fuel clip + callout pills */}
      <Sequence from={45} durationInFrames={240}>
        <TokenFuelView />
      </Sequence>

      {/* 39–51f: Wipe into token fuel clip */}
      <Sequence from={39} durationInFrames={12}>
        <PixelBlockWipe
          durationInFrames={12}
          color={GOLD}
          secondaryColor={OBSIDIAN}
          direction="left-to-right"
        />
      </Sequence>

      {/* 285–360f (75f = 2.5s): SlidingItemMosaic burst of items & tokens */}
      <Sequence from={285} durationInFrames={75}>
        <SlidingItemMosaic
          speed={5.5}
          bgColor={OBSIDIAN}
          headline="TOKENS • ITEMS • GEAR"
        />
      </Sequence>

      {/* 279–291f: Wipe into mosaic burst */}
      <Sequence from={279} durationInFrames={12}>
        <PixelBlockWipe
          durationInFrames={12}
          color={GECKO_GREEN}
          secondaryColor={GOLD}
          direction="diagonal"
        />
      </Sequence>
    </AbsoluteFill>
  );
};
