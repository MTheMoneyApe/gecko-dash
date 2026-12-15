import React from 'react';
import { Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { PFP_SPRITE } from '../manifest';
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

export interface PixelLogoRevealProps {
  title?: string;
  subtitle?: string;
  badge?: string;
  accentColor?: string;
  showSprite?: boolean;
}

const MOSAIC_PALETTE = [GECKO_GREEN, NEON_GREEN, GOLD, CREAM, '#1E293B'];

export const PixelLogoReveal: React.FC<PixelLogoRevealProps> = ({
  title = 'GECKO DASH',
  subtitle,
  badge,
  accentColor = GECKO_GREEN,
  showSprite = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Resolution-step mosaic phase: frames 0..19 step from huge chunky blocks down to crisp text
  const isMosaicActive = frame < 20;
  let mosaicCols = 10;
  let mosaicRows = 3;
  if (frame >= 5 && frame < 10) {
    mosaicCols = 18;
    mosaicRows = 4;
  } else if (frame >= 10 && frame < 15) {
    mosaicCols = 28;
    mosaicRows = 6;
  } else if (frame >= 15 && frame < 20) {
    mosaicCols = 40;
    mosaicRows = 8;
  }

  // Stepped crisp reveal scale (no blur!)
  const titlePop = spring({
    frame: Math.max(0, frame - 16),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.7 },
  });

  const spritePop = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 11, stiffness: 220, mass: 0.8 },
  });

  const subtitlePop = spring({
    frame: Math.max(0, frame - 26),
    fps,
    config: { damping: 14, stiffness: 200, mass: 0.8 },
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 36),
    fps,
    config: { damping: 14, stiffness: 200, mass: 0.8 },
  });

  // Discrete quantized scale during mosaic phase for authentic pixel stepping
  const quantizedScale =
    frame < 5 ? 0.72 : frame < 10 ? 0.84 : frame < 15 ? 0.94 : 1;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 28,
        width: '100%',
      }}
    >
      {showSprite ? (
        <div
          style={{
            transform: `scale(${spritePop})`,
            backgroundColor: accentColor,
            border: '6px solid #000000',
            boxShadow: '8px 8px 0 #000000',
            padding: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Img
            src={staticFile(PFP_SPRITE)}
            style={{
              width: 124,
              height: 124,
              objectFit: 'contain',
              imageRendering: 'pixelated',
            }}
          />
        </div>
      ) : null}

      {/* Title container with blocky mosaic resolution-step overlay */}
      <div
        style={{
          position: 'relative',
          padding: '22px 44px',
          backgroundColor: OBSIDIAN,
          border: `6px solid ${accentColor}`,
          boxShadow: '10px 10px 0 #000000',
          transform: isMosaicActive
            ? `scale(${quantizedScale})`
            : `scale(${0.92 + titlePop * 0.08})`,
        }}
      >
        {/* Crisp Press Start 2P lettering */}
        <div
          style={{
            fontFamily: FONT_PIXEL,
            fontSize: 96,
            lineHeight: 1.15,
            letterSpacing: 6,
            color: CREAM,
            textTransform: 'uppercase',
            textAlign: 'center',
            textShadow: `6px 6px 0 #000000, -4px -4px 0 #000000, 4px -4px 0 #000000, -4px 4px 0 #000000, 10px 10px 0 ${accentColor}`,
            opacity: frame >= 14 ? 1 : 0,
            whiteSpace: 'nowrap',
          }}
        >
          {title}
        </div>

        {/* Blocky pixel mosaic stepping overlay (strictly no blur) */}
        {isMosaicActive ? (
          <div
            style={{
              position: 'absolute',
              inset: 8,
              display: 'grid',
              gridTemplateColumns: `repeat(${mosaicCols}, 1fr)`,
              gridTemplateRows: `repeat(${mosaicRows}, 1fr)`,
              gap: 2,
              backgroundColor: OBSIDIAN,
            }}
          >
            {Array.from({ length: mosaicCols * mosaicRows }).map((_, idx) => {
              const col = idx % mosaicCols;
              const row = Math.floor(idx / mosaicCols);
              const seed = (col * 19 + row * 37 + Math.floor(frame / 5) * 13) % 11;
              // Keep border cells empty to mimic letter silhouette
              const isEdge =
                row === 0 && (col === 0 || col === mosaicCols - 1);
              const isFilled = !isEdge && seed > (frame >= 15 ? 4 : 2);
              const blockColor =
                MOSAIC_PALETTE[(col + row + Math.floor(frame / 5)) % MOSAIC_PALETTE.length];

              return (
                <div
                  key={idx}
                  style={{
                    backgroundColor: isFilled ? blockColor : 'transparent',
                    border: isFilled ? '2px solid #000000' : 'none',
                  }}
                />
              );
            })}
          </div>
        ) : null}
      </div>

      {subtitle ? (
        <div
          style={{
            opacity: subtitlePop,
            transform: `translateY(${(1 - subtitlePop) * 24}px)`,
            backgroundColor: '#161D29',
            border: '4px solid #000000',
            boxShadow: HARD_SHADOW,
            padding: '14px 32px',
            fontFamily: FONT_PIXEL,
            fontSize: 24,
            letterSpacing: 3,
            color: GOLD,
            textTransform: 'uppercase',
            textShadow: '3px 3px 0 #000000',
          }}
        >
          {subtitle}
        </div>
      ) : null}

      {badge ? (
        <div
          style={{
            opacity: badgePop,
            transform: `scale(${0.85 + badgePop * 0.15})`,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            backgroundColor: OBSIDIAN,
            border: `4px solid ${accentColor}`,
            boxShadow: HARD_SHADOW,
            padding: '12px 26px',
          }}
        >
          <div
            style={{
              width: 14,
              height: 14,
              backgroundColor: NEON_GREEN,
              border: '2px solid #000000',
            }}
          />
          <span
            style={{
              fontFamily: FONT_MONO,
              fontWeight: 800,
              fontSize: 22,
              letterSpacing: 1,
              color: CREAM,
            }}
          >
            {badge}
          </span>
        </div>
      ) : null}
    </div>
  );
};
