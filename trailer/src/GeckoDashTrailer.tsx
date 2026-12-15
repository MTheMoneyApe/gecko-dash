import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { SafeAudio } from './components/SafeClip';
import { Scene1Hook } from './scenes/Scene1Hook';
import { Scene2Lands } from './scenes/Scene2Lands';
import { Scene3TokenFuel } from './scenes/Scene3TokenFuel';
import { Scene4MarketRace } from './scenes/Scene4MarketRace';
import { Scene5SolanaPvp } from './scenes/Scene5SolanaPvp';
import { Scene6Showcase } from './scenes/Scene6Showcase';
import { Scene7Outro } from './scenes/Scene7Outro';
import { OBSIDIAN } from './theme';

export const GeckoDashTrailer: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: OBSIDIAN }}>
      {/* Scene 1 — Pixel Logo Hook (0–180f, 6s) */}
      <Sequence from={0} durationInFrames={180} name="Scene1-Hook">
        <Scene1Hook />
      </Sequence>

      {/* Scene 2 — 6 Unified Lands (180–420f, 8s) */}
      <Sequence from={180} durationInFrames={240} name="Scene2-Lands">
        <Scene2Lands />
      </Sequence>

      {/* Scene 3 — CoinGecko Token Fuel (420–780f, 12s) */}
      <Sequence from={420} durationInFrames={360} name="Scene3-TokenFuel">
        <Scene3TokenFuel />
      </Sequence>

      {/* Scene 4 — Green vs Red Market Racing (780–1260f, 16s) */}
      <Sequence from={780} durationInFrames={480} name="Scene4-MarketRace">
        <Scene4MarketRace />
      </Sequence>

      {/* Scene 5 — Solana Records & PvP (1260–1620f, 12s) */}
      <Sequence from={1260} durationInFrames={360} name="Scene5-SolanaPvp">
        <Scene5SolanaPvp />
      </Sequence>

      {/* Scene 6 — Desktop + Backpack Mobile Showcase (1620–1980f, 12s) */}
      <Sequence from={1620} durationInFrames={360} name="Scene6-Showcase">
        <Scene6Showcase />
      </Sequence>

      {/* Scene 7 — Outro (1980–2250f, 9s) */}
      <Sequence from={1980} durationInFrames={270} name="Scene7-Outro">
        <Scene7Outro />
      </Sequence>

      {/* Subtle 16-bit CRT scanline overlay */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          opacity: 0.05,
          backgroundImage:
            'repeating-linear-gradient(0deg, #000000 0px, #000000 2px, transparent 2px, transparent 4px)',
          zIndex: 100,
        }}
      />

      {/* Safe background music & voiceover tracks */}
      <SafeAudio />
    </AbsoluteFill>
  );
};
