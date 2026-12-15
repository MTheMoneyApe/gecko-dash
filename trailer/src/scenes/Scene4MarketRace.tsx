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
import { GeckoCheckerGrid } from '../components/GeckoCheckerGrid';
import { PixelBlockWipe } from '../components/PixelBlockWipe';
import { SafeClip } from '../components/SafeClip';
import { TitleSlamCard } from '../components/TitleSlamCard';
import { ClipKey, SFX } from '../manifest';
import {
  CREAM,
  CRIMSON,
  FONT_MONO,
  FONT_PIXEL,
  GECKO_GREEN,
  GOLD,
  HARD_SHADOW,
  NEON_GREEN,
  OBSIDIAN,
} from '../theme';

interface MarketFrameProps {
  clipKey: ClipKey;
  fallbackLabel: string;
  frameColor: string;
  pillText: string;
  badgeText: string;
  startFrom?: number;
  muted?: boolean;
  volume?: number;
}

const MarketFrameView: React.FC<MarketFrameProps> = ({
  clipKey,
  fallbackLabel,
  frameColor,
  pillText,
  badgeText,
  startFrom,
  muted = true,
  volume = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pillPop = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 12, stiffness: 260, mass: 0.65 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: frameColor,
        padding: 20,
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          backgroundColor: OBSIDIAN,
          border: '6px solid #000000',
          boxShadow: '10px 10px 0 #000000',
          overflow: 'hidden',
        }}
      >
        <SafeClip
          clipKey={clipKey}
          startFrom={startFrom}
          muted={muted}
          volume={volume}
          fallbackLabel={fallbackLabel}
          accentColor={frameColor}
          style={{ border: 'none', boxShadow: 'none' }}
        />

        {/* Top-left market regime indicator */}
        <div
          style={{
            position: 'absolute',
            top: 26,
            left: 26,
            backgroundColor: frameColor,
            border: '4px solid #000000',
            boxShadow: HARD_SHADOW,
            padding: '10px 20px',
            fontFamily: FONT_MONO,
            fontWeight: 800,
            fontSize: 18,
            color: frameColor === CRIMSON ? CREAM : OBSIDIAN,
            letterSpacing: 1.5,
            zIndex: 10,
          }}
        >
          {badgeText}
        </div>

        {/* Bottom-left bold market rule pill */}
        <div
          style={{
            position: 'absolute',
            bottom: 30,
            left: 30,
            transform: `translateY(${(1 - pillPop) * 30}px)`,
            opacity: pillPop,
            backgroundColor: OBSIDIAN,
            border: `5px solid ${frameColor}`,
            boxShadow: '8px 8px 0 #000000',
            padding: '18px 28px',
            fontFamily: FONT_PIXEL,
            fontSize: 21,
            color: CREAM,
            letterSpacing: 1.5,
            textShadow: '3px 3px 0 #000000',
            zIndex: 10,
          }}
        >
          {pillText}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Scene4MarketRace: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: OBSIDIAN }}>
      {/* 0–45f: Slam title card */}
      <Sequence from={0} durationInFrames={48}>
        <TitleSlamCard
          text="RACE THE MARKET"
          bgColor={NEON_GREEN}
          textColor={OBSIDIAN}
          sublabel="24H PRICE ACTION CONTROLS THE TRACK"
        />
      </Sequence>
      <Sequence from={0} durationInFrames={20}>
        <Audio src={staticFile(SFX.wipeWhoosh)} volume={0.34} />
      </Sequence>

      {/* 45–202f: Green Market race framed in neon green (unmuted at 0.18) */}
      <Sequence from={45} durationInFrames={160}>
        <MarketFrameView
          clipKey="greenRace"
          startFrom={150}
          muted={false}
          volume={0.18}
          fallbackLabel="GREEN MARKET • 03-green-race.mp4"
          frameColor={NEON_GREEN}
          badgeText="24H CHANGE > 0% • BULL BOOST"
          pillText="🟢 GREEN MARKET → +SPEED & NITRO"
        />
      </Sequence>

      {/* 39–51f: Wipe into green market */}
      <Sequence from={39} durationInFrames={12}>
        <PixelBlockWipe
          durationInFrames={12}
          color={NEON_GREEN}
          secondaryColor={OBSIDIAN}
          direction="left-to-right"
        />
      </Sequence>

      {/* 202–360f: Red Market combat framed in crimson (unmuted at 0.18) */}
      <Sequence from={202} durationInFrames={160}>
        <MarketFrameView
          clipKey="redCombat"
          startFrom={150}
          muted={false}
          volume={0.18}
          fallbackLabel="RED MARKET • 04-red-combat.mp4"
          frameColor={CRIMSON}
          badgeText="24H CHANGE < 0% • BEAR HAZARDS"
          pillText="🔴 RED MARKET → HIGH RISK • UP TO 1.75x SCORE"
        />
      </Sequence>

      {/* 196–208f: Sharp pixel block wipe from green to red + alert-red sting */}
      <Sequence from={196} durationInFrames={12}>
        <PixelBlockWipe
          durationInFrames={12}
          color={CRIMSON}
          secondaryColor={OBSIDIAN}
          direction="right-to-left"
        />
      </Sequence>
      <Sequence from={202} durationInFrames={24}>
        <Audio src={staticFile(SFX.alertRed)} volume={0.4} />
      </Sequence>

      {/* 360–435f (75f = 2.5s): GeckoCheckerGrid showcasing the Gecko roster */}
      <Sequence from={360} durationInFrames={75}>
        <GeckoCheckerGrid
          columns={6}
          rows={3}
          title="MEET THE GECKO ROSTER"
        />
      </Sequence>

      {/* 354–366f: Wipe into GeckoCheckerGrid */}
      <Sequence from={354} durationInFrames={12}>
        <PixelBlockWipe
          durationInFrames={12}
          color={GECKO_GREEN}
          secondaryColor={CRIMSON}
          direction="diagonal"
        />
      </Sequence>

      {/* 435–480f (45f = 1.5s): Quick punch card */}
      <Sequence from={435} durationInFrames={45}>
        <TitleSlamCard
          text="SAME TRACK. DIFFERENT MARKET."
          bgColor={OBSIDIAN}
          textColor={CREAM}
          borderColor={GOLD}
          sublabel="ADAPT EVERY RUN"
        />
      </Sequence>
      <Sequence from={435} durationInFrames={20}>
        <Audio src={staticFile(SFX.wipeWhoosh)} volume={0.34} />
      </Sequence>
    </AbsoluteFill>
  );
};
