import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  FONT_MONO,
  FONT_PIXEL,
  GECKO_GREEN,
  HARD_SHADOW,
  OBSIDIAN,
} from '../theme';

export interface TitleSlamCardProps {
  text: string;
  bgColor?: string;
  textColor?: string;
  sublabel?: string;
  borderColor?: string;
}

export const TitleSlamCard: React.FC<TitleSlamCardProps> = ({
  text,
  bgColor = GECKO_GREEN,
  textColor = OBSIDIAN,
  sublabel,
  borderColor = '#000000',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slam = spring({
    frame,
    fps,
    config: { damping: 11, stiffness: 280, mass: 0.65 },
  });

  // Slam in from oversized 1.4x down to 1.0x
  const scale = 1.4 - slam * 0.4;

  // Brief 2-frame arcade impact shake right after landing
  const shakeX =
    frame === 4 ? -8 : frame === 5 ? 8 : frame === 6 ? -4 : 0;
  const shakeY =
    frame === 4 ? 6 : frame === 5 ? -6 : frame === 6 ? 3 : 0;

  const sublabelPop = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14, stiffness: 220, mass: 0.75 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Top pixel checker trim */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 36,
          backgroundImage: `repeating-linear-gradient(90deg, ${borderColor} 0px, ${borderColor} 36px, transparent 36px, transparent 72px)`,
        }}
      />

      {/* Bottom pixel checker trim */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 36,
          backgroundImage: `repeating-linear-gradient(90deg, transparent 0px, transparent 36px, ${borderColor} 36px, ${borderColor} 72px)`,
        }}
      />

      {/* Main chunky pixel card */}
      <div
        style={{
          transform: `translate(${shakeX}px, ${shakeY}px) scale(${scale})`,
          backgroundColor: bgColor,
          border: `8px solid ${borderColor}`,
          boxShadow: '14px 14px 0 #000000',
          padding: '48px 72px',
          maxWidth: '84%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 28,
        }}
      >
        <div
          style={{
            fontFamily: FONT_PIXEL,
            fontSize: 82,
            lineHeight: 1.22,
            color: textColor,
            textAlign: 'center',
            textTransform: 'uppercase',
            letterSpacing: 4,
            textShadow:
              textColor === OBSIDIAN
                ? '5px 5px 0 rgba(255, 255, 255, 0.35)'
                : '6px 6px 0 #000000',
          }}
        >
          {text}
        </div>

        {sublabel ? (
          <div
            style={{
              opacity: sublabelPop,
              transform: `translateY(${(1 - sublabelPop) * 16}px)`,
              backgroundColor: textColor,
              color: bgColor,
              border: `4px solid ${borderColor}`,
              boxShadow: HARD_SHADOW,
              padding: '12px 28px',
              fontFamily: FONT_MONO,
              fontWeight: 800,
              fontSize: 26,
              letterSpacing: 2,
              textTransform: 'uppercase',
            }}
          >
            {sublabel}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
