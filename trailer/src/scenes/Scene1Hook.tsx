import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { PixelLogoReveal } from '../components/PixelLogoReveal';
import { SFX } from '../manifest';
import {
  FONT_MONO,
  GECKO_GREEN,
  GOLD,
  NEON_GREEN,
  OBSIDIAN,
} from '../theme';

export const Scene1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  // Subtle stepped pixel grid scroll for retro arcade energy
  const gridShift = Math.floor(frame / 2) * 2;
  const blinkOn = Math.floor(frame / 15) % 2 === 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: OBSIDIAN,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Arcade start chime on logo reveal */}
      <Sequence from={16}>
        <Audio src={staticFile(SFX.blipStart)} volume={0.38} />
      </Sequence>

      {/* Subtle 16-bit scrolling pixel grid backdrop */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(141, 198, 63, 0.08) 2px, transparent 2px), linear-gradient(90deg, rgba(141, 198, 63, 0.08) 2px, transparent 2px)',
          backgroundSize: '48px 48px',
          backgroundPosition: `${gridShift}px ${gridShift}px`,
        }}
      />

      {/* Top & bottom solid pixel accent bars */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 18,
          backgroundColor: GECKO_GREEN,
          borderBottom: '4px solid #000000',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 18,
          backgroundColor: GECKO_GREEN,
          borderTop: '4px solid #000000',
        }}
      />

      {/* Arcade corner brackets */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 48,
          width: 48,
          height: 48,
          borderTop: `6px solid ${NEON_GREEN}`,
          borderLeft: `6px solid ${NEON_GREEN}`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 44,
          right: 48,
          width: 48,
          height: 48,
          borderTop: `6px solid ${NEON_GREEN}`,
          borderRight: `6px solid ${NEON_GREEN}`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 44,
          left: 48,
          width: 48,
          height: 48,
          borderBottom: `6px solid ${GOLD}`,
          borderLeft: `6px solid ${GOLD}`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 44,
          right: 48,
          width: 48,
          height: 48,
          borderBottom: `6px solid ${GOLD}`,
          borderRight: `6px solid ${GOLD}`,
        }}
      />

      {/* Main pixel mosaic logo reveal */}
      <PixelLogoReveal
        title="GECKO DASH"
        subtitle="16-BIT SOLANA ARCADE RUNNER"
        badge="Powered by CoinGecko API"
        accentColor={GECKO_GREEN}
        showSprite={true}
      />

      {/* Bottom-right arcade status indicator */}
      <div
        style={{
          position: 'absolute',
          bottom: 44,
          right: 112,
          fontFamily: FONT_MONO,
          fontWeight: 800,
          fontSize: 16,
          letterSpacing: 2,
          color: GOLD,
          opacity: frame > 45 ? (blinkOn ? 1 : 0.45) : 0,
        }}
      >
        PRESS START ►
      </div>
    </AbsoluteFill>
  );
};
