import React from 'react';
import { Composition } from 'remotion';
import { GeckoDashTrailer } from './GeckoDashTrailer';
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="GeckoDashTrailer"
      component={GeckoDashTrailer}
      durationInFrames={DURATION_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};
