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
import { PixelLogoReveal } from '../components/PixelLogoReveal';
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

export const Scene7Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const taglinePop = spring({
    frame: Math.max(0, frame - 26),
    fps,
    config: { damping: 13, stiffness: 220, mass: 0.75 },
  });

  const urlPop = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 11, stiffness: 250, mass: 0.7 },
  });

  const footerPop = spring({
    frame: Math.max(0, frame - 56),
    fps,
    config: { damping: 14, stiffness: 200, mass: 0.8 },
  });

  const gridShift = Math.floor(frame / 2) * 2;
  const cursorBlink = Math.floor(frame / 14) % 2 === 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OBSIDIAN,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 64px',
        boxSizing: 'border-box',
        gap: 32,
      }}
    >
      {/* Arcade chime on Outro CTA reveal */}
      <Sequence from={42}>
        <Audio src={staticFile(SFX.blipStart)} volume={0.38} />
      </Sequence>

      {/* Subtle 16-bit scrolling pixel grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(0, 255, 133, 0.07) 2px, transparent 2px), linear-gradient(90deg, rgba(0, 255, 133, 0.07) 2px, transparent 2px)',
          backgroundSize: '48px 48px',
          backgroundPosition: `${gridShift}px ${gridShift}px`,
        }}
      />

      {/* Top & bottom solid pixel frame bars */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 20,
          backgroundColor: NEON_GREEN,
          borderBottom: '4px solid #000000',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 20,
          backgroundColor: GOLD,
          borderTop: '4px solid #000000',
        }}
      />

      {/* Logo reveal */}
      <div style={{ position: 'relative', zIndex: 5 }}>
        <PixelLogoReveal
          title="GECKO DASH"
          accentColor={GECKO_GREEN}
          showSprite={true}
        />
      </div>

      {/* Tagline */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          opacity: taglinePop,
          transform: `translateY(${(1 - taglinePop) * 24}px)`,
          fontFamily: FONT_PIXEL,
          fontSize: 28,
          lineHeight: 1.4,
          color: CREAM,
          letterSpacing: 2.5,
          textAlign: 'center',
          textShadow: '4px 4px 0 #000000',
        }}
      >
        DON&apos;T JUST WATCH THE MARKET. RACE IT.
      </div>

      {/* Huge crisp URL CTA box */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          opacity: urlPop,
          transform: `scale(${0.82 + urlPop * 0.18})`,
          backgroundColor: GOLD,
          border: '6px solid #000000',
          boxShadow: '12px 12px 0 #000000',
          padding: '24px 56px',
          display: 'flex',
          alignItems: 'center',
          gap: 18,
        }}
      >
        <span
          style={{
            fontFamily: FONT_PIXEL,
            fontSize: 42,
            color: OBSIDIAN,
            letterSpacing: 2,
          }}
        >
          geckodash.vercel.app
        </span>
        <span
          style={{
            display: 'inline-block',
            width: 18,
            height: 36,
            backgroundColor: OBSIDIAN,
            opacity: cursorBlink ? 1 : 0,
          }}
        />
      </div>

      {/* Footer */}
      <div
        style={{
          position: 'relative',
          zIndex: 5,
          opacity: footerPop,
          transform: `translateY(${(1 - footerPop) * 16}px)`,
          backgroundColor: '#131A26',
          border: `4px solid ${GECKO_GREEN}`,
          boxShadow: HARD_SHADOW,
          padding: '12px 30px',
          fontFamily: FONT_MONO,
          fontWeight: 800,
          fontSize: 22,
          color: CREAM,
          letterSpacing: 1.5,
        }}
      >
        Powered by CoinGecko API • Built on Solana
      </div>
    </AbsoluteFill>
  );
};
