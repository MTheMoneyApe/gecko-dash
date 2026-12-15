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
import { TitleSlamCard } from '../components/TitleSlamCard';
import { SFX } from '../manifest';
import {
  CREAM,
  FONT_MONO,
  FONT_PIXEL,
  GECKO_GREEN,
  GOLD,
  HARD_SHADOW,
  OBSIDIAN,
} from '../theme';

const LandsGameplayView: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pillPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.7 },
  });

  const tagPop = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 13, stiffness: 220, mass: 0.75 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OBSIDIAN,
        padding: 28,
        boxSizing: 'border-box',
      }}
    >
      {/* Framed full-bleed gameplay clip */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          border: `6px solid ${GECKO_GREEN}`,
          outline: '6px solid #000000',
          boxShadow: '10px 10px 0 #000000',
          overflow: 'hidden',
        }}
      >
        {/* 0–105f (~3.5s): 6 Unified Lands grid (muted) */}
        <Sequence from={0} durationInFrames={105}>
          <SafeClip
            clipKey="lands"
            startFrom={0}
            muted
            volume={0}
            fallbackLabel="6 UNIFIED LANDS • 01-lands.mp4"
            accentColor={GECKO_GREEN}
            style={{ border: 'none', boxShadow: 'none' }}
          />
        </Sequence>

        {/* 105–195f (3.0s): Clean Training Land gameplay (unmuted at 0.18) */}
        <Sequence from={105} durationInFrames={90}>
          <SafeClip
            clipKey="lands"
            startFrom={480}
            muted={false}
            volume={0.18}
            fallbackLabel="TRAINING LAND GAMEPLAY • 01-lands.mp4"
            accentColor={GECKO_GREEN}
            style={{ border: 'none', boxShadow: 'none' }}
          />
        </Sequence>

        {/* Quick pixel-cut transition at frame 105 */}
        <Sequence from={101} durationInFrames={8}>
          <PixelBlockWipe
            durationInFrames={8}
            color={GECKO_GREEN}
            secondaryColor={OBSIDIAN}
            direction="left-to-right"
          />
        </Sequence>
        <Sequence from={101} durationInFrames={20}>
          <Audio src={staticFile(SFX.wipeWhoosh)} volume={0.34} />
        </Sequence>

        {/* Top-right land counter tag */}
        <div
          style={{
            position: 'absolute',
            top: 28,
            right: 28,
            transform: `scale(${0.85 + tagPop * 0.15})`,
            opacity: tagPop,
            backgroundColor: OBSIDIAN,
            border: `4px solid ${GOLD}`,
            boxShadow: HARD_SHADOW,
            padding: '12px 22px',
            fontFamily: FONT_MONO,
            fontWeight: 800,
            fontSize: 20,
            color: GOLD,
            letterSpacing: 1.5,
            zIndex: 10,
          }}
        >
          6 BIOMES • 1 CONTINUOUS RUN
        </div>

        {/* Crisp bottom-left pill */}
        <div
          style={{
            position: 'absolute',
            bottom: 32,
            left: 32,
            transform: `translateY(${(1 - pillPop) * 32}px)`,
            opacity: pillPop,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            backgroundColor: OBSIDIAN,
            border: `5px solid ${GECKO_GREEN}`,
            boxShadow: '8px 8px 0 #000000',
            padding: '18px 30px',
            zIndex: 10,
          }}
        >
          <div
            style={{
              width: 16,
              height: 16,
              backgroundColor: GECKO_GREEN,
              border: '3px solid #000000',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontFamily: FONT_PIXEL,
              fontSize: 22,
              color: CREAM,
              letterSpacing: 2,
              textShadow: '3px 3px 0 #000000',
            }}
          >
            TRACK + TRAINING • FREE-TO-PLAY
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Scene2Lands: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: OBSIDIAN }}>
      {/* 0–45f: Slam title card */}
      <Sequence from={0} durationInFrames={48}>
        <TitleSlamCard
          text="6 UNIFIED LANDS"
          bgColor={GECKO_GREEN}
          textColor={OBSIDIAN}
          sublabel="CANDY STREET TO AZOTEAS NOCTURNAS"
        />
      </Sequence>
      <Sequence from={0} durationInFrames={20}>
        <Audio src={staticFile(SFX.wipeWhoosh)} volume={0.34} />
      </Sequence>

      {/* 45–240f: Unified lands gameplay clip + bottom-left pill */}
      <Sequence from={45} durationInFrames={195}>
        <LandsGameplayView />
      </Sequence>

      {/* 39–51f: Chunky pixel block wipe transition */}
      <Sequence from={39} durationInFrames={12}>
        <PixelBlockWipe
          durationInFrames={12}
          color={GECKO_GREEN}
          secondaryColor={OBSIDIAN}
          direction="diagonal"
        />
      </Sequence>
      <Sequence from={39} durationInFrames={20}>
        <Audio src={staticFile(SFX.wipeWhoosh)} volume={0.34} />
      </Sequence>
    </AbsoluteFill>
  );
};
