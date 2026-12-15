import React from 'react';
import { AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GECKO_SPRITES } from '../manifest';
import {
  CREAM,
  FONT_PIXEL,
  GECKO_GREEN,
  HARD_SHADOW,
  OBSIDIAN,
} from '../theme';

export interface GeckoCheckerGridProps {
  columns?: number;
  rows?: number;
  title?: string;
  primaryBg?: string;
  secondaryBg?: string;
}

export const GeckoCheckerGrid: React.FC<GeckoCheckerGridProps> = ({
  columns = 6,
  rows = 3,
  title,
  primaryBg = OBSIDIAN,
  secondaryBg = '#161D29',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Rhythmic 16-bit beat every 10 frames; cycle sprites every 30 frames
  const beatStep = Math.floor(frame / 8);
  const cycleOffset = Math.floor(frame / 30);

  const titlePop = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.7 },
  });

  const totalCells = columns * rows;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: primaryBg,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
        }}
      >
        {Array.from({ length: totalCells }).map((_, idx) => {
          const col = idx % columns;
          const row = Math.floor(idx / columns);
          const isEvenChecker = (col + row) % 2 === 0;
          const spriteIndex =
            (col + row * 2 + cycleOffset) % GECKO_SPRITES.length;
          const gecko = GECKO_SPRITES[spriteIndex];

          // Alternating checkerboard bounce rhythm (stepped 16-bit hop)
          const isUp = (beatStep + (isEvenChecker ? 0 : 1)) % 2 === 0;
          const bounceY = isUp ? -10 : 2;
          const spriteScale = isUp ? 1.06 : 0.98;

          return (
            <div
              key={idx}
              style={{
                backgroundColor: isEvenChecker ? primaryBg : secondaryBg,
                border: '4px solid #000000',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 12px 14px',
                position: 'relative',
              }}
            >
              {/* Top accent pixel bar */}
              <div
                style={{
                  width: '100%',
                  height: 8,
                  backgroundColor: gecko.accent,
                  border: '2px solid #000000',
                }}
              />

              {/* Crisp pixelated Gecko sprite */}
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Img
                  src={staticFile(gecko.src)}
                  style={{
                    width: 156,
                    height: 156,
                    objectFit: 'contain',
                    imageRendering: 'pixelated',
                    transform: `translateY(${bounceY}px) scale(${spriteScale})`,
                  }}
                />
              </div>

              {/* Nameplate */}
              <div
                style={{
                  backgroundColor: '#000000',
                  border: `3px solid ${gecko.accent}`,
                  padding: '6px 10px',
                  fontFamily: FONT_PIXEL,
                  fontSize: 11,
                  color: CREAM,
                  textAlign: 'center',
                  textTransform: 'uppercase',
                  maxWidth: '94%',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {gecko.name}
              </div>
            </div>
          );
        })}
      </div>

      {/* Optional centered title pill */}
      {title ? (
        <div
          style={{
            position: 'absolute',
            top: 34,
            left: '50%',
            transform: `translateX(-50%) scale(${0.85 + titlePop * 0.15})`,
            backgroundColor: GECKO_GREEN,
            border: '6px solid #000000',
            boxShadow: HARD_SHADOW,
            padding: '16px 36px',
            fontFamily: FONT_PIXEL,
            fontSize: 30,
            color: OBSIDIAN,
            letterSpacing: 3,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            zIndex: 10,
          }}
        >
          {title}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
