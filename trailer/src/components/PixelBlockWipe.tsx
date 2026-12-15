import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { GECKO_GREEN, OBSIDIAN } from '../theme';

export interface PixelBlockWipeProps {
  durationInFrames?: number;
  color?: string;
  secondaryColor?: string;
  columns?: number;
  rows?: number;
  direction?: 'left-to-right' | 'right-to-left' | 'diagonal';
}

export const PixelBlockWipe: React.FC<PixelBlockWipeProps> = ({
  durationInFrames = 12,
  color = GECKO_GREEN,
  secondaryColor = OBSIDIAN,
  columns = 16,
  rows = 9,
  direction = 'diagonal',
}) => {
  const frame = useCurrentFrame();

  if (frame < 0 || frame >= durationInFrames) {
    return null;
  }

  const progress = frame / Math.max(1, durationInFrames - 1);
  const totalCells = columns * rows;

  return (
    <AbsoluteFill
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      {Array.from({ length: totalCells }).map((_, idx) => {
        const col = idx % columns;
        const row = Math.floor(idx / columns);

        let normalizedPos: number;
        if (direction === 'left-to-right') {
          normalizedPos = col / Math.max(1, columns - 1);
        } else if (direction === 'right-to-left') {
          normalizedPos = (columns - 1 - col) / Math.max(1, columns - 1);
        } else {
          normalizedPos =
            (col / Math.max(1, columns - 1)) * 0.72 +
            (row / Math.max(1, rows - 1)) * 0.28;
        }

        // Deterministic staggered jitter for authentic 16-bit chunky wave
        const hash = ((col * 17 + row * 31) % 7) / 40;
        const cellStart = normalizedPos * 0.42 + hash;
        const cellEnd = cellStart + 0.46;

        const isVisible = progress >= cellStart && progress <= cellEnd;
        const isCheckerPrimary = (col + row) % 2 === 0;
        const cellColor = isCheckerPrimary ? color : secondaryColor;

        // Crisp 2-step scale: pops in at 0.65 -> 1 -> 0.65 -> hidden
        let scale = 0;
        if (isVisible) {
          const localProgress = (progress - cellStart) / (cellEnd - cellStart);
          scale = localProgress < 0.14 || localProgress > 0.86 ? 0.65 : 1;
        }

        return (
          <div
            key={idx}
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: isVisible ? cellColor : 'transparent',
              border: isVisible ? '2px solid #000000' : 'none',
              boxSizing: 'border-box',
              transform: `scale(${scale})`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
