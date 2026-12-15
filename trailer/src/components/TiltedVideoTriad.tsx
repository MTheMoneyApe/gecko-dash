import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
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
import { SafeClip } from './SafeClip';

export interface TiltedVideoTriadProps {
  highlightBadge?: string;
  leftLabel?: string;
  centerLabel?: string;
  rightLabel?: string;
}

export const TiltedVideoTriad: React.FC<TiltedVideoTriadProps> = ({
  highlightBadge = 'BACKPACK WALLET MOBILE',
  leftLabel = 'DESKTOP 16:9',
  centerLabel = 'BACKPACK MOBILE',
  rightLabel = '6 UNIFIED LANDS',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leftEnter = spring({
    frame: Math.max(0, frame - 2),
    fps,
    config: { damping: 13, stiffness: 200, mass: 0.8 },
  });

  const centerEnter = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 12, stiffness: 220, mass: 0.75 },
  });

  const rightEnter = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 13, stiffness: 200, mass: 0.8 },
  });

  const badgePop = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 11, stiffness: 260, mass: 0.7 },
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 36,
        padding: '32px 56px',
        boxSizing: 'border-box',
      }}
    >
      {/* Left card: Desktop 16:9 (-4deg) */}
      <div
        style={{
          flex: 1,
          transform: `translateY(${(1 - leftEnter) * 140}px) rotate(-4deg)`,
          opacity: leftEnter,
          backgroundColor: OBSIDIAN,
          border: '6px solid #000000',
          boxShadow: '10px 10px 0 #000000',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            backgroundColor: NEON_GREEN,
            borderBottom: '4px solid #000000',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              fontFamily: FONT_PIXEL,
              fontSize: 13,
              color: OBSIDIAN,
            }}
          >
            {leftLabel}
          </span>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontWeight: 800,
              fontSize: 13,
              color: OBSIDIAN,
            }}
          >
            WEB
          </span>
        </div>
        <div style={{ width: '100%', aspectRatio: '16 / 9' }}>
          <SafeClip
            clipKey="greenRace"
            startFrom={840}
            muted
            volume={0}
            fallbackLabel={leftLabel}
            accentColor={NEON_GREEN}
            style={{ border: 'none', boxShadow: 'none' }}
          />
        </div>
      </div>

      {/* Center card: 9:16 vertical phone bezel (0deg, highlighted) */}
      <div
        style={{
          flex: '0 0 368px',
          position: 'relative',
          transform: `translateY(${(1 - centerEnter) * 160}px) rotate(0deg)`,
          opacity: centerEnter,
          backgroundColor: '#111622',
          border: `6px solid ${GOLD}`,
          outline: '6px solid #000000',
          boxShadow: '14px 14px 0 #000000',
          padding: '18px 14px 16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 12,
          boxSizing: 'border-box',
          zIndex: 5,
        }}
      >
        {/* Highlight badge floating on top */}
        <div
          style={{
            position: 'absolute',
            top: -34,
            left: '50%',
            transform: `translateX(-50%) scale(${0.8 + badgePop * 0.2})`,
            backgroundColor: GOLD,
            border: '4px solid #000000',
            boxShadow: HARD_SHADOW,
            padding: '10px 20px',
            fontFamily: FONT_PIXEL,
            fontSize: 14,
            color: OBSIDIAN,
            letterSpacing: 1,
            whiteSpace: 'nowrap',
            zIndex: 10,
          }}
        >
          ★ {highlightBadge}
        </div>

        {/* Phone bezel top speaker slit + front camera dot */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            paddingTop: 4,
          }}
        >
          <div
            style={{
              width: 10,
              height: 10,
              backgroundColor: '#253047',
              border: '2px solid #000000',
            }}
          />
          <div
            style={{
              width: 72,
              height: 8,
              backgroundColor: '#253047',
              border: '2px solid #000000',
            }}
          />
          <div
            style={{
              width: 10,
              height: 10,
              backgroundColor: GOLD,
              border: '2px solid #000000',
            }}
          />
        </div>

        {/* 9:16 vertical phone screen */}
        <div
          style={{
            width: '100%',
            aspectRatio: '9 / 16',
            border: '4px solid #000000',
            backgroundColor: OBSIDIAN,
            overflow: 'hidden',
          }}
        >
          <SafeClip
            clipKey="backpackMobile"
            startFrom={120}
            muted
            volume={0}
            fallbackLabel={centerLabel}
            accentColor={GOLD}
            style={{ border: 'none', boxShadow: 'none' }}
          />
        </div>

        {/* Phone bezel bottom home pill */}
        <div
          style={{
            width: 96,
            height: 10,
            backgroundColor: GOLD,
            border: '3px solid #000000',
            marginTop: 2,
          }}
        />
      </div>

      {/* Right card: Training / Lands (+4deg) */}
      <div
        style={{
          flex: 1,
          transform: `translateY(${(1 - rightEnter) * 140}px) rotate(4deg)`,
          opacity: rightEnter,
          backgroundColor: OBSIDIAN,
          border: '6px solid #000000',
          boxShadow: '10px 10px 0 #000000',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            backgroundColor: GECKO_GREEN,
            borderBottom: '4px solid #000000',
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              fontFamily: FONT_PIXEL,
              fontSize: 13,
              color: OBSIDIAN,
            }}
          >
            {rightLabel}
          </span>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontWeight: 800,
              fontSize: 13,
              color: CREAM,
              backgroundColor: OBSIDIAN,
              padding: '2px 8px',
              border: '2px solid #000000',
            }}
          >
            F2P
          </span>
        </div>
        <div style={{ width: '100%', aspectRatio: '16 / 9' }}>
          <SafeClip
            clipKey="lands"
            startFrom={720}
            muted
            volume={0}
            fallbackLabel={rightLabel}
            accentColor={GECKO_GREEN}
            style={{ border: 'none', boxShadow: 'none' }}
          />
        </div>
      </div>
    </div>
  );
};
