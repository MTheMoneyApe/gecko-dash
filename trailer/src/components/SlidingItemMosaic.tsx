import React from 'react';
import { AbsoluteFill, Img, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { GECKO_SPRITES, ITEM_TOKENS, PFP_SPRITE } from '../manifest';
import {
  CREAM,
  FONT_MONO,
  FONT_PIXEL,
  GECKO_GREEN,
  GOLD,
  HARD_SHADOW,
  OBSIDIAN,
} from '../theme';

export interface SlidingItemMosaicProps {
  speed?: number;
  bgColor?: string;
  tileSize?: number;
  headline?: string;
}

type MosaicTile =
  | {
      kind: 'item';
      id: string;
      label: string;
      icon: string;
      badge: string;
      color: string;
    }
  | {
      kind: 'sprite';
      id: string;
      label: string;
      src: string;
      badge: string;
      color: string;
    };

const MOSAIC_POOL: MosaicTile[] = (() => {
  const tiles: MosaicTile[] = [];
  const sprites = [
    ...GECKO_SPRITES.map((g) => ({
      kind: 'sprite' as const,
      id: g.id,
      label: g.name.split(' ')[0].toUpperCase(),
      src: g.src,
      badge: 'GECKO',
      color: g.accent,
    })),
    {
      kind: 'sprite' as const,
      id: 'pfp',
      label: 'GECKO',
      src: PFP_SPRITE,
      badge: 'CREW',
      color: GECKO_GREEN,
    },
  ];

  // Interleave ITEM_TOKENS with real Gecko sprites so every row mixes tokens, items, gear, and sprites
  ITEM_TOKENS.forEach((entry, idx) => {
    tiles.push({
      kind: 'item',
      id: entry.id,
      label: entry.label,
      icon: entry.icon,
      badge: entry.category.toUpperCase(),
      color: entry.color,
    });
    if ((idx + 1) % 3 === 0) {
      tiles.push(sprites[Math.floor(idx / 3) % sprites.length]);
    }
  });
  return tiles;
})();

export const SlidingItemMosaic: React.FC<SlidingItemMosaicProps> = ({
  speed = 4.5,
  bgColor = OBSIDIAN,
  tileSize = 156,
  headline,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const gap = 18;
  const stride = tileSize + gap;
  const cols = 16;
  const rows = 10;

  // Seamless looping diagonal scroll along the rotated grid axes
  const shiftX = -((frame * speed) % stride);
  const shiftY = -((frame * speed * 0.55) % stride);

  const headlinePop = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.7 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        overflow: 'hidden',
      }}
    >
      {/* Rotated diagonal scrolling wall */}
      <div
        style={{
          position: 'absolute',
          left: -380,
          top: -340,
          width: cols * stride,
          height: rows * stride,
          transform: `rotate(-18deg) translate(${shiftX}px, ${shiftY}px)`,
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, ${tileSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${tileSize}px)`,
          gap,
        }}
      >
        {Array.from({ length: cols * rows }).map((_, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const item = MOSAIC_POOL[(col * 3 + row * 5) % MOSAIC_POOL.length];
          const isAlt = (col + row) % 2 === 0;

          return (
            <div
              key={idx}
              style={{
                width: tileSize,
                height: tileSize,
                backgroundColor: isAlt ? '#131A26' : '#1B2433',
                border: '4px solid #000000',
                boxShadow: HARD_SHADOW,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              {/* Color-coded category strip */}
              <div
                style={{
                  backgroundColor: item.color,
                  borderBottom: '3px solid #000000',
                  padding: '4px 8px',
                  fontFamily: FONT_MONO,
                  fontWeight: 800,
                  fontSize: 11,
                  color: OBSIDIAN,
                  letterSpacing: 1,
                }}
              >
                {item.badge}
              </div>

              {/* Center sprite or pixel icon */}
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: 6,
                }}
              >
                {item.kind === 'sprite' ? (
                  <Img
                    src={staticFile(item.src)}
                    style={{
                      width: 64,
                      height: 64,
                      objectFit: 'contain',
                      imageRendering: 'pixelated',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      fontSize: 44,
                      lineHeight: 1,
                    }}
                  >
                    {item.icon}
                  </div>
                )}

                <div
                  style={{
                    fontFamily: FONT_PIXEL,
                    fontSize: 11,
                    color: CREAM,
                    textAlign: 'center',
                    textShadow: '2px 2px 0 #000000',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '94%',
                  }}
                >
                  {item.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Optional centered arcade headline banner */}
      {headline ? (
        <AbsoluteFill
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              transform: `scale(${0.8 + headlinePop * 0.2})`,
              backgroundColor: GOLD,
              border: '6px solid #000000',
              boxShadow: '12px 12px 0 #000000',
              padding: '24px 48px',
              fontFamily: FONT_PIXEL,
              fontSize: 44,
              color: OBSIDIAN,
              letterSpacing: 3,
              textTransform: 'uppercase',
            }}
          >
            {headline}
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
