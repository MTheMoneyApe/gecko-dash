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
import { TiltedVideoTriad } from '../components/TiltedVideoTriad';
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

const TriadShowcaseView: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerPop = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.7 },
  });

  const gridShift = Math.floor(frame / 2) * 2;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OBSIDIAN,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Subtle 16-bit grid backdrop */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255, 209, 102, 0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(255, 209, 102, 0.06) 2px, transparent 2px)',
          backgroundSize: '48px 48px',
          backgroundPosition: `${gridShift}px 0px`,
        }}
      />

      {/* Top banner */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          paddingTop: 36,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            transform: `scale(${0.86 + headerPop * 0.14})`,
            opacity: headerPop,
            backgroundColor: GECKO_GREEN,
            border: '5px solid #000000',
            boxShadow: HARD_SHADOW,
            padding: '14px 34px',
            fontFamily: FONT_PIXEL,
            fontSize: 26,
            color: OBSIDIAN,
            letterSpacing: 3,
            textTransform: 'uppercase',
          }}
        >
          DESKTOP + BACKPACK MOBILE
        </div>
      </div>

      {/* Main TiltedVideoTriad featuring greenRace, backpackMobile, and lands */}
      <div style={{ flex: 1, position: 'relative', zIndex: 5 }}>
        <TiltedVideoTriad
          highlightBadge="BACKPACK WALLET MOBILE"
          leftLabel="DESKTOP 16:9"
          centerLabel="BACKPACK MOBILE"
          rightLabel="6 UNIFIED LANDS"
        />
      </div>

      {/* Bottom feature strip */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          paddingBottom: 34,
          display: 'flex',
          justifyContent: 'center',
          gap: 24,
        }}
      >
        {[
          'NO WALLET REQUIRED TO START',
          'INSTANT BROWSER PLAY',
          'BACKPACK MOBILE READY',
        ].map((item) => (
          <div
            key={item}
            style={{
              backgroundColor: '#131A26',
              border: '4px solid #000000',
              boxShadow: '4px 4px 0 #000000',
              padding: '10px 20px',
              fontFamily: FONT_MONO,
              fontWeight: 800,
              fontSize: 16,
              color: CREAM,
              letterSpacing: 1.2,
            }}
          >
            {item}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const Scene6Showcase: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: OBSIDIAN }}>
      {/* 0–25f: Flash 1 */}
      <Sequence from={0} durationInFrames={25}>
        <TitleSlamCard
          text="NO WALLET"
          bgColor={GOLD}
          textColor={OBSIDIAN}
        />
      </Sequence>

      {/* 25–50f: Flash 2 */}
      <Sequence from={25} durationInFrames={25}>
        <TitleSlamCard
          text="NEEDED"
          bgColor={NEON_GREEN}
          textColor={OBSIDIAN}
        />
      </Sequence>

      {/* 50–78f: Flash 3 */}
      <Sequence from={50} durationInFrames={28}>
        <TitleSlamCard
          text="PLAY ANYWHERE"
          bgColor={OBSIDIAN}
          textColor={CREAM}
          borderColor={GECKO_GREEN}
        />
      </Sequence>

      {/* 75–360f: TiltedVideoTriad showcase (frame 1760 global = 140 local = 65 inside triad) */}
      <Sequence from={75} durationInFrames={285}>
        <TriadShowcaseView />
      </Sequence>

      {/* 69–81f: Wipe into TiltedVideoTriad + wipe-whoosh on slide-in */}
      <Sequence from={69} durationInFrames={12}>
        <PixelBlockWipe
          durationInFrames={12}
          color={GOLD}
          secondaryColor={OBSIDIAN}
          direction="diagonal"
        />
      </Sequence>
      <Sequence from={75} durationInFrames={20}>
        <Audio src={staticFile(SFX.wipeWhoosh)} volume={0.32} />
      </Sequence>
    </AbsoluteFill>
  );
};
