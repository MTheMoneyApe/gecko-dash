import React from 'react';
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  CREAM,
  FONT_MONO,
  FONT_PIXEL,
  GOLD,
  HARD_SHADOW,
  NEON_GREEN,
  OBSIDIAN,
} from '../theme';

export interface PixelCursorMockupProps {
  buttonLabel?: string;
  confirmTitle?: string;
  confirmSubtext?: string;
  accentColor?: string;
  clickFrame?: number;
}

const SPARK_VECTORS: ReadonlyArray<{ dx: number; dy: number; color: string }> = [
  { dx: -1, dy: 0, color: GOLD },
  { dx: 1, dy: 0, color: GOLD },
  { dx: 0, dy: -1, color: NEON_GREEN },
  { dx: 0, dy: 1, color: NEON_GREEN },
  { dx: -0.75, dy: -0.75, color: CREAM },
  { dx: 0.75, dy: -0.75, color: CREAM },
  { dx: -0.75, dy: 0.75, color: GOLD },
  { dx: 0.75, dy: 0.75, color: NEON_GREEN },
];

export const PixelCursorMockup: React.FC<PixelCursorMockupProps> = ({
  buttonLabel = 'SIGN RECORD',
  confirmTitle = 'SIGNATURE VERIFIED ✓',
  confirmSubtext = '.SOL / .SKR',
  accentColor = NEON_GREEN,
  clickFrame = 28,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Cursor glides smoothly from bottom-right (260, 170) to button center (0, 0)
  const moveProgress = interpolate(frame, [4, clickFrame - 4], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

  const cursorX = interpolate(moveProgress, [0, 1], [250, 22]);
  const cursorY = interpolate(moveProgress, [0, 1], [170, 18]);

  const isPressed = frame >= clickFrame && frame < clickFrame + 6;
  const hasClicked = frame >= clickFrame;

  // Click spark burst over 12 frames starting at clickFrame
  const sparkFrame = frame - clickFrame;
  const showSpark = sparkFrame >= 0 && sparkFrame < 12;
  const sparkDistance = interpolate(sparkFrame, [0, 11], [14, 72], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Solana wallet confirmation popup springs in right after click
  const popupSpring = spring({
    frame: Math.max(0, frame - (clickFrame + 5)),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.75 },
  });

  const buttonOffset = isPressed ? 5 : 0;

  return (
    <div
      style={{
        position: 'relative',
        width: 580,
        backgroundColor: OBSIDIAN,
        border: '6px solid #000000',
        boxShadow: '10px 10px 0 #000000',
        padding: 28,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24,
        boxSizing: 'border-box',
      }}
    >
      {/* Window header bar */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '4px solid #000000',
          paddingBottom: 14,
        }}
      >
        <div style={{ display: 'flex', gap: 8 }}>
          <div
            style={{
              width: 14,
              height: 14,
              backgroundColor: accentColor,
              border: '2px solid #000000',
            }}
          />
          <div
            style={{
              width: 14,
              height: 14,
              backgroundColor: GOLD,
              border: '2px solid #000000',
            }}
          />
          <div
            style={{
              width: 14,
              height: 14,
              backgroundColor: CREAM,
              border: '2px solid #000000',
            }}
          />
        </div>
        <span
          style={{
            fontFamily: FONT_MONO,
            fontWeight: 800,
            fontSize: 16,
            color: CREAM,
            letterSpacing: 1,
          }}
        >
          SOLANA WALLET • SIGNMESSAGE
        </span>
      </div>

      {/* Interactive pixel button */}
      <div
        style={{
          position: 'relative',
          paddingTop: 12,
          paddingBottom: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            backgroundColor: hasClicked ? accentColor : GOLD,
            border: '5px solid #000000',
            boxShadow: isPressed ? '2px 2px 0 #000000' : '8px 8px 0 #000000',
            transform: `translate(${buttonOffset}px, ${buttonOffset}px)`,
            padding: '22px 42px',
            fontFamily: FONT_PIXEL,
            fontSize: 24,
            color: OBSIDIAN,
            letterSpacing: 2,
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
          }}
        >
          {buttonLabel}
        </div>

        {/* Pixel click spark */}
        {showSpark ? (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              pointerEvents: 'none',
            }}
          >
            {SPARK_VECTORS.map((vec, idx) => (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  width: 12,
                  height: 12,
                  backgroundColor: vec.color,
                  border: '2px solid #000000',
                  transform: `translate(${vec.dx * sparkDistance - 6}px, ${
                    vec.dy * sparkDistance - 6
                  }px)`,
                }}
              />
            ))}
          </div>
        ) : null}

        {/* Oversized 16-bit pixel-art SVG mouse cursor */}
        <svg
          width="68"
          height="68"
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: `translate(${cursorX}px, ${
              cursorY + (isPressed ? 6 : 0)
            }px) scale(${isPressed ? 0.92 : 1})`,
            pointerEvents: 'none',
            zIndex: 20,
            filter: 'drop-shadow(4px 4px 0 #000000)',
          }}
        >
          {/* Classic chunky pixel pointer outline */}
          <rect x="1" y="1" width="2" height="12" fill="#000000" />
          <rect x="3" y="2" width="1" height="10" fill="#000000" />
          <rect x="4" y="3" width="1" height="8" fill="#000000" />
          <rect x="5" y="4" width="1" height="7" fill="#000000" />
          <rect x="6" y="5" width="1" height="6" fill="#000000" />
          <rect x="7" y="6" width="1" height="5" fill="#000000" />
          <rect x="8" y="7" width="1" height="4" fill="#000000" />
          <rect x="9" y="8" width="2" height="3" fill="#000000" />
          <rect x="5" y="10" width="2" height="4" fill="#000000" />
          <rect x="7" y="12" width="2" height="3" fill="#000000" />
          {/* Crisp white pixel fill */}
          <rect x="2" y="2" width="1" height="10" fill="#FFFFFF" />
          <rect x="3" y="3" width="1" height="8" fill="#FFFFFF" />
          <rect x="4" y="4" width="1" height="6" fill="#FFFFFF" />
          <rect x="5" y="5" width="1" height="5" fill="#FFFFFF" />
          <rect x="6" y="6" width="1" height="4" fill="#FFFFFF" />
          <rect x="7" y="7" width="1" height="3" fill="#FFFFFF" />
          <rect x="8" y="8" width="2" height="2" fill="#FFFFFF" />
          <rect x="6" y="10" width="1" height="3" fill="#FFFFFF" />
          <rect x="7" y="12" width="1" height="2" fill="#FFFFFF" />
        </svg>
      </div>

      {/* Crisp Solana wallet confirmation popup */}
      <div
        style={{
          width: '100%',
          opacity: frame >= clickFrame + 5 ? popupSpring : 0,
          transform: `translateY(${(1 - popupSpring) * 20}px) scale(${
            0.9 + popupSpring * 0.1
          })`,
          backgroundColor: '#131A26',
          border: `4px solid ${accentColor}`,
          boxShadow: HARD_SHADOW,
          padding: '18px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {/* Pixel check badge */}
          <div
            style={{
              width: 44,
              height: 44,
              backgroundColor: accentColor,
              border: '4px solid #000000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONT_PIXEL,
              fontSize: 22,
              color: OBSIDIAN,
              flexShrink: 0,
            }}
          >
            ✓
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                fontFamily: FONT_PIXEL,
                fontSize: 16,
                color: accentColor,
                textShadow: '2px 2px 0 #000000',
              }}
            >
              {confirmTitle}
            </div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontWeight: 700,
                fontSize: 16,
                color: CREAM,
              }}
            >
              {confirmSubtext} • SIG 5xK9...GECKO
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
